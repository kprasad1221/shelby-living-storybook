import {test} from 'node:test'
import assert from 'node:assert/strict'
import {repertoire} from './rotation.mjs'

test('withdrawals, hidden speech, stale callbacks and a skipped landing', () => {
  const r=repertoire(17), options=['leaf','bud','seed']
  const reserve=()=>r.reserve('end',options)
  const old=reserve(), take=reserve()
  assert.equal(old.name,take.name)
  const tick=(ticket,t,active=true)=>r.present(ticket,t,{active,visible:t<.4,finish:t>=.45})
  for(let i=0;i<9;i++) { tick(old,i*.08); tick(take,i*.08,false) }
  assert(!old.seen && !take.seen)
  const skip=reserve()
  tick(skip,0);tick(skip,.1);tick(skip,.2);tick(skip,.95)
  assert(!skip.seen)
  const first=reserve()
  assert.equal(first.name,old.name)
  for(let i=0;i<7;i++)tick(first,i*.08)
  assert(first.seen)
  assert.notEqual(reserve().name,first.name)
  assert.throws(()=>r.reserve('end',['leaf']))
})

test('complete runs exhaust each pool at six playback rates', () => {
  const actions=['crown','nose','side','tail','fresh','sour','favorite']
  for(const dt of [1/60,1/30,.05,.094,.125,.13])for(let seed=0;seed<12;seed++){
    const r=repertoire(seed), choices=['rise','skip','snuggle','bow','shuffle']
    for(const key of actions){
      let last
      for(let round=0;round<2;round++){
        const seen=new Set()
        for(let k=0;k<choices.length;k++){
          const t=r.reserve(key,choices,{family:'dance'})
          assert.notEqual(t.name,last)
          for(let j=0;j*dt<2;j++){
            r.present(t,j*dt,{visible:j*dt>.3&&j*dt<.94,finish:j*dt>=1})
          }
          assert(t.seen)
          seen.add(t.name)
          last=t.name
        }
        assert.deepEqual(seen,new Set(choices))
      }
    }
  }
})
