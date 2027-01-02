import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
registerHooks({resolve(name,ctx,next){
 if(name.startsWith('.')&&!name.endsWith('.ts')&&ctx.parentURL?.includes('/app/'))return next(name+'.ts',ctx)
 return next(name,ctx)
}})
const {GET}=await import('./purchases/route.ts')
const {POST}=await import('./support/route.ts')
const {POST:admin}=await import('./admin/route.ts')
process.env.SUPABASE_SECRET_KEY='fixture'
const req=(path='',body)=>new Request('https://example.invalid/'+path,{
 headers:{authorization:'Bearer learner','content-type':'application/json'},
 ...(body?{method:'POST',body:JSON.stringify(body)}:{})
})
function mock(t){
 const state={requests:[],recent:[]}
 t.mock.method(globalThis,'fetch',async(input,init)=>{
  const url=new URL(input)
  if(url.pathname.endsWith('/auth/v1/user'))return Response.json({id:'learner',email_confirmed_at:'2026-01-01'})
  if(url.pathname.endsWith('/rpc/lms_account'))return Response.json({admin:false})
  state.requests.push({url,init})
  if(url.pathname.endsWith('/live_orders'))return Response.json(Array.from({length:21},(_,i)=>({amount:i})))
  if(url.pathname.endsWith('/support_requests'))return init.method==='POST'?new Response(null,{status:201}):Response.json(state.recent)
  throw Error('unexpected request')
 })
 return state
}
test('purchase history only queries confirmed payments for the verified account',async t=>{
 const state=mock(t)
 assert.equal((await GET(new Request('https://example.invalid'))).status,401)
 assert.equal((await GET(req('?page=-1'))).status,400)
 const res=await GET(req('?student_id=other&page=1'))
 assert.equal(res.headers.get('cache-control'),'private, no-store')
 const body=await res.json()
 assert.equal(body.items.length,20)
 assert.equal(body.more,true)
 const q=state.requests[0].url.searchParams
 assert.equal(q.get('student_id'),'eq.learner')
 assert.equal(q.get('payment_id'),'not.is.null')
 assert.equal(q.get('captured_at'),'not.is.null')
 assert.equal(q.get('offset'),'20')
})
test('only admins can request analytics or student exports',async t=>{
 const state=mock(t)
 for(const mode of ['summary','list','csv']){
  const body={action:'analytics',mode,days:30}
  assert.equal((await admin(req('',body))).status,403)
  assert.equal((await admin(new Request('https://example.invalid',{method:'POST',body:JSON.stringify(body)}))).status,401)
 }
 assert.equal(state.requests.length,0)
})
test('support validates submissions, limits repeated messages and denies student inbox access',async t=>{
 const state=mock(t)
 assert.equal((await admin(req('',{action:'support'}))).status,403)
 assert.equal((await POST(req('',{}))).status,400)
 assert.equal(state.requests.length,0)
 const msg={email:'student@example.invalid',message:'Where is my course?'}
 assert.equal((await POST(req('',msg))).status,201)
 const saved=JSON.parse(state.requests[1].init.body)
 assert.equal(saved.message,msg.message)
 state.recent=Array(5).fill({id:'test'})
 assert.equal((await POST(req('',msg))).status,429)
 assert.equal(state.requests.length,3)
})
