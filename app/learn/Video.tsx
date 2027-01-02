import {useEffect,useRef,useState} from 'react'
import {client} from '../supabase'
import {clock} from './learning'

type Props={course:string,lesson:number,title:string,start:number,save:(seconds:number,ended?:boolean)=>void}
export default function Video({course,lesson,title,start,save}:Props){
 const frame=useRef<HTMLIFrameElement>(null)
 const [src,setSrc]=useState('')
 const [error,setError]=useState('')
 const [retry,setRetry]=useState(0)
 const [time,setTime]=useState(start)
 const checkpoint=useRef(start)
 const persist=useRef(save)
 useEffect(()=>{persist.current=save},[save])
 useEffect(()=>{
   const controller=new AbortController()
   let last=checkpoint.current,ready=false,seeking=false,ended=false
   const origin='https://player.mediadelivery.net'
   // Player.js wire protocol. Only accept messages from this exact player.
   function send(method:string,value:string|number){
     frame.current?.contentWindow?.postMessage(JSON.stringify({
       context:'player.js',version:'0.0.11',method,value,listener:String(value)
     }),origin)
   }
   function flush(){
     if(ended||seeking||checkpoint.current===last)return
     last=checkpoint.current
     persist.current(last)
   }
   function receive(e:MessageEvent){
     if(e.origin!==origin||!frame.current||e.source!==frame.current.contentWindow)return
     let event
     try{event=typeof e.data==='string'?JSON.parse(e.data):e.data}catch{return}
     if(event?.context!=='player.js')return
     if(event.event==='ready'&&!ready){
       ready=true
       for(const name of ['timeupdate','pause','ended','seeked'])send('addEventListener',name)
       if(last>0){seeking=true;send('setCurrentTime',last)}
     }
     if(event.event==='seeked')seeking=false
     if(event.event==='timeupdate'){
       const seconds=Math.floor(event.value?.seconds)
       if(!Number.isFinite(seconds)||seconds<0||seconds>86400)return
       if(seeking&&seconds<last-1)return
       seeking=false
       checkpoint.current=seconds
       setTime(seconds)
       if(Math.abs(seconds-last)>=5)flush()
     }
     if(event.event==='pause')flush()
     if(event.event==='ended'){
       ended=true
       checkpoint.current=0
       persist.current(0,true)
     }
   }
   window.addEventListener('message',receive)
   window.addEventListener('pagehide',flush)
   document.addEventListener('visibilitychange',flush)
   async function load(){
     const {data}=await client.auth.getSession()
     if(!data.session)throw Error('Please sign in again.')
     const response=await fetch('/api/playback',{method:'POST',signal:controller.signal,
       headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},
       body:JSON.stringify({courseId:course,lesson})})
     const result=await response.json()
     if(!response.ok)throw Error(result.message)
     if(!controller.signal.aborted)setSrc(result.src+'&autoplay=true')
   }
   load().catch(e=>{if(!controller.signal.aborted)setError(e.message)})
   return ()=>{
     controller.abort()
     window.removeEventListener('message',receive)
     window.removeEventListener('pagehide',flush)
     document.removeEventListener('visibilitychange',flush)
     flush()
   }
 },[course,lesson,retry])
 return <>
  {src?<iframe className="learning-frame" ref={frame} title={title} src={src} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/>:<p role="status">{error||'Loading lesson…'}</p>}
  <div className="video-meta"><span>Playback position · {clock(time)}</span>
   <button onClick={()=>{setSrc('');setError('');setRetry(n=>n+1)}}>Reload player</button></div>
 </>
}
