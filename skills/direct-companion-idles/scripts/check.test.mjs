import {test} from 'node:test'
import assert from 'node:assert/strict'
import {attention} from './attention.mjs'

function run(order, hz=30, pieces=1) {
  const a=attention()
  for(const action of order){
    if(action==='feed')for(let i=0;i<pieces;i++)a.feed(1/pieces)
    for(let i=0;i<2*hz;i++)a.advance(1/hz,{busy:true,pressure:action==='pat'?1:0})
  }
  let look
  for(let i=0;i<5*hz;i++)look=a.advance(1/hz)
  return {look,a}
}
test('one flower, matched windows, two histories and a fresh start',()=>{
  for(const hz of [10,30,60]){
    for(const route of [['wait','wait'],['feed','wait'],['wait','pat']])
      assert.equal(run(route,hz).look.kind,'inspect')
    for(const route of [['feed','pat'],['pat','feed']]){
      const {look,a}=run(route,hz)
      assert.equal(look.kind,'sniff')
      assert.equal(run(route,hz,4).look.kind,'sniff')
      const before=a.state
      a.advance(70,{visible:false})
      assert.deepEqual(a.state,before)
      assert.equal(a.advance(.01,{busy:true}),null)
    }
    const {look,a}=run(['feed','feed'],hz)
    assert.equal(look.kind,'dream')
    assert(look.length<=5)
    assert.equal(a.advance(.02,{pressure:.3}),null)
    assert(!attention().state.full)
  }
})
