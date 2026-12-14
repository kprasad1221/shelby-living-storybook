// All geometry is made here. Use the workshop's pinned Three.js build.
import * as T from '../../dist/study/vendor/three.module.js'
import {place, contour, words} from '../../skills/letter-companion-speech/scripts/bubbles.mjs'
import {picnic} from './score.mjs'
import {petals} from '../../skills/design-companion-interactions/scripts/visit.mjs'

const by=id=>document.getElementById(id)
const stage=by('stage'), canvas=stage.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
const scene=new T.Scene(), camera=new T.OrthographicCamera(-3,3,3,-1,.1,30)
camera.position.set(0,2.67,8)
camera.lookAt(0,1.54,0)
const sky=new T.HemisphereLight(0xfff9eb,0xffd9c2,1.89)
const sun=new T.DirectionalLight(0xffecd0,2.05)
sun.position.set(-4,7,4)
const rim=new T.DirectionalLight(0xfff7cb,2.3)
rim.position.set(1,3,-4)
scene.add(sky,sun,rim)
const sphere=new T.SphereGeometry(1,32,22)
const small=new T.SphereGeometry(1,16,12)
const materials=new Map()
function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
function ball(parent,color,x,y,z,w,h,d){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.82}))
  const m=new T.Mesh(w<.32?small:sphere,materials.get(color))
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  parent.add(m)
  return m
}
const gold=0xe89c3f, cream=0xffe2aa, dark=0x402222, green=0x62943b
const root=group(scene), head=group(root,0,1.31,0), crown=group(head,0,.77,0)
const torso=ball(root,gold,0,.62,-.02,.77,.6,.61)
ball(root,cream,0,.59,.195,.62,.57,.48)
// Meet the two colors on one latitude. Overlapping ellipsoids produce
// a jagged hairline as the head moves.
for(const [color,from,to] of [[gold,0,1.21],[cream,1.21,Math.PI]]){
  const patch=ball(head,color,0,0,0,1.01,.858,.874)
  patch.geometry=new T.SphereGeometry(1,48,19,0,Math.PI*2,from,to-from)
}
const eyes=[],paws=[],leaves=[]
for(const d of [-1,1]){
  const ear=group(head,.76*d,.52,.015)
  ball(ear,0xcb7328,0,0,0,.33,.358,.23)
  ball(ear,0xffad88,0,.002,.158,.234,.245,.106)
  const leaf=group(crown,0,0,0)
  ball(leaf,d<0?green:0x92b947,0,.341,0,.175,.407,.084)
  ball(leaf,0xcee17b,0,.298,.081,.015,.246,.013)
  leaves.push(leaf)
  const cheek=ball(head,0xf19573,d*.622,-.156,.683,.143,.068,.035)
  cheek.rotation.y=.59*d
  const eye=group(head,.4*d,.022,.807)
  eye.rotation.y=.20*d
  ball(eye,dark,0,0,0,.151,.195,.064)
  ball(eye,0x7b4629,0,-.061,.022,.109,.107,.048)
  ball(eye,0x35201c,0,.019,.023,.123,.132,.057)
  ball(eye,0xfffff4,-.048,.085,.085,.039,.043,.014)
  ball(eye,0xffe3ac,.049,-.058,.078,.017,.017,.01)
  eyes.push(eye)
  paws.push(ball(root,0xfab75a,d*.65,.604,.464,.212,.242,.217))
  ball(root,0xbd672e,d*.437,.16,.259,.283,.16,.32)
}
ball(head,dark,0,-.08,.879,.08,.055,.04)
const mouth=ball(head,dark,0,-.211,.847,.117,.06,.034)
const tongue=ball(head,0xf77977,0,-.23,.88,.081,.04,.016)
const grin=new T.QuadraticBezierCurve3(new T.Vector3(-.137,-.166,.865),
  new T.Vector3(0,-.293,.884),new T.Vector3(.137,-.166,.865))
