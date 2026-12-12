import * as T from './vendor/three.module.js';

import {makeEye} from './eyes.js';

const PI=Math.PI;
const openFrames=32;
const lipSeamY=.502;

// The berry touches the upper half of the mouth opening. Locate its skin
// triangle in the same undeformed chart as the paint, once at load time.
export function lipContactAnchor(skin) {
  const geometry = skin.geometry;
  const chart = geometry.getAttribute('uv1');
  if (!chart) return null;

  const position = geometry.getAttribute('position');
  const indices = geometry.index?.array;
  const count = indices?.length ?? position.count;
  const target = new T.Vector3(.5, (lipSeamY - .032) / 2.5, 0);
  const u = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3();
  const weights = new T.Vector3();
  const normal = new T.Vector3();
  let anchor = null;
  let frontmost = -Infinity;

  for (let i = 0; i < count; i += 3) {
    const a = indices ? indices[i] : i;
    const b = indices ? indices[i + 1] : i + 1;
    const c = indices ? indices[i + 2] : i + 2;
    u.set(chart.getX(a), chart.getY(a), 0);
    v.set(chart.getX(b), chart.getY(b), 0);
    w.set(chart.getX(c), chart.getY(c), 0);
    // A triangle crossing the angular seam at the back can cover the chart center.
    if (Math.max(u.x, v.x, w.x) - Math.min(u.x, v.x, w.x) > .5) continue;
    if (!T.Triangle.getBarycoord(target, u, v, w, weights)) continue;
    if (Math.min(weights.x, weights.y, weights.z) < 0) continue;

    u.fromBufferAttribute(position, a);
    v.fromBufferAttribute(position, b);
    w.fromBufferAttribute(position, c);
    if (T.Triangle.getNormal(u, v, w, normal).z <= 0) continue;
    const depth = u.z * weights.x + v.z * weights.y + w.z * weights.z;
    if (depth > frontmost) {
      anchor = {a, b, c, bary: weights.clone()};
      frontmost = depth;
    }
  }
  return anchor;
}

