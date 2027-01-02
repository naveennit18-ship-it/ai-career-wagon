export type Lesson={
  key:number, title:string, kind:'reading'|'video',
  heading:string, body:string, practice:string, video:string
}
export type CourseDoc={
  title:string,label:string,level:string,price:string,hours:number,base:string,glow:string,
  project:string,lessons:Lesson[]
}
export type Entry={id:string,revision:number,listed:boolean,draft:CourseDoc,published:CourseDoc|null}
export type View=Omit<CourseDoc,'lessons'>&{
  id:string,listed:boolean,topics:string[],videoLessons:number[],keys:number[],readings:string[][]
}
export const guid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i

export function validate(c:CourseDoc,publish:boolean){
  const valid=(x:unknown,n:number)=>typeof x==='string'&&x.length<=n
  if(!c||!valid(c.title,140)||!c.title.trim())return 'Enter a course title.'
  if(!valid(c.project,2000)||!valid(c.label,32)||!['Beginner','Intermediate','Advanced'].includes(c.level)
    ||![c.base,c.glow].every(v=>valid(v,7)&&/^#[a-f0-9]{6}$/i.test(v)))return 'Check the course details.'
  if(!valid(c.price,12)||!/^\d{1,7}$/.test(c.price.replaceAll(',',''))||
    !Number.isFinite(c.hours)||c.hours<0||c.hours>10000)return 'Enter a whole rupee price and valid duration.'
  if(!Array.isArray(c.lessons)||c.lessons.length>300)return 'A course supports up to 300 lessons.'
  if(publish&&(!c.lessons.length||!c.project.trim()||!c.label.trim()||!c.hours))
    return 'Add a short label, duration, project description and at least one lesson.'
  const keys=new Set<number>()
  for(const [i,l] of c.lessons.entries()){
    if(!l||!Number.isInteger(l.key)||l.key<0||l.key>2147483647||keys.has(l.key)
       ||!['reading','video'].includes(l.kind)||!valid(l.title,160)||!valid(l.heading,220)
       ||!valid(l.body,50000)||!valid(l.practice,5000)||!valid(l.video,36)
       ||(l.video&&!guid.test(l.video)))return 'Invalid lesson '+(i+1)+'.'
    keys.add(l.key)
    if(publish&&(!l.title.trim()||!(l.kind==='video'?l.video:l.body.trim())))
      return 'Complete the title and content for lesson '+(i+1)+'.'
  }
  return ''
}

export function view(id:string,c:CourseDoc,listed:boolean,canRead:boolean):View{
  const {title,label,level,price,hours,base,glow,project,lessons}=c
  return {id,title,label,level,price,hours,base,glow,project,listed,
    topics:lessons.map(l=>l.title),keys:lessons.map(l=>l.key),
    videoLessons:lessons.flatMap((l,i)=>l.kind==='video'?[i]:[]),
    readings:canRead?lessons.map(l=>[l.heading,l.body,l.practice]):[]}
}