head.add(new T.Mesh(new T.TubeGeometry(grin,24,.012,8),materials.get(dark)))
const tail=group(root,.61,.38,-.32)
ball(tail,0xe08730,.32,.062,-.05,.324,.31,.29)
ball(tail,cream,.486,.16,-.04,.162,.184,.2)
const berry=group(scene)
ball(berry,0xc32949,0,0,0,.203,.19,.202)
ball(berry,green,0,.185,0,.104,.042,.118)
ball(berry,0x81ad46,.087,.224,0,.136,.029,.07).rotation.z=.41
ball(berry,0xffc4a2,-.077,.08,.162,.039,.034,.018)
const crumb=ball(head,0xb72141,.132,-.268,.844,.035,.046,.031)
const meadow=group(scene)
ball(meadow,0x9cbe69,0,-.21,-.75,2.37,.224,1.78)
const shade=document.createElement('canvas')
shade.width=shade.height=96
const paint=shade.getContext('2d')
const grad=paint.createRadialGradient(48,48,0,48,48,48)
grad.addColorStop(0,'#341d09ba')
grad.addColorStop(.55,'#341d0959')
grad.addColorStop(1,'#341d0900')
paint.fillStyle=grad
paint.fillRect(0,0,96,96)
const shadow=new T.Mesh(new T.PlaneGeometry(2.83,1.91),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}))
shadow.rotation.x=-Math.PI/2
shadow.position.y=.016
meadow.add(shadow)
for(let i=0;i<40;i++){
  const a=i*2.39996,r=1.52+.34*Math.cos(3*a)
  const x=r*Math.sin(a),z=r*.72*Math.cos(a)-.54
  if(Math.abs(x)<.99 && z>-.65)continue
  const tuft=group(meadow,x,-.065,z)
  for(const d of [-1,1])
    ball(tuft,i%2?0x83af41:0x699443,.049*d,.093,0,.048,.17,.026).rotation.z=-d*.48
  if(i%3===0)ball(tuft,i%2?0xffc33a:0xffefe2,0,.217,0,.063,.058,.059)
}
const daisy=group(meadow,-1.33,.61,.21)
ball(daisy,green,0,-.338,0,.022,.348,.022)
for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  ball(daisy,0xfff6de,.16*Math.sin(a),.16*Math.cos(a),0,.074,.128,.049).rotation.z=-a
}
ball(daisy,0xf0a129,0,0,.05,.105,.105,.065)
const bug=group(scene)
ball(bug,0xbb3924,0,0,0,.091,.079,.066)
ball(bug,dark,.061,.045,.041,.044,.043,.041)
const mouse=new T.Vector2(), ray=new T.Raycaster()
function pick(event){
  const box=canvas.getBoundingClientRect()
  mouse.set((event.clientX-box.left)/box.width*2-1,1-2*(event.clientY-box.top)/box.height)
  ray.setFromCamera(mouse,camera)
  const hit=ray.intersectObject(root,true)[0]
  if(!hit)return
  const p=head.worldToLocal(hit.point.clone())
  if(p.y>.28)return 'crown'
  if(Math.abs(p.x)<.32 && p.y>-.37 && p.y<.22)return 'nose'
}
canvas.addEventListener('pointermove',e=>{canvas.style.cursor=pick(e)?'pointer':''})
canvas.addEventListener('click',e=>{const key=pick(e);if(key)play.start(key)})
let w=0,h=0
function resize(){
  w=stage.clientWidth;h=stage.clientHeight
  const half=Math.max(2.2,2.04*h/w)
  camera.left= -half*w/h;camera.right=-camera.left;camera.top=half;camera.bottom=-half
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5))
  renderer.setSize(w,h,false)
}
new ResizeObserver(resize).observe(stage)
resize()
const point=new T.Vector3()
function project(node){
  node.getWorldPosition(point).project(camera)
  return {x:(1+point.x)*w/2,y:(1-point.y)*h/2}
}
// Draw six lightweight stamps around the projected head. Use the
// contact clock and discard the entire group on a change of owner.
const accent=by('accent'), ctx=accent.getContext('2d')
function drawPetals(p){
  const particles=p.name ? petals(p.key,p.level,p.age,p.reduced) : []
  accent.hidden=!particles.length
  if(!particles.length)return
  if(accent.width!==w*2 || accent.height!==h*2){
    accent.width=w*2
    accent.height=h*2
  }
  ctx.setTransform(2,0,0,2,0,0)
  ctx.clearRect(0,0,w,h)
  const center=project(head), radius=h/(2*camera.top)
  for(const flower of particles){
    const r=flower.size*radius*.092
    if(r<.3)continue
    ctx.save()
    ctx.translate(center.x+radius*flower.x,center.y+radius*flower.y)
    ctx.rotate(flower.angle)
    ctx.fillStyle=p.key==='berry'?'#e14463':p.key==='crown'?'#fffdf1':'#ffce45'
    ctx.strokeStyle=p.key==='crown'?'#cf8b35':'#fffbea'
    ctx.lineWidth=1.1
    ctx.beginPath()
    if(p.key==='crown'){
      for(let i=0;i<5;i++){
        ctx.moveTo(0,0)
        ctx.bezierCurveTo(-r*.85,-r*1.4,r*.85,-r*1.4,0,0)
        ctx.rotate(Math.PI*.4)
      }
    }else if(p.key==='nose'){
      ctx.moveTo(0,-r)
      for(let i=0;i<4;i++){
        ctx.quadraticCurveTo(r*.15,-r*.15,r,0)
        ctx.rotate(Math.PI*.5)
      }
    }else ctx.ellipse(0,0,.6*r,r,0,0,2*Math.PI)
    ctx.fill()
    ctx.stroke()
    if(p.key==='crown'){
      ctx.beginPath()
      ctx.arc(0,0,.29*r,0,Math.PI*2)
      ctx.fillStyle='#ffb11f'
      ctx.fill()
    }
    ctx.restore()
  }
}
function draw(p){
  const time=p.reduced?0:p.time
  // Advance the muzzle over planted feet. Only a hop lifts the root.
  root.position.set(p.x,p.y,0)
  head.position.z=p.z
  torso.position.z=-.02+p.z*.26
  shadow.material.opacity=1-.88*p.y
  torso.scale.y=.6*p.scale
  head.position.y=1.31+p.head+.66*(p.scale-1)+.011*Math.sin(2.8*time)
  head.rotation.set(p.nod,p.yaw,p.tilt)
  head.scale.x=1+.056*p.cheek
  eyes.forEach((eye,i)=>{
    const closure=i?p.eyes.right:p.eyes.left
    eye.scale.y=1-.926*closure
    eye.position.x=(i?.4:-.4)+.028*p.gaze
    eye.children.slice(-2).forEach(s=>s.visible=closure<.78)
    leaves[i].rotation.z=(i?-1:1)*(.95+.053*Math.cos(time*1.8+i))+.37*p.tail
    paws[i].position.z=.464+.58*p.z
    paws[i].position.y=.604+(i?p.pawR:p.pawL)
    paws[i].rotation.z=(i?-1:1)*(.32+p.smile*.46)
  })
  tail.rotation.z=.1+p.tail
  mouth.scale.y=.006+.115*p.smile
  mouth.visible=p.smile>.13
  tongue.visible=p.smile>.28
  tongue.scale.y=.052*p.smile
  tongue.position.y=-.22-.046*p.smile
  crumb.visible=p.mark>.02
  crumb.scale.set(.035*p.mark,.046*p.mark,.031*p.mark)
  berry.visible=p.fruit>.004
  if(berry.visible){
    mouth.getWorldPosition(point)
    berry.position.set(-1.32,.69,.87).lerp(point,p.reach)
    berry.position.z+=.16*p.reach*p.fruit
    berry.position.y-=.13*Math.sin(Math.PI*p.reach)
    berry.scale.setScalar(p.fruit)
  }
  bug.visible=['inspect','follow'].includes(p.idle)
  const fly=p.idle==='follow'&&!p.reduced
  bug.position.set(fly?-1.47*Math.cos(p.age*1.9):-1.47,fly?1.6+.35*Math.sin(p.age*2):.807,.36)
  renderer.render(scene,camera)
  drawPetals(p)
}

