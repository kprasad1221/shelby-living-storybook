import {test} from 'node:test'
import assert from 'node:assert/strict'
import {visit, anchor, dwell, petals} from './visit.mjs'

test('one owner, one level entry, an accent during the finale', () => {
  const s=visit()
  const old=s.begin('sweet',{food:true})
  s.end(old)
  assert.equal(s.accept(old),false)
  assert.equal(s.level('sweet'),0)
  for (const [i,key] of ['belly','back','flank'].entries()) {
    const cue=s.begin(key)
    assert(s.accept(cue))
    assert(!s.accept(cue))
    assert.equal(cue.level,i+1)
  }
  const finale=s.current
  for(let i=0;i<7;i++) assert.equal(s.begin('back'),finale)
  assert.equal(finale.accents,7)
  const nose=s.begin('nose')
  assert(!s.end(finale))
  assert(s.owns(nose))
  assert.equal(nose.level,1)
  assert.equal(s.level('side'),3)
})

test('rest classification and a moving anchor share weights', () => {
  const uvw=[.25,.5,.25], tri=[0,1,2]
  assert.deepEqual(anchor([[0,0,0],[1,0,0],[0,1,0]],tri,uvw),[.5,.25,0])
  assert.deepEqual(anchor([[0,0,0],[1,0,2],[0,1,0]],tri,uvw),[.5,.25,1])
  assert.throws(()=>anchor([],tri,[1,1,1]))
  const near=dwell()
  const fired=[.55,.49,.36,.49,.6,.51,.49,.5,.5].map((v,i)=>near(v,i*.2))
  assert.deepEqual(fired,[false,false,false,false,false,false,false,true,false])
})

test('level two accents leave the face clear, then disappear',()=>{
  assert.deepEqual(petals('nose',1,.68),[])
  assert.deepEqual(petals('nose',2,.68,true),[])
  const dots=petals('crown',2,.68)
  assert.equal(dots.length,6)
  assert(dots.every(p=>Math.abs(p.x)>1 && p.size>0 && p.size<=1))
  assert.deepEqual(petals('crown',3,1.32),[])
})
