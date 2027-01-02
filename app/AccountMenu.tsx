"use client"
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { type Session } from '@supabase/supabase-js'

import { client } from './supabase'
import {coursePath} from './storefront'
type Account = {
  admin: boolean
  courses: number
  members: {email: string, verified: boolean}[] | null
}
type Mode = 'login' | 'register' | 'forgot' | 'reset'

export default function AccountMenu() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [session,setSession] = useState<Session|null>(null)
  const [account,setAccount] = useState<Account|null>(null)
  const [mode,setMode] = useState<Mode>('login')
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const [loadError,setLoadError] = useState(false)
  const [attempt,retry] = useState(0)

  function open(next:Mode) {
    setMode(next)
    setMessage('')
    if (!dialog.current?.open) dialog.current?.showModal()
  }

  useEffect(()=>{
    if(new URLSearchParams(location.search).get('login')==='1')open('login')
    const {data:{subscription}} = client.auth.onAuthStateChange((event,current)=>{
      setSession(current)
      setAccount(null)
      if(event==='SIGNED_IN' || event==='SIGNED_OUT') setMessage('')
      if(event==='PASSWORD_RECOVERY') open('reset')
      if(event==='SIGNED_OUT') setMode('login')
    })
    return ()=>subscription.unsubscribe()
  },[])

  useEffect(()=>{
    if(!session) return
    let live=true
    setLoadError(false)
    client.rpc('lms_account').then(({data,error})=>{
      if(!live) return
      setLoadError(Boolean(error))
      setAccount(error?null:data)
    })
    return ()=>{live=false}
  },[session,attempt])

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=event.currentTarget
    const values=new FormData(form)
    const email=String(values.get('email')??'').trim()
    const password=String(values.get('password')??'')
    setBusy(true)
    setMessage('')
    try {
      if(mode==='reset'){
        const {error}=await client.auth.updateUser({password})
        if(error) throw error
        setMode('login')
        setMessage('Your password has been updated.')
      } else if(mode==='forgot'){
        const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin})
        if(error) throw error
        setMessage('If your account exists, check your email for a reset link.')
      } else if(mode==='register'){
        const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin}})
        if(error) throw error
        if(!data.session) setMessage('Check your email for a confirmation link. If you already have an account, log in.')
      } else {
        const {error}=await client.auth.signInWithPassword({email,password})
        if(error) throw error
        if(new URLSearchParams(location.search).get('login')==='1'){
          const target=new URLSearchParams(location.search).get('returnCourse')
          location.assign(target&&/^[a-z0-9-]{1,64}$/.test(target)?coursePath(target):'/learn')
        }
      }
      form.reset()
    } catch(err) {
      setMessage(err instanceof Error?err.message:'Please try again.')
    } finally {setBusy(false)}
  }

  async function logout(){
    setBusy(true)
    const {error}=await client.auth.signOut({scope:'local'})
    setBusy(false)
    if(error) return setMessage(error.message)
    dialog.current?.close()
  }
  const heading={login:'Welcome back', register:'Create your account',forgot:'Reset your password',reset:'Choose a new password'}
  const action={login:'Log in',register:'Create account',forgot:'Send reset link',reset:'Save password'}
  return <div className="actions">
    {session&&<a className="learning-link" href="/learn">My learning</a>}
    <button onClick={()=>open('login')}>{session?(!account&&!loadError?'Loading…':account?.admin?'Admin':'My account'):'Log in'}</button>
    {!session&&<button className="primary" onClick={()=>open('register')}>Get started <span className="arrow">→</span></button>}
    <dialog className="auth" ref={dialog} aria-labelledby="account-heading" onClose={()=>{dialog.current?.querySelector('form')?.reset();setMessage('')}}>
      <button className="close" aria-label="Close" onClick={()=>dialog.current?.close()}>×</button>
      <b>AI Career Wagon</b>
      {session&&mode!=='reset'?<>
        <h2 id="account-heading">{!account&&!loadError?'Loading account…':account?.admin?'Admin overview':'My account'}</h2>
        <p>{session.user.email}</p>
        {account?.admin&&<p><a className="learning-link" href="/admin">Manage courses →</a></p>}
        <a className="learning-link" href="/learn">{account?.admin?'My learning & enrollment':'My learning'} →</a>
        <p><a className="learning-link" href="/purchases">Purchases & invoices →</a></p>
        {loadError?<button onClick={()=>retry(attempt+1)}>Account unavailable. Retry</button>:!account?null:
        account.admin?<><h3>Latest registrations</h3><ul>{account.members?.map(member=><li key={member.email}>{member.email} · {member.verified?'Verified':'Pending'}</li>)}</ul></>:
        <p>{account.courses? 'Active enrollments: '+account.courses:'No active courses yet. Explore the course library to get started.'}</p>}
        <button className="primary" disabled={busy} onClick={logout}>Log out</button>
      </>:<>
        <h2 id="account-heading">{heading[mode]}</h2>
        <form onSubmit={submit} key={mode}>
          {mode!=='reset'&&<label>Email<input type="email" name="email" autoComplete="email" required/></label>}
          {mode!=='forgot'&&<label>Password<input type="password" name="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={mode==='login'?1:8} required placeholder={mode==='login'?'':'At least 8 characters'}/></label>}
          {mode==='login'&&<button type="button" disabled={busy} onClick={()=>open('forgot')}>Forgot password?</button>}
          {mode==='register'&&<small>We'll send a confirmation link to your email. Check your spam folder if it doesn't arrive. Review our <a href="/terms" target="_blank">terms</a> and <a href="/privacy" target="_blank">privacy policy</a>.</small>}
          <button type="submit" className="primary" disabled={busy}>{busy?'Please wait…':action[mode]}</button>
        </form>
        {mode!=='reset'&&<button disabled={busy} onClick={()=>open(mode==='login'?'register':'login')}>{mode==='login'?'Create an account':'Back to login'}</button>}
      </>}
      <p role="status">{message}</p>
    </dialog>
  </div>
}
