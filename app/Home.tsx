"use client"
import {useEffect,useState,useRef,type CSSProperties} from 'react'
import type {View as Course} from './catalog'
import Checkout from './Checkout'
import Lessons from './Lessons'
import AccountMenu from './AccountMenu'
export default function Home({courses,paid}:{courses:Course[],paid:string[]}){
const [all,setAll]=useState(false)
const [course,setCourse]=useState<Course|null>(null)
const modal=useRef<HTMLDialogElement>(null)
function open(c:Course){setCourse(c);modal.current?.showModal()}
useEffect(()=>{
 const selected=new URLSearchParams(location.search).get('buy')
 const item=courses.find(c=>c.id===selected&&paid.includes(c.id))
 if(item)open(item)
},[courses,paid])
return <>
<header className="wrap"><a className="logo" href="#"><svg viewBox="0 0 44 42" aria-hidden="true"><path d="M1 37 18 5Q22-2 26 5L43 37H32L22 17 12 37Z" fill="#6738ef"/><path d="M22 23 24 29 30 31 24 33 22 39 20 33 14 31 20 29Z" fill="#9565ff"/></svg>AI Career Wagon</a>
<nav><a href="#">Home</a><a href="#courses">Courses</a><a href="#how">How it works</a><a href="#faq">FAQs</a></nav>
<AccountMenu/></header>
<main>
<section className="hero"><div className="wrap"><div className="copy">
<div className="tag">✦ &nbsp; Project-based AI courses</div>
<h1>Learn AI.<br/><span>Build your career.</span></h1>
<p>Build AI agents, automate everyday tasks, and turn real projects into a portfolio you can show employers.</p>
<div className="actions"><a className="primary" href="#courses">Explore courses <span className="arrow">→</span></a><a className="secondary" href="#how"><svg width="21" height="21" viewBox="0 0 22 22"><circle cx="11" cy="11" r="10" stroke="#6536ef" fill="none" strokeWidth="1.7"/><path d="M9 6.7 15.5 11 9 15.3Z" fill="#6536ef"/></svg>How it works</a></div>
</div>
<img className="art" src="/robot.svg" alt="A smiling AI robot working on a laptop" width="620" height="520"/></div></section>
<section className="wrap" id="courses"><div className="row"><h2>Featured courses</h2><button hidden={courses.length<=3} className="link" aria-expanded={all} onClick={()=>setAll(!all)}><span>{all?'Show fewer':'View all courses'}</span> →</button></div>
<div className="grid">{courses.slice(0,all?courses.length:3).map((c,i)=>
<button key={c.id} className="course" onClick={()=>open(c)}>
<span className="cover" aria-hidden="true" style={{'--base':c.base,'--glow':c.glow} as CSSProperties}><strong>{c.label}</strong><img src={'/topic'+i%3+'.svg'} alt="" width="46%" style={{position:'absolute',right:0,transform:'rotate(-10deg)'}}/></span>
<span className="info block"><small>{c.level} • {c.hours} hours</small><span className="title block">{c.title}</span><span className="row">₹{c.price}<b>View course ↗</b></span></span></button>)}</div></section>
<section id="how"><div className="wrap"><h2>How it works</h2><div className="grid">
<div><div className="feature"><b>01</b> Choose a project</div><p>Pick a course based on what you want to build and how much coding you know.</p></div>
<div><div className="feature"><b>02</b> Follow the lessons</div><p>Work through short videos at your own pace and practise with each example.</p></div>
<div><div className="feature"><b>03</b> Share your work</div><p>Test your project, document your process and add a demo to your portfolio.</p></div></div></div></section>
<section className="wrap" id="faq"><h2>Frequently asked questions</h2>
<details><summary>Do I need to know how to code?</summary><p>Start with Generative AI Foundations for a no-code introduction. For the agents course, basic Python will help.</p></details>
<details><summary>What can I build?</summary><p>You could create a research assistant, a weekly reporting workflow or an app that answers questions about your documents. Select a course to see its project.</p></details>
<details><summary>Can I enroll today?</summary><p>{paid.length?'Sign in and select Buy course on eligible courses. Access opens after payment verification.':'Verified students can request access from the course administrator. Online checkout is currently closed.'}</p></details></section>
</main><footer><div className="wrap row">AI Career Wagon · Course catalog<a href="#">Back to top ↑</a></div></footer>

<dialog ref={modal} aria-label="Course details"><form method="dialog"><button aria-label="Close">×</button></form><b>Course details</b>
{course&&<><h2>{course.title}</h2><p>{course.level} · {course.hours} hours · ₹{course.price}</p><b>Your project</b><p>{course.project}</p><b>Course outline</b><Lessons key={'lessons-'+course.id} course={course}/><small>{paid.includes(course.id)?'One-time payment · Ongoing access':course.listed?'Admin enrollment · Online checkout closed':'Sample course · Coming soon'}</small>{course.listed&&Number(course.price.replaceAll(',',''))>0&&<Checkout key={course.id} courseId={course.id} title={course.title} live={paid.includes(course.id)} price={course.price}/>}</>}
</dialog></>}
