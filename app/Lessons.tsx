'use client'
import {useEffect,useState} from 'react'
import {client} from './supabase'
import type {View} from './catalog'

export default function Lessons({course}:{course:View}){
  const [signedIn,setSignedIn]=useState(false)
  const {topics,id:courseId,keys}=course
  useEffect(()=>{
    const {data}=client.auth.onAuthStateChange((_,session)=>setSignedIn(!!session))
    return ()=>data.subscription.unsubscribe()
  },[])
  return <section className="lessons">
    <ol>{topics.map((topic,i)=><li key={keys[i]}>{course.listed?
      signedIn?<a className="learning-link" href={'/learn?course='+courseId+'&lesson='+keys[i]}>{course.videoLessons.includes(i)?'▷ ':''}{topic}</a>
        :topic+' · Sign in to learn':topic}</li>)}</ol>
  </section>
}
