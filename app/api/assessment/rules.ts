import {createHash} from 'node:crypto'
import type {Lesson} from '../../catalog'

export function version(l:Lesson){
 const content=l.kind==='quiz'?[l.passMark,l.questions.map(q=>[q.prompt,q.options,q.answer])]:[l.body]
 return createHash('sha256').update(JSON.stringify([l.kind,...content])).digest('hex')
}
export function grade(l:Lesson,answers:unknown){
 if(l.kind!=='quiz'||!Array.isArray(answers)||answers.length!==l.questions.length||
   !l.questions.every((q,i)=>Number.isInteger(answers[i])&&answers[i]>=0&&answers[i]<q.options.length))return null
 const correct=l.questions.filter((q,i)=>answers[i]===q.answer).length
 const score=Math.floor(100*correct/l.questions.length)
 return {score,state:score>=l.passMark?'passed':'retry'}
}
export type Result={lesson:number,version:string,state:string,course_id:string}
export function completed(lessons:Lesson[],done:number[],attempts:Result[]){
 return lessons.length>0&&lessons.every(l=>{
   if(l.kind==='reading'||l.kind==='video')return done.includes(l.key)
   return attempts.some(a=>a.lesson===l.key&&a.version===version(l)&&a.state===(l.kind==='quiz'?'passed':'approved'))
 })
}
