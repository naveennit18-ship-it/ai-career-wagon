import type {View} from './catalog'
import {Footer} from './Links'
import StoreHeader from './StoreHeader'
import {Workshop,ProjectArt} from './Workshop'
import {coursePath,priceLabel} from './storefront'
import './storefront.css'

export default function Home({courses,paid}:{courses:View[],paid:string[]}){
 const available=courses.filter(c=>c.listed), upcoming=courses.filter(c=>!c.listed)
 return <><StoreHeader/><main className="shop">
 <section className="shop-hero"><div className="wrap">
 <div><div className="eyeline"><i/> Self-paced AI courses</div>
 <h1>Learn AI by<br/><em>building it.</em></h1>
 <p>Build a search tool for your documents or forecast next week’s sales. Work through a real problem, one lesson at a time.</p>
 <div className="shop-links"><a className="primary" href="#courses">Explore courses <span>↓</span></a><a href="#how">How it works ↘</a></div>
 </div><Workshop/></div></section>
 <section id="courses" className="wrap"><div className="eyeline">Course library</div>
 <div className="section-title"><h2>Choose your project</h2><a href="/contact">Need help choosing? →</a></div>
 <div className="project-grid">{available.map(c=><a className="project-card" key={c.id} href={coursePath(c.id)}>
 <ProjectArt id={c.id}/><div className="project-text">
 <div className="meta">{c.level} <span>·</span> {c.topics.length} lessons <span>·</span> {c.videoLessons.length} video{c.videoLessons.length===1?'':'s'}</div>
 <h3>{c.title}</h3><p>{c.project}</p>
 <div className="card-bottom"><span>{paid.includes(c.id)?priceLabel(c.price):'Access by request'}</span><strong>View course ↗</strong></div>
 </div></a>)}</div>
 {!available.length&&<p>New courses are in preparation. <a href="/contact">Ask about upcoming courses →</a></p>}
 {upcoming.length>0&&<details className="upcoming"><summary>Coming soon · {upcoming.length} more courses</summary>
 {upcoming.map(c=><div key={c.id}>{c.title}<small>{c.level} · Preview only</small></div>)}</details>}
 </section>
 <section id="how"><div className="wrap"><div className="eyeline">How it works</div><h2>From first lesson to finished project</h2>
 <div className="steps">{[['01','Try a sample','Read a course outline and try a practice question before you sign up.'],
 ['02','Learn at your pace','Once enrolled, open My learning to watch lessons, practise and pick up where you left off.'],
 ['03','Earn your certificate','Finish every lesson and any required assessments to download your completion certificate.']].map(([n,t,d])=><div key={n}><b>{n}</b><h3>{t}</h3><p>{d}</p></div>)}</div></div></section>
 <section id="faq" className="wrap"><h2>Frequently asked questions</h2>
 <details><summary>Which course should I start with?</summary><p>Choose Machine Learning Essentials if you work with tables and want to predict outcomes. Choose Chat with Your Documents if you already use Python APIs and want to build a search app.</p></details>
 <details><summary>How do I enroll?</summary><p>{paid.length?'Choose a course and sign in to purchase where checkout is available.':'Online checkout is closed. Create and verify an account, then request access from the course page using the same email address. Enrollment needs administrator approval.'}</p></details>
 <details><summary>Can I study on my own schedule?</summary><p>Yes. Lessons are available online. Sign in to <a href="/learn">My learning</a> to return to your saved progress.</p></details>
 <details><summary>Who provides these courses?</summary><p>AI Career Wagon offers project-based training in applied AI. <a href="/about">Learn about our approach →</a></p></details>
 </section></main><Footer/></>
}
