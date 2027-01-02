export type Signup={day:string,students:number,verified:number}
export type Sale={day:string,course_id:string,sales:number,paise:number}
export type Enrollment={day:string,course_id:string,active:boolean,started:boolean,certified:boolean,paid:boolean}
export type Detail=Enrollment & {email:string,enrolled_at:string}
export type Course={id:string,title:string}
export function istDay(time:number){
 return new Date(time+19800000).toISOString().slice(0,10)
}
export function summarize(catalog:Course[],accounts:Signup[],sales:Sale[],rows:Enrollment[]){
 const courses=new Map<string,Course & {enrolled:number,started:number,certified:number,active:number,sales:number,paise:number}>()
 function course(id:string,title=id){
  if(!courses.has(id))courses.set(id,{id,title,enrolled:0,started:0,certified:0,active:0,sales:0,paise:0})
  return courses.get(id)!
 }
 for(const c of catalog)course(c.id,c.title)
 const days=new Map<string,{day:string,students:number,enrolled:number,paise:number}>()
 function daily(day:string){
  if(!days.has(day))days.set(day,{day,students:0,enrolled:0,paise:0})
  return days.get(day)!
 }
 const totals={students:0,verified:0,active:0,enrolled:rows.length,certified:0,paise:0,sales:0}
 for(const a of accounts){
  totals.students+=a.students; totals.verified+=a.verified
  daily(a.day).students+=a.students
 }
 for(const r of rows){
  const c=course(r.course_id)
  c.enrolled++; daily(r.day).enrolled++
  if(r.active){c.active++;totals.active++}
  if(r.started||r.certified)c.started++
  if(r.certified){c.certified++;totals.certified++}
 }
 for(const s of sales){
  const c=course(s.course_id)
  c.sales+=s.sales; c.paise+=s.paise
  totals.sales+=s.sales; totals.paise+=s.paise
  daily(s.day).paise+=s.paise
 }
 return {totals,courses:[...courses.values()].sort((a,b)=>b.enrolled-a.enrolled||b.paise-a.paise),
  daily:[...days.values()].sort((a,b)=>a.day.localeCompare(b.day))}
}
export type Report=ReturnType<typeof summarize>&{asOf:number,from:string}
export const stage=(r:Enrollment)=>r.certified?'Certified':r.started?'Started':'No activity'
export function csvCell(value:string){
 const text=/^\s*[=+@-]|^[\t\r\n]/.test(value)?"'"+value:value
 return '"'+text.replaceAll('"','""')+'"'
}
export function csv(rows:Detail[],courses:Course[]){
 const titles=new Map(courses.map(c=>[c.id,c.title]))
 return [['Student email','Course','Course ID','Enrollment date (IST)','Access','Learning','Captured payment on file'],
 ...rows.map(r=>[r.email,titles.get(r.course_id)||r.course_id,r.course_id,r.day,r.active?'Active':'Expired',stage(r),r.paid?'Yes':'No'])]
 .map(line=>line.map(csvCell).join(',')).join('\r\n')
}
