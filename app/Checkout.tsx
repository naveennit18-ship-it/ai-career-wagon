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

export default function Checkout({courseId}:{courseId:string}){
  const [admin,setAdmin]=useState(false)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  useEffect(()=>{
    let active=true
    client.auth.getSession().then(async({data})=>{
      if(!data.session) return
      const result=await client.rpc('lms_account')
      if(active) setAdmin(result.data?.admin===true)
    })
    return ()=>{active=false}
  },[])
  async function request(payload:object){
    const {data}=await client.auth.getSession()
    if(!data.session) throw Error('Sign in again.')
    const res=await fetch('/api/payment',{method:'POST',headers:{
      Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'
    },body:JSON.stringify(payload)})
    const response=await res.json()
    if(!res.ok) throw Error(response.message||'Checkout unavailable.')
    return response
  }
  function failed(err:unknown){
    setMessage(err instanceof Error?err.message:'Could not confirm checkout.')
    setBusy(false)
  }
  async function start(){
    setBusy(true)
    setMessage('')
    try{
      const order=await request({action:'order',courseId})
      if(order.message){setMessage(order.message);setBusy(false);return}
      const Razorpay=await checkoutSDK()
      const dialog=document.querySelector<HTMLDialogElement>('dialog[open]')
      const restore=()=>{if(dialog&&!dialog.open)dialog.showModal()}
      const widget=new Razorpay({...order,name:'AI Career Wagon',description:'Test enrollment only',
        modal:{ondismiss:()=>{restore();setBusy(false)}},
        handler:async(result:object)=>{
          restore()
          setMessage('Verifying test payment…')
          try{setMessage((await request(result)).message);setBusy(false)}catch(e){failed(e)}
        }
      })
      dialog?.close()
      try{widget.open()}catch(e){restore();throw e}
    }catch(e){failed(e)}
  }
  if(!admin)return null
  return <section className="checkout"><button disabled={busy} className="primary" onClick={start}>{busy?'Please wait…':'Test Razorpay checkout'}</button>
    <p role="status">{message||'Admin sandbox · No real charges or paid access'}</p></section>
}
