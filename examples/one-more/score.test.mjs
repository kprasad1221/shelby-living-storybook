import {test} from 'node:test'
import assert from 'node:assert/strict'
import {picnic} from './score.mjs'

function run(play,key,dt=.05,readable=true,reduced=false) {
  play.start(key)
  const poses=[]
  for(let i=0;play.cue && i<400;i++) {
    const p=play.frame(dt,{reduced})
    play.presented(p,readable && !!p.text && p.age>.35)
    if(p.name)poses.push(p)
    assert.equal(p.eyes.left,p.eyes.right)
    assert([p.head,p.y,p.yaw,p.fruit,p.smile,p.eyes.closed].every(Number.isFinite))
  }
  assert.equal(play.cue,null)
  assert(poses.length>4)
  return poses
}

test('seven actions reveal every opening and ending with and without words',()=>{
  for(const key of ['nose','crown','berry']) for(const dt of [1/60,1/24,.1]){
    const a=picnic(), b=picnic(), moves=[]
    for(let n=0;n<7;n++){
      const on=run(a,key,dt),off=run(b,key,dt,false)
      const shape=p=>[p.name,p.ending,p.yaw,p.head,p.y,p.fruit,p.eyes.left]
      assert.deepEqual(on.map(shape),off.map(shape))
      assert.equal(on[0].level,Math.min(3,n+1))
      moves.push(on[0])
    }
    assert.equal(new Set(moves.slice(0,4).map(p=>p.name)).size,4)
    assert.equal(new Set(moves.slice(2,5).map(p=>p.ending)).size,3)
    assert.equal(new Set(moves.slice(2,5).map(p=>p.text)).size,3)
  }
})

test('withdrawal, interruption, accents, hidden speech and a reduced visit',()=>{
  const a=picnic(),b=picnic()
  a.start('berry');a.frame(.1);a.start('berry')
  assert.equal(a.cue,null)
  assert.equal(run(a,'berry')[0].level,1)
  for(const play of [a,b]){
    run(play,'crown');run(play,'crown')
  }
  a.start('crown')
  const initial=a.frame(.05)
  for(let j=0;j<7;j++)a.start('crown')
  assert.equal(a.cue.accents,7)
  a.start('nose');a.presented(initial,true)
  assert.equal(a.cue.level,1)
  const retry=run(a,'crown')[0]
  assert.equal(retry.ending,initial.ending)
  const unseen=run(b,'crown',.05,false)[0]
  const next=run(b,'crown')[0]
  assert.equal(unseen.text,next.text)
  assert.notEqual(unseen.ending,next.ending)
  const still=run(a,'berry',.05,true,true)
  assert(still.every(p=>p.y===0 && p.tilt===0 && p.head===0))
})

test('each new visit can discover a flower, dessert and an interrupted nap',()=>{
  const a=picnic()
  function wait(seconds) {
    let p
    for(let j=0;j<seconds*20;j++){ p=a.frame(.05);a.presented(p,true) }
    return p
  }
  assert.equal(wait(5).idle,'inspect')
  run(a,'berry');run(a,'berry')
  const sleeping=wait(4)
  assert.equal(sleeping.idle,'dream')
  assert.equal(sleeping.voice,'dream')
  a.start('nose')
  assert.equal(wait(.2).idle,undefined)
})
