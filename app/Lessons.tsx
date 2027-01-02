'use client'
import {useEffect,useRef,useState} from 'react'
import {client} from './supabase'
import {courses} from './courses'

export default function Lessons({courseId,topics}:{courseId:string,topics:string[]}){
  const [user,setUser]=useState('')
  const available=courses.find(c=>c.id===courseId)?.videoLessons
  const [player,setPlayer]=useState<{src:string,title:string}|null>(null)
  const [message,setMessage]=useState('')
  const pending=useRef<AbortController|null>(null)
  const section=useRef<HTMLElement>(null)
  useEffect(()=>{
    const dialog=section.current?.closest('dialog')
    function stop(){
      pending.current?.abort()
      setPlayer(null)
      setMessage('')
    }
    dialog?.addEventListener('close',stop)
    let current=''
    const {data}=client.auth.onAuthStateChange((_,session)=>{
      const id=session?.user.id||''
      if(current===id) return
      current=id
      pending.current?.abort()
      setUser(id)
      setPlayer(null)
      setMessage('')
    })
    return ()=>{
      dialog?.removeEventListener('close',stop)
      pending.current?.abort()
      data.subscription.unsubscribe()
    }
  },[])

  async function play(lesson:number){
    pending.current?.abort()
    const request=new AbortController()
    pending.current=request
    setPlayer(null)
    setMessage('Checking access…')
    try{
      const {data:{session}}=await client.auth.getSession()
      if(!session||session.user.id!==user) throw Error()
      const response=await fetch('/api/playback',{method:'POST',signal:request.signal,
        headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({courseId,lesson})})
      const result=await response.json()
      if(request.signal.aborted) return
      if(!response.ok){setMessage(result.message);return}
      setPlayer({src:result.src,title:topics[lesson]})
      setMessage(result.preview?'Admin preview':'')
    }catch{
      if(!request.signal.aborted) setMessage('Unable to load the lesson. Please try again.')
    }
  }
  return <section className="lessons" ref={section}>
    <ol>{topics.map((topic,i)=><li key={topic}>{available?.includes(i)?
      user?<button onClick={()=>play(i)} aria-label={'Play '+topic}>▷ {topic}</button>
        :topic+' · Sign in to watch':topic}</li>)}</ol>
    {message&&<p role="status">{message}</p>}
    {player&&<iframe title={player.title} src={player.src} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/>}
  </section>
}
