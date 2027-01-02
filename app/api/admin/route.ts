import {createHash,randomUUID} from 'node:crypto'
import {analytics} from './analytics'
import {entries,identity,reply,store} from '../store'
import {guid,validate,type Entry,type CourseDoc} from '../../catalog'

const library=process.env.BUNNY_LIBRARY_ID
const key=process.env.BUNNY_STREAM_API_KEY
async function bunny(path:string,title?:string){
 if(!key||!library)throw Error('Missing library configuration')
 const result=await fetch('https://video.bunnycdn.com/library/'+library+'/videos'+path,{
   method:title?'POST':'GET',headers:{AccessKey:key,'Content-Type':'application/json'},
   cache:'no-store',signal:AbortSignal.timeout(15000),
   body:title?JSON.stringify({title}):undefined})
 if(!result.ok)throw Error('Video library unavailable')
 return result.json()
}

export async function POST(req:Request){
 try{
   const user=await identity(req)
   if(!user?.admin)return reply(user?403:401,{message:'Verified admin access required.'})
   const raw=await req.text()
   if(raw.length>1500000)return reply(413,{message:'Course content is too large.'})
   const body=JSON.parse(raw)
   const {action}=body
   if(action==='analytics')return await analytics(body)
   if(action==='support'){
     const db=store()
     if(body.id!==undefined){
       if(typeof body.id!=='string'||!/^[0-9a-f-]{36}$/.test(body.id))return reply(400,{message:'Invalid ticket.'})
       const update=await db.from('support_requests').update({resolved:true}).eq('id',body.id)
       if(update.error)throw update.error
     }
     const {data,error}=await db.from('support_requests').select('id,email,message,created_at')
       .eq('resolved',false).order('created_at').limit(50)
     if(error)throw error
     return reply(200,{tickets:data})
   }
   if(action==='list')return reply(200,{items:await entries()})
   if(action==='videos'){
     const query=new URLSearchParams({page:'1',itemsPerPage:'100',orderBy:'date',search:String(body.search||'').slice(0,150)})
     const videos=await bunny('?'+query)
     return reply(200,{videos:videos.items.map((v:{guid:string,title:string,status:number})=>({id:v.guid,title:v.title,status:v.status}))})
   }
   if(action==='upload'){
     const title=String(body.title||'').trim().slice(0,150)
     if(!title)return reply(400,{message:'Name your video lesson first.'})
     const {guid:id}=await bunny('',title)
     if(!guid.test(id))throw Error()
     const expires=String(Math.floor(Date.now()/1000)+21600)
     const signature=createHash('sha256').update(library!+key!+expires+id).digest('hex')
     return reply(200,{headers:{AuthorizationSignature:signature,AuthorizationExpire:expires,VideoId:id,LibraryId:library}})
   }
   if(!['save','publish','unlist'].includes(action))return reply(400,{message:'Invalid action.'})
   const id=body.id||randomUUID()
   if(typeof id!=='string'||!/^[a-z0-9-]{1,64}$/.test(id))return reply(400,{message:'Invalid course.'})
   const old:Entry|undefined=(await entries(id))[0]
   const conflict=()=>reply(409,{message:'This course changed elsewhere. Reload before editing.'})
   if((old?.revision??0)!==body.revision||(!old&&body.id))return conflict()
   const draft:CourseDoc=body.draft
   const problem=validate(draft,action==='publish')
   if(problem)return reply(400,{message:problem})
   draft.price=Number(draft.price.replaceAll(',','')).toLocaleString('en-IN')
   if(action==='publish'){
     const videos=[...new Set(draft.lessons.filter(l=>l.kind==='video').map(l=>l.video))]
     for(let i=0;i<videos.length;i+=8){
       const batch=await Promise.all(videos.slice(i,i+8).map(id=>bunny('/'+id)))
       if(batch.some(v=>v.status!==4))return reply(422,{message:'Wait for all videos to finish encoding before publishing.'})
     }
   }
   const row:Entry={id,draft,revision:body.revision+1,
     listed:action==='publish'||(action==='save'&&!!old?.listed),
     published:action==='publish'?draft:old?.published??null}
   const table=store().from('course_store')
   const result=await (old?.revision?table.update(row).eq('id',id).eq('revision',old.revision):table.insert(row)).select('id')
   if(result.error?.code==='23505'||!result.error&&!result.data?.length)return conflict()
   if(result.error)throw result.error
   return reply(200,{item:row})
 }catch{return reply(503,{message:'Could not complete this request. Check your connection and course or video settings.'})}
}
