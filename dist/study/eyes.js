import * as T from './vendor/three.module.js';

const tau = Math.PI * 2;

function stops(gradient, colors) {
  for (const [offset, color] of colors) gradient.addColorStop(offset, color);
  return gradient;
}

function ellipse(ctx, x, y, a, b, paint, tilt = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, a, b, tilt, 0, tau);
  ctx.fillStyle = paint;
  ctx.fill();
}

// The amber bed follows the cheek. Its edge darkens and rounds around the
// cornea while the lower part reflects the light coming off the meadow.
function amber(ctx) {
  ctx.fillStyle = stops(ctx.createLinearGradient(0,-1,0,1), [
    [0,'#b27c38'],[.22,'#ffd579'],[.60,'#ffe18c'],[.94,'#ffe7a4'],[1,'#eaab57']
  ]);
  ctx.fillRect(-1,-1,2,2);
  ctx.fillStyle = stops(ctx.createRadialGradient(-.09,.12,.44,0,0,1.006), [
    [0,'#ffdc8a00'],[.73,'#d3812c17'],[.89,'#b7592429'],[.955,'#98462460'],[1,'#883927b5']
  ]);
  ctx.fillRect(-1,-1,2,2);
}

function iris(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(.579,.723);
  const shade = ctx.createRadialGradient(0,.04,.92,0,.04,1.11);
  ellipse(ctx,0,.04,1.13,1.13,stops(shade,[[0,'#9d572d72'],[1,'#af642500']]));
  const brown = stops(ctx.createLinearGradient(0,-1,0,1), [
    [0,'#2e271e'],[.34,'#433b2a'],[.58,'#65513a'],[.79,'#937a53'],[.96,'#c9ab74'],[1,'#703728']
  ]);
  ellipse(ctx,0,0,1,1,brown);
  ctx.clip();
  // Fine radial striae are confined to the bottom crescent of the iris.
  for (let i=0;i<84;i++) {
    const a = Math.PI*i/84;
    const x = Math.cos(a), y = Math.sin(a);
    const radius = .65 + .093*Math.sin(30.3*i);
    ctx.strokeStyle = i%3===0?'#ffcb7757':'#79322846';
    ctx.lineWidth = .009+.005*Math.cos(i*7.6);
    ctx.beginPath();
    ctx.moveTo(x*radius,y*radius-.092);
    ctx.lineTo(x*.92,y*.92);
    ctx.stroke();
  }
  const center = stops(ctx.createRadialGradient(0,-.19,.22,0,-.15,.823), [
    [0,'#251e1b'],[.61,'#302923'],[.86,'#362d25'],[1,'#4a413404']
  ]);
  ellipse(ctx,0,-.14,.84,.88,center);
  ellipse(ctx,0,0,1,1,stops(ctx.createRadialGradient(0,0,.77,0,0,1),[
    [0,'#24122200'],[.65,'#33191c49'],[.9,'#40232cef'],[1,'#371a20']
  ]));
  // A large diffuse sky reflection sits under a warm, sharply focused glint.
  const windowLight = stops(ctx.createLinearGradient(0,-1,0,.22),[
    [0,'#fff8db34'],[.56,'#c9e3ff16'],[1,'#95caff00']
  ]);
  ellipse(ctx,-.18,-.56,1.04,.57,windowLight,-.25);
  const glow = stops(ctx.createRadialGradient(-.24,-.37,0,-.24,-.37,.49),
                     [[0,'#fff4c743'],[1,'#f6d49700']]);
  ellipse(ctx,-.24,-.37,.5,.5,glow);
  ellipse(ctx,-.196,-.353,.265,.270,'#fffbea');

  ctx.restore();
}

