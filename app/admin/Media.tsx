import {useEffect,useRef,useState} from 'react'
import type {Upload} from 'tus-js-client'
import {request} from './request'

type Video={id:string,title:string,status:number}
export default function Media({title,value,change,lock}:{title:string,value:string,change:(id:string)=>void,lock:(busy:boolean)=>void}){
 const [query,setQuery]=useState('')
 const [videos,setVideos]=useState<Video[]>([])
 const [message,setMessage]=useState('')
 const [percent,setPercent]=useState(0)
 const [file,setFile]=useState<File|null>(null)
 const [phase,setPhase]=useState<'idle'|'starting'|'uploading'|'paused'>('idle')
 const upload=useRef<Upload|null>(null)
 const mounted=useRef(true)
 const active=phase!=='idle'
 async function refresh(search:string){
   try{
     setMessage('Loading library…')
     const result=await request('videos',{search})
     setVideos(result.videos)
     setMessage(result.videos.length?'':'No matching videos.')
   }catch(e){setMessage((e as Error).message)}
 }
 useEffect(()=>{
   mounted.current=true
   refresh('')
   return ()=>{mounted.current=false;upload.current?.abort()}
 },[])
 async function start(file:File){
   if(!title.trim())return setMessage('Enter a lesson title before uploading.')
   if(!file.type.startsWith('video/')||!file.size)return setMessage('Choose a non-empty video file.')
   lock(true);setPhase('starting');setPercent(0);setMessage('Preparing upload…')
   try{
     const {Upload}=await import('tus-js-client')
     const {headers}=await request('upload',{title})
     if(!mounted.current)return
     const job=new Upload(file,{
       endpoint:'https://video.bunnycdn.com/tusupload',headers,
       metadata:{title,filetype:file.type},chunkSize:16*1024*1024,
       retryDelays:[0,1500,3000,6000,12000],storeFingerprintForResuming:false,
       onProgress:(sent,total)=>setPercent(Math.floor(sent*100/total)),
       onError:()=>{setPhase('paused');setMessage('Upload interrupted. Resume or cancel and try again.')},
       onSuccess:()=>{
         if(!mounted.current)return
         change(headers.VideoId);setPhase('idle');lock(false);upload.current=null;setFile(null)
         setMessage('Uploaded. Save your draft while Bunny processes the video, then refresh the library.')
       }
     })
     upload.current=job;setPhase('uploading');setMessage(file.name);job.start()
   }catch(e){lock(false);setPhase('idle');setMessage((e as Error).message)}
 }
 const selected=videos.find(v=>v.id===value)
 const state=(v:Video)=>v.status===4?'Ready':v.status===5?'Failed':'Processing'
 return <div className="media-box">
   <strong>{selected?selected.title+' · '+state(selected):value?'Attached video · '+value:'Choose a video'}</strong>
   <label>Choose a video file<input type="file" accept="video/*" disabled={active} onChange={e=>{
     const selection=e.target.files?.[0];e.target.value='';if(selection){setFile(selection);setMessage('')}
   }}/></label>
   {file&&<div className="tools">
     <span>{file.name} · {(file.size/1048576).toFixed(2)} MB</span>
     {!active&&<>
       <button className="primary" disabled={!title.trim()} onClick={()=>start(file)}>Upload to Bunny Stream</button>
       <button onClick={()=>setFile(null)}>Clear file</button>
       {!title.trim()&&<small>Enter a lesson title to enable upload.</small>}
     </>}
   </div>}
   {active&&<div className="tools"><progress value={percent} max={100}/>{percent}%
     {phase==='uploading'&&<button onClick={async()=>{await upload.current?.abort();setPhase('paused')}}>Pause</button>}
     {phase==='paused'&&<><button onClick={()=>{setPhase('uploading');upload.current?.start()}}>Resume</button>
       <button onClick={()=>{upload.current=null;lock(false);setPhase('idle');setMessage('Transfer stopped. Any partial file remains in Bunny.')}}>Cancel upload</button></>}
   </div>}
   <div className="tools"><input aria-label="Search Bunny videos" placeholder="Search the video library" value={query} onChange={e=>setQuery(e.target.value)}/>
     <button disabled={active} onClick={()=>refresh(query)}>{query?'Search':'Refresh library'}</button></div>
   <div className="video-list">{videos.map(v=><button key={v.id} disabled={active||v.status!==4} aria-pressed={value===v.id} onClick={()=>{change(v.id);setMessage('Video attached. Save the course to keep this change.')}}>
    <span>{v.id===value?'✓ ':''}{v.title}</span><small>{state(v)}</small></button>)}</div>
   <small role="status">{message}</small>
 </div>
}
