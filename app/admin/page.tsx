'use client'
import {Fragment,useEffect,useState} from 'react'
import {type CourseDoc,type Entry,type Lesson,validate} from '../catalog'
import {client} from '../supabase'
import {request} from './request'
import Media from './Media'
import Inbox from './Inbox'
import Reading from '../learn/Reading'
import {AssessmentEditor,question,Reviews} from './Assessments'
import './studio.css'

function blank():Entry{
 return {id:'',listed:false,revision:0,published:null,draft:{title:'',label:'',project:'',level:'Beginner',
   hours:1,price:'0',base:'#231060',glow:'#7852ff',lessons:[]}}
}
const changedDraft=(item:Entry)=>!!item.published&&JSON.stringify(item.draft)!==JSON.stringify(item.published)
const state=(item:Entry)=>!item.published?'Draft':!item.listed?'Unlisted':changedDraft(item)?'Draft changes':'Published'
export default function Studio(){
 const [items,setItems]=useState<Entry[]|null>(null)
 const [current,setCurrent]=useState<Entry|null>(null)
 const [search,setSearch]=useState('')
 const [error,setError]=useState('')
 useEffect(()=>{
   let active=true
   const {data}=client.auth.onAuthStateChange((event)=>{
     if(event==='SIGNED_OUT'){active=false;setItems(null);setCurrent(null);setError('Sign in with your admin account.')}
   })
   request('list').then(result=>{if(active)setItems(result.items)}).catch(e=>setError(e.message))
   return ()=>{active=false;data.subscription.unsubscribe()}
 },[])
 const matches=items?.filter(e=>e.draft.title.toLowerCase().includes(search.trim().toLowerCase()))
 return <div className="studio">
   <header className="wrap"><a className="logo" href="/">◈ AI Career Wagon</a><div className="tools"><a href="/learn">My learning</a><a href="/learn#enroll">Enroll student ↗</a></div></header>
   <main className="wrap">{!items?<div role="status">{error||'Checking admin access…'} {error&&<a href="/?login=1">Log in →</a>}</div>:
    current?<Editor initial={current} close={()=>setCurrent(null)} saved={row=>{
      setItems(old=>old?.some(e=>e.id===row.id)?old.map(e=>e.id===row.id?row:e):[row,...(old||[])])
    }}/>:
    <>
      <div className="heading"><div><b>ADMIN DASHBOARD</b><h1>Courses</h1></div><div className="tools"><a className="secondary" href="/admin/analytics">View analytics ↗</a><button className="primary" onClick={()=>setCurrent(blank())}>＋ New course</button></div></div>
      <Inbox/>
      <div className="counts">{items.filter(i=>i.listed).length} published · {items.filter(i=>!i.published).length} drafts · {items.filter(i=>i.published&&!i.listed).length} unlisted</div>
      <section className="sheet"><input className="search" placeholder="Search courses" aria-label="Search courses" value={search} onChange={e=>setSearch(e.target.value)}/>
       {matches?.map(row=><button key={row.id} className="course-line" onClick={()=>setCurrent(row)}>
        <span className="tile" style={{background:'linear-gradient(130deg,'+row.draft.base+','+row.draft.glow+')'}}>{row.draft.label.slice(0,2).toUpperCase()}</span>
        <span><strong>{row.draft.title}</strong><small>{changedDraft(row)?'Draft · ':''}{row.draft.lessons.length} lessons · {row.draft.level} · ₹{row.draft.price}</small>
        {changedDraft(row)&&row.listed&&<small>Public version · {row.published?.lessons.length} lessons</small>}</span>
        <span className={'badge '+(changedDraft(row)?'Draft':state(row))}>{state(row)}</span><span>Edit →</span>
       </button>)}
       {!matches?.length&&<p>No courses found.</p>}
      </section>
      <Reviews/>
    </>}
   </main>
 </div>
}

