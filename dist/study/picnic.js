import * as T from './vendor/three.module.js';
const {sin,cos,PI,pow,abs,max,min,exp}=Math;
const ramp=(lo,hi,n)=>T.MathUtils.smoothstep(n,lo,hi);
const tau=2*PI;
export function piece(parent,geometry,material,at=[0,0,0]) {
  const m=new T.Mesh(geometry,material);m.position.set(...at);parent.add(m);return m;
}
export const matte=(color,roughness=.84)=>new T.MeshStandardMaterial({color,roughness});
const ball=new T.SphereGeometry(1,14,10);
export function oval(parent,material,center,size) {
  const m=piece(parent,ball,material,center);m.scale.set(...size);return m;
}
export function cord(parent,pts,r,material,n=16,sides=7){
  return piece(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,sides,false),material);
}
export function lateWind(t){
  const pulse=Math.max(0,sin(t*.56+.34)+.21*cos(t*.38));
  return .23+.55*pulse*pulse+.095*sin(1.43*t);
}
// Warp and weft each cross just half the checks. The two narrow running
// stitches sit inside the turned hem, which follows the geometry of the cloth.
function gingham(){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1440;
  const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  let seed=723;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const data=g.createImageData(w,h),pixels=data.data;
  const dyes=[[255,237,204],[239,153,125],[188,74,65]];
  const warp=Array.from({length:w},(_,i)=>2.8*sin(i*1.69)+5*(rand()-.5));
  for(let y=0,i=0;y<h;y++){
    const thread=3.8*cos(y*1.64)+5*(rand()-.5),v=y/48;
    for(let x=0;x<w;x++,i+=4){
      const a=(x/48|0)%2,b=(v|0)%2,dist=min(x,w-1-x,y,h-1-y);
      const dye=dist<10?[191,83,66]:dist<30?[246,184,139]:dyes[a+b];
      const tooth=warp[x]+thread+11*(rand()-.5)+4*sin(x*1.57+y*1.57)+3*sin(x*.12)*sin(y*.08);
      for(let k=0;k<3;k++)pixels[i+k]=dye[k]+tooth;
      pixels[i+3]=255;
    }
  }
  g.putImageData(data,0,0);
  g.strokeStyle='#ffefd3';g.lineWidth=2.6;g.setLineDash([7,5]);g.strokeRect(18,18,w-36,h-36);
  g.strokeStyle='#a55b4c';g.lineWidth=1.6;g.strokeRect(25,25,w-50,h-50);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}
