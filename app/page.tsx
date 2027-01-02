import Home from './Home'
import {publicCatalog} from './api/store'
export const dynamic='force-dynamic'
export default async function Page(){
 return <Home courses={await publicCatalog()}/>
}
