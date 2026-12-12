// A small CPU rasterizer for the same posed Three.js model when WebGL 2 is unavailable.
// Input materials and vertex colors are linear. Convert to display sRGB only at the end.
import * as T from './vendor/three.module.js';
import {volumeBounds,tissueMix} from './mantle-material.js';

// Cosine-convolved forest panorama, expressed in Three's Y-up world coordinates.
// Greg Zaal / Poly Haven, CC0. Values and basis match forest-light-sh.json.
const forest = [
  [1.878125,1.922358,2.016069],[.886334,1.002038,1.229793],[.675099,.645067,.693687],
  [.590937,.491069,.354341],[.190118,.164614,.132060],[.283000,.282131,.331350],
  [-.067398,-.072740,-.085417],[.205121,.165491,.090776],[.074467,.027268,-.080105]
];
const softKey = new T.Vector3(-.64,.79,.61).normalize();
const skyFill = new T.Vector3(4.0,3.0,2.0).normalize();
const honeyRim = new T.Vector3(-.42,.57,-.83).normalize();
const decode = Float32Array.from({length:256},(_,i)=>{
  const s=i/255;
  return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;
});
// The native path uses Khronos PBR Neutral tone mapping (Three.js, MIT).
// This lookup performs only the final IEC sRGB transfer after the shared tone curve.
const tableSize=4096;
const display=Uint8Array.from({length:tableSize},(_,i)=>{
  const y=i/(tableSize-1);
  return Math.round(255*(y<=.0031308?12.92*y:1.055*y**(1/2.4)-.055));
});
const toDisplay=x=>display[Math.max(0,Math.min(tableSize-1,(x*(tableSize-1)+.5)|0))];
const invLength=(x,y,z)=>1/Math.sqrt(x*x+y*y+z*z+1e-18);
const sat=x=>Math.max(0,Math.min(1,x));
const dot=(n,x,y,z)=>n.x*x+n.y*y+n.z*z;

function flatten(a) {
  if(!a)return null;
  if(!a.isInterleavedBufferAttribute&&!a.normalized&&a.array instanceof Float32Array)return a.array;
  const data=new Float32Array(a.count*a.itemSize);
  for(let i=0,j=0;i<a.count;i++,j+=a.itemSize){
    data[j]=a.getX(i);
    if(a.itemSize>1)data[j+1]=a.getY(i);
    if(a.itemSize>2)data[j+2]=a.getZ(i);
    if(a.itemSize>3)data[j+3]=a.getW(i);
  }
  return data;
}

