import {createHash} from 'node:crypto'

export function playbackDeadline(row:{expires_at:string|null}|null, now:number){
  if(!row) return 0
  const limit = Math.floor(now/1000)+300
  if(row.expires_at===null) return limit
  const end = Math.floor(Date.parse(row.expires_at)/1000)
  return end>Math.floor(now/1000) ? Math.min(end,limit) : 0
}

export function signedPlayer(library:string,key:string,video:unknown,expires:number){
  if(!/^[1-9]\d*$/.test(library)||!key||!expires||typeof video!=='string'||
    !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(video)) return null
  const token=createHash('sha256').update(key+video+expires).digest('hex')
  return `https://player.mediadelivery.net/embed/${library}/${video}?token=${token}&expires=${expires}`
}
