'use client'
import {useEffect,useState} from 'react'
import {client} from './supabase'

type CheckoutWindow=Window & {Razorpay?:new (options:object)=>{open:()=>void}}
async function checkoutSDK(){
  const w=window as CheckoutWindow
  if(!w.Razorpay) await new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://checkout.razorpay.com/v1/checkout.js'
    script.onload=()=>resolve()
    script.onerror=()=>reject(Error('Razorpay did not load.'))
    document.head.appendChild(script)
  })
  if(!w.Razorpay) throw Error('Checkout unavailable.')
  return w.Razorpay
}

export default function Checkout({courseId,title,price,live}:{
  courseId:string,title:string,price:string,live:boolean
}){
  const [role,setRole]=useState<'loading'|'guest'|'student'|'admin'>('loading')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [enrolled,setEnrolled]=useState(false)
  const [pending,setPending]=useState(false)

  async function request(payload:object){
    const {data}=await client.auth.getSession()
    if(!data.session)throw Error('Sign in again.')
    const res=await fetch(live?'/api/payment/live':'/api/payment',{method:'POST',headers:{
      Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'
    },body:JSON.stringify(payload)})
    const response=await res.json()
    if(!res.ok)throw Error(response.message||'Checkout unavailable.')
    return response
  }
  function apply(response:{message?:string,enrolled?:boolean,pending?:boolean}){
    setMessage(response.message||'')
    setPending(!!response.pending)
    setEnrolled(!!response.enrolled)
    setBusy(false)
  }
  function failed(err:unknown){
    setMessage(err instanceof Error?err.message:'Could not confirm checkout.')
    setBusy(false)
  }
  useEffect(()=>{
    let active=true
    client.auth.getSession().then(async({data})=>{
      if(!data.session){if(active)setRole('guest');return}
      if(live){
        const result=await client.from('enrollments').select('expires_at')
          .eq('student_id',data.session.user.id).eq('course_id',courseId).maybeSingle()
        if(!active)return
        if(result.data&&(!result.data.expires_at||Date.parse(result.data.expires_at)>Date.now()))setEnrolled(true)
        setRole('student')
      }else{
        const result=await client.rpc('lms_account')
        if(active)setRole(result.data?.admin?'admin':'student')
      }
    })
    return ()=>{active=false}
  },[courseId,live])
  async function check(){
    setBusy(true)
    try{apply(await request({action:'status',courseId}))}catch(e){failed(e)}
  }
  async function start(){
    setBusy(true);setMessage('')
    try{
      const order=await request({action:'order',courseId,amount:Number(price.replaceAll(',',''))*100})
      if(!order.order_id){apply(order);return}
      const Razorpay=await checkoutSDK()
      const dialog=document.querySelector<HTMLDialogElement>('dialog[open]')
      const restore=()=>{if(dialog&&!dialog.open)dialog.showModal()}
      let confirming=false
      const widget=new Razorpay({...order,name:'AI Career Wagon',description:live?title:'Test enrollment only',
        modal:{ondismiss:()=>{restore();if(!confirming)setBusy(false)}},
        handler:async(result:{razorpay_order_id:string,razorpay_payment_id:string,razorpay_signature:string})=>{
          confirming=true;restore()
          setMessage(live?'Verifying your payment…':'Verifying test payment…')
          if(live)setPending(true)
          try{
            if(result.razorpay_order_id!==order.order_id)throw Error('Order mismatch. Check payment status.')
            apply(await request({razorpay_order_id:order.order_id,razorpay_payment_id:result.razorpay_payment_id,
              razorpay_signature:result.razorpay_signature}))
          }catch(e){failed(e)}
        }
      })
      dialog?.close()
      try{widget.open()}catch(e){restore();throw e}
    }catch(e){failed(e)}
  }
  if(role==='loading'||(!live&&role!=='admin'))return null
  if(role==='guest')return <section className="checkout"><a className="primary" href={'/?login=1&returnCourse='+encodeURIComponent(courseId)}>Log in to buy · ₹{price}</a></section>
  return <section className="checkout">
    {live&&<p><a href="/terms" target="_blank">Terms</a> · <a href="/refunds" target="_blank">Refunds</a> · <a href="/delivery" target="_blank">Delivery</a> · <a href="/purchases">Invoices</a></p>}
    {enrolled?<a className="primary" href={'/learn?course='+encodeURIComponent(courseId)}>Open course →</a>:<>
      {!pending&&<button disabled={busy} className="primary" onClick={start}>
        {busy?'Please wait…':live?'Buy course · ₹'+price:'Test Razorpay checkout'}
      </button>}
      {live&&<button disabled={busy} className="payment-check" onClick={check}>Check payment status</button>}
    </>}
    <p role="status">{message||(live?'Secure checkout with Razorpay':'Admin sandbox · No real charges or paid access')}</p>
  </section>
}
