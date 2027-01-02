import {useState} from 'react'
import {request} from './request'
type Ticket={id:string,email:string,message:string,created_at:string}
export default function Inbox(){
 const [items,setItems]=useState<Ticket[]>([]),[status,setStatus]=useState('')
 async function load(id?:string){
  setStatus('Loading…')
  try{
   const {tickets}=await request('support',{id})
   setItems(tickets);setStatus(tickets.length?'':'No open requests.')
  }catch{setStatus('Unable to update requests. Please retry.')}
 }
 return <details onToggle={e=>{if(e.currentTarget.open)load()}}><summary>Student support inbox</summary>
 <p role="status">{status}</p>
 {items.map(t=><section key={t.id} style={{overflowWrap:'anywhere'}}>
 <strong>{t.email}</strong> · {new Date(t.created_at).toLocaleString('en-IN')}
 <p style={{whiteSpace:'pre-wrap'}}>{t.message}</p>
 <a href={'mailto:'+encodeURIComponent(t.email).replace('%40','@')}>Reply by email ↗</a> · <button onClick={()=>load(t.id)}>Mark resolved</button>
 </section>)}</details>
}