export function software(canvas,subject,extras,foreground) {
  const ctx=canvas.getContext('2d',{alpha:true});
  const layer=document.createElement('canvas');
  const raster=layer.getContext('2d',{alpha:true});
  const shapes=new WeakMap(), maps=new WeakMap();
  const clip=new T.Matrix4(),normalMatrix=new T.Matrix3(),eye=new T.Vector3();
  const footprint=new T.Box3(),center=new T.Vector3(),right=new T.Vector3(),back=new T.Vector3();
  const sh=new Float32Array(9);
  let width=1,height=1,image,depth,subjectRoot,objectBounds;
  let frame=0,prev=0;
  // The same posed triangles occlude the soft key. The light-space buffer is rebuilt only
  // when a morph or transform actually changes; orbiting the camera keeps it reusable.
  const shadowRes=128,lightDepth=new Float32Array(shadowRes*shadowRes);
  const lightX=new T.Vector3().crossVectors(new T.Vector3(0,1,0),softKey).normalize();
  const lightY=new T.Vector3().crossVectors(softKey,lightX).normalize();
  const shadowCenter=new T.Vector3();
  let planeScale=1,shadowKey='',haveShadow=false;
  const groundCanvas=document.createElement('canvas');
  groundCanvas.width=groundCanvas.height=shadowRes;
  const groundContext=groundCanvas.getContext('2d');
  const groundTexture=new T.CanvasTexture(groundCanvas);
  groundTexture.colorSpace=T.SRGBColorSpace;
  const groundPlane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    color:0x514634,map:groundTexture,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false
  }));
  groundPlane.rotation.x=-Math.PI/2;
  const underFoot=new Float32Array(shadowRes*shadowRes),rawContact=new Float32Array(underFoot.length),rawCast=new Float32Array(underFoot.length);
  let groundX=0,groundZ=0,groundY=0,groundW=1,groundD=1;

  function bitmap(map) {
    if(!map||!map.image)return null;
    const cached=maps.get(map);
    if(cached?.source===map.image&&cached.version===map.version)return cached;
    const im=map.image, w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
    if(!w||!h)return null;
    let data;
    if(im.data&&(im.data instanceof Uint8Array||im.data instanceof Uint8ClampedArray)&&im.data.length===w*h*4)data=im.data;
    else{
      const el=document.createElement('canvas');el.width=w;el.height=h;
      const g=el.getContext('2d',{willReadFrequently:true});
      try{g.drawImage(im,0,0);data=g.getImageData(0,0,w,h).data;}catch{return null;}
    }
    const result={w,h,data,source:im,version:map.version};maps.set(map,result);
    return result;
  }

  function arrays(g) {
    const cached=shapes.get(g);
    if(cached){
      for(const [property,attribute] of [['position','position'],['normal','normal'],['colors','color']]){
        const a=g.attributes[attribute];
        if(a&&cached.versions[attribute]!==a.version){
          cached[property]=flatten(a);cached.versions[attribute]=a.version;
        }
      }
      return cached;
    }
    if(!g.attributes.normal)g.computeVertexNormals();
    const count=g.attributes.position.count;
    const shape={sky:flatten(g.attributes._light),position:flatten(g.attributes.position),normal:flatten(g.attributes.normal),
      uv:flatten(g.attributes.uv),colors:flatten(g.attributes.color),colorSize:g.attributes.color?.itemSize||0,
      indices:g.index?.array,rel:g.morphTargetsRelative,
      pMorph:(g.morphAttributes.position||[]).map(flatten),nMorph:(g.morphAttributes.normal||[]).map(flatten),
      versions:{position:g.attributes.position.version,normal:g.attributes.normal.version,color:g.attributes.color?.version},
      screen:new Float32Array(count*3),light:new Float32Array(count*9),paint:new Float32Array(count*7)};
    shapes.set(g,shape);return shape;
  }

  function depthTriangle(coords,a,b,c,dest){
    const ax=coords[a],ay=coords[a+1],bx=coords[b],by=coords[b+1],cx=coords[c],cy=coords[c+1];
    const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(den)<.002)return;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(shadowRes-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(shadowRes-1,Math.floor(Math.max(ay,by,cy)-.5));
    const daX=(by-cy)/den,daY=(cx-bx)/den,dbX=(cy-ay)/den,dbY=(ax-cx)/den;
    let aRow=(x0+.5-cx)*daX+(y0+.5-cy)*daY,bRow=(x0+.5-cx)*dbX+(y0+.5-cy)*dbY;
    for(let y=y0;y<=y1;y++,aRow+=daY,bRow+=dbY){
      let A=aRow,B=bRow;
      for(let x=x0;x<=x1;x++,A+=daX,B+=dbX){
        const C=1-A-B;
        if(A<0||B<0||C<0)continue;
        const d=A*coords[a+2]+B*coords[b+2]+C*coords[c+2],idx=y*shadowRes+x;
        if(d>dest[idx])dest[idx]=d;
      }
    }
  }
  function shadowMesh(obj){
    if(!obj.geometry?.attributes.position||!obj.material)return;
    const s=arrays(obj.geometry),p=s.position,w=obj.matrixWorld.elements;
    if(!s.shadow){s.shadow=new Float32Array(p.length);s.floor=new Float32Array(p.length);}
    const coords=s.shadow,f=s.floor,values=obj.morphTargetInfluences||[],active=[];
    for(let k=0;k<values.length;k++)if(Math.abs(values[k])>.0001)active.push(k);
    for(let j=0;j<p.length;j+=3){
      let x=p[j],y=p[j+1],z=p[j+2];
      for(const k of active){
        const a=s.pMorph[k],v=values[k];
        if(a){x+=v*(s.rel?a[j]:a[j]-p[j]);y+=v*(s.rel?a[j+1]:a[j+1]-p[j+1]);z+=v*(s.rel?a[j+2]:a[j+2]-p[j+2]);}
      }
      let X=w[0]*x+w[4]*y+w[8]*z+w[12],Y=w[1]*x+w[5]*y+w[9]*z+w[13],Z=w[2]*x+w[6]*y+w[10]*z+w[14];
      f[j]=(X-groundX)*shadowRes/groundW;f[j+1]=(Z-groundZ)*shadowRes/groundD;f[j+2]=groundY-Y;
      X-=shadowCenter.x;Y-=shadowCenter.y;Z-=shadowCenter.z;
      coords[j]=dot(lightX,X,Y,Z)*planeScale+shadowRes*.5;
      coords[j+1]=dot(lightY,X,Y,Z)*planeScale+shadowRes*.5;
      coords[j+2]=dot(softKey,X,Y,Z);
    }
    const ids=s.indices,limit=ids?.length||p.length/3;
    for(let k=0;k<limit;k+=3){
      const a=3*(ids?ids[k]:k),b=3*(ids?ids[k+1]:k+1),c=3*(ids?ids[k+2]:k+2);
      depthTriangle(coords,a,b,c,lightDepth);
      if(Math.max(f[a+2],f[b+2],f[c+2])>-.45)depthTriangle(f,a,b,c,underFoot);
    }
  }
  function tentBlur(raw,r){
    const side=shadowRes,scratch=new Float32Array(raw.length),out=new Float32Array(raw.length);
    const total=(r+1)*(r+1);
    for(let i=0;i<raw.length;i++){
      const x=i%side,row=i-x;
      for(let k=-r;k<=r;k++)scratch[i]+=raw[row+Math.max(0,Math.min(side-1,x+k))]*(r+1-Math.abs(k))/total;
    }
    for(let i=0;i<raw.length;i++){
      const y=(i/side)|0,x=i%side;
      for(let k=-r;k<=r;k++)out[i]+=scratch[x+side*Math.max(0,Math.min(side-1,y+k))]*(r+1-Math.abs(k))/total;
    }
    return out;
  }
  function applyGround(){
    for(let i=0;i<underFoot.length;i++){
      const x=groundX+(i%shadowRes+.5)*groundW/shadowRes;
      const z=groundZ+(((i/shadowRes)|0)+.5)*groundD/shadowRes;
      rawContact[i]=.57*Math.exp(Math.min(0,underFoot[i])*9);
      rawCast[i]=.19*(1-shadowLevel(x,groundY,z,1));
    }
    const tight=tentBlur(rawContact,2),wide=tentBlur(rawCast,6);
    const pixels=groundContext.createImageData(shadowRes,shadowRes);
    for(let i=0;i<tight.length;i++){
      const j=4*i;pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=255;
      pixels.data[j+3]=Math.round(255*(tight[i]+wide[i]*(1-tight[i])));
    }
    groundContext.putImageData(pixels,0,0);maps.delete(groundTexture);
    groundPlane.position.set(groundX+groundW/2,groundY,groundZ+groundD/2);
    groundPlane.scale.set(groundW,groundD,1);groundPlane.updateMatrixWorld();
  }
  function updateShadow(root){
    let state='';
    root.traverseVisible(o=>{if(o.isMesh){
      state+=o.id+':'+(o.geometry.attributes.position.version||0)+':';
      for(const value of o.morphTargetInfluences||[])state+=Math.round(value*12)+',';
      for(const j of [0,5,10,12,13,14])state+=Math.round(o.matrixWorld.elements[j]*15)+',';
    }});
    if(state===shadowKey&&haveShadow)return;
    shadowKey=state;objectBounds.getCenter(shadowCenter);
    const ext=objectBounds.getSize(right);
    planeScale=(shadowRes-4)/Math.max(.1,ext.length());
    const box=objectBounds,height=ext.y;
    const castX=-softKey.x*height/softKey.y,castZ=-softKey.z*height/softKey.y;
    groundX=box.min.x+Math.min(0,castX)-.35;groundZ=box.min.z+Math.min(0,castZ)-.35;
    groundW=ext.x+.70+Math.abs(castX);groundD=ext.z+.70+Math.abs(castZ);groundY=box.min.y+.002;
    lightDepth.fill(-10000);underFoot.fill(-10000);
    root.traverseVisible(o=>{if(o.isMesh)shadowMesh(o);});haveShadow=true;
    applyGround();
  }
  function shadowLevel(x,y,z,nl){
    if(!haveShadow)return 1;
    x-=shadowCenter.x;y-=shadowCenter.y;z-=shadowCenter.z;
    const u=dot(lightX,x,y,z)*planeScale+shadowRes*.5;
    const v=dot(lightY,x,y,z)*planeScale+shadowRes*.5;
    const a=u|0,b=v|0;
    if(a<2||a>=shadowRes-2||b<2||b>=shadowRes-2)return 1;
    const d=dot(softKey,x,y,z)+.032+.043*(1-Math.max(0,nl));
    const i=b*shadowRes+a;
    return ((d>=lightDepth[i]?2:0)+(d>=lightDepth[i+1]?1:0)+(d>=lightDepth[i-1]?1:0)+(d>=lightDepth[i+shadowRes]?1:0)+(d>=lightDepth[i-shadowRes]?1:0)+
        (d>=lightDepth[i+shadowRes+1]?1:0)+(d>=lightDepth[i-shadowRes-1]?1:0))/8;
  }
  function illuminate(target,j,x,y,z,vx,vy,vz,wx,wy,wz){
    sh[0]=.282095;sh[1]=.488603*y;sh[2]=.488603*z;sh[3]=.488603*x;
    sh[4]=1.092548*x*y;sh[5]=1.092548*y*z;sh[6]=.315392*(3*z*z-1);
    sh[7]=1.092548*x*z;sh[8]=.546274*(x*x-y*y);
    let r=0,g=0,b=0;
    for(let k=0;k<9;k++){r+=forest[k][0]*sh[k];g+=forest[k][1]*sh[k];b+=forest[k][2]*sh[k];}
    const keyDot=dot(softKey,x,y,z),skyDot=dot(skyFill,x,y,z),rimDot=dot(honeyRim,x,y,z);
    const facing=sat(x*vx+y*vy+z*vz);
    const visibility=shadowLevel(wx,wy,wz,keyDot);
    const key=sat((keyDot+.14)/1.14)*.78*(.35+.65*visibility);
    const fill=Math.max(0,skyDot)*.16;
    const rim=Math.max(0,rimDot)*(.17+.22*(1-facing)**1.5);
    const bounce=(.057+.11*sat(.50-.50*y))*(.85+.15*visibility);
    target[j]=(.48*Math.max(.10,r)+key+fill*.80+rim+bounce)*.975;
    target[j+1]=.48*Math.max(.10,g)+key*.94+fill*.92+rim*.82+bounce*.88;
    target[j+2]=.48*Math.max(.10,b)+key*.88+fill+rim*.64+bounce*.77;
    const reverse=.50+.50*(-.304*x+.391*y-.868*z);
    target[j]+=.155*reverse;
    target[j+1]+=.134*reverse;
    target[j+2]+=.138*reverse;
    const viewDot=x*vx+y*vy+z*vz;
    target[j+3]=Math.max(0,(keyDot+viewDot)*invLength(softKey.x+vx,softKey.y+vy,softKey.z+vz))*(.85+.15*visibility);
    target[j+4]=Math.max(0,(skyDot+viewDot)*invLength(skyFill.x+vx,skyFill.y+vy,skyFill.z+vz));
    target[j+5]=Math.max(0,(rimDot+viewDot)*invLength(honeyRim.x+vx,honeyRim.y+vy,honeyRim.z+vz));
    target[j+6]=facing;target[j+7]=keyDot;target[j+8]=rimDot;
  }

  function project(obj,camera,s) {
    const g=obj.geometry,w=obj.matrixWorld.elements;
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(obj.matrixWorld);
    const m=clip.elements;
    const n=normalMatrix.getNormalMatrix(obj.matrixWorld).elements;
    const values=obj.morphTargetInfluences||[];
    const active=[];
    for(let k=0;k<values.length;k++)if(Math.abs(values[k])>1e-5)active.push(k);
    const p=s.position,ns=s.normal;
    for(let j=0,i=0;j<p.length;j+=3,i++){
      let x=p[j],y=p[j+1],z=p[j+2],nx=ns[j],ny=ns[j+1],nz=ns[j+2];
      for(const k of active){
        const weight=values[k],a=s.pMorph[k],b=s.nMorph[k];
        if(a){x+=weight*(s.rel?a[j]:a[j]-p[j]);y+=weight*(s.rel?a[j+1]:a[j+1]-p[j+1]);z+=weight*(s.rel?a[j+2]:a[j+2]-p[j+2]);}
        if(b){nx+=weight*(s.rel?b[j]:b[j]-ns[j]);ny+=weight*(s.rel?b[j+1]:b[j+1]-ns[j+1]);nz+=weight*(s.rel?b[j+2]:b[j+2]-ns[j+2]);}
      }
      const cw=m[3]*x+m[7]*y+m[11]*z+m[15],q=1/cw;
      s.screen[j]=(.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12])*q)*width;
      s.screen[j+1]=(.5-.5*(m[1]*x+m[5]*y+m[9]*z+m[13])*q)*height;
      s.screen[j+2]=cw>0?q:0;
      const X=n[0]*nx+n[3]*ny+n[6]*nz,Y=n[1]*nx+n[4]*ny+n[7]*nz,Z=n[2]*nx+n[5]*ny+n[8]*nz;
      const il=invLength(X,Y,Z);
      const dx=eye.x-(w[0]*x+w[4]*y+w[8]*z+w[12]),dy=eye.y-(w[1]*x+w[5]*y+w[9]*z+w[13]),dz=eye.z-(w[2]*x+w[6]*y+w[10]*z+w[14]);
      const iv=invLength(dx,dy,dz);
      illuminate(s.light,i*9,X*il,Y*il,Z*il,dx*iv,dy*iv,dz*iv,eye.x-dx,eye.y-dy,eye.z-dz);
    }
  }

  function shade(s,mat) {
    const color=mat.color||{r:1,g:1,b:1},emi=mat.emissive,amp=mat.emissiveIntensity??1;
    const rough=sat(mat.roughness??.7),metal=sat(mat.metalness??0),lobe=2+2/(.045+rough*rough);
    const coat=mat.clearcoat||0,amount=.011+.24*(1-rough)**2+.08*coat+.28*metal;
    const unlit=mat.isMeshBasicMaterial;
    const colors=mat.vertexColors?s.colors:null;
    const tissue = mat.userData.pigmentVolume;
    const smooth=(v,a,b)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t);};
    for(let i=0,i9=0,i7=0;i9<s.light.length;i++,i9+=9,i7+=7){
      const j=i*s.colorSize,albedoR=color.r*(colors?colors[j]:1),albedoG=color.g*(colors?colors[j+1]:1),albedoB=color.b*(colors?colors[j+2]:1);
      const light=s.light;
      s.paint[i7]=albedoR*(unlit?1:light[i9]);
      s.paint[i7+1]=albedoG*(unlit?1:light[i9+1]);
      s.paint[i7+2]=albedoB*(unlit?1:light[i9+2]);
      let strength=amount, exponent=lobe;
      if(tissue){
        const y=s.position[3*i+1],z=s.position[3*i+2],incident=light[i9+7];
        // Reuse the three integrated visibility terms from the sculpt.
        // Evaluate the satin and translucent edge at vertices on this path.
        const occ=s.sky[3*i],nk=s.sky[3*i+1],ns=s.sky[3*i+2];
        const ny=s.normal[3*i+1],sky=.5+.5*ny,edge=1-light[i9+6];
        const roll=smooth(incident,-.45,.98),key=roll*(.34+.66*nk);
        const rim=light[i9+8],sun=Math.max(0,rim)*ns;
        const base=(.55+.45*occ),low=.64+.36*smooth(y,.015,.34);
        s.paint[i7]=albedoR*((.49-.15*sky)*base+1.22*key+1.94*sun+.046)*low;
        s.paint[i7+1]=albedoG*((.40+.01*sky)*base+1.01*key+1.14*sun+.037)*low;
        s.paint[i7+2]=albedoB*((.365+.195*sky)*base+.812*key+.51*sun+.032)*low;
        const thin=Math.max(smooth(y,1.4,2.13),smooth(-z,1.05,1.74));
        const halo=edge**1.81*smooth(rim,-.46,.62)*(.43+thin)*(.27+.73*ns);
        const kick=sat((-.8*s.normal[3*i]+ny-.1*s.normal[3*i+2])*.778)**3*(.27+.60*smooth(y,1.35,1.92))*occ;
        const h=light[i9+3],hs=light[i9+5];
        const satin=(.08*h**8+.124*h**62+.164*h**205)*nk+.18*hs**53*ns;
        const soft=edge**3.1*smooth(ny,-.8,.65)*occ;
        const glow=(1.-roll)*(.28+.72*sky)*occ*sat((y-.34)*7);
        const cream=.20*(1-sat((y-.36)*7))*(.72+.28*low);
        s.paint[i7+3]=.162*glow+.327*soft+1.52*halo+kick+satin*occ+cream;
        s.paint[i7+4]=.037*glow+.216*soft+.72*halo+.54*kick+.924*satin*occ+.83*cream;
        s.paint[i7+5]=.016*glow+.232*soft+.243*halo+.255*kick+.818*satin*occ+.54*cream;
        s.paint[i7+6]=1;
        continue;
      }
      const spec=unlit?0:strength*(.76*light[i9+3]**exponent+.27*light[i9+4]**(exponent*.65)+.52*light[i9+5]**exponent);
      const fresnel=unlit?0:(.008+.036*(1-rough))*(1-light[i9+6])**3;
      s.paint[i7+3]=(emi?.r||0)*amp+spec+fresnel;
      s.paint[i7+4]=(emi?.g||0)*amp+spec*.96+fresnel*.96;
      s.paint[i7+5]=(emi?.b||0)*amp+spec*.91+fresnel;
      s.paint[i7+6]=(mat.opacity??1)*(colors&&s.colorSize===4?colors[j+3]:1);
    }
  }

  function repeat(u,mode){
    if(mode===T.RepeatWrapping)return u-Math.floor(u);
    if(mode===T.MirroredRepeatWrapping){const k=Math.floor(u);return Math.abs(k)%2===1?1-u+k:u-k;}
    return sat(u);
  }
  const volumeSample=new Float32Array(3);
  const [nx,ny,nz]=volumeBounds.size;
  const scaleX=(nx-1)/2.24,scaleY=(ny-1)/2.45,scaleZ=(nz-1)/3.16;
  function samplePigment(volume,x,y,z) {
    const u=Math.min(nx-1.0001,Math.max(0,(x+1.12)*scaleX));
    const v=Math.min(ny-1.0001,Math.max(0,(y+.08)*scaleY));
    const w=Math.min(nz-1.0001,Math.max(0,(z+1.53)*scaleZ));
    const i=u|0,j=v|0,k=w|0,fx=u-i,fy=v-j,fz=w-k;
    const a=4*(i+nx*(j+ny*k)),b=a+4*nx,c=a+4*nx*ny,d=c+4*nx;
    const l00=(1-fy)*(1-fz),l10=fy*(1-fz),l01=(1-fy)*fz,l11=fy*fz;
    for(let n=0;n<3;n++){
      const lo=volume[a+n]*l00+volume[b+n]*l10+volume[c+n]*l01+volume[d+n]*l11;
      const hi=volume[a+4+n]*l00+volume[b+4+n]*l10+volume[c+4+n]*l01+volume[d+4+n]*l11;
      volumeSample[n]=(lo+(hi-lo)*fx)/255;
    }
  }
  function drawRange(obj,s,mat,start,end){
    if(!mat||!mat.visible)return;
    shade(s,mat);
    const tex=bitmap(mat.map),map=mat.map;
    if(map?.matrixAutoUpdate)map.updateMatrix();
    const uvMatrix=map?.matrix?.elements;
    const ids=s.indices,screen=s.screen,paint=s.paint,uv=s.uv,out=image.data;
    const pigment=mat.userData.pigmentVolume?.data, rest=s.position;
    const winding=obj.matrixWorld.determinant()<0?-1:1;
    for(let i=start;i+2<end;i+=3){
      const ia=ids?ids[i]:i,ib=ids?ids[i+1]:i+1,ic=ids?ids[i+2]:i+2;
      const a=ia*3,b=ib*3,c=ic*3;
      const ax=screen[a],ay=screen[a+1],bx=screen[b],by=screen[b+1],cx=screen[c],cy=screen[c+1];
      const aq=screen[a+2],bq=screen[b+2],cq=screen[c+2];
      if(!aq||!bq||!cq)continue;
      const area=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy),backface=area*winding>0;
      if(Math.abs(area)<.0001||(backface&&mat.side===T.FrontSide)||(!backface&&mat.side===T.BackSide))continue;
      const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5));
      const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5));
      if(x0>x1||y0>y1)continue;
      const inv=1/area,dax=(by-cy)*inv,day=(cx-bx)*inv,dbx=(cy-ay)*inv,dby=(ax-cx)*inv;
      const a7=ia*7,b7=ib*7,c7=ic*7;
      let rowA=(x0+.5-cx)*dax+(y0+.5-cy)*day,rowB=(x0+.5-cx)*dbx+(y0+.5-cy)*dby;
      for(let y=y0;y<=y1;y++,rowA+=day,rowB+=dby){
        let A=rowA,B=rowB;
        for(let x=x0;x<=x1;x++,A+=dax,B+=dbx){
          const C=1-A-B;
          if(A<-.00001||B<-.00001||C<-.00001)continue;
          const qa=aq*A,qb=bq*B,qc=cq*C,q=qa+qb+qc,offset=y*width+x;
          if(mat.depthTest!==false&&q<depth[offset]-1e-7)continue;
          const ka=qa/q,kb=qb/q,kc=qc/q;
          let tr=1,tg=1,tb=1,ta=1;
          if(tex&&uv){
            const u=ka*uv[ia*2]+kb*uv[ib*2]+kc*uv[ic*2],v=ka*uv[ia*2+1]+kb*uv[ib*2+1]+kc*uv[ic*2+1];
            let tu=uvMatrix[0]*u+uvMatrix[3]*v+uvMatrix[6],tv=uvMatrix[1]*u+uvMatrix[4]*v+uvMatrix[7];
            tu=repeat(tu,map.wrapS);tv=repeat(tv,map.wrapT);if(map.flipY)tv=1-tv;
            const tx=Math.max(0,Math.min(tex.w-1,tu*tex.w-.5)),ty=Math.max(0,Math.min(tex.h-1,tv*tex.h-.5));
            const ix=tx|0,iy=ty|0,fx=tx-ix,fy=ty-iy;
            const i00=4*(iy*tex.w+ix),i10=i00+(ix+1<tex.w?4:0),row=iy+1<tex.h?tex.w*4:0,i01=i00+row,i11=i10+row;
            const w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy,p=tex.data;
            ta=(p[i00+3]*w00+p[i10+3]*w10+p[i01+3]*w01+p[i11+3]*w11)/255;
            if(map!==groundTexture){
              if(map.colorSpace===T.SRGBColorSpace){
                tr=decode[p[i00]]*w00+decode[p[i10]]*w10+decode[p[i01]]*w01+decode[p[i11]]*w11;
                tg=decode[p[i00+1]]*w00+decode[p[i10+1]]*w10+decode[p[i01+1]]*w01+decode[p[i11+1]]*w11;
                tb=decode[p[i00+2]]*w00+decode[p[i10+2]]*w10+decode[p[i01+2]]*w01+decode[p[i11+2]]*w11;
              }else{
                tr=(p[i00]*w00+p[i10]*w10+p[i01]*w01+p[i11]*w11)/255;
                tg=(p[i00+1]*w00+p[i10+1]*w10+p[i01+1]*w01+p[i11+1]*w11)/255;
                tb=(p[i00+2]*w00+p[i10+2]*w10+p[i01+2]*w01+p[i11+2]*w11)/255;
              }
            }
          }
          if(pigment){
            const y=ka*rest[a+1]+kb*rest[b+1]+kc*rest[c+1];
            const z=ka*rest[a+2]+kb*rest[b+2]+kc*rest[c+2];
            const blend=tissueMix(tr,tg,tb,y,z);
            if(blend>.001){
              samplePigment(pigment,ka*rest[a]+kb*rest[b]+kc*rest[c],y,z);
              tr+=(volumeSample[0]-tr)*blend;
              tg+=(volumeSample[1]-tg)*blend;
              tb+=(volumeSample[2]-tb)*blend;
            }
          }
          const alpha=sat((ka*paint[a7+6]+kb*paint[b7+6]+kc*paint[c7+6])*ta);
          if(alpha<Math.max(.008,mat.alphaTest||0))continue;
          let R=tr*(ka*paint[a7]+kb*paint[b7]+kc*paint[c7])+ka*paint[a7+3]+kb*paint[b7+3]+kc*paint[c7+3];
          let G=tg*(ka*paint[a7+1]+kb*paint[b7+1]+kc*paint[c7+1])+ka*paint[a7+4]+kb*paint[b7+4]+kc*paint[c7+4];
          let Bc=tb*(ka*paint[a7+2]+kb*paint[b7+2]+kc*paint[c7+2])+ka*paint[a7+5]+kb*paint[b7+5]+kc*paint[c7+5];
          if(mat.toneMapped!==false){
            R*=.96;G*=.96;Bc*=.96;
            const low=Math.min(R,G,Bc),offset=low<.08?low-6.25*low*low:.04;
            R-=offset;G-=offset;Bc-=offset;
            const peak=Math.max(R,G,Bc);
            if(peak>.76){
              const compressed=1-.0576/(peak-.52),sat=1/(1+.15*(peak-compressed));
              const scale=compressed*sat/peak,veil=compressed*(1-sat);
              R=R*scale+veil;G=G*scale+veil;Bc=Bc*scale+veil;
            }
          }
          const r=toDisplay(R),g=toDisplay(G),bl=toDisplay(Bc);
          const o=offset*4;
          if(alpha>.998||out[o+3]===0){out[o]=r;out[o+1]=g;out[o+2]=bl;out[o+3]=Math.round(255*alpha);}
          else{
            const behind=(out[o+3]/255)*(1-alpha),result=alpha+behind;
            out[o]=(r*alpha+out[o]*behind)/result;out[o+1]=(g*alpha+out[o+1]*behind)/result;out[o+2]=(bl*alpha+out[o+2]*behind)/result;out[o+3]=255*result;
          }
          if(mat.depthWrite!==false)depth[offset]=q;
        }
      }
    }
  }

  function draw(obj,camera){
    if(!obj.isMesh||!obj.geometry?.attributes.position)return;
    const g=obj.geometry,s=arrays(g),limit=s.indices?.length||g.attributes.position.count;
    project(obj,camera,s);
    const first=g.drawRange.start||0,last=Math.min(limit,first+g.drawRange.count);
    if(Array.isArray(obj.material)){
      for(const group of g.groups)drawRange(obj,s,obj.material[group.materialIndex],Math.max(first,group.start),Math.min(last,group.start+group.count));
    }else drawRange(obj,s,obj.material,first,last);
  }

  function shadowLayer(cx,cz,ry,rx,rz,camera,alpha){
    center.set(cx,ry,cz).project(camera);right.set(cx+rx,ry,cz).project(camera);back.set(cx,ry,cz+rz).project(camera);
    const sx=width*.5,sy=height*.5;
    ctx.save();
    ctx.setTransform((right.x-center.x)*sx,-(right.y-center.y)*sy,(back.x-center.x)*sx,-(back.y-center.y)*sy,(center.x+1)*sx,(1-center.y)*sy);
    const wash=ctx.createRadialGradient(0,0,0,0,0,1);
    wash.addColorStop(0,'rgba(62,47,33,'+alpha+')');
    wash.addColorStop(.43,'rgba(65,55,38,'+alpha*.73+')');
    wash.addColorStop(.78,'rgba(83,70,45,'+alpha*.19+')');
    wash.addColorStop(1,'rgba(83,70,45,0)');
    ctx.fillStyle=wash;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }

  function shadows(root,camera){
    if(root!==subjectRoot){
      // glTF's optional morph bounds can extend far below a planted sole. Measure only
      // actual rest vertices, in world space, to put contact on the real foot plane.
      footprint.makeEmpty();
      root.traverseVisible(o=>{
        if(!o.isMesh||!o.geometry?.attributes.position)return;
        const p=arrays(o.geometry).position;
        for(let j=0;j<p.length;j+=3){right.set(p[j],p[j+1],p[j+2]).applyMatrix4(o.matrixWorld);footprint.expandByPoint(right);}
      });
      if(footprint.isEmpty())return;
      subjectRoot=root;objectBounds=footprint.clone();
    }
    const {min,max}=objectBounds;
    const rx=Math.max(.08,(max.x-min.x)*.5),rz=Math.max(.12,(max.z-min.z)*.5);
    const cx=(min.x+max.x)*.5,cz=(min.z+max.z)*.5,y=min.y+.004;
    shadowLayer(cx+.12*rx,cz-.06*rz,y,1.40*rx,1.15*rz,camera,.16);
  }
  return {
    setSize(w,h){
      const dpr=Math.min(1.65,Math.max(1.25,globalThis.devicePixelRatio||1));
      const ratio=Math.min(dpr,Math.sqrt(910000/Math.max(1,w*h)));
      width=canvas.width=layer.width=Math.max(1,Math.round(w*ratio));
      height=canvas.height=layer.height=Math.max(1,Math.round(h*ratio));
      image=raster.createImageData(width,height);depth=new Float32Array(width*height);
    },
    setAnimationLoop(cb){
      cancelAnimationFrame(frame);
      if(!cb)return;
      function loop(now){frame=requestAnimationFrame(loop);if(now-prev>=32){prev=now;cb(now);}}
      frame=requestAnimationFrame(loop);
    },
    render(scene,camera){
      if(!image)return;
      scene.updateMatrixWorld();camera.updateMatrixWorld();
      eye.setFromMatrixPosition(camera.matrixWorld);
      depth.fill(0);image.data.fill(0);ctx.clearRect(0,0,width,height);
      const root=subject();
      if(foreground?.visible)foreground.traverseVisible(m=>draw(m,camera));
      if(root?.visible){shadows(root,camera);if(objectBounds){updateShadow(root);draw(groundPlane,camera);}root.traverseVisible(m=>draw(m,camera));}
      for(const extra of extras()||[])if(extra?.visible)extra.traverseVisible(m=>draw(m,camera));
      raster.putImageData(image,0,0);ctx.drawImage(layer,0,0);
    }
  };
}
