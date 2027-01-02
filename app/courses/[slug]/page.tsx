import {cache} from 'react'
import {notFound} from 'next/navigation'
import {publicCatalog} from '../../api/store'
import {liveAmount} from '../../api/payment/live/config'
import {coursePath,projects} from '../../storefront'
import StoreHeader from '../../StoreHeader'
import {Footer} from '../../Links'
import {ProjectArt} from '../../Workshop'
import Access from './Access'
import Preview from './Preview'
import '../../storefront.css'
export const dynamic='force-dynamic'
type Props={params:Promise<{slug:string}>}
const find=cache(async(slug:string)=>{
 const c=(await publicCatalog()).find(c=>c.listed&&coursePath(c.id)==='/courses/'+encodeURIComponent(slug))
 if(!c)notFound()
 return c
})
export async function generateMetadata({params}:Props){
 const c=await find((await params).slug)
 const url='https://www.aicareerwagon.in'+coursePath(c.id)
 const title=c.title+' with Naveen | AI Career Wagon',description=c.project.slice(0,160)
 return {title,description,alternates:{canonical:url},openGraph:{title,description,url,type:'website'}}
}
export default async function CoursePage({params}:Props){
 const c=await find((await params).slug)
 const project=Object.hasOwn(projects,c.id)?projects[c.id]:null
 const live=liveAmount(c)>0
 return <><StoreHeader/><main className="shop detail">
 <div className="wrap detail-grid"><div className="intro">
 <a href="/#courses">← All courses</a>
 <div className="eyeline">{c.level} · Self-paced</div>
 <h1>{c.title}</h1><p>{c.project}</p>
 <div className="shop-links">{project&&<a className="primary" href="#preview">Try a sample ↓</a>}<a href="#outline">See curriculum ↓</a></div>
 </div>
 <aside id="enroll"><ProjectArt id={c.id}/><div className="purchase">
 <div className="meta">{c.topics.length} lessons · {c.videoLessons.length} video{c.videoLessons.length===1?'':'s'}</div>
 <Access id={c.id} title={c.title} price={c.price} live={live}/>
 <small>Online access · Completion certificate</small>
 <small><a href="/delivery">Delivery</a> · <a href="/refunds">Refund policy</a> · <a href="/contact">Support</a></small>
 </div></aside>
 <div className="detail-body">
 <section><h2>What you’ll learn</h2><ul>{(project?.skills||c.topics).map((skill,i)=><li key={i}>{skill}</li>)}</ul>
 {project&&<><h3>Before you start</h3><p>{project.before}</p></>}</section>
 <section id="outline"><h2>Course curriculum</h2>
 <ol>{c.topics.map((topic,i)=><li key={c.keys[i]} style={{flexWrap:'wrap'}}>
 {c.modules[i]&&c.modules[i]!==c.modules[i-1]&&<h3 className="module-label" style={{width:'100%'}}>{c.modules[i]}</h3>}
 <b>{String(i+1).padStart(2,'0')}</b><strong style={{flex:1}}>{topic}</strong><small>{c.kinds[i]}</small></li>)}</ol>
 <p>Complete every lesson and any required assessments to earn a certificate from AI Career Wagon.</p></section>
 {project&&<Preview id={c.id}/>}
 <section><h2>Meet your instructor</h2><div className="mentor"><span>N</span><div><h3>Naveen</h3><small>Instructor · AI Career Wagon</small></div></div>
 <p>{c.id==='rag'?'Naveen guides you through document search, from representing text as vectors to checking whether a generated answer matches its sources.':c.id==='ml'?'Naveen uses weekly sales data to walk you through data preparation, model training and measuring forecast errors.':'Naveen teaches applied AI through practical projects at AI Career Wagon.'}</p>
 <a href={'/contact?course='+encodeURIComponent(c.id)}>Ask about this course →</a></section>
 <a className="primary mobile-access" href="#enroll">{live?'View checkout':'View access options'} ↑</a>
 </div></div></main><Footer/></>
}
