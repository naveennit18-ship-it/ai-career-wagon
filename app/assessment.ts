import {client} from './supabase'

export type Attempt={
 id:string,course_id:string,lesson:number,kind:'quiz'|'assignment',state:'pending'|'passed'|'retry'|'approved'|'revise',
 score:number|null,feedback:string,response:string|number[],submitted_at:string
}
export type Certificate={id:string,course_id:string,title:string,recipient:string,issued_at:string}
export async function assessment(action:string,fields:object={}){
 const {data}=await client.auth.getSession()
 if(!data.session)throw Error('Please sign in again.')
 const response=await fetch('/api/assessment',{method:'POST',headers:{
   Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'
 },body:JSON.stringify({action,...fields})})
 const result=await response.json()
 if(!response.ok)throw Error(result.message||'Unable to load assessments.')
 return result
}
