import * as T from './vendor/three.module.js';
import {piece,oval,matte,cord} from './picnic.js';
const {sin,cos,abs,max,min,PI}=Math,tau=PI*2;
function blossom(parent,size){
  const group=new T.Group();parent.add(group);group.scale.setScalar(size);
  const milk=matte(0xfff9dc),ivory=matte(0xffedc6),gold=matte(0xf6ae1d),ochre=matte(0xe69223);
  for(let i=0;i<15;i++){
    const a=i*tau/15,r=.127+.008*sin(14.1*i);
    const petal=oval(group,i%4?milk:ivory,[cos(a)*r,sin(a)*r,.012*sin(i*3.4)],[.10+.014*sin(i*17.2),.038,.015]);
    petal.rotation.z=a;petal.rotateY(.15*sin(i*8.8)-.16);
    petal.castShadow=true;
  }
  oval(group,ochre,[0,0,.017],[.092,.091,.056]);
  for(let i=0;i<33;i++){
    const r=.014*Math.sqrt(i),a=i*2.4;
    oval(group,gold,[cos(a)*r,sin(a)*r,.076-r*r*4.65],[.012,.011,.009]);
  }
  return group;
}
// Lay low grass against the cloth. A few blades spring up over the rolled
// hem. The bed and the taller flowers behind it share the same gust.
function verge(parent,gl){
  let seed=409;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const p=[],col=[],tri=[],pal=[0x849650,0xa7a954,0xbeae67,0x819855,0x627e51,0xcfb660].map(a=>new T.Color(a));
  const v=(x,y,z,c,k)=>{p.push(x,y,z);col.push(k*c.r,k*c.g,k*c.b)};
  const count=gl?1620:620;
  for(let i=0;i<count;i++){
    const a=i%4,sgn=a<2?1:-1,w=(random()-.5)*6.33,r=(random()**1.83)*.99;
    const x=a%2?w:sgn*(2.524+r),z=(a%2?sgn*(2.34+r):w)-.16;
    const c=pal[i%6],scale=.62+.39*sin(x*6+z)*cos(z*3.7)+.32*random();
    for(let j=0;j<4;j++){
      const b=random()*tau,h=(.078+(.097+random()*.131)*scale)*(1-.42*r)*(1+.23*sin(4.2*w)),dx=h*cos(b)*.64,dz=h*sin(b)*.64;
      const nx=-sin(b)*.014,nz=cos(b)*.014,k=p.length/3;
      v(x-nx,-.034,z-nz,c,.32);v(x+nx,-.034,z+nz,c,.43);
      v(x+dx*.36-nx,h*.48,z+dz*.36-nz,c,.82);v(x+dx*.36+nx,h*.48,z+dz*.36+nz,c,.89);
      v(x+dx,h,z+dz,c,1.3);tri.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geo.setIndex(tri);geo.computeVertexNormals();
  const fringe=piece(parent,geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
  const pos=geo.attributes.position,basal=pos.array.slice();
  const stoneA=matte(0xb9b292),stoneB=matte(0x918e84);
  for(const [x,z,r] of [[-2.69,1,.24],[-2.84,1.26,.135],[2.58,-2.05,.27],[2.73,-1.82,.145],[-1.3,-2.63,.20],[-1,-2.7,.14]]){
    oval(parent,x>0?stoneA:stoneB,[x,.054,z],[r,r*.49,r*.77]).rotation.y=x+.37;
  }
  {
    const bed=new T.PlaneGeometry(7.44,7.11,48,48),q=bed.attributes.position,shade=[];
    for(let i=0;i<q.count;i++){
      const x=q.getX(i),z=-q.getY(i),edge=Math.hypot(x/3.72,z/3.555)+.033*sin(x*4.92-z*3.16);
      const k= .59+.22*random()+.14*cos(7*x+3*z)*sin(z*6);
      shade.push(.238*k,.345*k,.084*k,1-T.MathUtils.smoothstep(edge,.77,1));
    }
    bed.setAttribute('color',new T.Float32BufferAttribute(shade,4));
    const ground=piece(parent,bed,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),[0,-.028,-.16]);
    ground.rotation.x=-PI/2;ground.renderOrder=-2;
  }
  return (t,wind)=>{
    const swell=wind*(.18+.15*sin(t*2.4));
    for(let i=0;i<basal.length;i+=3){
      const h=max(0,basal[i+1]);
      pos.array[i]=basal[i]+swell*h*h*4;
    }
    pos.needsUpdate=true;
  };
}
export function meadowLife(u){
  const root=new T.Group();root.name='Valley Windworks';u.scene.add(root);
  const bend=verge(root,u.gl);
  const daisy=new T.Group();root.add(daisy);daisy.position.set(-1.402,.046,1.49);
  const sage=matte(0x71953a),leaf=matte(0x8fac46);
  const stem=cord(daisy,[[0,0,0],[.19,.089,.015],[.18,.28,.029],[.268,.518,-.034]],.017,sage);
  oval(daisy,leaf,[.086,.198,.015],[.146,.033,.05]).rotation.z=-.68;
  oval(daisy,sage,[.265,.268,.013],[.137,.032,.051]).rotation.z=.75;
  const blades=daisy.children.slice(1),stalk=stem.geometry.attributes.position,bind=stalk.array.slice();
  const face=blossom(daisy,1.085);face.position.set(.268,.521,-.034);
  face.rotation.order='YXZ';face.rotation.set(-.48,.75,.05);
  const ivory=matte(0xfff3d3),butter=matte(0xffce5a);
  for(const [x,y,z,a] of [[-.8,.077,1.73,1.03],[-.93,.079,1.81,.27],[.59,.072,1.858,.8],[1.12,.102,-1.48,-.4],[-1.57,.094,.75,-.45],[1.85,.091,-1.52,.1]]){
    const l=oval(root,a<0?butter:ivory,[x,y,z],[.089,.015,.033]);l.rotation.y=a;l.castShadow=true;
  }
  const straying=oval(root,ivory,[0,1,0],[.092,.015,.036]);
  const bee=new T.Group();root.add(bee);
  const sepia=matte(0x5b4538),apricot=matte(0xffb348),edge=matte(0x804633);
  oval(bee,sepia,[0,0,0],[.02,.067,.017]);
  const wings=[];
  for(const d of [-1,1]){
    const wing=new T.Group();bee.add(wing);wings.push(wing);
    for(const [x,y,len,wide] of [[.085,.046,.104,.059],[.061,-.034,.062,.047]]){
      for(const k of [0,1]){
        const w=oval(wing,k?apricot:edge,[x*d,y,.003*k],[len*(1-k*.16),wide*(1-k*.18),.009]);
        w.rotation.z=.51*d*Math.sign(y);
      }
    }
    oval(wing,ivory,[.134*d,.087,.015],[.014,.013,.008]);
    cord(bee,[[0,.04,0],[.015*d,.081,0],[.038*d,.094,0]],.003,sepia,5,4);
  }
  const light=new T.MeshBasicMaterial({color:0xfff8c0});
  const flecks=Array.from({length:26},(_,i)=>piece(root,new T.IcosahedronGeometry(.005+.006*(i%3)/2,0),light));
  let brush=0;
  const ramp=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
  const flight=new T.CatmullRomCurve3([[2.76,1.23,1.76],[1.45,1.4,1.54],[.96,2.04,.66],
    [.37,2.11,.05],[-.39,2.04,.55],[-.87,1.31,1.62],[-1.6,1.18,1.59],[-3.42,1.59,.62]].map(a=>new T.Vector3(...a)));
  let sniffed=false;
  return {root,update(t,wind){
    bend(t,wind);
    const d=.12*sin(t*2.09+.31);
    daisy.rotation.z=-wind*(.24+d);daisy.rotation.x=.067*sin(t*1.68);
    face.rotation.y=.75+wind*d;face.rotation.z=.15*sin(t*1.54);
    const quiet=u.time-u.quiet,available=(u.mode==='pet'||u.food.phase==='done')&&!u.pet.down&&!u.pet.hover&&quiet>4&&!u.mind.nap;
    // Let the first quiet visit be learnable. Later flights approach
    // from the opposite side, with a brief change of timing.
    const day=quiet%39,reverse=Math.floor(quiet/39)%2;
    const next=reverse?1.62:0;
    u.basking=available&&day>22.7&&day<27.4?day-22.7:0;
    u.shake=available&&day>29&&day<33.5?day-29:0;
    const age=(day+32.6-next)%39;
    u.scent=available&&age<4.85&&u.emotion!=='sleepy'?age:0;
    const scent=u.scent;
    const waft=ramp(.09,1.9,scent)*(1-ramp(2.76,4.62,scent));
    brush=T.MathUtils.damp(brush,u.still?0:waft,10,u.dt);
    if(scent>1.84&&!sniffed){
      sniffed=true;u.sound.play('petal',.265);
      u.sound.play('sniff',.30,1.065,.14);
    }
    if(!scent)sniffed=false;
    daisy.updateMatrixWorld();
    const aim=u.lip().p.add(new T.Vector3(-.192,.028,.131));
    const offset=daisy.worldToLocal(aim).sub(new T.Vector3(.268,.521,-.034)).multiplyScalar(brush);
    face.position.set(.268,.521,-.034).add(offset);
    face.rotation.y-=.46*brush;
    for(let j=0;j<stalk.count;j++){
      const i=j*3,k=Math.pow(ramp(0,.518,bind[i+1]),1.36);
      stalk.setXYZ(j,bind[i]+k*offset.x,bind[i+1]+k*offset.y,bind[i+2]+k*offset.z);
    }
    stalk.needsUpdate=true;
    blades[0].position.x=.086+.21*offset.x;blades[1].position.x=.265+.39*offset.x;
    daisy.updateMatrixWorld();u.flower=face.getWorldPosition(new T.Vector3());
    const f=(day-29)/4.55;straying.visible=!!u.shake&&!u.still;
    if(straying.visible){
      const inFlight=ramp(0,.39,f),away=ramp(.57,1,f);
      straying.position.set(-2.45+2.31*inFlight+2.56*away,
        2.86-.51*inFlight+.137*sin(PI*f*4)-2.2*away,.52+.93*away);
      straying.rotation.set(5*f,.42+t*1.6,.26+f*16);
      u.petal=straying.position;
    }else u.petal=null;
    const visit=(day+25-next)%39;
    bee.visible=available&&visit<7.93&&!scent&&u.emotion!=='sleepy';
    if(bee.visible){
      flight.getPoint(u.still?.77:reverse?1-visit/7.93:visit/7.93,bee.position);
      bee.position.y+=.095*sin(visit*4);
      u.lastFlight=u.time;u.lost=!u.still&&visit>3.15&&visit<3.98;
      bee.rotation.set(.17,.33*cos(visit*1.72),.314*sin(visit*4));
      const flap=.68+.62*sin(t*23);
      wings[0].rotation.y=flap;wings[1].rotation.y=-flap;u.flutter=bee.position;
    }else{
      u.flutter=null;
      u.lost=false;
    }
    flecks.forEach((dust,i)=>{
      const a=i*173.4,drift=sin(t*.54+i*.28);
      dust.position.set(2.78*cos(a)+.33*drift+wind*.35,.45+1.77*(.5+.5*sin(.39*t+i)),2.05*sin(a)+.3*drift);
      dust.scale.setScalar(.66+.33*cos(i+.94*t));
    });
  }};
}
