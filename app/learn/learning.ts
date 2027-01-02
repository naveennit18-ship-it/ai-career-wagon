export type Progress={
 course_id:string
 lesson:number
 position_seconds:number
 completed:boolean
 updated_at:string
}

export function summary(rows:Progress[],count:number){
 const recent=[...rows].sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at))[0]
 const done=new Set(rows.filter(r=>r.completed).map(r=>r.lesson))
 const remaining=Array.from({length:count},(_,i)=>i).filter(i=>!done.has(i))
 const next=recent&&!recent.completed?recent.lesson:remaining.find(i=>i>(recent?.lesson??-1))??remaining[0]??0
 return {next,finished:done.size,percent:Math.round(done.size*100/count),recent}
}

export function clock(seconds:number){
 return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
