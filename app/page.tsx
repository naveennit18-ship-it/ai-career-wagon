import Home from './Home'
import {publicCatalog} from './api/store'
import {liveAmount} from './api/payment/live/config'
export const dynamic='force-dynamic'
export default async function Page(){
 const courses=await publicCatalog()
 return <Home courses={courses} paid={courses.filter(c=>liveAmount(c)>0).map(c=>c.id)}/>
}
