import {identity,reply,store} from '../store'

export async function GET(req:Request){
 try{
  const user=await identity(req)
  if(!user)return reply(401,{message:'Please sign in with a verified account.'})
  const page=Number(new URL(req.url).searchParams.get('page')||0)
  if(!Number.isSafeInteger(page)||page<0||page>100000)return reply(400,{message:'Invalid page.'})
  const {data,error}=await store().from('live_orders')
   .select('purchase_title,buyer_email,course_id,order_id,payment_id,captured_at,amount,currency')
   .eq('student_id',user.id).not('payment_id','is',null).not('captured_at','is',null)
   .order('captured_at',{ascending:false}).order('order_id').range(page*20,page*20+20)
  if(error)throw error
  return reply(200,{items:data.slice(0,20),more:data.length>20,admin:user.admin})
 }catch{return reply(503,{message:'Purchase history is unavailable. Please retry.'})}
}
