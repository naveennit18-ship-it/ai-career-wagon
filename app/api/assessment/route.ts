import {entries,identity,reply,store} from '../store'
import {completed,grade,version} from './rules'
import {guid,type Entry} from '../../catalog'

const fail=(message:string,status=400)=>reply(status,{message})
const fields='id,course_id,lesson,version,state,kind,score,feedback,submitted_at,reviewed_at'
const certFields='id,title,recipient,issued_at,course_id'
async function active(student:string,course:string){
 const {data,error}=await store().from('enrollments').select('expires_at')
   .eq('student_id',student).eq('course_id',course).maybeSingle()
 if(error)throw error
 return !!data&&(!data.expires_at||Date.parse(data.expires_at)>Date.now())
}

// Never use the client-writable progress flag as evidence for a graded lesson.
async function issue(student:string,entry:Entry){
 const db=store(),course=entry.published
 if(!course||!await active(student,entry.id))return
 const [lessons,results]=await Promise.all([
   db.from('lesson_progress').select('lesson').eq('student_id',student).eq('course_id',entry.id).eq('completed',true),
   db.from('lms_attempts').select('course_id,lesson,version,state').eq('student_id',student).eq('course_id',entry.id).in('state',['approved','passed'])
 ])
 if(lessons.error||results.error)throw Error()
 if(!completed(course.lessons,lessons.data.map(r=>r.lesson),results.data))return
 const {data:{user},error}=await db.auth.admin.getUserById(student)
 if(error||!user?.email_confirmed_at)throw Error()
 const name=user.user_metadata?.full_name
 const recipient=typeof name==='string'&&name.trim()?name.trim().slice(0,100):user.email
 const result=await db.from('lms_certificates').insert({student_id:student,course_id:entry.id,title:course.title,recipient})
 if(result.error&&result.error.code!=='23505')throw result.error
}

export async function POST(req:Request){
 try{
   const user=await identity(req)
   if(!user)return fail('Sign in again.',401)
   const body=await req.json().catch(()=>null)
   if(!body)return fail('Invalid request.')
   const {action}=body,db=store()
   if(action==='inbox'||action==='review'){
     if(!user.admin)return fail('Admin access required.',403)
     if(action==='inbox'){
       const {data,error}=await db.from('lms_attempts').select(`${fields},response,student_id` as const)
         .eq('kind','assignment').eq('state','pending').order('submitted_at').limit(100)
       if(error)throw error
       const all=await entries()
       return reply(200,{items:data.flatMap(a=>{
         const course=all.find(e=>e.id===a.course_id)?.published
         const lesson=course?.lessons.find(l=>l.key===a.lesson&&l.kind==='assignment')
         if(!lesson||a.version!==version(lesson))return []
         return [{...a,course:course.title,title:lesson.title,prompt:lesson.body}]
       })})
     }
     if(!guid.test(body.id)||!['approved','revise'].includes(body.state)||typeof body.feedback!=='string'||
        body.feedback.length>4000||body.state==='revise'&&!body.feedback.trim())return fail('Enter feedback for the student.')
     const {data:a,error}=await db.from('lms_attempts').select('*').eq('id',body.id).eq('kind','assignment').eq('state','pending').maybeSingle()
     if(error)throw error
     if(!a)return fail('This submission was already reviewed.',409)
     if(a.student_id===user.id)return fail('Another administrator must review your own work.',403)
     const [entry]=await entries(a.course_id)
     const lesson=entry?.published?.lessons.find(l=>l.key===a.lesson&&l.kind==='assignment')
     if(!lesson||a.version!==version(lesson))return fail('Assignment changed. Refresh the queue.',409)
     const update=await db.from('lms_attempts').update({state:body.state,feedback:body.feedback.trim(),
       reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq('id',a.id).eq('state','pending').select('id')
     if(update.error)throw update.error
     if(!update.data.length)return fail('Already reviewed.',409)
     if(body.state==='approved')await issue(a.student_id,entry)
     return reply(200,{ok:true})
   }
   if(action==='status'){
     const [all,certs,enrolled]=await Promise.all([entries(),db.from('lms_certificates').select(certFields).eq('student_id',user.id),
       db.from('enrollments').select('course_id,expires_at').eq('student_id',user.id)])
     if(certs.error||enrolled.error)throw Error()
     const available=all.filter(e=>e.published&&enrolled.data.some(r=>r.course_id===e.id&&(!r.expires_at||Date.parse(r.expires_at)>Date.now())))
     const missing=available.filter(e=>!certs.data.some(c=>c.course_id===e.id))
     for(const e of missing)await issue(user.id,e)
     const [attempts,awards]=await Promise.all([
       db.from('lms_attempts').select(`${fields},response` as const).eq('student_id',user.id).order('submitted_at',{ascending:false}),
       db.from('lms_certificates').select(certFields).eq('student_id',user.id).order('issued_at',{ascending:false})
     ])
     if(attempts.error||awards.error)throw Error()
     const seen=new Set<string>()
     const latest=attempts.data.filter(a=>{
       const l=available.find(e=>e.id===a.course_id)?.published.lessons.find(l=>l.key===a.lesson)
       const key=a.course_id+':'+a.lesson
       if(!l||seen.has(key)||a.version!==version(l))return false
       seen.add(key);return true
     })
     return reply(200,{results:latest.map(({version:_,...record})=>record),certificates:awards.data})
   }
   if(action!=='submit'||typeof body.course!=='string'||!body.course||!Number.isInteger(body.lesson))return fail('Invalid lesson.')
   const [entry]=await entries(body.course)
   const l=entry?.published?.lessons.find(l=>l.key===body.lesson)
   if(!l||!['assignment','quiz'].includes(l.kind))return fail('Assessment unavailable.',404)
   const enrolled=await active(user.id,entry.id)
   if(!enrolled&&!(user.admin&&l.kind==='quiz'))return fail('Active enrollment required.',403)
   const answer=body.response
   const result=l.kind==='quiz'?grade(l,answer):typeof answer==='string'&&answer.trim()&&answer.length<=12000?{state:'pending',score:null}:null
   if(!result)return fail('Complete all questions or enter your assignment.')
   if(!enrolled)return reply(200,{...result,preview:true})
   const insert=await db.from('lms_attempts').insert({student_id:user.id,course_id:entry.id,lesson:l.key,
     kind:l.kind,version:version(l),response:answer,...result})
   if(insert.error?.code==='23505')return fail('This work is already submitted. Refresh to see its status.',409)
   if(insert.error)throw insert.error
   if(result.state==='passed')await issue(user.id,entry)
   return reply(200,result)
 }catch{return fail('Could not confirm the result. Refresh before retrying.',503)}
}
