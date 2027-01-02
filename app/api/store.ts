import {createClient} from '@supabase/supabase-js'
import {courses} from '../courses'
import {notes} from './notes'
import {view,type Entry,type CourseDoc,type Lesson} from '../catalog'

const url='https://yyscfaklrlylxpwcvmid.supabase.co'
const auth={persistSession:false,autoRefreshToken:false}
export function store(){
 return createClient(url,process.env.SUPABASE_SECRET_KEY!,{auth})
}
export function reply(status:number,body:object){
 return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
}
export async function identity(req:Request){
 const token=req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
 if(!token)return null
 const db=createClient(url,'sb_publishable_iV-ilo5edPYGPYLAcR4Srg_NTelhHJW',
   {auth,global:{headers:{Authorization:'Bearer '+token}}})
 const {data:{user}}=await db.auth.getUser(token)
 if(!user?.email_confirmed_at)return null
 const {data,error}=await db.rpc('lms_account')
 if(error)return null
 return {db,id:user.id,admin:data?.admin===true}
}

function originals():Entry[]{
 const videos=JSON.parse(process.env.BUNNY_LESSONS_JSON||'{}')
 return courses.map(({id,topics,videoLessons,...details})=>{
   const lessons:Lesson[]=topics.map((title,key)=>{
     const [heading='',body='',practice='']=notes[id]?.[key]||[]
     return {title,key,heading,body,practice,kind:videoLessons?.includes(key)?'video':'reading',video:videos[id]?.[key]||''}
   })
   const draft:CourseDoc={...details,lessons}
   return {id,draft,revision:0,listed:!!notes[id],published:notes[id]?draft:null}
 })
}

export async function entries(id?:string){
 let query=store().from('course_store').select('*').order('id')
 if(id)query=query.eq('id',id)
 const {data,error}=await query
 if(error)throw error
 const all=new Map(originals().map(item=>[item.id,item]))
 for(const row of data)all.set(row.id,row)
 return [...all.values()].filter(row=>!id||row.id===id)
}
export async function publicCatalog(){
 const all=process.env.SUPABASE_SECRET_KEY?await entries():originals()
 return all.flatMap(e=>{
   if(e.published)return e.listed?[view(e.id,e.published,true,false)]:[]
   const sample=originals().find(c=>c.id===e.id)
   return sample?[view(sample.id,sample.draft,false,false)]:[]
 })
}
