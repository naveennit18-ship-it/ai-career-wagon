import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createHmac} from 'node:crypto'

registerHooks({resolve(name,ctx,next){
 if(name.startsWith('.')&&!name.includes('.ts')&&ctx.parentURL?.includes('/app/'))return next(name+'.ts',ctx)
 return next(name,ctx)
}})
const {POST}=await import('./route.ts')
const {liveAmount}=await import('./config.ts')

function setup(t){
 const env=process.env
 Object.assign(env,{SUPABASE_SECRET_KEY:'fixture',RAZORPAY_LIVE_ENABLED:'true',
  RAZORPAY_LIVE_KEY_ID:'rzp_live_fixture',RAZORPAY_LIVE_KEY_SECRET:'fixture-api',
  RAZORPAY_LIVE_WEBHOOK_SECRET:'fixture-hook',RAZORPAY_LIVE_PRICES_INR:'{"rag":3499}'})
 const state={order:null,grants:0,created:0,payments:[],payment:{
   id:'pay_A',order_id:'order_A',amount:349900,currency:'INR',status:'captured',captured:true,amount_refunded:0}}
 t.mock.method(globalThis,'fetch',async(input,init)=>{
   const url=new URL(input),path=url.pathname
   const uid=new Headers(init.headers).get('authorization')?.slice(7)
   const body=init.body?JSON.parse(init.body):{}
   if(path==='/auth/v1/user')return Response.json({id:uid,email_confirmed_at:'2026-01-01'})
   if(path.endsWith('/rpc/lms_account'))return Response.json({admin:false})
   if(path.endsWith('/course_store'))return Response.json([])
   if(path.endsWith('/enrollments'))return Response.json(state.grants?[{expires_at:null}]:[])
   if(path.endsWith('/live_orders'))return Response.json(state.order?[state.order]:[])
   if(path==='/v1/orders'){
     state.created++
     assert.equal(body.amount,349900)
     return Response.json({...body,id:'order_A'})
   }
   if(path.endsWith('/rpc/bind_live_order')){
     state.order={order_id:body.p_order,amount:body.p_amount,course_id:body.p_course,student_id:body.p_student}
     return Response.json(body.p_order)
   }
   if(path==='/v1/orders/order_A/payments')return Response.json({items:state.payments})
   if(path==='/v1/payments/pay_A'&&state.gatewayDown)return Response.json({}, {status:503})
   if(path==='/v1/payments/pay_A')return Response.json(state.payment)
   if(path.endsWith('/rpc/confirm_live_payment')){
     if(state.enrollmentDown)return Response.json({message:'Unavailable'}, {status:503})
     assert.deepEqual(body,{p_amount:349900,p_order:'order_A',p_payment:'pay_A',p_currency:'INR'})
     state.grants++;state.order.payment_id=body.p_payment
     return Response.json('enrolled')
   }
   throw Error('Unexpected endpoint')
 })
 return state
}
const sign=(value,key='fixture-api')=>createHmac('sha256',key).update(value).digest('hex')
const order={action:'order',courseId:'rag',amount:349900}
const callback={razorpay_order_id:'order_A',razorpay_payment_id:'pay_A',razorpay_signature:sign('order_A|pay_A')}
async function send(body,status=200,uid='learner',hookKey){
 const raw=JSON.stringify(body)
 const headers=hookKey?{'x-razorpay-signature':sign(raw,hookKey)}:uid?{authorization:'Bearer '+uid}:{}
 const response=await POST(new Request('https://example.invalid',{method:'POST',headers,body:raw}))
 const result=await response.json()
 assert.equal(response.status,status,JSON.stringify(result))
 return result
}
test('live credentials, approval, server price and verified identity gate checkout',async t=>{
 const state=setup(t)
 await send(order,401,null)
 await send({...order,amount:1},409)
 await send({...order,courseId:'ml'},403)
 await send({...order,courseId:'gen-ai'},403)
 process.env.RAZORPAY_LIVE_ENABLED='false'
 await send(order,403)
 assert.equal(state.created,0)
 process.env.RAZORPAY_LIVE_KEY_ID='rzp_test_fixture'
 await send(order,503)
 assert.equal(liveAmount({id:'rag',price:'3,499',listed:true}),0)
})
test('callback authenticates the order owner, signature and captured payment',async t=>{
 const state=setup(t)
 assert.equal((await send(order)).order_id,'order_A')
 await send(order)
 assert.equal(state.created,1)
 await send(callback,404,'other')
 await send({...callback,razorpay_signature:'invalid'},401)
 const valid=state.payment
 for(const bad of [{amount:1},{currency:'USD'},{amount_refunded:100},{id:'pay_B'},{order_id:'order_wrong'}]){
   state.payment={...valid,...bad}
   await send(callback,409)
 }
 state.payment={...valid,status:'authorized',captured:false}
 assert.equal((await send(callback)).pending,true)
 assert.equal(state.grants,0)
 state.payment=valid
 assert.equal((await send(callback)).enrolled,true)
 await send(callback)
 await send(order)
 assert.equal(state.grants,1)
 assert.equal(state.created,1)
})
test('signed webhooks recover an abandoned callback and deduplicate delivery even with new sales disabled',async t=>{
 const state=setup(t)
 await send(order)
 const event={event:'payment.captured',payload:{payment:{entity:state.payment}}}
 await send(event,401,null,'bad-hook')
 assert.equal(state.grants,0)
 process.env.RAZORPAY_LIVE_ENABLED='false'
 await send(event,200,null,'fixture-hook')
 await send({...event,event:'order.paid'},200,null,'fixture-hook')
 await send(callback)
 assert.equal(state.grants,1)
})
test('student status check recovers a verified capture without creating a second order',async t=>{
 const state=setup(t)
 await send(order)
 state.payments=[{...state.payment,status:'authorized'}]
 assert.equal((await send(order)).pending,true)
 assert.equal(state.grants,0)
 state.payments=[state.payment]
 assert.equal((await send({action:'status',courseId:'rag'})).enrolled,true)
 assert.equal(state.grants,1)
 assert.equal(state.created,1)
})

test('a gateway outage during confirmation keeps access locked until the student rechecks',async t=>{
 const state=setup(t)
 await send(order)
 state.payments=[state.payment]
 state.gatewayDown=true
 await send(callback,502)
 await send(order,502)
 assert.equal(state.grants,0)
 state.gatewayDown=false
 assert.equal((await send({action:'status',courseId:'rag'})).enrolled,true)
 assert.equal(state.grants,1)
 assert.equal(state.created,1)
})

test('a failed enrollment returns a retryable error and a webhook retry grants access once',async t=>{
 const state=setup(t)
 await send(order)
 const event={event:'order.paid',payload:{payment:{entity:state.payment}}}
 state.enrollmentDown=true
 await send(event,502,null,'fixture-hook')
 assert.equal(state.grants,0)
 state.enrollmentDown=false
 assert.equal((await send(event,200,null,'fixture-hook')).enrolled,true)
 await send(callback)
 assert.equal(state.grants,1)
 assert.equal(state.created,1)
})
