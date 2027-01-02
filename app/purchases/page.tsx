'use client'
import {useEffect,useState} from 'react'
import {Footer,PageHeader} from '../Links'
import {client} from '../supabase'

type Purchase={purchase_title:string|null,buyer_email:string|null,course_id:string,order_id:string,
 payment_id:string,captured_at:string,amount:number,currency:string}
const title=(p:Purchase)=>p.purchase_title||p.course_id
const amount=(p:Purchase)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:p.currency}).format(p.amount/100)
const date=(p:Purchase)=>new Date(p.captured_at).toLocaleDateString('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'})

export default function History(){
 const [uid,setUid]=useState<string|null>(null)
 useEffect(()=>{
  const {data}=client.auth.onAuthStateChange((_,s)=>setUid(s?.user.id||''))
  return ()=>data.subscription.unsubscribe()
 },[])
 return <><PageHeader/><main className="paper-bg"><div className="wrap paper bill">
 {uid?<Orders key={uid} uid={uid}/>:uid===null?'Checking account…':<><h1>Purchase history</h1><p>Sign in to view your payments and invoices.</p><a className="primary" href="/?login=1">Log in →</a></>}
 </div></main><Footer/></>
}
function Orders({uid}:{uid:string}){
 const [page,setPage]=useState(0),[attempt,setAttempt]=useState(0)
 const [result,setResult]=useState<{items:Purchase[],more:boolean,admin:boolean}|null>(null)
 const [selected,select]=useState<Purchase|null>(null),[failed,setFailed]=useState(false)
 useEffect(()=>{
  const controller=new AbortController()
  setResult(null);setFailed(false)
  async function load(){
   const {data:{session}}=await client.auth.getSession()
   if(!session||session.user.id!==uid)throw Error()
   const res=await fetch('/api/purchases?page='+page,{signal:controller.signal,cache:'no-store',headers:{Authorization:'Bearer '+session.access_token}})
   if(!res.ok)throw Error()
   const data=await res.json()
   if(!controller.signal.aborted)setResult(data)
  }
  load().catch(()=>{if(!controller.signal.aborted)setFailed(true)})
  return ()=>controller.abort()
 },[uid,page,attempt])
 if(selected)return <Invoice p={selected} close={()=>select(null)}/>
 return <><span className="tag">Student account</span><h1>Purchase history</h1>
 <p>Confirmed Razorpay payments, newest first. Test payments and courses added by an administrator are excluded.</p>
 {failed?<p role="alert">Unable to load purchases. <button onClick={()=>setAttempt(attempt+1)}>Retry</button></p>:!result?<p role="status">Loading payments…</p>:<>
 {!result.items.length&&<section className="empty-bill"><h2>No purchases yet</h2><p>Your invoice will appear here after payment is verified.</p><a href="/#courses">Browse courses →</a></section>}
 {result.items.map(p=><section key={p.order_id} className="bill-item"><div><strong>{title(p)}</strong><p>{date(p)} · {p.order_id}</p></div>
 <div><strong>{amount(p)}</strong><br/><button onClick={()=>select(p)}>View invoice →</button></div></section>)}
 <div className="paper-actions">{page>0&&<button onClick={()=>setPage(page-1)}>← Newer</button>}{result.more&&<button onClick={()=>setPage(page+1)}>Older →</button>}</div>
 {result.admin&&<button onClick={()=>select({course_id:'sample',purchase_title:'Sample AI course',buyer_email:'learner@example.invalid',payment_id:'SAMPLE',order_id:'PREVIEW',amount:100000,currency:'INR',captured_at:new Date().toISOString()})}>Preview sample invoice</button>}</>}
 <p>Missing a payment? <a href="/contact">Contact support →</a></p></>
}
function Invoice({p,close}:{p:Purchase,close:()=>void}){
 return <article className="invoice"><div className="paper-actions"><button onClick={close}>← All purchases</button>
 <button onClick={()=>window.print()}>Print / Save as PDF</button></div>
 <h1>{p.payment_id==='SAMPLE'?'Sample invoice · No payment':'Paid invoice'}</h1><strong>AI Career Wagon · aicareerwagon.in</strong>
 <p>Invoice reference · ACW-{p.payment_id}<br/>Payment confirmed · {date(p)} (IST)<br/>Billed to · {p.buyer_email||'Verified learner'}</p>
 <div className="bill-item"><div><strong>{title(p)}</strong><p>Online course · 1 enrollment</p></div><strong>{amount(p)}</strong></div>
 <div className="bill-item"><strong>Total paid</strong><b>{amount(p)}</b></div>
 <p>Razorpay order · {p.order_id}<br/>Payment ID · {p.payment_id}</p>
 <small>Payment receipt only. This document is not a GST tax invoice. It reflects the original payment before any later refunds.</small>
 <p><a href="/contact">Billing support · aicareerwagon.in/contact</a></p>
 </article>
}
