import {entries,identity,reply} from '../store'
import {view} from '../../catalog'

export async function GET(req:Request){
 try{
   const user=await identity(req)
   if(!user)return reply(401,{message:'Sign in again.'})
   const {data,error}=await user.db.from('enrollments').select('course_id,expires_at').eq('student_id',user.id)
   if(error)throw error
   const allowed=new Set(data.filter(e=>!e.expires_at||Date.parse(e.expires_at)>Date.now()).map(e=>e.course_id))
   return reply(200,{catalog:(await entries()).flatMap(e=>e.published&&(user.admin||allowed.has(e.id))
     ?[view(e.id,e.published,e.listed,true)]:[])})
 }catch{return reply(503,{message:'Unable to load lessons.'})}
}
