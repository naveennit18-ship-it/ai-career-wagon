import Home from './Home'
import {redirect} from 'next/navigation'
import {coursePath} from './storefront'
import {publicCatalog} from './api/store'
import {liveAmount} from './api/payment/live/config'
export const dynamic='force-dynamic'
export default async function Page({searchParams}:{searchParams:Promise<{buy?:string}>}){
 const courses=await publicCatalog()
 const {buy}=await searchParams
 const selected=courses.find(c=>c.listed&&c.id===buy)
 if(selected)redirect(coursePath(selected.id))
 return <Home courses={courses} paid={courses.filter(c=>liveAmount(c)>0).map(c=>c.id)}/>
}
