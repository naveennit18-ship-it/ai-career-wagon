import test from 'node:test'
import assert from 'node:assert/strict'
import {coursePath,projects,priceLabel} from './storefront.ts'
import {courses} from './courses.ts'

test('home and login share stable course links, including new admin-created courses',()=>{
 assert.equal(coursePath('rag'),'/courses/chat-with-your-documents')
 assert.equal(coursePath('ml'),'/courses/machine-learning-essentials')
 assert.equal(coursePath('new-course'),'/courses/new-course')
 assert.equal(new Set(courses.map(c=>coursePath(c.id))).size,courses.length)
 assert.equal(priceLabel('3,499'),'₹3,499')
})
test('each public exercise has a valid answer and helpful feedback',()=>{
 for(const exercise of Object.values(projects)){
  assert.ok(exercise.choices[exercise.answer])
  assert.ok(exercise.why.length>20)
 }
})
