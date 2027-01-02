// A layered model with two example outputs. All artwork is local.
export function Workshop(){
 return <svg className="workshop" viewBox="0 0 600 480" aria-hidden="true" fill="none">
 <defs>
  <linearGradient id="tile" x2=".85" y2="1"><stop stopColor="#c6bbff"/><stop offset=".46" stopColor="#8565ff"/><stop offset="1" stopColor="#4b19dd"/></linearGradient>
  <linearGradient id="edge"><stop stopColor="#7955f8"/><stop offset=".5" stopColor="#4c1fcd"/><stop offset=".53" stopColor="#3615ac"/><stop offset="1" stopColor="#704dfa"/></linearGradient>
  <linearGradient id="glass" x2="1" y2=".6"><stop stopColor="#f9f9ff"/><stop offset="1" stopColor="#b5a7fc"/></linearGradient>
  <filter id="shade" x="-40%" y="-50%" width="180%" height="220%"><feDropShadow dx="0" dy="14" stdDeviation="13" floodColor="#351c9c" floodOpacity=".19"/></filter>
  <path id="face" d="M-159 -11 -21 -82 Q0 -93 21 -82 L159 -11 Q180 0 159 11 L21 82 Q0 93 -21 82 L-159 11 Q-180 0 -159 -11Z"/>
  <path id="rim" d="M-169 0v21q0 6 10 11l138 71q21 11 42 0l138-71q10-5 10-11V0Z"/>
  <path id="star" d="M0 -56Q7 -8 56 0Q7 8 0 56Q-7 8 -56 0Q-7 -8 0 -56"/>
 </defs>
 <g stroke="#a99be9" strokeWidth="1.5" strokeDasharray="6 6">
 <path d="m21 289 276 146 282-146M27 172 297 33l272 140M294 39v383"/>
 <ellipse cx="302" cy="241" rx="286" ry="115" transform="rotate(-27 302 241)"/>
 </g>
 <g transform="translate(301 303)" filter="url(#shade)">
 {[0,-57,-114].map(y=><g key={y} transform={'translate(0 '+y+')'}>
 <use href="#rim" fill={y===-114?'url(#edge)':'#a495ed'}/>
 <use href="#face" fill={y===-114?'url(#tile)':'url(#glass)'} stroke="#fff" strokeWidth="2"/>
 <path d="m-146 27 38 20" stroke="#fff" strokeWidth="4" strokeLinecap="round"/>
 {[85,96,107].map(x=><circle key={x} r="3" cx={x} cy={99-x*.51} fill="white"/>)}
 </g>)}
 <g transform="translate(0 -110) scale(1.23 .82)" fill="white"><use href="#star"/><use href="#star" transform="translate(46 -38) scale(.39)"/><use href="#star" transform="translate(-46 32) scale(.26)"/></g>
 </g>
 <g filter="url(#shade)">
 <g transform="translate(33 122) rotate(-10)"><rect width="127" height="101" rx="19" fill="white"/><rect x="15" y="15" width="37" height="37" rx="11" fill="#e9e3ff"/>
 <path d="M30 26h-4v15h14V30l-5-5h-5m4 0v6h6M30 36h6" stroke="#6740e7" strokeWidth="2" strokeLinejoin="round"/>
 <path d="M19 67h87M19 81h58" stroke="#d3c9fa" strokeWidth="7" strokeLinecap="round"/></g>
 <g transform="translate(433 241) rotate(10)"><rect width="139" height="108" rx="19" fill="white"/>
 {[25,40,31,60,68].map((v,i)=><rect key={v} x={17+i*22} y={90-v} width="13" height={v} rx="4" fill={i<3?'#d6ccff':'#7950ed'}/>)}
 <path d="m17 51 25-16 25 7 35-25m-12 0h13v13" stroke="#2b2060" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></g>
 <g transform="translate(92 338) rotate(-10)"><rect width="83" height="61" rx="16" fill="#261958"/><path d="m27 21-10 10 10 9m28-19 10 10-10 9m-10-25-8 31" stroke="#d4ff83" strokeWidth="4" strokeLinecap="round"/></g>
 <circle cx="468" cy="97" r="27" fill="#d4fa83"/><path d="m457 98 7 7 15-16" stroke="#2a2056" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
 </g>
 <use href="#star" transform="translate(196 65) scale(.32)" fill="#8054fc"/><use href="#star" transform="translate(402 409) scale(.23)" fill="#7046eb"/>
 <circle cx="553" cy="169" r="7" fill="#ff8d53"/><circle cx="53" cy="285" r="6" fill="#8d75ed"/>
 </svg>
}

export function ProjectArt({id}:{id:string}){
 const chart=id==='ml'
 return <div className={'project-art '+(chart?'forecast':'')} aria-hidden="true">
 <svg viewBox="0 0 360 180" fill="none">
 <g stroke="white" opacity=".32">{Array.from({length:9},(_,i)=><circle key={i} cx="180" cy="90" r={56+i*14}/>)}</g>
 {chart?<g transform="rotate(-6 180 90)">
 <rect x="79" y="25" width="202" height="131" rx="16" fill="#fff9ee"/>
 {[26,45,34,48,67,58,76].map((h,i)=><rect key={h} x={99+i*24} y={138-h} width="17" height={h} rx="4" fill={i<5?'#ffc4a4':'#fe783a'}/>)}
 <path d="m107 92 24-24 24 13 24-16 24-18 24 8 28-19" stroke="#552147" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
 <circle cx="255" cy="36" r="6" fill="#552147"/></g>:
 <g transform="rotate(-9 175 88)">
 <rect x="100" y="27" width="123" height="129" rx="13" fill="#c4b5ff" transform="rotate(-8 160 90)"/>
 <rect x="112" y="20" width="123" height="136" rx="13" fill="white"/>
 <path d="M134 49h39" stroke="#6c43ed" strokeWidth="10" strokeLinecap="round"/>
 <path d="M134 73h79m-79 18h79m-79 18h55m-55 18h30" stroke="#d9ceff" strokeWidth="7" strokeLinecap="round"/>
 <g transform="rotate(17 229 98)"><path d="m251 119 30 30" stroke="#25155b" strokeWidth="16" strokeLinecap="round"/>
 <circle cx="226" cy="94" r="34" fill="#d6fa92" stroke="#25155b" strokeWidth="8"/><path d="M211 94h30m-15-15v30" stroke="#25155b" strokeWidth="5" strokeLinecap="round"/></g></g>}
 </svg></div>
}
