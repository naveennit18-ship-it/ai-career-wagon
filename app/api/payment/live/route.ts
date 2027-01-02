import {randomUUID} from 'node:crypto'
import {identity,publicCatalog,reply,store} from '../../store'
import {matches,signed} from '../checks'
import {credentials,liveAmount} from './config'

type Order={order_id:string,amount:number,student_id:string,course_id:string,payment_id:string|null}
type Payment=Parameters<typeof matches>[2]&{amount_refunded?:number,refund_status?:string|null}
const orderPattern=/^order_[A-Za-z0-9]+$/
const paymentPattern=/^pay_[A-Za-z0-9]+$/
const fail=(message:string,status=400)=>reply(status,{message})
const granted=()=>reply(200,{enrolled:true,message:'You are enrolled. Your course is ready.'})
const pending=()=>reply(200,{pending:true,message:'Waiting for payment confirmation. Check your status before paying again.'})

async function razor(path:string,body?:object){
 const {key,secret}=credentials()!
 const res=await fetch('https://api.razorpay.com/v1/'+path,{
   method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(10000),
   headers:{Authorization:'Basic '+Buffer.from(key+':'+secret).toString('base64'),'Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined
 })
 if(!res.ok)throw Error('Razorpay unavailable')
 return res.json()
}

async function confirm(order:Order,pid:string,hook:boolean){
 if(order.payment_id)return order.payment_id===pid?granted():fail('Payment conflict.',409)
 const payment:Payment=await razor('payments/'+pid)
 if(!matches(order,pid,payment)||payment.amount_refunded||payment.refund_status){
   if(!hook&&payment.status==='authorized')return pending()
   return fail('Payment has not been verified. Check your payment status.',409)
 }
 const {data,error}=await store().rpc('confirm_live_payment',{
   p_order:order.order_id,p_payment:pid,p_amount:payment.amount,p_currency:payment.currency
 })
 if(error||!['enrolled','duplicate'].includes(data))throw Error('Enrollment failed')
 return granted()
}

async function checkout(uid:string,courseId:string,create:boolean,expected:number){
 if(typeof courseId!=='string'||!/^[a-z0-9-]{1,64}$/.test(courseId))return fail('Invalid course.')
 const db=store()
 const [access,open]=await Promise.all([
   db.from('enrollments').select('expires_at').eq('student_id',uid).eq('course_id',courseId).maybeSingle(),
   db.from('live_orders').select('*').eq('student_id',uid).eq('course_id',courseId)
     .is('payment_id',null).is('superseded_at',null).maybeSingle()
 ])
 if(access.error||open.error)throw Error()
 if(access.data&&(!access.data.expires_at||Date.parse(access.data.expires_at)>Date.now()))return granted()
 const existing:Order=open.data
 if(existing){
   const payments=await razor('orders/'+existing.order_id+'/payments')
   if(!Array.isArray(payments.items))throw Error()
   const captured=payments.items.find((p:Payment)=>p.status==='captured')
   if(captured){
     if(!paymentPattern.test(captured.id))throw Error()
     return confirm(existing,captured.id,false)
   }
   if(payments.items.some((p:Payment)=>p.status==='authorized'||p.status==='created'))return pending()
 }
 if(!create)return reply(200,{enrolled:false,message:existing?'No captured payment found. If debited, wait and check again.':''})
 const course=(await publicCatalog()).find(c=>c.id===courseId)
 const amount=course&&liveAmount(course)
 if(!amount)return fail('Online checkout is closed for this course.',403)
 if(amount!==expected)return fail('The price changed. Refresh the course before paying.',409)
 let orderId=existing?.order_id
 if(!existing||existing.amount!==amount){
   const created=await razor('orders',{amount,currency:'INR',receipt:randomUUID(),partial_payment:false})
   if(!orderPattern.test(created.id)||created.currency!=='INR'||created.amount!==amount)throw Error()
   const {data,error}=await db.rpc('bind_live_order',{p_student:uid,p_course:courseId,p_amount:amount,p_order:created.id})
   if(error)throw error
   if(data==='enrolled')return granted()
   if(data==='price_changed')return fail('An earlier price is still pending. Check back in 30 minutes.',409)
   orderId=data
 }
 if(!orderPattern.test(orderId))throw Error()
 return reply(200,{order_id:orderId,key:credentials()!.key,amount,currency:'INR'})
}

export async function POST(req:Request){
 const config=credentials()
 if(!config)return fail('Live payments are not configured.',503)
 try{
   const raw=await req.text()
   if(raw.length>65536)return fail('Request too large.',413)
   const signature=req.headers.get('x-razorpay-signature')
   const hook=signature!==null
   if(hook&&!signed(raw,signature,config.webhook))return fail('Invalid webhook.',401)
   const user=hook?null:await identity(req)
   if(!hook&&!user)return fail('Verified login required.',401)
   const body=JSON.parse(raw)
   if(!body||typeof body!=='object')return fail('Invalid request.')
   if(!hook&&['order','status'].includes(body.action))
     return await checkout(user!.id,body.courseId,body.action==='order',body.amount)
   if(hook&&!['payment.captured','order.paid'].includes(body.event))return reply(200,{ignored:true})
   const entity=body.payload?.payment?.entity
   const oid=hook?entity?.order_id:body.razorpay_order_id
   const pid=hook?entity?.id:body.razorpay_payment_id
   if(hook&&!oid)return reply(200,{ignored:true})
   if(typeof oid!=='string'||typeof pid!=='string'||!orderPattern.test(oid)||!paymentPattern.test(pid))return fail('Invalid payment IDs.')
   const {data:order,error}=await store().from('live_orders').select('*').eq('order_id',oid).maybeSingle()
   if(error)throw error
   if(!order&&hook)return reply(200,{ignored:true})
   if(!order||(!hook&&order.student_id!==user!.id))return fail('Order unavailable.',404)
   if(!hook&&!signed(order.order_id+'|'+pid,body.razorpay_signature,config.secret))return fail('Invalid payment signature.',401)
   return await confirm(order,pid,hook)
 }catch(e){
   if(e instanceof SyntaxError)return fail('Bad payment data.')
   return fail('Confirmation unavailable. If debited, check your status before paying again.',502)
 }
}