let play=picnic(), side, cue='', plan, previous, elapsed=0, serial
const speech=by('speech'), ink=by('ink'), strip=by('strip'), spoken=by('spoken')
function letter(p){
  const text=by('words').checked?p.text:''
  if(cue!==text || serial!==p.serial){
    serial=p.serial
    cue=text;side=null;ink.replaceChildren();elapsed=p.time
    spoken.textContent=text
    plan=words(text,1.5,{reduced:p.reduced})
    for(const entry of plan||[]){
      const span=document.createElement('span')
      span.textContent=entry.word
      ink.append(span,' ')
      entry.span=span
    }
  }
  if(strip.textContent && !text)strip.textContent=''
  speech.hidden=!text
  if(!text)return false
  const face=project(head), unit=h/(2*camera.top)
  const box=place({width:w,height:h,previous:side,
    ink:{w:speech.offsetWidth,h:speech.offsetHeight},
    face:{x:face.x-1.1*unit,y:face.y-unit*1.44,w:2.2*unit,h:2.33*unit},
    avoid:[berry,daisy,bug].filter(x=>x.visible).map(x=>{
      const q=project(x)
      return {x:q.x-28,y:q.y-28,w:56,h:56}
    }).concat({x:face.x-unit,y:face.y+.7*unit,w:unit*2,h:unit*.72})})
  if(!box){
    speech.hidden=true
    strip.textContent=text
    return true
  }
  if(strip.textContent)strip.textContent=''
  side=box.side
  speech.style.left=box.x+'px';speech.style.top=box.y+'px'
  speech.classList.toggle('dream',p.voice==='dream')
  speech.querySelector('path').setAttribute('d',contour(box.w,box.h,box.angle,p.voice))
  let visible=true
  for(const {span,start} of plan){
    const t=p.time-elapsed-start
    const alpha=p.reduced?1:Math.min(1,Math.max(0,t/.115))
    span.style.opacity=alpha
    span.style.transform='translateY('+(1-alpha)*3+'px)'
    visible=visible&&alpha===1
  }
  return visible
}
const offer=document.querySelector('[data-go="berry"]')
for(const button of document.querySelectorAll('[data-go]')){
  button.onclick=()=>play.start(button.dataset.go)
}
by('reset').onclick=()=>{play=picnic();cue='';previous=undefined;spoken.textContent=''}
by('still').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
by('still').onchange=()=>{cue=''}
document.addEventListener('visibilitychange',()=>{previous=undefined})
const names={crown:'Leaf pat',nose:'Nose',berry:'Berry',inspect:'Watching a beetle',sniff:'Smelling the flower',follow:'Following a visitor',dream:'A full belly'}
function tick(ms){
  if(document.hidden || !w || !h){previous=undefined;return}
  if(previous!==undefined && ms-previous<15)return
  const p=play.frame(previous===undefined?0:(ms-previous)/1000,{reduced:by('still').checked})
  previous=ms
  draw(p)
  const readable=letter(p)
  offer.disabled=play.phase==='chew'
  const label=play.phase==='offer'?'Withdraw':offer.disabled?'Tasting…':'Offer berry'
  if(offer.textContent!==label)offer.textContent=label
  const line=play.phase==='offer'?'Offering a berry':p.key?[names[p.key],'Level '+p.level,p.name,p.ending].filter(Boolean).join(' · '):
    (names[p.idle]||'Waiting in the clover')
  if(line!==by('line').textContent)by('line').textContent=line
  play.presented(p,readable)
}
renderer.setAnimationLoop(tick)
