import {test} from 'node:test'
import assert from 'node:assert/strict'
import {place,words,contour,intersects} from './bubbles.mjs'

test('keep the face, food and controls clear during an orbit',()=>{
  const ink={w:172,h:64}
  for(const [width,height] of [[320,420],[1365,768]]){
    const tray={x:0,y:height-76,w:width,h:76}
    let previous
    for(let i=0;i<51;i++){
      const face={x:10+(width-140)*i/50,y:160,w:120,h:100}
      const box=place({width,height,ink,face,avoid:[tray],previous})
      assert(box && box.x>=14 && box.x+ink.w<=width-14)
      assert(!intersects(box,face,14)&&!intersects(box,tray,14))
      previous=box.side
      assert(!contour(ink.w,ink.h,box.angle).includes('NaN'))
    }
  }
  assert.equal(place({width:165,height:200,ink,face:{x:0,y:0,w:30,h:40}}),null)
})
test('hold the last word for reading or choose a shorter reply',()=>{
  assert.equal(words('I saved a drop.',.49),null)
  assert(words('I saved a drop.',1).at(-1).start<=.29)
  assert(words('I saved a drop.',1,{reduced:true}).every(t=>t.start===0))
})
