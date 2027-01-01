import { createHmac, timingSafeEqual } from 'node:crypto'

export function signed(body:string, signature:unknown, secret:string) {
  if(typeof signature!=='string'||!/^[a-f0-9]{64}$/.test(signature)) return false
  const expected=createHmac('sha256',secret).update(body).digest()
  return timingSafeEqual(expected,Buffer.from(signature,'hex'))
}

export function matches(order:{order_id:string,amount:number}, id:string,
  payment:{id:string,order_id:string,amount:number,currency:string,status:string,captured:boolean}) {
  return payment.id===id && payment.order_id===order.order_id &&
    payment.amount===order.amount && payment.currency==='INR' &&
    payment.status==='captured' && payment.captured===true
}