function makeCloth(parent){
  const geo=new T.PlaneGeometry(1,1,112,106),pos=geo.attributes.position;
  const color=[],base=[],weights=[],wrinkles=[];
  for(let i=0;i<pos.count;i++){
    let u=2*pos.getX(i),v=-2*pos.getY(i);
    const edge=max(abs(u),abs(v)),corner=pow(abs(u*v),5);
    const x=2.59*u-.104*corner*Math.sign(u)+.058*edge*edge*sin(v*7+1.41*u);
    const z=2.41*v-.083*corner*Math.sign(v)+.047*edge*edge*sin(u*10+2*v)-.16;
    const r=Math.hypot(x/.98,(z+.24)/1.70);
    const released=ramp(.88,1.56,r);
    const ridges=.017*sin(14*x+2.3*cos(4*z))*cos(3*z+x*2)+.021*cos(12*z+4*sin(2*x))+.009*sin(26*x+2*z);
    const h=.007+released*(.052+ridges+.08*corner+.027*ramp(.96,.992,edge));
    pos.setXYZ(i,x,h,z);
    base.push(h);weights.push(released*(.005*edge+.035*corner+.013*ramp(.91,.995,edge)));
    wrinkles.push(4.12*x+3*z);
    const light=.91+.06*sin(x*3+z*1.4)+.04*sin(z*3.2-x)+released*ridges*2.35;
    const dark=(dx,dz,sx,sz)=>exp(-((x-dx)**2/sx+(z-dz)**2/sz));
    const contact=.65*dark(2.16,.11,.065,.062)+.75*dark(1.43,-.79,.18,.17)+.51*dark(-1.52,-.90,.286,.2)
      +.42*dark(1.92,.77,.022,.022)+.39*dark(1.705,.922,.02,.021)+.35*dark(1.81,1.12,.017,.018);
    const shade=(1-contact-.32*(1-ramp(.69,1.28,r))-.075*edge**2)*light;
    color.push(shade*1.07,shade,shade*.956);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.computeVertexNormals();
  const cloth=piece(parent,geo,new T.MeshStandardMaterial({map:gingham(),vertexColors:true,roughness:.92,side:T.DoubleSide}));
  cloth.receiveShadow=true;cloth.name='Folded cotton • picnic square';
  // The underside is slightly darker, so there is thickness at low angles.
  const under=piece(parent,geo,new T.MeshBasicMaterial({color:0x965742,side:T.DoubleSide}));
  under.position.y=-.011;
  const edgePoints=[],edgeIndex=[],hem=new T.MeshBasicMaterial({color:0xe9b98f,side:T.DoubleSide});
  const ids=[];
  for(let i=0;i<=112;i++)ids.push(i);
  for(let i=1;i<=106;i++)ids.push(113*i+112);
  for(let i=111;i>=0;i--)ids.push(106*113+i);
  for(let i=105;i>=0;i--)ids.push(113*i);
  ids.push(0);
  ids.forEach((id,i)=>{
    for(const offset of [0,-.011])edgePoints.push(pos.getX(id),pos.getY(id)+offset,pos.getZ(id));
    const k=2*i;if(i)edgeIndex.push(k-2,k-1,k,k,k-1,k+1);
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(edgePoints,3));g.setIndex(edgeIndex);g.computeVertexNormals();
  piece(parent,g,hem);
  const side=g.attributes.position;
  return (t,wind)=>{
    for(let i=0;i<pos.count;i++)pos.setY(i,base[i]+wind*weights[i]*(.85+.74*Math.sin(t*2.9-wrinkles[i])+.24*Math.sin(t*5.14-wrinkles[i]*.5)));
    ids.forEach((id,i)=>{side.setY(i*2,pos.getY(id));side.setY(i*2+1,pos.getY(id)-.011)});
    pos.needsUpdate=true;side.needsUpdate=true;
  };
}
function picnicThings(group){
  const jar=new T.Group();group.add(jar);jar.position.set(2.16,.069,.11);jar.name='Wildflower honey';
  const glass=new T.MeshPhysicalMaterial({color:0xf0a324,roughness:.19,clearcoat:.86,clearcoatRoughness:.155});
  const profile=[[.002,.006],[.167,.006],[.192,.019],[.206,.06],[.202,.255],[.187,.30],[.158,.319],[.15,.352],[.179,.37],[.18,.394],[.12,.4],[.001,.4]];
  const amber=piece(jar,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),36),glass);
  amber.castShadow=true;amber.userData.pick='honey';
  const cotton=matte(0xffe0a1),twine=matte(0x99582a),gleam=new T.MeshBasicMaterial({color:0xffefbc});
  for(const y of [.034,.332,.356,.39])piece(jar,new T.TorusGeometry(y<.1?.184:.163,.012,8,40),y===.332?twine:cotton,[0,y,0]).rotation.x=PI*.5;
  const cover=piece(jar,new T.CylinderGeometry(.184,.195,.055,30),cotton,[0,.405,0]);cover.castShadow=true;
  const cap=new T.CylinderGeometry(.174,.212,.096,54,3,true);
  const a=cap.attributes.position;
  for(let i=0;i<a.count;i++){const f=sin(Math.atan2(a.getX(i),a.getZ(i))*9.0),k=1+f*.065;a.setXYZ(i,a.getX(i)*k,a.getY(i)+f*.019,a.getZ(i)*k)}
  cap.computeVertexNormals();piece(jar,cap,cotton,[0,.362,0]);
  for(const side of [-1,1])cord(jar,[[0,.352,.186],[side*.074,.388,.212],[side*.092,.336,.212],[0,.351,.186],[side*.065,.268,.218]],.009,twine);
  oval(jar,gleam,[-.083,.206,.183],[.012,.053,.006]);oval(jar,gleam,[-.086,.125,.181],[.009,.011,.006]);
  const berry=matte(0xbe3c49,.54),red=matte(0xef6952,.5),blue=matte(0x4d5280,.55),green=matte(0x6c974a);
  // Wicker rim, wrapped bands and arched handle.
  const basket=new T.Group();group.add(basket);basket.position.set(1.40,.067,-.79);basket.name='Berry basket';
  const wicker=matte(0xad6734),straw=matte(0xe7ad59);
  piece(basket,new T.CylinderGeometry(.382,.316,.331,40),wicker,[0,.173,0]).castShadow=true;
  for(let i=0;i<9;i++)piece(basket,new T.TorusGeometry(.321+i*.009,.021,6,32),i%3?straw:wicker,[0,.028+i*.037,0]).rotation.x=PI/2;
  for(let i=0;i<20;i++){
    const x=cos(tau*i/20),z=sin(tau*i/20);
    cord(basket,[[x*.321,.007,z*.321],[x*.353,.14,z*.353],[x*.39,.33,z*.39]],.014,wicker,5,5);
  }
  for(let k=0;k<2;k++){
    const arc=Array.from({length:25},(_,i)=>{
      const a=PI*i/24;
      return [.382*cos(a),.319+.474*sin(a),.084*cos(a)+.015*cos(16*a+k*PI)]});
    cord(basket,arc,.021,k?straw:wicker,32);
  }
  for(let i=0;i<14;i++){
    const a=2.4*i,r=.083*Math.sqrt(i),x=r*cos(a),z=r*sin(a),y=.52-r*.46;
    oval(basket,i%4===0?blue:i%3===0?red:berry,[x,y,z],[.101,.099,.102]).castShadow=true;
    const leaf=oval(basket,green,[x,y+.088,z],[.068,.014,.033]);leaf.rotation.y=a;
  }
  for(const [x,z,r] of [[1.95,.77,.093],[1.705,.922,.105],[1.81,1.12,.078]]){
    oval(group,r>.09?blue:berry,[x,.08+r,z],[r,r,r]).castShadow=true;
  }
  const napkin=matte(0xfef0d8);
  for(let i=0;i<3;i++){
    const fold=new T.BoxGeometry(.87,.046,.57,18,2,12),q=fold.attributes.position;
    for(let j=0;j<q.count;j++){
      const x=q.getX(j),y=q.getY(j),z=q.getZ(j);
      q.setXYZ(j,x*(1-.063*(z/.285)**8),y+.009*sin(x*14+z*4)+.008*cos(z*19),z*(1-.072*(x/.435)**10));
    }
    fold.computeVertexNormals();
    const o=piece(group,fold,napkin,[.945,.094+i*.046,1.55]);
    o.rotation.y=-.21+i*.034;o.castShadow=true;
  }
  for(const x of [1.16,1.20])cord(group,[[x-.047,.211,1.29],[x,.212,1.57],[x+.042,.209,1.85]],.006,red);
  return {basket,jar};
}

export function picnic(scene){
  const ground=new T.Group();scene.add(ground);
  const billow=makeCloth(ground);
  const {basket,jar}=picnicThings(ground);
  return {ground,basket,jar,billow};
}
