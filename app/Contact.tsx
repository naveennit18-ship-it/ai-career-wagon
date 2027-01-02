'use client'
import {useEffect,useState,type FormEvent} from 'react'
import {courses} from './courses'
export default function Contact(){
 const [pending,setPending]=useState(false),[result,setResult]=useState('')
 const [initial,setInitial]=useState('')
 useEffect(()=>{
  const id=new URLSearchParams(location.search).get('course')
  const course=courses.find(c=>c.id===id)
  if(course)setInitial('I would like to request access to '+course.title+'. Please let me know the next steps.')
 },[])
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  const form=e.currentTarget
  setPending(true);setResult('')
  try{
   const response=await fetch('/api/support',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))})
   const body=await response.json()
   if(!body.message)throw Error()
   setResult(body.message)
   if(response.ok){setInitial('');form.reset()}
  }catch{setResult('Unable to confirm delivery. Please try again.')}
  finally{setPending(false)}
 }
 return <form className="support-form" onSubmit={submit}>
 <label>Reply email<input type="email" required name="email" autoComplete="email" maxLength={254}/></label>
 <label>How can we help?<textarea key={initial} defaultValue={initial} name="message" required minLength={10} maxLength={2000} rows={5}/></label>
 <button className="primary" disabled={pending}>{pending?'Sending…':'Send message →'}</button>
 <p role="status">{result}</p></form>
}
