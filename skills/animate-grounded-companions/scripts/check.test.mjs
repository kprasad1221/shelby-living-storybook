import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dance, blinkPair, measure} from './motion.mjs'

test('one look, alternating front pads, a quiet landing and paired lids', () => {
  for (const hz of [10,24,60]) {
    let blink=0, closures=0
    const frames=Array.from({length:Math.ceil(2.4*hz)+1},(_,i)=>{
      const time=i/hz, pose=dance(time)
      const pair=blinkPair(blink,pose.blink,1/hz)
      if (pair.closed>.7 && blink<=.7) closures++
      blink=pair.closed
      assert(!(pose.leftPaw*pose.rightPaw))
      return {time,pitch:pose.tilt,x:pose.yaw,...pair,planted:[0,0]}
    })
    const stats=measure(frames)
    assert.equal(stats.lidMismatch,0)
    assert.equal(closures,2)
    assert(stats.lateralTravel>.59 && stats.lateralTravel<.63)
    assert(stats.pitchTravel<.31)
    assert.equal(frames.at(-1).x,0)
    frames[5].left=.4
    frames[4].planted[1]=.01
    assert(measure(frames).lidMismatch>.1)
    assert.equal(measure(frames).soleDrift,.01)
    assert.throws(()=>measure([frames[0],frames[0]]))
  }
  assert.equal(dance(1.3,1,true).chest,0)
  assert(dance(1.3).chest>.19)
})
