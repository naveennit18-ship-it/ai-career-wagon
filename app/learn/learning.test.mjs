import test from 'node:test'
import assert from 'node:assert/strict'
import {summary,clock} from './learning.ts'
const row=(lesson,completed)=>({lesson,completed,updated_at:new Date(lesson*1000).toISOString()})
test('resume follows the most recent unfinished lesson',()=>{
 assert.equal(summary([],4).next,0)
 assert.equal(summary([row(3,false),row(0,true)],4).next,3)
 assert.equal(clock(605), '10:05')
})
test('completion advances, wraps to gaps and allows review',()=>{
 assert.equal(summary([row(0,true)],4).next,1)
 assert.equal(summary([row(0,true),row(3,true)],4).next,1)
 const full=summary([0,1,2,3].map(i=>row(i,true)),4)
 assert.equal(full.percent,100)
 assert.equal(full.next,0)
})