// The upper lid crosses the iris first. It has a shallow downward bow,
// unlike a happy squeeze. The lower lid moves only in the final quarter.
function upper(c){
  return .275-1.57*(1-T.MathUtils.smoothstep(c,0,.825));
}
function aperture(ctx, c) {
  const y=upper(c), bow=.34*c;
  const lower=(1-T.MathUtils.smoothstep(c,.71,1))*2.65;
  ctx.beginPath();
  ctx.moveTo(-1.05,y);
  ctx.quadraticCurveTo(0,y+bow,1.05,y);
  ctx.lineTo(1.05,y+lower);
  ctx.quadraticCurveTo(0,y+lower+bow,-1.05,y+lower);
  ctx.closePath();
  ctx.clip();
}
function softLid(ctx, c, laugh) {
  ctx.save();
  ctx.globalAlpha=T.MathUtils.smoothstep(c,.11,.62);
  const y=upper(c), bow=.34*c;
  const x=Math.min(.98-.21*c**6,Math.sqrt(Math.max(0,1-Math.min(y+.075,0)**2)));
  const end=y+bow*.5*(1-(x/1.05)**2);
  const center=2*y+bow-end-1.16*laugh*c**4;
  ctx.beginPath();
  ctx.moveTo(-x,end);
  ctx.quadraticCurveTo(0,center-.077,x,end);
  ctx.quadraticCurveTo(0,center+.085,-x,end);
  ctx.fillStyle='#422c26';
  ctx.fill();
  ctx.restore();
}

// One optical patch per eye. The transparent part of an eyelid reveals the
// underlying pink skin, so a closed eye has exactly the same light as the cheek.
export function makeEye(mesh, side) {
  const surface = document.createElement('canvas');
  surface.width=320;
  surface.height=448;
  const ctx=surface.getContext('2d');
  const texture=new T.CanvasTexture(surface);
  texture.colorSpace=T.SRGBColorSpace;
  texture.flipY=false;
  texture.anisotropy=4;
  const m=mesh.material;
  m.map.dispose();
  m.map=texture;
  m.transparent=true;
  m.depthWrite=false;
  m.alphaTest=.002;
  m.roughness=.32;
  m.envMapIntensity=.25;
  mesh.renderOrder=1;
  // Pull the corneal cap back as a pink lid closes so the happy crease
  // rests against the cheek, even in profile.
  const g=mesh.geometry,{uv,normal}=g.attributes;
  const delta=new T.BufferAttribute(new Float32Array(uv.count*3),3);
  for(let i=0;i<uv.count;i++){
    const r2=(2*uv.getX(i)-1)**2+(2*uv.getY(i)-1)**2;
    const depth=-.028*Math.max(0,1-r2)**1.37;
    delta.setXYZ(i,depth*normal.getX(i),depth*normal.getY(i),depth*normal.getZ(i));
  }
  delta.name='CloseLid';g.morphTargetsRelative=true;
  g.morphAttributes.position=[delta];mesh.updateMorphTargets();
  const state={blink:0,up:0,berry:0,look:0,laugh:0};
  let last='';
  return function paint(face, dt) {
    const damp = (key, target, speed) => {
      const next=T.MathUtils.damp(state[key],target,face.still?1200:speed,dt);
      state[key]=Math.abs(next-target)<.001?target:next;
      return Math.round(state[key]*100)/100;
    };
    const raw=damp('blink',side<0?face.left:face.right,48);
    const closed=raw>.935?1:raw;
    const up=damp('up',face.up,16);
    const berry=damp('berry',face.fruit,16);
    const look=damp('look',face.look??0,13);
    const laugh=damp('laugh',face.laugh||0,19);
    const key=[closed,up,berry,look,laugh].join(',');
    if(key===last)return false;
    last=key;
    mesh.morphTargetInfluences[mesh.morphTargetDictionary.CloseLid]=closed;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,surface.width,surface.height);
    ctx.setTransform(160,0,0,224,160,224);
    ctx.save();
    if(closed>.001)aperture(ctx,closed);
    amber(ctx);
    if(closed<.94) {
      ctx.save();

      iris(ctx,-.168*side-.095*berry*side+.262*look,.023-.294*up+.093*berry+.472*closed);
      ctx.restore();
    }
    ctx.restore();
    if(closed>.08)softLid(ctx,closed,laugh);
    texture.needsUpdate=true;
    return true;
  };
}
