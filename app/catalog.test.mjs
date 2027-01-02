import test from 'node:test'
import assert from 'node:assert/strict'
import {validate,view} from './catalog.ts'
import {summary} from './learn/learning.ts'
const lesson={key:3,kind:'reading',title:'Read',heading:'Start',practice:'Try',body:'Enrolled only',video:''}
const video={...lesson,key:512,kind:'video',video:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',title:'Watch'}
const c={title:'Course',label:'AI',level:'Advanced',price:'1,200',hours:1,base:'#abcdef',glow:'#abc123',project:'Build',lessons:[lesson,video]}
test('module headings follow stable lessons and leave existing courses compatible',()=>{
 const entry={...c,lessons:[{...lesson,module:'  Evidence  '},video]}
 assert.equal(validate(entry,true),'')
 assert.deepEqual(view('rag',entry,true,false).modules,['Evidence',''])
 assert.deepEqual(view('rag',entry,true,true).modules,['Evidence',''])
 assert.ok(validate({...c,lessons:[{...lesson,module:'x'.repeat(91)}]},false))
})
test('drafts allow unfinished lessons but publishing requires content',()=>{
 assert.equal(validate(c,true),'')
 const draft={...c,lessons:[{...video,video:''}]}
 assert.equal(validate(draft,false),'')
 assert.ok(validate(draft,true))
 assert.ok(validate({...c,lessons:[lesson,lesson]},false))
 assert.ok(validate({...c,price:'-999'},true))
 assert.ok(validate({...c,lessons:[{...video,video:'../abc'}]},true))
})
test('public outline omits reading bodies and video identifiers',()=>{
 const outline=view('rag',c,true,false)
 assert.deepEqual(outline.topics,['Read','Watch'])
 assert.ok(!JSON.stringify(outline).includes(lesson.body))
 assert.ok(!JSON.stringify(outline).includes(video.video))
 assert.equal(view('rag',c,true,true).readings[0][1],lesson.body)
})
test('reordered lessons keep progress and removed lessons are ignored',()=>{
 const keys=view('rag',{...c,lessons:[video,lesson]},true,true).keys
 const records=[{lesson:3,completed:true},{lesson:0,completed:true}].filter(r=>keys.includes(r.lesson)).map(r=>({...r,lesson:keys.indexOf(r.lesson)}))
 assert.equal(summary(records,2).next,0)
 assert.equal(summary(records,2).percent,50)
})
