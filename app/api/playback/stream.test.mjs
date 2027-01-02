import test from 'node:test'
import assert from 'node:assert/strict'
import {playbackDeadline,signedPlayer} from './stream.ts'
import {createHash} from 'node:crypto'

test('missing, invalid and expired enrollments cannot play',()=>{
  for(const row of [null,{expires_at:'invalid'},{expires_at:new Date(1000).toISOString()}])
    assert.equal(playbackDeadline(row,1000),0)
})
test('links expire in five minutes or at enrollment expiration',()=>{
  assert.equal(playbackDeadline({expires_at:null},1000),301)
  assert.equal(playbackDeadline({expires_at:new Date(4000).toISOString()},1000),4)
})
test('only configured videos get signed links',()=>{
  const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
  const digest=createHash('sha256').update('example'+id+'301').digest('hex')
  assert.equal(signedPlayer('123','example',id,301),
    'https://player.mediadelivery.net/embed/123/'+id+'?token='+digest+'&expires=301')
  assert.equal(signedPlayer('123','',id,301),null)
  assert.equal(signedPlayer('123','example','../',301),null)
  assert.equal(signedPlayer('123','example',id,0),null)
})
