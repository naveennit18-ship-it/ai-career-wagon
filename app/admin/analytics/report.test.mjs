import test from 'node:test'
import assert from 'node:assert/strict'
import {csv,istDay,summarize} from './report.ts'

test('IST day changes at 18:30 UTC',()=>{
 assert.equal(istDay(Date.parse('2027-01-01T18:29:59Z')),'2027-01-01')
 assert.equal(istDay(Date.parse('2027-01-01T18:30:00Z')),'2027-01-02')
})
test('manual enrollment and expired access are counted separately from gross captures',()=>{
 const day='2027-01-02'
 const report=summarize([{id:'ml',title:'ML'},{id:'empty',title:'Empty'}],
 [{day,students:52,verified:45}],
 [{day:'2027-01-01',course_id:'ml',sales:2,paise:490000},{day,course_id:'old',sales:1,paise:100}],
 [{day,course_id:'ml',active:true,certified:true,started:true,paid:false},
  {day,course_id:'ml',active:false,certified:false,started:false,paid:true}])
 assert.deepEqual(report.totals,{enrolled:2,active:1,certified:1,students:52,verified:45,sales:3,paise:490100})
 assert.equal(report.courses[0].started,1)
 assert.equal(report.courses[2].enrolled,0)
 assert.deepEqual(report.daily[0],{day:'2027-01-01',paise:490000,students:0,enrolled:0})
 assert.equal(report.daily[1].enrolled,2)
})
test('CSV quotes embedded punctuation and protects formula-like inputs',()=>{
 const file=csv([{day:'2027-01-02',email:'+test@example.invalid',course_id:'ml',active:true,certified:true,paid:false}],
 [{id:'ml',title:' =test,"ML"'}])
 assert.ok(file.includes("\u0027+test@example.invalid"))
 assert.ok(file.includes("\u0027 =test,\"\"ML\"\""))
 assert.ok(file.endsWith('"Active","Certified","No"'))
})
