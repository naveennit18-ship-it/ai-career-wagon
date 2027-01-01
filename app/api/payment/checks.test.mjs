import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import {signed,matches} from './checks.ts'
test('signature is bound to exact payload',()=>{
  const body='order_1|pay_1'
  const mac=createHmac('sha256','fixture').update(body).digest('hex')
  assert(signed(body,mac,'fixture'))
  assert(!signed(body+' ',mac,'fixture'))
  assert(!signed(body,mac,'wrong'))
  assert(!signed(body,null,'fixture'))
})
test('only captured matching payments pass',()=>{
  const order={order_id:'order_1',amount:149900}
  const payment={...order,id:'pay_1',currency:'INR',status:'captured',captured:true}
  assert(matches(order,'pay_1',payment))
  for(const patch of [{amount:1},{currency:'USD'},{captured:false},{status:'authorized'},{id:'pay_2'},{order_id:'order_2'}])
    assert(!matches(order,'pay_1',{...payment,...patch}))
})
