import {createClient} from '@supabase/supabase-js'
import {entries} from '../store'
import {signedPlayer,playbackDeadline} from './stream'

function reply(status:number,body:object){
  return Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
}

export async function POST(req:Request){
  const token=req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]
  if(!token) return reply(401,{message:'Sign in to watch lessons.'})
  const body=await req.json().catch(()=>null)
  const index=body?.lesson
  if(typeof body?.courseId!=='string'||!body.courseId||!Number.isInteger(index))
    return reply(400,{message:'Unknown lesson.'})
  try{
    const db=createClient('https://yyscfaklrlylxpwcvmid.supabase.co',
      'sb_publishable_iV-ilo5edPYGPYLAcR4Srg_NTelhHJW',{
        global:{headers:{Authorization:'Bearer '+token}},
        auth:{persistSession:false,autoRefreshToken:false}
      })
    const {data:{user}}=await db.auth.getUser(token)
    if(!user?.email_confirmed_at) return reply(401,{message:'Verified login required.'})
    const [course]=await entries(body.courseId)
    const lesson=course?.published?.lessons.find(l=>l.key===index&&l.kind==='video')
    if(!lesson)return reply(404,{message:'Unknown video lesson.'})
    const {data,error}=await db.from('enrollments').select('expires_at')
      .eq('student_id',user.id).eq('course_id',course.id).maybeSingle()
    if(error) throw error
    let expires=playbackDeadline(data,Date.now())
    const preview=!expires
    if(preview){
      const account=await db.rpc('lms_account')
      if(account.error||account.data?.admin!==true)
        return reply(403,{message:'An active enrollment is required.'})
      expires=Math.floor(Date.now()/1000)+300
    }
    const src=signedPlayer(process.env.BUNNY_LIBRARY_ID||'',process.env.BUNNY_EMBED_KEY||'',
      lesson.video,expires)
    if(src) return reply(200,{src,preview})
  }catch{
    return reply(503,{message:'Playback unavailable. Please try again later.'})
  }
  return reply(404,{message:'This lesson has not been published yet.'})
}
