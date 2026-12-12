import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const load = name => import(pathToFileURL(resolve('dist/study', name + '.js')))
const T = await load('vendor/three.module')
const {makeTouch} = await load('touch')
const {makeTreats} = await load('treats')
const {freshMind, performancePose} = await load('performance')
const v = (x, y, z) => new T.Vector3(x, y, z)
const kinds = ['fresh', 'sour', 'favorite']
const byName = new Map()
const flavorKeys = kinds.map(flavor => ({dataset: {flavor}, setAttribute() {}}))
globalThis.document = {
  querySelectorAll: () => flavorKeys,
  getElementById(k) {
    if (!byName.has(k)) byName.set(k, {setAttribute() {}})
    return byName.get(k)
  }
}

const report={touches:[],picnics:[],poses:{},checks:{}}
function observe(u,scene){
  for(const entry of u.mind.log){
    if(entry.event!=='pose'||!entry.peak||!entry.exit||entry.pose==='resting') continue
    if((report.poses[entry.pose]?.visible||0)>=entry.visible)continue
    report.poses[entry.pose]={scene,at:entry.at,peak:entry.peakAt,visible:entry.visible,exit:entry.exit}
  }
}

function setup(mode) {
  const track = [], requests = [], camera = new T.PerspectiveCamera(26, 1.56, .044, 78)
  camera.position.set(4, 2, 7)
  camera.lookAt(v(0, .85, 0))
  camera.updateMatrixWorld()
  const u = {
    time: 0, dt: 1 / 60, quiet: 0, mode, mind: freshMind(11),
    note() {}, wake() { u.quiet = u.time }, scene: new T.Scene(), camera,
    view: {yaw: .521, pitch: .223, zoom: 1},
    canvas: {clientWidth: 928, clientHeight: 594, classList: {remove() {}}},
    sound: {play: k => requests.push(k), chime: k => requests.push('theme-' + k)},
    onTriangle: a => ({p: a.clone(), n: v(0, 0, 1)}),
    lip: () => ({p: v(0, .56, 1.38), n: v(0, 0, 1)}),
    screen(p) {
      const q = p.clone().project(camera)
      return new T.Vector2((q.x+1)*464, (1-q.y)*297)
    }
  }
  const touch = makeTouch(u), food = makeTreats(u)
  function step(seconds) {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      u.time += u.dt
      touch.update()
      if (mode === 'berry') food.update()
      const pose = performancePose(u)
      if (u.emotion !== pose.emotion) track.push(pose.emotion + '@' + u.time.toFixed(2))
      u.emotion = pose.emotion
      u.pose=pose
      if(mode==='berry') food.show()
      else touch.show()
    }
  }
  return {u, step, touch, food, requests, track}
}

const zones = {
  head: [.24,2.12,.63], cheek: [.77,.79,1.06], tummy: [.85,.247,.54],
  chin: [.06,.305,1.26], back: [.31,1.05,-.63], nose: [0,.58,1.48]
}
for (const duration of [.15,.8]) for (const [zone, point] of Object.entries(zones)) {
  const {u, touch, step, track, requests} = setup('pet')
  touch.begin(v(...point))
  assert.equal(u.pet.zone, zone)
  step(duration)
  touch.end()
  step(3.85)
  assert(!requests.includes('press'))
  report.touches.push({zone,duration,track,requests,intent:u.pet.intent,ending:u.pet.ending})
  observe(u,zone+' '+duration)
}