// The ink lies on a copy of the actual mouth/eyelid triangles. Sharing that
// topology and its shape keys keeps the seam attached even in profile.
function coating(skin,name,include,chart,mat,offset){
  const source=skin.geometry;
  const pos=source.getAttribute('position'),normal=source.getAttribute('normal');
  const restChart=source.getAttribute('uv1');
  const points=[],normals=[],uv=[],indices=[],original=[],seen=new Map();
  const tri=source.index?.array??Array.from({length:pos.count},(_,i)=>i);
  function sample(i){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    return {x,y,z,
      restT:restChart?restChart.getX(i)*2*PI-PI:Math.atan2(x,z-.52),
      restY:restChart?restChart.getY(i)*2.5:y};
  }
  function corner(id){
    if(seen.has(id))return seen.get(id);
    const i=original.length,p=sample(id);
    original.push(id);seen.set(id,i);
    const nx=normal.getX(id),ny=normal.getY(id),nz=normal.getZ(id);
    points.push(p.x+nx*offset,p.y+ny*offset,p.z+nz*offset);
    normals.push(nx,ny,nz);uv.push(...chart(p));return i;
  }
  for(let i=0;i<tri.length;i+=3){
    const a=tri[i],b=tri[i+1],c=tri[i+2];
    if(include(sample(a))||include(sample(b))||include(sample(c)))indices.push(corner(a),corner(b),corner(c));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
  g.morphTargetsRelative=true;
  if(source.morphAttributes.position){
    g.morphAttributes.position=source.morphAttributes.position.map(attribute=>{
      const vals=[];
      for(const j of original)vals.push(attribute.getX(j),attribute.getY(j),attribute.getZ(j));
      const a=new T.Float32BufferAttribute(vals,3);a.name=attribute.name;return a;
    });
  }
  const mesh=new T.Mesh(g,mat);mesh.name=name;
  if(skin.morphTargetDictionary)mesh.morphTargetDictionary={...skin.morphTargetDictionary};
  mesh.renderOrder=2;
  return mesh;
}
function mouthAtlas(){
  const cols=8,rows=8,w=256,h=128;
  const sheet=document.createElement('canvas');sheet.width=w*cols;sheet.height=h*rows;
  const ctx=sheet.getContext('2d');
  // The paired dimples and the lip use the same registered facial chart.
  const X=t=>(t+.50)*w, Y=y=>(.71-y)*h/.46;
  for(let i=0;i<openFrames*2;i++){
    const round=i>=openFrames,joy=i%openFrames/(openFrames-1),half=round?.046+.06*joy:.309-.020*joy;
    ctx.save();ctx.translate(i%cols*w,Math.floor(i/cols)*h);
    for(const side of [-1,1]){
      const x=X(.099*side),y=Y(.600);
      const wash=ctx.createRadialGradient(x,y-1.1,1,x,y,5.5);
      wash.addColorStop(0,'#512e30');wash.addColorStop(.64,'#774037');wash.addColorStop(1,'#ad584f24');
      ctx.fillStyle=wash;ctx.beginPath();ctx.ellipse(x,y,5.2,4.9,-.14*side,0,2*PI);ctx.fill();
    }
    // The top edge follows the measured pink-to-honey seam on the muzzle.
    // Both ends of the lower stroke taper into it before the hem folds under.
    const opening=.146*joy,top=lipSeamY,bottom=top-opening;
    const curve=(u,lower=false)=>{
      const taper=1-u*u;
      const seam=round?top-.054*joy+.078*joy*Math.sqrt(taper):top-.008*(1-u*u)+.006*Math.exp(-u*u*13)*(1-joy);
      const y=seam-(lower?opening*taper**(round?.5:.94):0);
      return [X(u*half),Y(y)];
    };
    const steps=24;
    ctx.beginPath();ctx.moveTo(...curve(-1));
    for(let j=1;j<=steps;j++)ctx.lineTo(...curve(2*j/steps-1));
    ctx.lineCap='round';ctx.strokeStyle='#754837';ctx.lineWidth=1.95+joy*.55;ctx.stroke();
    ctx.beginPath();ctx.moveTo(...curve(-1));
    for(let j=1;j<=steps;j++)ctx.lineTo(...curve(2*j/steps-1));
    for(let j=steps-1;j>=0;j--)ctx.lineTo(...curve(2*j/steps-1,true));
    ctx.closePath();
    const shade=ctx.createLinearGradient(0,Y(top),0,Y(bottom));
    shade.addColorStop(0,'#552938');shade.addColorStop(.55,'#8b3c46');shade.addColorStop(1,'#c07170');
    ctx.fillStyle=shade;ctx.fill();ctx.clip();
    const tongue=ctx.createLinearGradient(0,Y(bottom+.045),0,Y(bottom));
    tongue.addColorStop(0,'#ffaf9f');tongue.addColorStop(1,'#f38178');
    ctx.fillStyle=tongue;ctx.beginPath();
    ctx.ellipse(X(.012),Y(bottom+.003*joy),half*w*.66,Math.max(.003,.052*joy)*h/.46,0,0,2*PI);ctx.fill();
    ctx.restore();
  }
  const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
  map.repeat.set(1/cols,1/rows);
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;
  return {map,frame(n){map.offset.set((n%cols)/cols,(rows-1-Math.floor(n/cols))/rows);}};
}

export async function registerPigment(skin,group){
  const eyes=[makeEye(group.getObjectByName("Eye_L_Iris"),-1),makeEye(group.getObjectByName("Eye_R_Iris"),1)];
  const atlas=mouthAtlas();
  const mouth=coating(skin,'LipPigment',p=>p.z>.90&&p.restY>.234&&p.restY<.68&&Math.abs(p.restT)<.49,
    p=>[p.restT+.50,(p.restY-.25)/.46],
    new T.MeshBasicMaterial({map:atlas.map,transparent:true,depthWrite:false,toneMapped:false}),.003);
  group.add(mouth);
  let oldFrame=-1;
  return (state,dt)=>{
    const frame=(state.round?openFrames:0)+Math.round(T.MathUtils.clamp(state.joy,0,1)*(openFrames-1));
    let dirty=frame!==oldFrame;
    if(dirty){atlas.frame(frame);oldFrame=frame;}
    for (const eye of eyes) if (eye(state,dt)) dirty=true;
    return dirty;
  };
}