function Editor({initial,close,saved}:{initial:Entry,close:()=>void,saved:(item:Entry)=>void}){
 const [item,setItem]=useState(initial)
 const [index,setIndex]=useState(0)
 const [dirty,setDirty]=useState(false)
 const [busy,setBusy]=useState(false)
 const [uploading,setUploading]=useState(false)
 const [message,setMessage]=useState('')
 const [undo,setUndo]=useState<{lesson:Lesson,index:number}|null>(null)
 const locked=busy||uploading
 const c=item.draft,lessons=c.lessons,l=lessons[index]
 useEffect(()=>{
   function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
   if(dirty||uploading)window.addEventListener('beforeunload',warn)
   return ()=>window.removeEventListener('beforeunload',warn)
 },[dirty,uploading])
 function change(fields:Partial<CourseDoc>){
   setItem(prev=>({...prev,draft:{...prev.draft,...fields}}));setMessage('');setDirty(true)
 }
 function edit(fields:Partial<Lesson>){
   change({lessons:lessons.map((lesson,i)=>i===index?{...lesson,...fields}:lesson)})
 }
 function add(kind:Lesson['kind']){
   const key=crypto.getRandomValues(new Uint32Array(1))[0]>>>1
   change({lessons:[...lessons,{key,module:lessons.at(-1)?.module||'',title:'',kind,heading:'',body:'',practice:'',video:'',...(kind==='quiz'?{passMark:70,questions:[question()]}:{})}]})
   setIndex(lessons.length)
 }
 function move(to:number){
   const next=[...lessons];next.splice(index,1);next.splice(to,0,l)
   change({lessons:next});setIndex(to)
 }
 async function persist(action:string){
   const problem=validate(c,action==='publish')
   if(problem){setMessage(problem);return}
   if(action==='publish'&&!window.confirm('Publish “'+c.title+'” to the public catalog and replace the lessons students see?'))return
   if(action==='unlist'&&!window.confirm('Hide this course from the catalog and stop new enrollments? Current students keep their access.'))return
   setBusy(true);setMessage('Saving…')
   try{
     const {item:row}=await request(action,{id:item.id,revision:item.revision,draft:c})
     setItem(row);saved(row);setDirty(false);setUndo(null)
     setMessage(action==='publish'?'Course published.':action==='unlist'?'Course unlisted.':'Draft saved. Public content is unchanged.')
   }catch(e){setMessage((e as Error).message)}finally{setBusy(false)}
 }
 return <>
  <div className="heading sticky">
   <button disabled={locked} onClick={()=>{if(!dirty||window.confirm('Discard unsaved edits?'))close()}}>← Courses</button>
   <div className="tools">
    <span className="sync" role="status">{message||(uploading?'Keep this page open during upload':dirty?'Unsaved changes':state(item))}</span>
    {item.listed&&<button disabled={locked} onClick={()=>persist('unlist')}>Unlist</button>}
    <button disabled={locked} className="outline" onClick={()=>persist('save')}>Save draft</button>
    <button disabled={locked} className="primary" onClick={()=>persist('publish')}>{item.listed?'Publish changes':'Publish'}</button>
   </div>
  </div>
  <fieldset disabled={locked} className="sheet fields">
   <legend>Course details</legend>
   <label className="wide">Load curriculum JSON into editor
    <input type="file" accept=".json" disabled={dirty} onChange={async e=>{
      const file=e.target.files?.[0];e.target.value=''
      if(!file)return
      setBusy(true)
      try{
       if(file.size>1200000)throw Error('Curriculum file is too large.')
       const data=JSON.parse(await file.text())
       if(!item.id||data.courseId!==item.id||!Array.isArray(data.lessons)||!data.lessons.length)throw Error('Choose a file for this course.')
       const next={...c,price:data.price,hours:data.hours,project:data.project,
         lessons:data.lessons.map((lesson:Lesson)=>{
           const old=lessons.find(prev=>prev.key===lesson.key)
           if(old&&old.kind!==lesson.kind)throw Error('Existing lesson types cannot change on import.')
           return {...lesson,video:lesson.kind==='video'?old?.video||'':''}
         })}
       if(lessons.some(prev=>!next.lessons.some((n:Lesson)=>n.key===prev.key)))throw Error('Import would remove existing lessons.')
       const error=validate(next,false)
       if(error)throw Error(error)
       change(next);setIndex(0);setUndo(null);setMessage('Loaded for review. Attach any missing videos before publishing.')
      }catch(err){setMessage((err as Error).message)}finally{setBusy(false)}
    }}/>
    <small>Save current edits first. Review the replacement lessons, project, duration and price before saving a draft. Existing video links stay attached by lesson ID.</small>
   </label>
   <label className="wide">Course title<input maxLength={140} value={c.title} onChange={e=>change({title:e.target.value})} placeholder="What will your students learn?"/></label>
   <label>Short cover label<textarea rows={2} maxLength={32} value={c.label} onChange={e=>change({label:e.target.value})}/></label>
   <label>Level<select value={c.level} onChange={e=>change({level:e.target.value})}>{['Beginner','Intermediate','Advanced'].map(v=><option key={v}>{v}</option>)}</select></label>
   <label>Duration in hours<input type="number" min={0} step="0.25" value={c.hours} onChange={e=>change({hours:Number(e.target.value)})}/></label>
   <label>Price in ₹<input inputMode="numeric" value={c.price} onChange={e=>change({price:e.target.value})}/></label>
   <label className="wide">Project description<textarea rows={3} maxLength={2000} value={c.project} onChange={e=>change({project:e.target.value})}/></label>
   <div className="tools"><label>Cover color<input type="color" value={c.base} onChange={e=>change({base:e.target.value})}/></label><label>Accent<input type="color" value={c.glow} onChange={e=>change({glow:e.target.value})}/></label></div>
  </fieldset>
  <div className="builder">
   <section className="sheet"><h2>Lessons · {lessons.length}</h2>
    {lessons.map((lesson,i)=><Fragment key={lesson.key}>
     {lesson.module&&lesson.module!==lessons[i-1]?.module&&<h3 className="module-label">{lesson.module}</h3>}
     <button disabled={locked} className="lesson-row" aria-current={i===index} onClick={()=>setIndex(i)}>
     <span>{i+1}</span><span>{lesson.title||'Untitled lesson'}<small>{lesson.kind}{lesson.kind==='video'&&!lesson.video?' · Attach video':''}</small></span></button></Fragment>)}
    <div className="tools add"><button disabled={locked} onClick={()=>add('reading')}>＋ Reading</button><button disabled={locked} onClick={()=>add('video')}>＋ Video</button>
     <button disabled={locked} onClick={()=>add('quiz')}>＋ Quiz</button>
     <button disabled={locked} onClick={()=>add('assignment')}>＋ Assignment</button></div>
    {undo&&<button disabled={locked} onClick={()=>{const restored=[...lessons];restored.splice(undo.index,0,undo.lesson);change({lessons:restored});setIndex(Math.min(undo.index,lessons.length));setUndo(null)}}>Undo removal</button>}
   </section>
   <section className="sheet">{!l?<><h2>Start your curriculum</h2><p>Add a reading or video lesson to begin.</p></>:<>
    <div className="heading"><h2>Lesson {index+1}</h2><div className="tools">
      <button disabled={locked||!index} onClick={()=>move(index-1)}>↑ Move up</button>
      <button disabled={locked||index===lessons.length-1} onClick={()=>move(index+1)}>↓ Move down</button>
      <button className="remove" disabled={locked} onClick={()=>{
        setUndo({lesson:l,index});change({lessons:lessons.filter(v=>v.key!==l.key)});setIndex(Math.max(0,index-1))
      }}>Remove</button></div></div>
    <fieldset disabled={locked} className="lesson-fields">
     <label>Module name<input maxLength={90} value={l.module||''} onChange={e=>edit({module:e.target.value})}/></label>
     <label>Lesson title<input maxLength={160} value={l.title} onChange={e=>edit({title:e.target.value})}/></label>
     <AssessmentEditor lesson={l} edit={edit}/>
     {l.kind==='reading'&&<>
      <label>Heading<input value={l.heading} maxLength={220} onChange={e=>edit({heading:e.target.value})}/></label>
      <label>Lesson text<textarea rows={9} value={l.body} onChange={e=>edit({body:e.target.value})}/></label>
      <label>Practice exercise<textarea rows={3} value={l.practice} onChange={e=>edit({practice:e.target.value})}/></label>
      <details key={l.key}><summary>Preview reading</summary><Reading body={l.body}/></details>
     </>}
    </fieldset>
    {l.kind==='video'&&<fieldset className="lesson-fields" disabled={busy}><Media key={l.key} title={l.title} value={l.video} change={video=>edit({video})} lock={setUploading}/></fieldset>}
   </>}</section>
  </div>
 </>
}
