import {useState} from 'react'
import {assessment,type Attempt} from '../assessment'
import type {View} from '../catalog'

export default function Assessment({course,index,attempt,refresh,preview}:{
 course:View,index:number,attempt?:Attempt,refresh:()=>Promise<void>,preview:boolean
}){
 const quiz=course.quizzes[index]
 const [answers,setAnswers]=useState<number[]>([])
 const [text,setText]=useState(typeof attempt?.response==='string'?attempt.response:'')
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 const done=attempt?.state==='passed'||attempt?.state==='approved'
 const waiting=attempt?.state==='pending'
 async function submit(){
   setBusy(true);setMessage('')
   try{
     const result=await assessment('submit',{course:course.id,lesson:course.keys[index],response:quiz?answers:text.trim()})
     if(result.preview)setMessage('Preview score · '+result.score+'% · '+(result.state==='passed'?'Passed':'Try again'))
     else await refresh()
   }catch(e){setMessage((e as Error).message)}finally{setBusy(false)}
 }
 return <div className="assessment">
   {attempt&&<div className="practice" role="status"><b>{quiz?
     'Score · '+attempt.score+'% · '+(done?'Passed':'Try again'):waiting?'Submitted for review':done?'Approved':'Changes requested'}</b>
     {attempt.feedback&&<p>{attempt.feedback}</p>}</div>}
   {quiz?<><p>Pass mark · {quiz.passMark}% · Choose one answer per question.</p>
    {quiz.questions.map((q,i)=><fieldset key={i} disabled={busy||done}>
      <legend>{i+1}. {q.prompt}</legend>
      {q.options.map((o,j)=><label key={j}>
        <input type="radio" name={'question-'+i} checked={(done?attempt.response[i]:answers[i])===j}
          onChange={()=>setAnswers(old=>{const next=old.slice();next[i]=j;return next})}/>{o}
      </label>)}
    </fieldset>)}</>:<>
     <p style={{whiteSpace:'pre-wrap'}}>{course.readings[index][1]}</p>
     {preview?<p>Admin preview · Only enrolled students can submit work.</p>:
      <label>Your submission<textarea key={attempt?.id||'new'} value={text} rows={8} maxLength={12000}
        placeholder="Write your answer or include a link to your project." disabled={busy||done||waiting}
        onChange={e=>setText(e.target.value)}/></label>}
    </>}
   {!done&&!waiting&&(!preview||quiz)&&<button className="primary" onClick={submit}
    disabled={busy||(quiz?!quiz.questions.every((_,i)=>Number.isInteger(answers[i])):!text.trim())}>
    {busy?'Submitting…':quiz?'Submit quiz':attempt?'Resubmit assignment':'Submit assignment'}</button>}
   <p role="status">{message}</p>
 </div>
}
