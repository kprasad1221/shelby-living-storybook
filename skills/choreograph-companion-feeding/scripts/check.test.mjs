import {test} from 'node:test'
import assert from 'node:assert/strict'
import {styles, plate, bite, traceOpacity} from './bites.mjs'

test('18 meals, 42 accepted pieces, stale releases and withdrawn offers',()=>{
  let count=0
  for(const flavor of ['fresh','sour','favorite']) for(const honey of [false,true])
    for(const pieces of [1,2,4]) {
      const f=plate({flavor,pieces,honey})
      let dose=0
      while(f.left){
        const old=f.offer()
        assert(f.withdraw(old))
        const next=f.offer()
        assert.equal(next.honey,honey)
        assert.equal(next.piece,old.piece)
        assert.equal(f.contact(old),0)
        dose+=f.contact(next)
        count++
        assert.equal(f.contact(next),0)
        assert.equal(f.offer(),null)
        assert(!f.withdraw(next))
        assert(f.finish(next))
      }
      assert.equal(dose,1)
      assert.equal(f.phase,'done')
    }
  assert.equal(count,42)
})
test('two nibbles share a lip and a single piece',()=>{
  for(const style of styles) {
    const {duration}=bite(style,0)
    assert.equal(bite(style,0).size,1)
    assert.equal(bite(style,duration).size,0)
    if(style==='nibble'){
      assert.equal(bite(style,.4*duration).size,bite(style,.58*duration).size)
      assert(bite(style,.52*duration).closed<.35)
    }
  }
  assert.equal(traceOpacity(45),1)
  assert.equal(traceOpacity(101),0)
})
