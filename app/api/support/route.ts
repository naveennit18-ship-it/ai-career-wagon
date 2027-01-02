import {createHmac} from 'node:crypto'
import {reply,store} from '../store'
export async function POST(req:Request){
 try{
  if(!req.headers.get('content-type')?.startsWith('application/json'))return reply(415,{})
  const raw=await req.text()
  if(raw.length>5000)return reply(413,{})
  const input=JSON.parse(raw)
  const email=typeof input?.email==='string'?input.email.trim():''
  const message=typeof input?.message==='string'?input.message.trim():''
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||message.length<10||message.length>2000)
   return reply(400,{message:'Enter a valid email and a message of 10–2,000 characters.'})
  const source_key=createHmac('sha256',process.env.SUPABASE_SECRET_KEY!)
   .update('support:'+ (req.headers.get('x-real-ip')||'local')).digest('hex')
  const db=store()
  const recent=await db.from('support_requests').select('id').eq('source_key',source_key)
    .gte('created_at',new Date(Date.now()-3600000).toISOString()).limit(5)
  if(recent.error)throw recent.error
  if(recent.data.length>=5)return reply(429,{message:'Too many messages. Please try again in an hour.'})
  const {error}=await db.from('support_requests').insert({email,message,source_key})
  if(error)throw error
  return reply(201,{message:'Message received. Look for a reply by email.'})
 }catch{return reply(503,{message:'Message could not be saved. Please try again.'})}
}
