import {useEffect,useState} from 'react'
import type {Certificate} from '../assessment'
import {client} from '../supabase'

function image(c:Certificate){
 const canvas=document.createElement('canvas')
 canvas.width=2000;canvas.height=1400
 const g=canvas.getContext('2d')!
 const navy='#181737',purple='#5835ce',gold='#b27e2b'
 const gradient=g.createLinearGradient(0,0,2000,1400)
 gradient.addColorStop(0,'#ece8ff');gradient.addColorStop(.54,'#fffef9');gradient.addColorStop(1,'#e9f0ff')
 g.fillStyle=gradient;g.fillRect(0,0,2000,1400)
 g.strokeStyle=navy;g.lineWidth=12;g.strokeRect(50,50,1900,1300)
 g.strokeStyle=gold;g.lineWidth=3;g.strokeRect(75,75,1850,1250)
 g.textAlign='center'
 function line(value:string,y:number,size:number,color=navy,font='Georgia',width=1690){
   g.fillStyle=color
   g.font='bold '+size+'px '+font
   g.fillText(value,1000,y,width)
 }
 line('◈   AI CAREER WAGON',205,42,purple,'Arial')
 line('Certificate of Completion',400,116)
 line('THIS CERTIFIES THAT',524,29,gold,'Arial')
 line(c.recipient,663,89,purple)
 line('has successfully completed',765,44)
 line(c.title,891,72,navy,'Georgia',1670)
 line('Awarded '+new Date(c.issued_at).toLocaleDateString('en-IN',{dateStyle:'long',timeZone:'Asia/Kolkata'}),1050,36)
 g.fillStyle=gold;g.fillRect(820,1112,360,4)
 line('Credential ID   '+c.id,1208,30,navy,'Arial')
 line('aicareerwagon.in',1270,30,purple,'Arial')
 return canvas
}

// One landscape A4 page. Embed the rendered certificate to preserve Unicode names.
function downloadPDF(canvas:HTMLCanvasElement,id:string){
 const jpg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.97).split(',')[1]),c=>c.charCodeAt(0))
 const chunks:BlobPart[]=[],offsets:number[]=[]
 let bytes=0
 function add(s:string){chunks.push(s);bytes+=s.length}
 function object(n:number,content:string){offsets.push(bytes);add(n+' 0 obj\n'+content+'\nendobj\n')}
 add('%PDF-1.4\n')
 object(1,'<< /Type /Catalog /Pages 2 0 R >>')
 object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
 object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Contents 4 0 R /Resources << /XObject << /Award 5 0 R >> >> >>')
 const draw='q 842 0 0 589.4 0 2.8 cm /Award Do Q\n'
 object(4,'<< /Length '+draw.length+' >>\nstream\n'+draw+'endstream')
 offsets.push(bytes)
 add('5 0 obj\n<< /Type /XObject /Subtype /Image /Width 2000 /Height 1400 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n')
 chunks.push(jpg);bytes+=jpg.length
 add('\nendstream\nendobj\n')
 const xref=bytes
 add('xref\n0 6\n0000000000 65535 f \n')
 offsets.forEach(n=>add(String(n).padStart(10,'0')+' 00000 n \n'))
 add('trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n'+xref+'\n%%EOF')
 downloadFile(new Blob(chunks,{type:'application/pdf'}),id,'pdf')
}

function downloadFile(file:Blob,id:string,extension:'pdf'|'png'){
 const a=document.createElement('a')
 a.download='AI-Career-Wagon-'+id+'.'+extension
 a.href=URL.createObjectURL(file)
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

export function Certificates({awards,admin}:{awards:Certificate[],admin:boolean}){
 const [name,setName]=useState('')
 const [status,setStatus]=useState('')
 const [open,setOpen]=useState('')
 useEffect(()=>{client.auth.getUser().then(({data})=>{
   const value=data.user?.user_metadata?.full_name
   if(typeof value==='string')setName(value)
 })},[])
 async function save(){
   setStatus('Saving…')
   const {error}=await client.auth.updateUser({data:{full_name:name.trim()}})
   setStatus(error?'Unable to save your name.':'Saved for future certificates.')
 }
 return <section className="panel awards"><h2>My certificates</h2>
   {admin&&<><button onClick={()=>setOpen(open==='sample'?'':'sample')}>Preview sample certificate</button>
    {open==='sample'&&<DocumentView award={{id:'SAMPLE',course_id:'sample',title:'Sample course · Preview only',recipient:'Sample Learner',issued_at:new Date().toISOString()}}/>}</>}
   {awards.map(c=><div className="award" key={c.id}>
     <button onClick={()=>setOpen(open===c.id?'':c.id)} aria-expanded={open===c.id}>{c.title} · View certificate</button>
     {open===c.id&&<DocumentView award={c}/>}
   </div>)}
   <p>Complete every lesson, pass each quiz and get your assignments approved to earn a certificate. Admin previews do not qualify.</p>
   <div className="name-form"><label>Certificate name<input value={name} maxLength={100} placeholder="Your full name" onChange={e=>setName(e.target.value)}/></label>
    <button disabled={!name.trim()} onClick={save}>Save name</button></div>
   <small>Set your name before finishing a course. Otherwise your verified email appears on the certificate. Issued certificates keep their original name.</small>
   <span role="status">{status}</span>
 </section>
}
export function DocumentView({award}:{award:Certificate}){
 const [canvas]=useState(()=>image(award))
 const [src]=useState(()=>canvas.toDataURL('image/png'))
 const [failed,setFailed]=useState(false)
 function downloadPNG(){
   setFailed(false)
   canvas.toBlob(blob=>{
     if(blob)downloadFile(blob,award.id,'png')
     else setFailed(true)
   },'image/png')
 }
 return <div className="credential"><img src={src} alt={'Certificate of completion for '+award.recipient+' · '+award.title+' · '+award.id}/>
 <button onClick={()=>downloadPDF(canvas,award.id)}>Download PDF</button>
 <button onClick={downloadPNG}>Download PNG</button>
 {failed&&<span role="alert">Could not export this image. Please try the PDF.</span>}
 <button onClick={()=>window.print()}>Print</button></div>
}
