import {useEffect,useState} from 'react'
import {assessment,type Attempt} from '../assessment'
import type {Lesson,Question} from '../catalog'

export const question=():Question=>({prompt:'',answer:0,options:['','']})
export function AssessmentEditor({lesson,edit}:{lesson:Lesson,edit:(fields:Partial<Lesson>)=>void}){
 if(lesson.kind==='assignment')return <>
   <label>Assignment instructions<textarea rows={6} value={lesson.body} placeholder="Describe the task, deliverables and review criteria." onChange={e=>edit({body:e.target.value})}/></label>
   <small>Students submit text or a project link. Approval is required for completion.</small>
 </>
 if(lesson.kind!=='quiz')return null
 const questions=lesson.questions
 function update(i:number,patch:Partial<Question>){
   edit({questions:questions.map((q,j)=>i===j?{...q,...patch}:q)})
 }
 return <>
   <label>Pass mark (%)<input type="number" min={1} max={100} value={lesson.passMark} onChange={e=>edit({passMark:Number(e.target.value)})}/></label>
   <small>Choose one correct answer per question. Students can retry until they pass.</small>
   {questions.map((q,i)=><div className="question-block" key={i}>
    <div className="heading"><strong>Question {i+1}</strong>
     {questions.length>1&&<button className="remove" onClick={()=>edit({questions:questions.filter((_,j)=>j!==i)})}>Remove question</button>}
    </div>
    <label>Question text<textarea rows={2} maxLength={1000} value={q.prompt} onChange={e=>update(i,{prompt:e.target.value})}/></label>
    {q.options.map((choice,n)=><div key={n} className="choice-row">
     <input type="radio" name={'correct-'+i} aria-label={'Correct answer '+(n+1)} checked={q.answer===n} onChange={()=>update(i,{answer:n})}/>
     <input aria-label={'Choice '+(n+1)} placeholder={'Choice '+(n+1)} maxLength={400} value={choice} onChange={e=>update(i,{options:q.options.map((v,j)=>j===n?e.target.value:v)})}/>
     {q.options.length>2&&<button aria-label={'Remove choice '+(n+1)} onClick={()=>update(i,{options:q.options.filter((_,j)=>j!==n),answer:q.answer===n?0:q.answer>n?q.answer-1:q.answer})}>×</button>}
    </div>)}
    {q.options.length<6&&<button onClick={()=>update(i,{options:[...q.options,'']})}>＋ Add choice</button>}
   </div>)}
   {questions.length<50&&<button className="outline" onClick={()=>edit({questions:[...questions,question()]})}>＋ Add question</button>}
 </>
}

type Submission=Attempt&{student_id:string,course:string,title:string,prompt:string}
export function Reviews(){
 const [items,setItems]=useState<Submission[]>([])
 const [message,setMessage]=useState('Loading submissions…')
 const [busy,setBusy]=useState(false)
 async function load(){
   try{
     setBusy(true)
     const data=await assessment('inbox')
     setItems(data.items)
     setMessage(data.items.length?'':'No assignments awaiting review.')
   }catch(e){setMessage((e as Error).message)}finally{setBusy(false)}
 }
 useEffect(()=>{load()},[])
 async function decide(id:string,state:string,feedback:string){
   if(state==='revise'&&!feedback.trim()){setMessage('Explain the changes needed before returning work.');return}
   setBusy(true)
   try{
     await assessment('review',{id,state,feedback})
     setItems(list=>list.filter(a=>a.id!==id))
     setMessage(state==='approved'?'Assignment approved.':'Returned with feedback.')
   }catch(e){setMessage((e as Error).message)}finally{setBusy(false)}
 }
 return <section className="sheet reviews">
   <div className="heading"><h2>Assignment reviews · {items.length}</h2><button disabled={busy} onClick={load}>Refresh</button></div>
   <p role="status">{message}</p>
   {items.map(a=><details key={a.id}><summary>{a.course} · {a.title} · Student {a.student_id.slice(0,8)}</summary>
     <small>{new Date(a.submitted_at).toLocaleString()}</small>
     <p>{a.prompt}</p><strong>Student submission</strong><p className="submission">{String(a.response)}</p>
     <form onSubmit={e=>{
       e.preventDefault()
       const state=((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value
       if(state)decide(a.id,state,String(new FormData(e.currentTarget).get('feedback')||''))
     }}>
       <label>Feedback<textarea name="feedback" maxLength={4000} rows={4}/></label>
       <div className="tools"><button className="primary" value="approved" disabled={busy}>Approve assignment</button>
        <button value="revise" disabled={busy}>Request changes</button></div>
     </form>
   </details>)}
 </section>
}
