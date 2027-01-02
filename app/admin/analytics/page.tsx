'use client'
import {useEffect,useState} from 'react'
import {client} from '../../supabase'
import {request} from '../request'
import {istDay,stage,type Report,type Detail,type Course} from './report'
import '../studio.css'
import './style.css'

const money=(paise:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0}).format(paise/100)
const date=(day:string)=>new Date(day+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const percent=(n:number,total:number)=>total?Math.round(n*100/total)+'%':'—'

export default function Analytics(){
 const [uid,setUid]=useState<string|null>(null)
 useEffect(()=>{
  const {data}=client.auth.onAuthStateChange((_,s)=>setUid(s?.user.id||''))
  return ()=>data.subscription.unsubscribe()
 },[])
 return <div className="studio metrics">
 <header className="wrap"><a className="logo" href="/">◈ AI Career Wagon</a><a href="/admin">← Course admin</a></header>
 <main className="wrap">{uid===null?'Checking access…':!uid?<a href="/?login=1">Sign in as an administrator →</a>:<Dashboard key={uid}/>}</main></div>
}

function Dashboard(){
 const [days,setDays]=useState(30),[revision,refresh]=useState(0)
 return <>
 <div className="heading"><div><b>ADMIN DASHBOARD</b><h1>Analytics</h1></div>
 <div className="tools"><select aria-label="Report date range" value={days} onChange={e=>setDays(Number(e.target.value))}>
 {[7,30,90,0].map(d=><option value={d} key={d}>{d?'Last '+d+' days':'All time'}</option>)}</select>
 <button className="secondary" onClick={()=>refresh(n=>n+1)}>↻ Refresh</button></div></div>
 <Overview key={days+'-'+revision} days={days}/></>
}
function Overview({days}:{days:number}){
 const [data,setData]=useState<Report|null>(null),[error,setError]=useState('')
 useEffect(()=>{
  let active=true
  request('analytics',{mode:'summary',days}).then(d=>{if(active)setData(d)})
   .catch(e=>{if(active)setError(e.message)})
  return ()=>{active=false}
 },[days])
 if(!data)return <p role="status">{error||'Loading report…'}</p>
 const t=data.totals
 const tiles=[
  ['Student signups',t.students,t.verified+' verified · '+(t.students-t.verified)+' pending'],
  ['Enrollments',t.enrolled,t.active+' currently active'],
  ['Completion rate',percent(t.certified,t.enrolled),t.certified+' certified enrollments'],
  ['Gross revenue',money(t.paise),t.sales+' captured payments']
 ]
 return <>
 <p>{data.from?date(data.from)+' – ':'Through '}{date(istDay(data.asOf))} · Updated {new Date(data.asOf).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>
 <div className="kpis">{tiles.map(([label,value,note])=><section className="sheet" key={label}>{label}<strong>{value}</strong><small>{note}</small></section>)}</div>
 <Trends data={data}/>
 <section className="sheet"><h2>Course performance</h2>
 <p>Learning outcomes today for enrollments in this period. Sales use the payment confirmation date.</p>
 <div className="report-scroll"><table><thead><tr>{['Course','Enrolled','Started','Certified','Completion','Sales','Gross revenue'].map(v=><th key={v}>{v}</th>)}</tr></thead>
 <tbody>{data.courses.map(c=><tr key={c.id}><th scope="row">{c.title}</th><td>{c.enrolled}</td><td>{c.started}</td><td>{c.certified}</td>
 <td>{percent(c.certified,c.enrolled)}{c.enrolled>0&&<progress aria-label={c.title+' completion'} value={c.certified} max={c.enrolled}/>}</td><td>{c.sales}</td><td>{money(c.paise)}</td></tr>)}</tbody></table></div>
 {!data.courses.length&&<p>No published courses yet.</p>}
 <small>Gross revenue includes all captured live payments before refunds and fees. Test checkout and manual grants add no revenue.</small></section>
 <Enrollments courses={data.courses} days={days}/>
 <details><summary>How to read these reports</summary>
 <p>Periods include today in India. Signups count existing non-admin accounts created in the period. Verification and access reflect current status. Student counts include learner test accounts.</p>
 <p>Each student and course has one enrollment record. Renewals can replace the earlier date. Started means saved lesson activity or a certificate. Completion is the share of enrollments with certificates. Admin activity is excluded.</p>
 <p>Payment on file means a live capture exists for the learner and course at any time. It does not indicate the enrollment source or current refund status.</p></details>
 </>
}

const metrics={enrolled:'Enrollments',students:'Signups',paise:'Gross revenue'}
function Trends({data}:{data:Report}){
 const [metric,set]=useState<keyof typeof metrics>('enrolled')
 const [focused,focus]=useState<number|null>(null)
 const end=istDay(data.asOf),start=data.from||data.daily[0]?.day||end
 const span=Math.round((Date.parse(end)-Date.parse(start))/86400000)+1
 const step=span<=31?1:span<=91?7:Math.ceil(span/24)
 const day=(i:number)=>new Date(Date.parse(start)+i*86400000).toISOString().slice(0,10)
 const bars=Array.from({length:Math.ceil(span/step)},(_,i)=>({start:day(i*step),end:day(Math.min(span-1,(i+1)*step-1)),value:0}))
 for(const d of data.daily){
  const bucket=bars[Math.floor((Date.parse(d.day)-Date.parse(start))/(86400000*step))]
  if(bucket)bucket.value+=d[metric]
 }
 const max=Math.max(...bars.map(b=>b.value))
 const format=(v:number)=>metric==='paise'?money(v):String(v)
 const label=(b:typeof bars[number])=>date(b.start)+(b.end===b.start?'':' – '+date(b.end))+' · '+format(b.value)
 const chosen=focused??bars.map(b=>b.value).lastIndexOf(max)
 return <section className="sheet"><div className="heading"><h2>Activity over time</h2>
 <div className="switcher">{Object.entries(metrics).map(([key,name])=><button key={key} aria-pressed={metric===key} onClick={()=>{set(key as keyof typeof metrics);focus(null)}}>{name}</button>)}</div></div>
 {max===0?<p className="no-trend">No {metrics[metric].toLowerCase()} in this period.</p>:<>
 <p aria-live="polite">{label(bars[chosen])} · {metrics[metric]}</p>
 <div className="trend">{bars.map((b,i)=><button key={b.start} aria-label={label(b)} title={label(b)} aria-pressed={i===chosen} onMouseEnter={()=>focus(i)} onFocus={()=>focus(i)} onClick={()=>focus(i)}>
 <span style={{height:b.value?Math.max(2,b.value/max*100)+'%':'0%'}}/></button>)}</div>
 <div className="heading"><small>{date(start)}</small><small>{step===1?'Daily':step+'-day intervals'}</small><small>{date(end)}</small></div></>}
 </section>
}
function Enrollments({days,courses}:{days:number,courses:Course[]}){
 const [course,choose]=useState(''),[access,filter]=useState('all'),[page,setPage]=useState(0)
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const [result,setResult]=useState<{rows:Detail[],more:boolean}|null>(null)
 useEffect(()=>{
  let active=true
  setResult(null);setError('')
  request('analytics',{mode:'list',course,access,page,days}).then(d=>{if(active)setResult(d)})
    .catch(()=>{if(active)setError('Could not load enrollments. Refresh to retry.')})
  return ()=>{active=false}
 },[course,access,page,days])
 async function download(){
  setBusy(true);setError('')
  try{
   const {file}=await request('analytics',{mode:'csv',days,course,access})
   const link=document.createElement('a')
   link.download='enrollments-'+(days||'all')+'-'+istDay(Date.now())+'.csv'
   link.href=URL.createObjectURL(new Blob(['\uFEFF',file],{type:'text/csv;charset=utf-8'}))
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }catch{setError('Export failed. Please try again.')}
  finally{setBusy(false)}
 }
 return <section className="sheet"><div className="heading"><h2>Enrollment report</h2>
 <button className="primary" disabled={busy||!result?.rows.length} onClick={download}>{busy?'Preparing…':'↓ Export CSV'}</button></div>
 <div className="tools filters"><select aria-label="Filter by course" disabled={busy} value={course} onChange={e=>{choose(e.target.value);setPage(0)}}>
 <option value="">All courses</option>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>
 <select aria-label="Filter enrollment status" disabled={busy} value={access} onChange={e=>{filter(e.target.value);setPage(0)}}>
 <option value="all">All enrollments</option><option value="active">Active access</option><option value="expired">Expired access</option>
 <option value="certified">Certified</option><option value="paid">Payment on file</option></select></div>
 {error&&<p role="alert">{error}</p>}
 {!result?!error&&<p role="status">Loading enrollments…</p>:!result.rows.length?<p>No matching enrollments.</p>:
 <div className="report-scroll"><table><thead><tr>{['Student','Course','Enrolled (IST)','Access','Learning','Payment on file'].map(v=><th key={v}>{v}</th>)}</tr></thead>
 <tbody>{result.rows.map(r=><tr key={r.email+'-'+r.course_id}><th scope="row">{r.email}</th>
 <td>{courses.find(c=>c.id===r.course_id)?.title||r.course_id}</td><td>{date(r.day)}</td><td>{r.active?'Active':'Expired'}</td><td>{stage(r)}</td><td>{r.paid?'Yes':'No'}</td></tr>)}</tbody></table></div>}
 <div className="heading"><small>CSV includes student emails across all matching pages. Keep exports private.</small>
 {(page>0||result?.more)&&<div className="tools"><button disabled={!page} onClick={()=>setPage(page-1)}>← Previous</button>Page {page+1}<button disabled={!result?.more} onClick={()=>setPage(page+1)}>Next →</button></div>}</div>
 </section>
}
