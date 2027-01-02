'use client'
import {useState} from 'react'
import {projects} from '../../storefront'
export default function Preview({id}:{id:string}){
 const [selected,pick]=useState(-1)
 const project=projects[id]
 return <section className="try-it" id="preview">
 <div className="eyeline">Free practice question</div><h2>Try a sample</h2>
 <p>{project.question}</p>
 {project.choices.map((choice,i)=><button key={choice} aria-pressed={selected===i} onClick={()=>pick(i)}>{String.fromCharCode(65+i)}. {choice}</button>)}
 <div role="status">{selected!==-1&&<p><b>{selected===project.answer?'Correct.':'Take another look.'}</b> {project.why}</p>}</div>
 </section>
}
