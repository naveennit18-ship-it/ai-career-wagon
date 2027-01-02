import {client} from '../supabase'
export async function request(action:string,params:object={}){
 const {data}=await client.auth.getSession()
 if(!data.session)throw Error('Sign in with your admin account.')
 const response=await fetch('/api/admin',{method:'POST',headers:{
    Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'
 },body:JSON.stringify({action,...params})})
 const value=await response.json()
 if(!response.ok)throw Error(value.message||'Request failed.')
 return value
}
