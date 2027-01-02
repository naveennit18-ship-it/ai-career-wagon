import {registerHooks} from 'node:module'
import {randomUUID} from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'

// Exercise the real handler and Supabase client with isolated, in-memory HTTP responses.
registerHooks({resolve(name,ctx,next){
 if(name.startsWith('.')&&!name.includes('.ts')&&ctx.parentURL?.includes('/app/'))return next(name+'.ts',ctx)
 return next(name,ctx)
}})
const {POST}=await import('./route.ts')
test('student retry, submission, feedback, approval and one private certificate',async t=>{
 process.env.SUPABASE_SECRET_KEY='test-only'
 const student=randomUUID(),teacher=randomUUID(),guest=randomUUID()
 const course={id:'sample',published:{title:'Example',lessons:[
  {key:0,kind:'reading'},{key:1,kind:'quiz',passMark:70,questions:[{prompt:'Select',options:['A','B'],answer:1}]},
  {key:2,kind:'assignment',body:'Share your project.'}
 ]}}
 const tables={course_store:[course],enrollments:[{student_id:student,course_id:'sample',expires_at:null}],
   lesson_progress:[{student_id:student,course_id:'sample',lesson:0,completed:true}],lms_attempts:[],lms_certificates:[]}
 t.mock.method(globalThis,'fetch',async(input,init)=>{
   const url=new URL(input),path=url.pathname,headers=new Headers(init.headers)
   const uid=headers.get('authorization')?.slice(7)
   const user={id:uid,email_confirmed_at:'2026-01-01',email:'learner@example.invalid',user_metadata:{full_name:'Sample Learner'}}
   if(path==='/auth/v1/user'||path==='/auth/v1/admin/users/'+student)return Response.json(user)
   if(path.endsWith('/rpc/lms_account'))return Response.json({admin:uid===teacher})
   const table=tables[path.split('/').pop()]
   if(!table)throw Error('Unexpected request')
   const rows=table.filter(r=>[...url.searchParams].every(([key,v])=>{
     if(v.startsWith('eq.'))return String(r[key])===v.slice(3)
     if(v.startsWith('in.'))return v.slice(4,-1).split(',').includes(r[key])
     return true
   }))
   if(init.method==='POST'){
     table.unshift({...JSON.parse(init.body),id:randomUUID()})
     return new Response(null,{status:201})
   }
   if(init.method==='PATCH')rows.forEach(r=>Object.assign(r,JSON.parse(init.body)))
   return Response.json(rows)
 })
 async function call(uid,action,body={},status=200){
   const res=await POST(new Request('https://example.invalid',{method:'POST',headers:{Authorization:'Bearer '+uid},body:JSON.stringify({action,course:'sample',...body})}))
   const result=await res.json()
   assert.equal(res.status,status,JSON.stringify(result))
   return result
 }
 await call(student,'inbox',{},403)
 await call(guest,'submit',{lesson:1,response:[1]},403)
 assert.equal((await call(student,'submit',{lesson:1,response:[0]})).state,'retry')
 assert.equal((await call(student,'submit',{lesson:1,response:[1]})).state,'passed')
 await call(student,'submit',{lesson:2,response:'First draft'})
 const [{id}]=(await call(teacher,'inbox')).items
 await call(student,'review',{id,state:'approved',feedback:''},403)
 await call(teacher,'review',{id,state:'revise',feedback:'Cite a source.'})
 const first=await call(student,'status')
 assert.equal(first.results[0].feedback,'Cite a source.')
 assert.equal(first.certificates.length,0)
 await call(student,'submit',{lesson:2,response:'With sources'})
 const [second]=(await call(teacher,'inbox')).items
 await call(teacher,'review',{id:second.id,state:'approved',feedback:'Complete'})
 assert.equal(tables.lms_certificates.length,1)
 assert.equal((await call(student,'status')).certificates[0].recipient,'Sample Learner')
 assert.equal((await call(guest,'status')).certificates.length,0)
 assert.equal(tables.lms_certificates.length,1)
})
