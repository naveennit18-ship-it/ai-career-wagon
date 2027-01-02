import test from 'node:test'
import assert from 'node:assert/strict'
import {completed,version,grade} from './rules.ts'
import {view,validate} from '../../catalog.ts'

const base={key:1,kind:'reading',title:'Intro',body:'Read this',practice:'',heading:'',video:''}
const quiz={...base,key:2,kind:'quiz',body:'',passMark:70,questions:[0,1,0].map((answer,i)=>({prompt:'Question '+i,options:['Yes','No'],answer}))}
const project={...base,key:3,kind:'assignment',body:'Write a summary.'}
const lessons=[base,quiz,project]
const c={title:'Course',label:'AI',level:'Advanced',price:'1200',hours:1,base:'#abcdef',glow:'#abc123',project:'Build',lessons}
const pass={state:'passed',version:version(quiz),lesson:2}
const approved={state:'approved',version:version(project),lesson:3}

test('grading checks every choice and compares the exact pass threshold',()=>{
 assert.deepEqual(grade(quiz,[0,1,0]),{state:'passed',score:100})
 assert.deepEqual(grade(quiz,[0,1,1]),{state:'retry',score:66})
 assert.equal(grade({...quiz,passMark:66},[0,1,1]).state,'passed')
 for(const invalid of [[0],[0,1,2],[0,1,'0'],[0,null,0],null])assert.equal(grade(quiz,invalid),null)
})
test('draft validation allows unfinished work but publishing needs distinct choices',()=>{
 assert.equal(validate(c,true),'')
 const broken={...c,lessons:[{...quiz,questions:[{prompt:'Pick',options:['No',' no '],answer:0}]}]}
 assert.equal(validate(broken,false),'')
 assert.ok(validate(broken,true))
 assert.ok(validate({...c,lessons:[{...quiz,passMark:0}]},true))
})
test('learners see no answer keys and public visitors see no questions or submissions',()=>{
 const student=view('sample',c,true,true)
 assert.equal(student.quizzes[1].questions.length,3)
 assert.equal('answer' in student.quizzes[1].questions[0],false)
 const preview=view('sample',c,true,false)
 assert.deepEqual(preview.quizzes,[])
 assert.deepEqual(preview.readings,[])
})
test('manual lesson flags cannot substitute for passed quizzes or approved assignments',()=>{
 for(const state of ['pending','revise','retry'])assert.equal(completed(lessons,[1,2,3],[pass,{...approved,state}]),false)
 assert.equal(completed(lessons,[1,2,3],[approved]),false)
 assert.equal(completed(lessons,[],[pass,approved]),false)
 assert.equal(completed(lessons,[1],[pass,approved]),true)
 assert.equal(completed([],[],[]),false)
})
test('reordering preserves results and changed assessment content requires fresh work',()=>{
 assert.equal(completed([...lessons].reverse(),[1],[pass,approved]),true)
 assert.equal(completed([base,quiz,{...project,body:'New task'}],[1],[pass,approved]),false)
 assert.equal(completed([{...quiz,passMark:90}],[1],[pass]),false)
})
