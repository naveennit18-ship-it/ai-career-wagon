'use client'
import {useEffect,useState} from 'react'
import Checkout from '../../Checkout'
import {client} from '../../supabase'
import {priceLabel} from '../../storefront'
export default function Access({id,title,price,live}:{id:string,title:string,price:string,live:boolean}){
 const [viewer,setViewer]=useState<{id:string,email:string}|null|undefined>()
 const [access,setAccess]=useState(false)
 useEffect(()=>{
  const {data}=client.auth.onAuthStateChange((_,s)=>{
   setViewer(s?{id:s.user.id,email:s.user.email||''}:null)
   setAccess(false)
  })
  return ()=>data.subscription.unsubscribe()
 },[])
 useEffect(()=>{
  if(!viewer)return
  let active=true
  client.from('enrollments').select('expires_at').eq('student_id',viewer.id).eq('course_id',id).maybeSingle().then(({data})=>{
   if(active)setAccess(Boolean(data&&(!data.expires_at||Date.parse(data.expires_at)>Date.now())))
  })
  return ()=>{active=false}
 },[viewer,id])
 if(viewer===undefined)return <p role="status">Checking access…</p>
 if(access)return <a className="primary" href={'/learn?course='+encodeURIComponent(id)}>Continue learning →</a>
 return <>
 {live?<><strong className="fee">{priceLabel(price)}</strong><p>One-time payment · Ongoing access</p>
 {viewer&&<small>Course account · {viewer.email}</small>}</>:<>
 <strong>Access by request</strong><p>Online checkout is closed. Request enrollment with your verified account email. We’ll reply by email.</p>
 <a className="primary" href={'/contact?course='+encodeURIComponent(id)}>Request access →</a>
 {!viewer&&<a className="signin" href={'/?login=1&returnCourse='+encodeURIComponent(id)}>Already enrolled? Log in</a>}</>}
 {Number(price.replaceAll(',',''))>0&&<Checkout key={viewer?.id||'guest'} courseId={id} title={title} live={live} price={price}/>}
 </>
}
