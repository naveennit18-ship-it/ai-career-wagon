import type {View} from '../../../catalog'

export function credentials(){
 const key=process.env.RAZORPAY_LIVE_KEY_ID
 const secret=process.env.RAZORPAY_LIVE_KEY_SECRET
 const webhook=process.env.RAZORPAY_LIVE_WEBHOOK_SECRET
 if(!key||!/^rzp_live_[a-zA-Z0-9]+$/.test(key)||!secret||!webhook||
    webhook===secret||webhook===process.env.RAZORPAY_TEST_WEBHOOK_SECRET||
    secret===process.env.RAZORPAY_TEST_KEY_SECRET||!process.env.SUPABASE_SECRET_KEY)return null
 return {key,secret,webhook}
}

// An edit to a price or newly published course never silently enables a real sale.
export function liveAmount(course:View){
 if(!credentials()||process.env.RAZORPAY_LIVE_ENABLED!=='true'||!course.listed)return 0
 try{
   const prices=JSON.parse(process.env.RAZORPAY_LIVE_PRICES_INR||'{}')
   const price=Number(course.price.replaceAll(',',''))
   return Number.isSafeInteger(price)&&price>0&&price<=9999999&&prices?.[course.id]===price?price*100:0
 }catch{return 0}
}
