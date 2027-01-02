'use client'
import {useEffect,useRef,useState,type CSSProperties,type FormEvent} from 'react'
import {client} from '../supabase'
import type {View as Course} from '../catalog'
import {summary,clock,type Progress} from './learning'
import Video from './Video'
import Reading from './Reading'
import {Fragment} from 'react'
import Assessment from './Assessment'
import {Certificates} from './Certificates'
import {assessment,type Attempt,type Certificate} from '../assessment'
import './style.css'

type Selection={course:Course,index:number}
export default function Learning(){
 const [id,setId]=useState<string|null>(null)
 useEffect(()=>{
   const {data}=client.auth.onAuthStateChange((_,session)=>setId(session?.user.id||''))
   return ()=>data.subscription.unsubscribe()
 },[])
 return <div className="learning">
  <header className="wrap"><a href="/" className="logo"><span>◈</span> AI Career Wagon</a><a href="/#courses">Browse courses ↗</a></header>
  <main className="wrap">{id===null?'Loading…':!id?<section className="panel"><h1>My learning</h1><p>Sign in to see your courses and saved lessons.</p><a className="primary" href="/?login=1">Log in</a></section>:<Dashboard key={id} id={id}/>}</main>
 </div>
}

function Dashboard({id}:{id:string}){
 const [attempts,setAttempts]=useState<Attempt[]>([])
 const [awards,setAwards]=useState<Certificate[]>([])
 const [assessmentError,setAssessmentError]=useState('')
 const sequence=useRef(0)
 async function refresh(){
   const ticket=++sequence.current
   try{
     const result=await assessment('status')
     if(ticket!==sequence.current)return
     setAttempts(result.results);setAwards(result.certificates);setAssessmentError('')
   }catch{
     if(ticket===sequence.current)setAssessmentError('Assessment status unavailable.')
   }
 }
 useEffect(()=>{refresh()},[id])
 const [catalog,setCatalog]=useState<Course[]>([])
 const [admin,setAdmin]=useState(false)
 const [access,setAccess]=useState<string[]>([])
 const [rows,setRows]=useState<Progress[]>([])
 const [status,setStatus]=useState('Loading your courses…')
 const [selected,setSelected]=useState<Selection|null>(null)
 const [sync,setSync]=useState('')
 const [pending,setPending]=useState(false)
 const [notice,setNotice]=useState('')
 const queue=useRef(Promise.resolve())
 const latest=useRef<Progress[]>([])
 const dirty=useRef(new Map<string,Progress>())
 const requested=useRef(false)
 useEffect(()=>{
   let active=true
   async function load(){
     const session=await client.auth.getSession()
     const [response,account,enrollments,progress]=await Promise.all([
       fetch('/api/catalog',{headers:{Authorization:'Bearer '+session.data.session?.access_token}}),
       client.rpc('lms_account'),client.from('enrollments').select('course_id,expires_at').eq('student_id',id),
       client.from('lesson_progress').select('*').eq('student_id',id)])
     if(!active)return
     if(account.error||enrollments.error||progress.error){
       setStatus('Unable to load your courses. Please refresh or sign in again.');return
     }
     if(!response.ok)throw Error()
     const catalog:Course[]=(await response.json()).catalog
     if(!active)return
     setCatalog(catalog)
     const allowed=enrollments.data.filter(e=>!e.expires_at||Date.parse(e.expires_at)>Date.now()).map(e=>e.course_id)
     const preview=account.data?.admin===true
     setAccess(allowed)
     setAdmin(preview)
     setRows(progress.data)
     latest.current=progress.data
     setStatus('')
     const params=new URLSearchParams(location.search)
     const course=catalog.find(c=>c.id===params.get('course'))
     if(course&&(preview||allowed.includes(course.id))){
       const index=course.keys.indexOf(Number(params.get('lesson')))
       setSelected({course,index:Number.isInteger(index)&&course.topics[index]?index:0})
     }else if(course)setNotice('This course requires an active enrollment.')
   }
   load().catch(()=>{if(active)setStatus('Unable to load your courses. Please refresh.')})
   return ()=>{active=false}
 },[id])

 const queued=useRef(0)
 function write(row:Progress,checkAward=row.completed){
   const key=row.course_id+':'+row.lesson
   dirty.current.set(key,row)
   queued.current++
   setSync('Saving…')
   queue.current=queue.current.then(async()=>{
     const {error}=await client.from('lesson_progress').upsert({...row,student_id:id})
     if(error)throw error
     if(checkAward)void refresh()
     if(dirty.current.get(key)===row)dirty.current.delete(key)
   }).catch(()=>{/* Keep failed changes in the retry map. */}).finally(()=>{
     if(--queued.current===0)setSync(dirty.current.size?'Unsaved changes':'Progress saved')
   })
 }
 function save(c:Course,i:number,seconds?:number,completed?:boolean){
   const prev=latest.current.find(r=>r.course_id===c.id&&r.lesson===c.keys[i])
   const newest=latest.current.reduce((max,r)=>Math.max(max,Date.parse(r.updated_at)),0)
   const row={course_id:c.id,lesson:c.keys[i],updated_at:new Date(Math.max(Date.now(),newest+1)).toISOString(),
     position_seconds:seconds??prev?.position_seconds??0,completed:completed??prev?.completed??false}
   latest.current=[...latest.current.filter(r=>r!==prev),row]
   setRows(latest.current)
   write(row,completed===true)
 }
 // The outgoing video flushes its last position during effect cleanup.
 // Record the incoming reading afterwards so Continue opens the right lesson.
 useEffect(()=>{
   if(!requested.current||!selected)return
   requested.current=false
   const {course,index}=selected
   if(!course.videoLessons?.includes(index))save(course,index)
 },[selected])
 function open(course:Course,index:number){
   requested.current=true
   setSelected({course,index})
   history.replaceState(null,'','/learn?course='+course.id+'&lesson='+course.keys[index])
   window.scrollTo(0,0)
 }
 async function enroll(event:FormEvent<HTMLFormElement>){
   event.preventDefault()
   const form=event.currentTarget
   const values=new FormData(form)
   setPending(true);setNotice('')
   try{
     const {data,error}=await client.rpc('enroll_student',{student_email:values.get('email'),course:values.get('course')})
     setNotice(error?'Enrollment failed. Check admin access and try again.':data)
     if(!error&&data==='Enrollment confirmed.')form.reset()
   }catch{setNotice('Could not confirm enrollment. Please try again.')}
   finally{setPending(false)}
 }
 if(status)return <p role="status">{status}</p>
 const visible=catalog.filter(c=>admin||access.includes(c.id))
 const list=visible.map(course=>{
   const records=course.keys.flatMap((key,i)=>{
     const base=rows.find(r=>r.course_id===course.id&&r.lesson===key)
     const result=attempts.find(a=>a.course_id===course.id&&a.lesson===key)
     if(!base&&!result)return []
     const graded=['quiz','assignment'].includes(course.kinds[i])
     return [{course_id:course.id,lesson:i,position_seconds:base?.position_seconds||0,
       completed:graded?result?.state==='approved'||result?.state==='passed':!!base?.completed,
       updated_at:result?.submitted_at||base.updated_at}]
   })
   return {course,...summary(records,course.topics.length),records}
 }).sort((a,b)=>(b.recent?.updated_at||'').localeCompare(a.recent?.updated_at||''))
 const retryStatus=assessmentError&&<p role="alert">{assessmentError} <button onClick={refresh}>Retry</button></p>
 const syncLabel=<span className="save" role="status">{sync} {sync==='Unsaved changes'&&<button onClick={()=>dirty.current.forEach(row=>write(row))}>Retry</button>}</span>
 if(selected){
   const {course:c,index:i}=selected
   const progress=list.find(item=>item.course.id===c.id)!
   const record=progress.records.find(r=>r.lesson===i)
   const note=c.readings[i]
   const video=c.videoLessons?.includes(i)
   const graded=['quiz','assignment'].includes(c.kinds[i])
   const attempt=attempts.find(a=>a.course_id===c.id&&a.lesson===c.keys[i])
   return <>
    <div className="learning-bar"><button onClick={()=>{setSelected(null);history.replaceState(null,'','/learn')}}>← My learning</button>{syncLabel}</div>
    <div className="workspace">
     <article className="panel lesson-body">
      <div className="eyebrow">{!access.includes(c.id)?'Admin preview · ':''}Lesson {i+1} of {c.topics.length}</div>
      {c.modules[i]&&<div className="module-label">{c.modules[i]}</div>}
      <h1>{c.topics[i]}</h1>
      {retryStatus}
      {graded?<Assessment key={c.id+':'+c.keys[i]+':'+(attempt?.id||'')} course={c} index={i} attempt={attempt} refresh={refresh} preview={!access.includes(c.id)}/>:video?<Video key={c.id+i} course={c.id} lesson={c.keys[i]} title={c.topics[i]} start={record?.position_seconds||0}
        save={(seconds,ended)=>save(c,i,seconds,ended||undefined)}/>:
        <>{note[0]&&<h3>{note[0]}</h3>}<Reading key={c.id+':'+c.keys[i]} body={note[1]}/>{note[2]&&<div className="practice"><b>Try it yourself</b><p>{note[2]}</p></div>}</>}
      {awards.some(a=>a.course_id===c.id)&&<p className="practice">Certificate earned · <a href="/learn#certificates">View my certificates →</a></p>}
      <div className="lesson-controls">
       <button disabled={i===0} onClick={()=>open(c,i-1)}>← Previous</button>
       {!graded&&<button className="primary" onClick={()=>save(c,i,undefined,!record?.completed)}>{record?.completed?'✓ Completed · Undo':'Mark complete'}</button>}
       {i+1<c.topics.length?<button onClick={()=>open(c,i+1)}>Next →</button>:<button onClick={()=>{setSelected(null);history.replaceState(null,'','/learn')}}>Overview →</button>}
      </div>
     </article>
     <aside className="panel syllabus"><h2>{c.title}</h2>
      <Meter done={progress.finished} total={c.topics.length}/>
      {c.topics.map((topic,n)=><Fragment key={c.keys[n]}>
       {c.modules[n]&&c.modules[n]!==c.modules[n-1]&&<h3 className="module-label">{c.modules[n]}</h3>}
       <button aria-current={i===n?'step':undefined} onClick={()=>open(c,n)}>
       <span>{progress.records.some(r=>r.lesson===n&&r.completed)?'✓':n+1}</span>
       <span>{topic}<small>{c.kinds[n].charAt(0).toUpperCase()+c.kinds[n].slice(1)}</small></span></button></Fragment>)}
     </aside>
    </div>
   </>
 }
 return <>
   <p><a className="learning-link" href="/purchases">Purchases & invoices →</a> · <a href="/contact">Help</a> {admin&&<a className="learning-link" href="/admin"> · Manage courses →</a>}</p>
   <div className="learning-bar"><div><div className="eyebrow">Student dashboard</div><h1>My learning</h1></div>{syncLabel}</div>
   <div className="stats"><span><strong>{admin?visible.length:access.length}</strong> {admin?'Available':'Enrolled'}</span><span><strong>{list.filter(x=>x.recent&&x.percent<100).length}</strong> In progress</span><span><strong>{list.filter(x=>x.percent===100).length}</strong> Completed</span></div>
   {!list.length&&<section className="panel"><h2>Your courses will appear here</h2><p>Browse available courses or ask the administrator about enrollment.</p><a href="/#courses">Explore courses →</a></section>}
   <div className="learning-grid">{list.map(({course:c,next,finished,percent,recent,records})=>{
     const seconds=records.find(r=>r.lesson===next)?.position_seconds||0
     return <section key={c.id} className="panel course-panel">
       <div className="cover" style={{'--base':c.base,'--glow':c.glow} as CSSProperties}><strong>{c.label}</strong><img alt="" src={'/topic'+catalog.indexOf(c)%3+'.svg'}/></div>
       <div className="course-inner"><div className="eyebrow">{access.includes(c.id)?'Enrolled':'Admin preview'} · {c.level}</div>
       <h2>{c.title}</h2><Meter done={finished} total={c.topics.length}/>
       <p>{percent===100?'All lessons complete':c.topics[next]+(seconds?' · '+clock(seconds):'')}</p>
       <button className="primary" onClick={()=>open(c,next)}>{percent===100?'Review course':recent?'Continue learning':'Start course'} →</button></div>
     </section>
   })}</div>
   {retryStatus}
   <div id="certificates"><Certificates awards={awards} admin={admin}/></div>
   {admin&&<section id="enroll" className="panel enroll"><h2>Enroll a student</h2><p>Grant ongoing access to a verified account. No payment is collected.</p>
    <form onSubmit={enroll}><label>Student email<input type="email" name="email" placeholder="student@example.com" required/></label>
    <label>Course<select name="course">{catalog.filter(c=>c.listed).map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
    <button className="primary" disabled={pending}>{pending?'Enrolling…':'Enroll student'}</button></form></section>}
   <p role="status">{notice}</p>
 </>
}

function Meter({done,total}:{done:number,total:number}){
 const value=Math.round(done*100/total)
 return <div className="meter"><div>{done} of {total} lessons <b>{value}%</b></div><progress aria-label="Course progress" value={done} max={total}/></div>
}