let cases = 0, bites = 0, pairs = 0
for (const button of flavorKeys) for (const honey of [false, true]) for (const count of [1,2,4]) {
  const {u, food, step, track, requests} = setup('berry')
  food.reset(true)
  button.onclick()
  if (honey) food.honey()
  if (count >= 2) byName.get('split').onclick()
  if (count === 4) byName.get('split').onclick()
  step(2)
  assert.equal(u.food.left, count)
  for (let i = 0; i < count; i++) {
    const start = requests.length
    food.offer()
    while (['offer','chew'].includes(u.food.phase)) {
      step(1 / 60)
      assert.ok(u.time < 30, 'Offer stalled')
    }
    assert.equal(u.food.left, count-i-1)
    step(.3)
    bites++
    if (requests.slice(start).join(',') === 'bite,coo') pairs++
  }
  step(2)
  cases++
  const events=u.mind.log.filter(e=>e.event==='bite')
  assert.equal(new Set(events.map(e=>e.piece)).size,count)
  assert.equal(events.length,count)
  assert.equal(requests.filter(x=>x==='second').length,honey?count:0)
  assert(!requests.includes('coo'))
  if(button.dataset.flavor==='sour'){
    const i=track.findIndex(x=>x.startsWith('surprised'))
    assert(i>=0&&track.slice(i+1).some(x=>x.startsWith('curious')))
  }
  report.picnics.push({flavor: button.dataset.flavor, honey, count, requests, track,events})
  observe(u,button.dataset.flavor+(honey?' honey ':' ')+count)
}
report.summary={cases,bites,pairs}
assert.deepEqual(report.summary,{cases:18,bites:42,pairs:0})
const tap=(r,zone,duration)=>{
  r.touch.begin(v(...zones[zone]));r.step(duration);r.touch.end();r.step(.06)
}
function visit(){
  const r=setup('pet'),m=r.u.mind,endings=[]
  for(const [i,duration] of [2.66,1.26,1.3].entries()){
    if(i===2){r.step(9);m.appetite=.16;m.meal=r.u.time-2}
    tap(r,'cheek',duration);endings.push([r.u.pet.approach,r.u.pet.ending])
    r.step(i?2.2:1.51)
  }
  assert.equal(endings[0][1],'follow')
  assert.equal(endings[1][0],'meet')
  assert(endings.slice(1).every(([,k])=>['tuck','rest'].includes(k)))
  assert.equal(r.requests.filter(s=>s==='murmur').length,1)
  return endings
}
report.checks.visits=visit()
assert.deepEqual(visit(),report.checks.visits)
for(const fast of [false,true]){
  const r=setup('pet')
  r.u.pick=()=>v(...zones.tummy);r.touch.begin(v(...zones.tummy))
  for(let i=0;i<11;i++){r.touch.move(0,0,i*102,fast?(-1)**i*14:6,0);r.step(.1)}
  r.touch.end();r.step(3)
  assert.equal(r.requests.includes('chuckle'),fast)
  assert.equal(r.u.pet.intent,fast?'tickle':'rub')
  observe(r.u,fast?'quick reversals':'single sweep')
}
{
  const r=setup('pet')
  tap(r,'head',.15);r.step(.98)
  assert(r.u.pose.face.left>.95&&r.u.pose.values[4]<.2)
  r.step(1.25);assert(r.u.pose.face.left<.2)
  r.touch.begin(v(...zones.cheek));r.step(.15);r.touch.end(true)
  r.step(.95);assert(!r.u.pet.patch||Math.abs(r.u.pet.patch.amount)<.001)
  report.checks.crownAndCancel=true
}
{
  const r=setup('pet');r.step(105);assert.equal(r.u.emotion,'dreaming')
  tap(r,'head',.21);r.step(2.86)
  assert.equal(r.u.emotion,'dreaming')
  observe(r.u,'quiet meadow')
  r.touch.begin(v(...zones.head));r.step(1.42)
  observe(r.u,'snooze, then a longer stroke')
  report.checks.sleep=r.u.pet.sleepy
}
{
  const r=setup('berry'),f=r.u.food
  r.food.reset(true);r.food.honey();byName.get('turn').onclick();r.step(1.7)
  const old=r.food.pieces[0].group
  const q=old.quaternion.clone(),center=old.position.clone()
  byName.get('split').onclick()
  for(const part of r.food.pieces){
    assert(q.angleTo(part.group.quaternion)<.00001)
    assert(part.group.position.distanceTo(center)<1e-6)
    assert.equal(part.group.scale.x,old.scale.x);assert(part.glaze.visible)
  }
  r.step(1.8);byName.get('split').onclick();r.step(1.8)
  const spare=r.food.pieces.slice(1).map(a=>a.group.position.clone())
  r.u.camera.position.set(-2,6,5);r.u.camera.lookAt(v(0,.8,0));r.u.camera.updateMatrixWorld();r.step(.87)
  r.food.offer();r.step(.37);r.food.withdraw();r.step(.6)
  assert.equal(f.left,4);assert(f.honey);assert.equal(f.phase,'ready');assert.equal(f.nextId,0)
  assert(!r.u.mind.log.some(e=>e.event==='bite'))
  assert(r.food.pieces.slice(1).every((p,i)=>p.group.position.distanceTo(spare[i])<1.e-6))
  r.food.offer();r.step(2.9);assert.equal(f.left,3)
  report.checks.turnSplitOrbitWithdraw=true
}
// Hold, interruption, and re-entry use the running implementations.
{
  const r=setup('pet')
  r.touch.begin(v(...zones.cheek))
  r.step(4.1)
  assert.equal(r.u.mind.log.filter(e=>e.event==='settle').length,1)
  r.touch.end()
  r.step(3.5)
  assert.deepEqual(r.requests.filter(k=>['murmur','question'].includes(k)),['murmur','question'])
  assert.equal(r.u.mind.log.filter(e=>e.event==='recovered').length,1)
  report.checks.heldCheekAndAnswer=true
}
for (const cancel of [true,false]) {
  const r=setup('berry'), {u,food,step}=r
  food.reset(true)
  byName.get('split').onclick()
  step(1.92)
  const from=u.screen(u.food.position), to=u.screen(u.lip().p)
  const begin=()=>{food.begin(from.x,from.y);food.move(to.x-16,to.y+3)}
  begin()
  step(.36)
  assert.equal(u.food.phase,'ready')
  food.move(from.x,from.y)
  step(.19)
  assert.equal(u.food.dwell,0)
  food.move(to.x,to.y)
  step(.38)
  if(cancel){
    food.end(true)
    step(4)
    assert.equal(u.food.left,2)
    assert.equal(u.food.phase,'ready')
    assert(!u.food.close&&!u.food.dragging)
  }else{
    step(.29)
    assert.equal(u.food.phase,'offer')
    step(5)
    food.end(false)
    step(2)
    assert.equal(u.food.phase,'ready')
    assert.equal(u.food.left,1)
    assert.equal(u.mind.log.filter(e=>e.event==='bite').length,1)
  }
}
report.checks.heldPieceReentryAndCancel=true
for(const [key,pose] of [['basking','content'],['shake','surprised']]){
  const r=setup('pet')
  r.u.mind.napDelay=43;r.u.mind.affection=1;r.u.mind.appetite=.01
  r.step(key==='basking'?24:31)
  r.u[key]=key==='basking'?1.69:2.36
  r.step(.24)
  assert.equal(r.u.emotion,pose)
  r.touch.begin(v(...zones.head))
  r.step(.16)
  assert.equal(r.u.emotion,'delighted')
}
report.checks.postMealIdlesInterruptible=true
assert.equal(Object.keys(report.poses).length,12)
assert(Object.values(report.poses).every(p=>p.visible>=.16))
console.log(JSON.stringify(report,null,2))
