import {entries,reply,store} from '../store'
import {istDay,summarize,csv,type Signup,type Sale,type Enrollment,type Detail} from '../../admin/analytics/report'

type Filters={days:number,mode:string,course?:string,page?:number,access?:string}
export async function analytics({days,mode,course='',page=0,access='all'}:Filters){
 if(![0,7,30,90].includes(days)||!['summary','list','csv'].includes(mode)||
  !Number.isSafeInteger(page)||page<0||page>100000||typeof course!=='string'||course.length>64||
  !['all','active','expired','paid','certified'].includes(access))return reply(400,{message:'Invalid report filters.'})
 const db=store(),asOf=Date.now(),from=days?istDay(asOf-(days-1)*86400000):'1970-01-01'
 function query(name:string,fields:string){
  let q=db.from(name).select(fields).gte('day',from).lte('day',istDay(asOf))
  if(name==='report_enrollments'){
   if(mode!=='summary'){
    if(course)q=q.eq('course_id',course)
    if(access==='active'||access==='expired')q=q.eq('active',access==='active')
    if(access==='paid'||access==='certified')q=q.eq(access,true)
   }
   return q.order('enrolled_at',{ascending:false}).order('student_id').order('course_id')
  }
  q=q.order('day')
  return name==='report_sales'?q.order('course_id'):q
 }
 async function read<T>(name:string,fields:string){
  const rows:T[]=[]
  for(;;){
   const {data,error}=await query(name,fields).range(rows.length,rows.length+499)
   if(error)throw error
   rows.push(...data as unknown as T[])
   if(data.length<500)return rows
  }
 }
 const fields='day,course_id,started,certified,active,paid'
 const details=fields+',email,enrolled_at'
 if(mode==='list'){
  const {data,error}=await query('report_enrollments',details).range(page*15,page*15+15)
  if(error)throw error
  return reply(200,{rows:data.slice(0,15),more:data.length>15})
 }
 const catalog=(await entries()).flatMap(e=>e.published?[{id:e.id,title:e.published.title}]:[])
 if(mode==='csv')return reply(200,{file:csv(await read<Detail>('report_enrollments',details),catalog)})
 const [accounts,sales,rows]=await Promise.all([
  read<Signup>('report_signups','day,students,verified'),
  read<Sale>('report_sales','day,course_id,sales,paise'),
  read<Enrollment>('report_enrollments',fields)
 ])
 return reply(200,{...summarize(catalog,accounts,sales,rows),asOf,from:days?from:''})
}
