import * as T from './vendor/three.module.js';
import {loadShelby,animateShelby,lightMeadow} from './hero.js';
import {createMeadowBackdrop} from './meadow-backdrop.js';
import {lipContactAnchor} from './face-pigment.js';
import {picnic,lateWind} from './picnic.js';
import {performancePose, freshMind} from './performance.js';
import {makeTouch} from './touch.js';
import {makeTreats} from './treats.js';
import {meadowLife} from './meadow-life.js';
import {story} from './story.js';
import {meadowSound} from './sound.js';

const by=id=>document.getElementById(id);
const canvas=by('scene'),stage=by('stage'),scene=new T.Scene();
const backdrop=createMeadowBackdrop(stage);
const camera=new T.PerspectiveCamera(26,1,.044,78),ray=new T.Raycaster();
const {clamp,damp}=T.MathUtils, reduce=matchMedia('(prefers-reduced-motion: reduce)');
const home={yaw:.521,pitch:.223,zoom:1},view={...home},desired={...home};
const origin=new T.Vector3(0,.9,-.12),eye=new T.Vector3();
const u={mode:'pet',time:0,last:0,quiet:0,still:reduce.matches,wind:0,mind:freshMind(new URLSearchParams(location.search).get('seed')??undefined),view,desired,
  note(s){if(s!==by('caption').textContent)by('caption').textContent=s;},
  tell(s){by('message').textContent=s;u.messageUntil=u.time+2.2;},
  reset(){Object.assign(desired,home);activity()},
  wake(){u.quiet=u.time;activity()}
};
let asset,skin,renderer,food,touch,meadow,life,lip,poseState,illustrate;
const sound=meadowSound(by('sound'),u);
u.sound=sound;
// Re-evaluate the actual surface under a fingertip or a lip after all shapes.
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
function onTriangle(anchor,rest=false){
  const {a,b,c,bary}=anchor;
  if(rest){
    const q=skin.userData.bind;
    A.fromBufferAttribute(q,a);B.fromBufferAttribute(q,b);C.fromBufferAttribute(q,c);
  }else{skin.getVertexPosition(a,A);skin.getVertexPosition(b,B);skin.getVertexPosition(c,C)}
  const n=T.Triangle.getNormal(A,B,C,new T.Vector3());
  const p=A.clone().multiplyScalar(bary.x).addScaledVector(B,bary.y).addScaledVector(C,bary.z);
  return {p:skin.localToWorld(p),n:n.transformDirection(skin.matrixWorld)};
}
function toAnchor(hit){
  if(!hit)return null;
  const {a,b,c}=hit.face;
  skin.getVertexPosition(a,A);skin.getVertexPosition(b,B);skin.getVertexPosition(c,C);
  const bary=T.Triangle.getBarycoord(skin.worldToLocal(hit.point.clone()),A,B,C,new T.Vector3());
  if(!bary)return null;
  return {a,b,c,bary};
}
function screen(p){
  const pt=p.clone().project(camera);
  return new T.Vector2((1+pt.x)*canvas.clientWidth*.5,(1-pt.y)*canvas.clientHeight*.5);
}
function aim(x,y){
  ray.setFromCamera(new T.Vector2(2*x/canvas.clientWidth-1,1-2*y/canvas.clientHeight),camera);
}
// An existing stroke may graze the silhouette. Bias the retry toward
// its last material point. A miss on the meadow still starts an orbit.
function pick(x,y,continuing=false){
  aim(x,y);
  const direct=toAnchor(ray.intersectObject(skin,false)[0]);
  if(direct||!continuing||!u.pet.point)return direct;
  const prev=screen(u.pet.point),v=prev.sub(new T.Vector2(x,y));
  const inset=Math.min(v.length(),clamp(canvas.clientWidth*.026,12,25));
  v.setLength(inset);aim(x+v.x,y+v.y);
  return toAnchor(ray.intersectObject(skin,false)[0]);
}
Object.assign(u,{screen,pick,onTriangle,aim,ray,camera,canvas,scene,lip:()=>onTriangle(lip)});
const pointers=new Map();let held,hover,pinch,lastTap=-10,lastPoint=[0,0],lastHover=-1;
function activity(){u.last=u.time;by('world').classList.remove('rest')}
function cancel(){
  if(held?.action==='touch')touch.end(true);
  if(held?.action==='fruit')food.end(true);
  held=null;pinch=null;hover=null;pointers.clear();
  touch.leave();canvas.classList.remove('over','handing');
}
function mode(key){
  if(!asset)return;
  if(key===u.mode&&key==='berry'&&u.food.phase!=='done')return;
  cancel();sound.cancel?.('mode');u.wake();u.mode=key;
  by('tray').hidden=key==='pet';
  for(const m of ['pet','berry'])by(m).setAttribute('aria-pressed',key===m);
  food.reset(key==='berry');touch.reset();
  if(key==='berry'&&(Math.cos(desired.yaw)<.67||desired.pitch>.62||desired.zoom<.84))u.reset();
  u.note(key==='pet'?'Shelby is ready for a pat.':'She spotted the berry.');
}
function point(e){
  const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]
}
function span(){const [a,b]=pointers.values();return Math.max(10,Math.hypot(a[0]-b[0],a[1]-b[1]))}
function bind(){
  by('pet').onclick=()=>mode('pet');by('berry').onclick=()=>mode('berry');
  by('home').onclick=()=>{cancel();u.reset()};
  by('help').onclick=()=>{cancel();by('book').showModal()};
  for(const b of document.querySelectorAll('[data-touch]'))b.onclick=()=>{
    by('book').close();mode('pet');u.reset();touch.pat(b.dataset.touch)
  };
  by('close').onclick=()=>by('book').close();
  by('book').onclick=e=>{if(e.target===by('book')&&e.offsetX<0)by('book').close()};
  by('full').hidden=!document.documentElement.requestFullscreen;
  by('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{u.tell('Full screen is unavailable in this view.')}
  };
  document.addEventListener('fullscreenchange',()=>by('full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen'));
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();activity();desired.zoom=clamp(desired.zoom*Math.exp(clamp(e.deltaY*(e.deltaMode===1?16:1)*.0011,-.28,.28)),.65,1.31)
  },{passive:false});
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    u.wake();hover=null;
    const [x,y]=point(e);
    pointers.set(e.pointerId,[x,y]);canvas.setPointerCapture(e.pointerId);
    if(pointers.size>1){
      canvas.classList.remove('handing');
      if(held?.action==='touch')touch.end(true);
      if(held?.action==='fruit')food.end(true);
      held=null;touch.leave();pinch={span:span(),zoom:desired.zoom};return
    }
    aim(x,y);const a=pick(x,y);
    let action='orbit';
    const inFront=group=>{const q=ray.intersectObject(group,true)[0];return q&&(!a||q.distance<onTriangle(a).p.distanceTo(camera.position))};
    if(u.mode==='berry'&&food.hit(x,y)){action='fruit'; food.begin(x,y)}
    else if(inFront(meadow.jar)){action='honey'}
    else if(inFront(meadow.basket)){action='basket'}
    else if(a){
      if(u.mode==='pet'||u.food.phase==='done'){
        if(u.mode==='berry'){
          sound.cancel?.('mode');food.reset(false);u.mode='pet';by('tray').hidden=true;
          by('pet').setAttribute('aria-pressed',true);by('berry').setAttribute('aria-pressed',false);
        }
        action='touch';touch.begin(a,x,y);canvas.classList.add('handing')}
      else action='offer';
    }else touch.leave();
    held={id:e.pointerId,x,y,travel:0,action,down:u.time};
  };
  canvas.onpointermove=e=>{
    const [x,y]=point(e);activity();
    if(pointers.has(e.pointerId))pointers.set(e.pointerId,[x,y]);
    if(pinch&&pointers.size>=2){desired.zoom=clamp(pinch.zoom*pinch.span/span(),.65,1.31);return}
    if(!held){
      if(e.pointerType!=='touch'&&u.mode==='pet')hover={x,y};
      else if(u.mode==='berry'){aim(x,y);canvas.classList.toggle('over',food.hit(x,y))}
      return
    }
    if(e.pointerId!==held.id)return;
    const dx=x-held.x,dy=y-held.y;
    held.travel+=Math.hypot(dx,dy);held.x=x;held.y=y;
    if(held.action==='orbit'){
      desired.yaw-=dx*.0068;desired.pitch=clamp(desired.pitch+dy*.005,.028,1.26);
    }else if(held.action==='touch'){
      touch.move(x,y,e.timeStamp,dx,dy)
    }else if(held.action==='fruit')food.move(x,y);
  };
  function release(e){
    pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
    if(!held||held.id!==e.pointerId)return;
    const {action,x,y,travel}=held;held=null;
    const aborted=e.type!=='pointerup';
    if(action==='touch'){touch.end(aborted);canvas.classList.remove('handing')}
    else if(action==='fruit')food.end(aborted);
    else if(!aborted&&travel<12){
      if(action==='basket')mode('berry');
      if(action==='honey'){if(u.mode!=='berry')mode('berry');food.honey()}
      if(action==='offer')food.offer();
      if(action==='orbit'){
        if(u.time-lastTap<.44&&Math.hypot(x-lastPoint[0],y-lastPoint[1])<30)u.reset();
        lastTap=u.time;lastPoint=[x,y];
      }
    }
  }
  for(const name of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(name,release);
  canvas.onpointerleave=()=>{hover=null;if(!held)touch.leave();canvas.classList.remove('over','handing')};
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();if(u.food.phase==='offer')food.withdraw()}});
  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if(e.repeat&&['p','c','t','enter','h','b','m'].includes(k))return;
    if(by('book').open||e.ctrlKey||e.metaKey||e.altKey)return;
    if((k==='enter'||k===' ')&&e.target.closest('button,summary,a'))return;
    const keys={arrowleft:()=>desired.yaw-=.23,arrowright:()=>desired.yaw+=.23,
      arrowup:()=>desired.pitch=clamp(desired.pitch+.12,.028,1.26),arrowdown:()=>desired.pitch=clamp(desired.pitch-.12,.028,1.26),
      home:u.reset,'=':()=>desired.zoom=Math.max(.65,desired.zoom-.09),'-':()=>desired.zoom=Math.min(1.31,desired.zoom+.09),
      m:()=>by('sound').click(),b:()=>mode('berry'),escape:()=>{if(u.food.phase==='offer')food.withdraw();else mode('pet')},
      h:()=>{if(u.mode!=='berry')mode('berry');food.honey()},
      enter:()=>u.mode==='pet'?pat('head'):food.offer(),p:()=>pat('head'),c:()=>pat('cheek'),t:()=>pat('tummy')};
    function pat(zone){if(u.mode!=='pet')mode('pet');touch.pat(zone)}
    if(k==='+')keys['=']();else if(keys[k])keys[k]();else return;
    activity();e.preventDefault()
  });
}
let previous=0,focus=0,cw=0,ch=0,lastFrame=0;
function tick(ms){
  if(!asset||document.hidden)return;
  if(ms-lastFrame<15)return;
  const dt=Math.min(.12,(ms-previous)*.001||.016);previous=lastFrame=ms;
  u.time+=dt;u.dt=dt;u.still=reduce.matches;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(w<1||h<1)return;
  if(w!==cw||h!==ch){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();cw=w;ch=h}
  for(const k of ['yaw','pitch','zoom'])view[k]=damp(view[k],desired[k],u.still?1000:10,dt);
  const {yaw,pitch,zoom}=view;
  const phone=w/h<1.04,small=h<530;
  const phoneScale=Math.max(1,1.06/camera.aspect);
  // Leave space for the berry tray even when the camera looks down.
  const high=T.MathUtils.smoothstep(pitch,.25,.95);
  const distance=8.53*zoom*phoneScale*(1+focus*(phone?.1:.39+high*.23));
  focus=damp(focus,u.mode==='berry'?(phone?.6:small?.36:.258):0,u.still?1000:7,dt);
  origin.y=1.02-(phone?.40:.17)*zoom-focus*zoom*(phone?1:.62);
  // At steep pitches the lip is nearest the bottom controls.
  origin.z=-.11+Math.max(0,1-zoom)*.7+high*.38;
  const liftPixels=Math.max(0,(phone?89:small?54:82)-h*.066+high*(phone?84:91));
  camera.setViewOffset(w,h,0,liftPixels*clamp(focus/(phone?.6:small?.36:.258),0,1),w,h);
  eye.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  camera.position.copy(origin).addScaledVector(eye,distance);camera.lookAt(origin);camera.updateMatrixWorld();
  backdrop.draw(yaw,pitch,u.still?0:u.time);
  if(hover&&!held&&u.time-lastHover>.041){
    const a=pick(hover.x,hover.y);if(a)touch.hover(a);else touch.leave();
    canvas.classList.toggle('handing',!!a);
    hover=null;lastHover=u.time
  }
  const wind=u.still?.1:lateWind(u.time);u.wind=wind;
  const air=u.still?0:u.time;
  scene.userData.breeze?.(air,wind,pitch);meadow.billow(air,wind);life.update(air,wind);
  if(scene.userData.sun)scene.userData.sun.intensity=2.12+wind*.13;
  touch.update();food.update();
  poseState=performancePose(u);u.emotion=poseState.emotion;
  const {values,face}=poseState;
  animateShelby(asset,values,face,dt);
  touch.show();food.show();sound.update();illustrate();
  if(u.time>u.messageUntil){by('message').textContent='';u.messageUntil=Infinity}
  by('world').classList.toggle('rest',u.mode==='pet'&&u.time-u.last>5.6&&!held);
  renderer.render(scene,camera);
}
async function start(){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  const boot=loadShelby();
  meadow=picnic(scene);
  if(gl){
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(1.8,devicePixelRatio||1,Math.sqrt(3250000/Math.max(1,innerWidth*innerHeight))));
    renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.96;
    await lightMeadow(scene,renderer);
  }else{
    backdrop.useBakedPlants();const {software}=await import('./software.js');
    renderer=software(canvas,()=>asset.group,()=>[life.root,food.root,touch.root],meadow.ground);
  }
  asset=await boot;skin=asset.skin;scene.add(asset.group);scene.updateMatrixWorld(true);
  lip=lipContactAnchor(skin);if(!lip)throw Error('The lip landmark is missing');
  u.asset=asset;u.gl=!!gl;
  touch=makeTouch(u);food=makeTreats(u);life=meadowLife(u);
  illustrate=story(u);bind();by('status').hidden=true;u.note('Shelby notices you beside her daisy.');
  renderer.setAnimationLoop(tick);
}
start().catch(err=>{console.error(err);by('status').innerHTML='The meadow could not open. <a href="../">Read the watercolor diary</a>';by('status').style.pointerEvents='auto'});
