'use client'
import {useEffect,useState} from 'react'
import {client} from './supabase'
import {courses} from './courses'

export default function Lessons({courseId,topics}:{courseId:string,topics:string[]}){
  const [signedIn,setSignedIn]=useState(false)
  const available=courses.find(c=>c.id===courseId)?.videoLessons
  useEffect(()=>{
    const {data}=client.auth.onAuthStateChange((_,session)=>setSignedIn(!!session))
    return ()=>data.subscription.unsubscribe()
  },[])
  return <section className="lessons">
    <ol>{topics.map((topic,i)=><li key={topic}>{available?.includes(i)?
      signedIn?<a className="learning-link" href={'/learn?course='+courseId+'&lesson='+i}>▷ {topic}</a>
        :topic+' · Sign in to watch':topic}</li>)}</ol>
  </section>
}
