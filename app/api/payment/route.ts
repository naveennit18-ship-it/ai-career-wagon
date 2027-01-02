import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { publicCatalog } from '../store'
import { matches, signed } from './checks'

const reply=(message:string,status:number)=>Response.json({message},{status})
const url='https://yyscfaklrlylxpwcvmid.supabase.co'

export async function POST(req:Request) {
  const key=process.env.RAZORPAY_TEST_KEY_ID
  const secret=process.env.RAZORPAY_TEST_KEY_SECRET
  const hook=process.env.RAZORPAY_TEST_WEBHOOK_SECRET
  const dbKey=process.env.SUPABASE_SECRET_KEY
  if(!key?.startsWith('rzp_test_')||!secret||!dbKey||!hook)
    return reply('Test checkout is awaiting configuration.',503)

  const db=createClient(url,dbKey,{auth:{persistSession:false,autoRefreshToken:false}})
  const razor=async(path:string,body?:object)=>{
    const response=await fetch('https://api.razorpay.com/v1/'+path,{
      method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Basic '+Buffer.from(key+':'+secret).toString('base64'),'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined
    })
    if(!response.ok) throw Error('Provider request failed')
    return response.json()
  }
  try {
    const raw=await req.text()
    if(raw.length>65536) return reply('Request too large',413)
    const webhook=req.headers.get('x-razorpay-signature')
    let uid:string|undefined
    if(webhook!==null){
      if(!signed(raw,webhook,hook)) return reply('Invalid webhook',401)
    } else {
      const token=req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
      if(!token) return reply('Please log in.',401)
      const {data:{user}}=await db.auth.getUser(token)
      if(!user?.email_confirmed_at) return reply('Verified login required.',401)
      const scoped=createClient(url,dbKey,{global:{headers:{Authorization:'Bearer '+token}},auth:{persistSession:false,autoRefreshToken:false}})
      const {data:account,error}=await scoped.rpc('lms_account')
      if(error||account?.admin!==true) return reply('Admin only.',403)
      uid=user.id
    }
    const body=JSON.parse(raw)
    if(webhook===null&&body.action==='order'){
      const course=(await publicCatalog()).find(c=>c.id===body.courseId&&c.listed&&Number(c.price.replaceAll(',',''))>0)
      if(!course) return reply('Unknown course',400)
      const amount=Number(course.price.replaceAll(',',''))*100
      const {data:enrolled,error}=await db.from('test_enrollments').select('course_id').eq('student_id',uid!).eq('course_id',course.id).maybeSingle()
      if(error) throw error
      if(enrolled) return reply('Test enrollment already verified.',200)
      const created=await razor('orders',{amount,currency:'INR',receipt:randomUUID()})
      if(!/^order_[a-zA-Z0-9]+$/.test(created.id)||created.amount!==amount||created.currency!=='INR') throw Error()
      const save=await db.from('test_orders').insert({order_id:created.id,student_id:uid,course_id:course.id,amount})
      if(save.error) throw save.error
      return Response.json({key,order_id:created.id,amount,currency:'INR'})
    }
    if(webhook!==null&&!['payment.captured','order.paid'].includes(body.event)) return reply('Ignored',200)
    const entity=body.payload?.payment?.entity
    const orderId=webhook!==null?entity?.order_id:body.razorpay_order_id
    const pid=webhook!==null?entity?.id:body.razorpay_payment_id
    if(typeof orderId!=='string'||typeof pid!=='string'||!/^order_[a-zA-Z0-9]+$/.test(orderId)||!/^pay_[a-zA-Z0-9]+$/.test(pid)) return reply('Invalid IDs',400)
    const {data:order,error}=await db.from('test_orders').select('*').eq('order_id',orderId).maybeSingle()
    if(error) throw error
    if(!order||(uid&&order.student_id!==uid)) return reply('Order unavailable',404)
    if(webhook===null&&!signed(order.order_id+'|'+pid,body.razorpay_signature,secret)) return reply('Invalid signature',401)
    if(!order.payment_id){
      if(!matches(order,pid,await razor('payments/'+pid))) return reply('Capture not confirmed. Check again later.',409)
      const saved=await db.from('test_orders').update({payment_id:pid,captured_at:new Date().toISOString()}).eq('order_id',orderId).is('payment_id',null)
      if(saved.error) throw saved.error
    } else if(order.payment_id!==pid) return reply('Different payment recorded',409)
    return reply('Test enrollment verified. No real payment was taken.',200)
  } catch(error) {
    if(error instanceof SyntaxError) return reply('Invalid request',400)
    return reply('Unable to confirm checkout. Check the Razorpay dashboard before retrying.',502)
  }
}
