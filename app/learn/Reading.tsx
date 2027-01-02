import {useState} from 'react'

function Code({source}:{source:string}){
 const [status,setStatus]=useState('Copy code')
 return <div style={{background:'#191632',borderRadius:14,padding:18,color:'#f1ecff',minWidth:0}}>
  <button style={{color:'#d9ccff'}} onClick={async()=>{
   try{await navigator.clipboard.writeText(source);setStatus('Copied')}
   catch{setStatus('Select the code below to copy it manually.')}
  }}>{status}</button>
  <pre style={{maxWidth:'100%',overflowX:'auto',lineHeight:1.6,whiteSpace:'pre'}}><code>{source}</code></pre>
 </div>
}
export default function Reading({body}:{body:string}){
 return <>{body.split(/`{3}(?:python)?\r?\n?/).map((part,i)=>i%2?
  <Code key={i} source={part.trimEnd()}/>:<p key={i} style={{whiteSpace:'pre-wrap'}}>{part}</p>)}</>
}
