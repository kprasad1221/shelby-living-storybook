import * as T from './vendor/three.module.js';
import {action,draw,log} from './visit.js';
import {piece,oval,matte} from './picnic.js';

const {damp,clamp}=T.MathUtils;
const V=T.Vector3, X=new V(1,0,0),Y=new V(0,1,0);
const smooth=(lo,hi,v)=>T.MathUtils.smoothstep(v,lo,hi);
const zones={head:[.24,2.12,.63],cheek:[.77,.79,1.06],tummy:[.85,.247,.54],chin:[.06,.305,1.26],
  back:[.31,1.05,-.63],nose:[0,.58,1.48]};

export function hand(style="palm"){
  const root=new T.Group(),wrist=new T.Group();root.name='A hand from the picnic';root.add(wrist);
  if(style==='tip'){
    oval(wrist,matte(0xf3be93),[.14,.092,0],[.225,.099,.098]);
    oval(wrist,matte(0xffd7ba),[.032,.168,0],[.078,.016,.062]);
    root.visible=false;return root;
  }
  const skin=matte(0xf3bc94,.62),nail=matte(0xffd4b6,.49),cloth=matte(0xb18e9a),purl=matte(0xd5c0d4);
  const ridge=matte(0xc7a3aa);
  // Each ring is a cross-section of the palm, a phalanx, or the cuff.
  function sweep(rows,m){
    const points=[],tri=[],n=16;
    for(let i=0;i<rows.length;i++){
      const [x,y,z,ry,rz]=rows[i];
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n;
        points.push(x,y+ry*Math.cos(a),z+rz*Math.sin(a));
        if(i){const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;tri.push(a,b,a+n,b,b+n,a+n)}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(tri);g.computeVertexNormals();const mesh=piece(wrist,g,m);mesh.castShadow=true;
  }
  for(let [x,z,r,dy] of [[0,0,.056,0],[-.025,-.113,.058,.017],[.018,-.224,.052,.04],[.104,-.316,.046,.068]]){
    z*=.92;const curve=[[x-.052,.068+dy,z,.006,.007],[x-.041,.067+dy,z,.035,.036],
      [x-.016,.063+dy,z,.053,.049],[x+.019,.06+dy,z,r,r],[x+.093,.071+dy,z,r*.93,r*.97],
      [x+.166,.092+dy,z*.985,r*.99,r*1.01],[.301,.122+dy*.67,z*.93,r*1.08,r*1.05],
      [.38,.142+dy*.5,z*.91,r*1.21,r*1.13],[.462,.151,z*.83,.034,.039]];
    sweep(curve,skin);
    const tip=oval(wrist,nail,[x+.024,.056+dy+r,z],[.042,.009,.032]);tip.rotation.z=.11;
  }
  sweep([[.298,.128,-.144,.019,.075],[.338,.136,-.145,.066,.176],[.422,.152,-.144,.092,.219],
    [.537,.172,-.14,.108,.217],[.668,.192,-.129,.101,.182],[.78,.22,-.12,.096,.146],[.98,.271,-.125,.116,.155]],skin);
  sweep([[.214,.074,.193,.004,.005],[.232,.08,.188,.047,.046],[.268,.086,.183,.061,.059],
    [.333,.092,.159,.067,.064],[.393,.102,.119,.068,.068],[.484,.124,.05,.077,.098],
    [.57,.142,-.029,.086,.107],[.626,.156,-.064,.067,.085]],skin);
  oval(wrist,nail,[.271,.14,.201],[.038,.009,.03]).rotation.y=.28;
  sweep([[.767,.22,-.123,.123,.16],[.782,.229,-.123,.137,.177],[.96,.278,-.123,.142,.19],
    [1.02,.29,-.123,.131,.182]],ridge);
  for(let i=0;i<6;i++){
    const x=.782+i*.033,y=.226+i*.009;
    sweep([[x-.014,y-.004,-.123,.134,.175],[x,y,-.123,.145,.192],[x+.014,y+.004,-.123,.135,.181]],i===0||i===5?purl:ridge);
  }
  // A short rolled hem with a rounded, closed end.
  sweep([[.91,.26,-.12,.139,.168],[.97,.27,-.12,.136,.176],[1.025,.282,-.119,.123,.156],
    [1.063,.289,-.119,.081,.109],[1.081,.294,-.119,.001,.001]],cloth);
  wrist.traverse(o=>{
    if(!o.isMesh)return;
    if(o.geometry.getAttribute('position').count>100&&o.position.length()===0){
      o.material=o.material.clone();
      o.userData.cuff=o.geometry.attributes.position.getX(0)>.7;
    }
    o.material.transparent=true;
  });
  root.visible=false;return root;
}

function region(p){
  if(p.z<-.22&&p.y>.39)return 'back';
  if(p.y<.485)return p.z>1.08&&Math.abs(p.x)<.46?'chin':'tummy';
  if(p.z>1.2&&Math.abs(p.x)<.29&&p.y<.83)return 'nose';
  if(p.y<1.24&&p.z>.12)return 'cheek';
  if(p.y<1.19)return 'back';
  return 'head';
}

export function makeTouch(u){
  const style=u.handStyle||'palm',root=hand(style);u.scene.add(root);
  const p=u.pet={down:false,hover:false,zone:'head',side:1,begin:-100,release:-100,amount:0,travel:0,
    speed:0,quick:-100,wave:-100,tilt:0,patch:null,follow:false,stroke:0,auto:0,press:0};
  const tip=new V(),q=new T.Quaternion(),mat=new T.Matrix4();
  let anchor,ready=false,delta=0,spring=0,velocity=0,pending=null,direction=1,lift=1;
  const m=u.mind,tangent=new V(),smoothed=new V();
  let candidate='',at=0,from=0,run=new T.Vector2(),lastReverse=-2,reversals=0;
  function select(a,first=false){
    if(!a)return;
    const rest=u.onTriangle(a,true),zone=region(rest.p);
    if(first||!p.down){
      if(first||!ready)direction=Math.sign(u.screen(u.onTriangle(a).p).x-u.screen(new V(0,.82,.3)).x)||1;
      p.side=Math.abs(rest.p.x)>.11?Math.sign(rest.p.x):direction;p.zone=zone;candidate='';
    }else if(zone===p.zone||p.zone==='tummy'&&rest.p.y<.555&&zone==='cheek')candidate='';
    else if(zone!==candidate){candidate=zone;at=u.time;from=p.travel}
    else if(u.time-at>.085&&p.travel-from>.016){
      p.zone=zone;candidate='';p.wave=u.time;p.stopped=p.entered=u.time;run.set(0,0);reversals=0;
      p.answered=false;p.warm=false;p.weight=0;p.side=Math.abs(rest.p.x)>.11?Math.sign(rest.p.x):p.side;
      p.returning=zone==='cheek'&&u.time-m.lastCheek<5.5;
      log(u,'zone',{zone});
    }
    anchor=a;p.point=rest.p;p.normal=rest.n;
  }
  function begin(a,x,y,forced){
    if(!a)return;
    if(p.down)end(true);
    const t=u.time;
    u.wake();p.arriving=!ready;select(a,true);p.hover=false;
    if(forced)p.zone=forced;
    const returning=p.zone==='cheek'&&t-m.lastCheek<5.5;
    const sleepy=m.nap||m.energy<.29||u.emotion==='dreaming';
    const fed=t-m.meal<21&&m.appetite<.48;
    const approach=returning?'meet':sleepy||fed?'side':m.lastCheek<0||m.attention>.8?'up':'side';
    action(u,'touch',{zone:p.zone,approach,returning,sleepy,fed});
    Object.assign(p,{down:true,begin:t,auto:0,speed:0,travel:0,stroke:0,follow:false,quick:-100,wave:t,
      release:-100,off:-100,cancel:false,returning,approach,sleepy,fed,stopped:t,pressAt:t,answered:false,
      brushed:-20,entered:t,warm:false,weight:0,peeked:false,ending:'',intent:'',accent:'',outside:null,onset:p.zone});
    m.nap=false;pending=null;delta=0;run.set(0,0);reversals=0;lastReverse=-2;
    m.attention=1;
  }
  function move(x,y,stamp,dx,dy){
    if(!p.down)return;
    const scale=u.canvas.clientHeight/Math.max(1,u.view.zoom)/Math.max(1,.985/u.camera.aspect);
    const v=new T.Vector2(dx/scale,dy/scale),step=v.length();
    delta+=step;p.travel+=step;
    if(step>.0038||p.speed>.064)p.stopped=u.time;
    p.stroke=clamp(p.stroke+dy/scale*6,-1,1);pending={x,y};
    if(p.zone!=='tummy'||step<.0005)return;
    const len=run.length();
    if(len>.007&&run.dot(v)<-.38*step*len){
      if(len<.18&&u.time-lastReverse<.44)reversals++;
      else reversals=1;
      lastReverse=u.time;run.copy(v);
      if(reversals>=2&&len<.18&&(p.speed>.028||step>.009))tickle();
    }else run.add(v);
  }
  function tickle(){
    if(u.time-m.lastLaugh<2.52||p.sleepy&&u.time-p.begin<.94)return;
    p.quick=m.lastLaugh=u.time;p.laughed=false;reversals=0;
    log(u,'tickle',{zone:p.zone,after:p.travel});
  }
  function end(abort=false){
    if(!p.down)return;
    const t=u.time,z=p.zone;
    p.down=false;p.auto=0;p.hover=false;p.duration=t-p.begin;
    p.release=t;p.cancel=abort;p.off=abort?t:Math.max(t,p.begin+.34);
    pending=null;
    if(abort){u.sound.cancel?.('cancel');log(u,'cancel',{zone:z});m.active=false;return}
    const tired=p.sleepy||p.fed||m.energy<.31;
    const stroke=p.duration>.61||p.travel>.068;
    p.intent=z==='tummy'?t-p.quick<1.32?'tickle':'rub':z==='head'?stroke?'stroke':'pat':z;
    let choices=({pat:['peek','slow peek'],stroke:['stretch','lower'],rub:['gather','breathe'],
      tickle:['side eye','bashful'],chin:['lift','breathe'],nose:['inspect','peek'],back:['echo','over shoulder']})[p.intent];
    if(z==='cheek'){
      choices=tired?['tuck','rest']:p.returning||!stroke||t-m.lastAsk<9?['rest','tuck']:
        (m.lastAsk<0||p.warm&&t-m.lastAsk>13)?['follow']:['follow','tuck','rest'];
      m.lastCheek=t;
    }
    if(p.sleepy&&p.duration<.8){choices=m.sleepPat?['one eye','dream']:['one eye'];m.sleepPat=true}
    p.ending=draw(m,p.intent,choices);
    p.follow=p.ending==='follow';if(p.follow)m.lastAsk=t;
    p.accent=p.intent==='pat'&&!tired&&m.lastStrong!=='peep'&&t-m.voicesAt>2?'peep':
      p.intent==='chin'&&!p.sleepy?'breath':p.intent==='nose'&&!p.sleepy?'sniff':'quiet';
    if(p.intent==='pat')m.lastStrong=p.accent;
    p.until=p.off+(p.follow?3.25:p.intent==='pat'?2.24:p.ending==='one eye'?2.4:1.82);
    m.affection=clamp(m.affection+.065+Math.min(.18,p.duration*.065),0,1);
    m.energy=clamp(m.energy-(p.intent==='tickle'?.075:.013),0,1);
    if(p.duration>1.6)m.napDelay=49;
    u.quiet=t;
    log(u,'release',{gesture:p.intent,ending:p.ending,accent:p.accent,travel:p.travel,duration:p.duration});
  }
  // The lingering palm follows the same posed cheek as a direct stroke.
  const anchors=new Map();
  function landmark(zone,sign){
    const key=zone+sign;
    if(anchors.has(key))return anchors.get(key);
    const pos=u.asset.skin.userData.bind,idx=u.asset.skin.geometry.index;
    const [x,y,z]=zones[zone],where=new V(sign*x,y,z);
    let best=Infinity,hit;const v=new V();
    for(let i=0;i<idx.count;i+=3){
      v.fromBufferAttribute(pos,idx.getX(i));
      const d=v.distanceToSquared(where);
      if(d<best){best=d;hit={a:idx.getX(i),b:idx.getX(i+1),c:idx.getX(i+2),bary:new V(1,0,0)}}
    }
    anchors.set(key,hit);return hit;
  }
  if(u.asset)u.cheekAt=side=>u.onTriangle(landmark('cheek',side));
  function pat(zone){
    if(!zones[zone])return;
    const hit=landmark(zone,Math.sin(u.view.yaw)<0?-1:1);
    begin(hit,0,0,zone);p.auto=u.time+({head:.33,tummy:1.15,cheek:1.92}[zone]||1.22);
    if(zone==='tummy')tickle();
  }
  function hover(a){
    if(p.down||u.mode!=='pet')return;
    if(!p.cancel&&u.time<p.until)return;
    if(u.time-p.release<.35)return;
    select(a);p.hover=true;p.hoverAt=u.time;
  }
  function leave(){p.hover=false}
  function reset(){end(true);p.until=-1;p.cancel=true;anchor=null;ready=false;root.visible=false;p.patch=null;p.hover=p.follow=false;p.release=-100;
    p.off=-100;p.begin=p.quick=-100;p.warm=false;p.weight=0;p.amount=p.press=spring=velocity=0}
  function update(){
    const t=u.time,dt=u.dt;
    if(u.mode!=='pet')return;
    if(!p.cancel&&!p.down&&p.until>0&&t>p.until){
      if(p.ending==='one eye'||p.ending==='dream')m.nap=true;
      log(u,'recovered',{ending:p.ending});p.until=-1;m.active=false;
    }
    if(!p.cancel&&t-p.quick>.19&&t-p.quick<.52&&!p.laughed){
      u.sound.play('chuckle',.36);p.laughed=true;
    }
    if(!p.down&&!p.cancel&&t-p.off>.245&&p.accent&&p.accent!=='quiet'){
      u.sound.play(p.accent,p.accent==='peep'?.34:p.accent==='sniff'?.32:.165);p.accent='quiet';
    }
    if(!anchor)return;
    if(p.hover&&t-p.hoverAt>2.7){leave();u.canvas.classList.remove('handing')}
    if(p.auto&&t>=p.auto)end(false);
    if(p.outside&&p.down&&t-p.outside>.29&&!pending)end(false)
    if(pending){
      const a=u.pick(pending.x,pending.y,true);
      if(a){select(a);p.outside=null}
      else if(!p.outside)p.outside=t;
      else if(t-p.outside>.29)end(false);
      pending=null;
    }
    const input=delta/Math.max(dt,.022);
    p.speed=damp(p.speed,input,input>p.speed?19:7,dt);delta=0;
    p.stroke=damp(p.stroke,0,3.5,dt);
    const elapsed=t-p.begin,pause=t-p.stopped;
    if(p.down&&p.travel>.021&&p.speed>.045&&pause<.095){
      if(t-p.wave>.64)p.wave=t;
      if(t-p.brushed>.78){
        p.brushed=t;const soft=p.zone==='back'||p.zone==='tummy';
        u.sound.play(soft?'glide':'brush',Math.min(soft?.138:.098,.052+p.speed*.092),.86+Math.min(.23,p.speed*.24));
      }
    }else if(pause>.12)u.sound.hush?.('brush');
    p.weight=p.zone==='cheek'?smooth(.035,p.returning?.34:.63,pause)*smooth(0,.36,t-p.entered):0;
    if(p.down&&!p.answered&&p.weight>.64){
      p.answered=true;
      if(!p.returning&&(!p.sleepy||elapsed>1.15)&&!p.fed){
        u.sound.play('glide',.13,.95);u.sound.play('cotton',.22,1,.165);
        if(m.attention>.55&&t-m.voicesAt>2.1)u.sound.play('murmur',.405,1,.09);
      }else u.sound.play('cotton',.12,.89,.15);
      log(u,'weight',{pause,approach:p.approach});
    }
    // One further response belongs to an unbroken hold, never a timer loop.
    if(p.down&&!p.warm&&t-p.entered>2.05&&pause>.34&&t-p.quick>1.4){
      p.warm=true;p.warmAt=t;
      log(u,'settle',{zone:p.zone});
      if(p.zone==='cheek'&&p.returning)u.sound.play('murmur',.32,.96);
      else if(p.zone==='head'||p.zone==='tummy'||p.zone==='back')u.sound.play('breath',.17,.94);
    }
    if(p.follow&&!p.down&&!p.cancel&&!p.peeked&&t-p.off>1.08&&t<p.until){
      p.peeked=true;u.sound.play('question',.32,1.025);
    }
    const contact=p.down||t<p.off,seek=p.hover||contact;
    if(contact)u.quiet=t;
    const readyToTouch=smooth(.025,.185,elapsed);
    const push=contact?readyToTouch*(p.zone==="cheek"?.48+.5*p.weight:.87+.13*Math.sin(elapsed*3.9)+Math.min(.23,p.speed*.2)):0;
    p.press=damp(p.press,push,contact?27:8.7,dt);
    // Integrate a damped spring with short substeps even at a low display rate.
    const steps=Math.ceil(dt*120),h=dt/steps;
    for(let i=0;i<steps;i++){
      velocity+=((push-spring)*325-23*velocity)*h;spring+=velocity*h;
    }
    const radius=p.zone==='nose'?.135:p.zone==='head'?.208:.233;
    p.patch={point:p.point,normal:p.normal,radius,amount:spring*(p.zone==='nose'?.032:.066)};
    p.amount=damp(p.amount,seek?1:0,seek?14:p.follow?2.86:5.6,dt);
    lift=damp(lift,contact?0:p.hover?.16:1,contact?24:p.follow?2.94:5.6,dt);
    if(!seek&&p.amount<.018){root.visible=false;ready=false;anchor=null;p.patch=null}
  }
  function show(){
    if(!anchor||u.mode!=='pet')return;
    const {p:pos,n}=u.onTriangle(anchor);
    const dt=u.dt,t=u.time;
    const right=X.clone().applyQuaternion(u.camera.quaternion).multiplyScalar(direction);
    const up=Y.clone().applyQuaternion(u.camera.quaternion);
    const retreat=right.clone().multiplyScalar(1.4).addScaledVector(up,.95);
    // Parallel transport the previous finger direction. Choose the same
    // hemisphere on both sides of a fold, then ease toward the wrist guide.
    const under=p.zone==='tummy'||p.zone==='chin';
    if(under)n.lerp(new V(pos.x*1.47,.19,Math.max(-1,pos.z-.22)).normalize(),.84).normalize();
    if(!ready)smoothed.copy(n);
    smoothed.lerp(n,1-Math.exp(-19*dt)).normalize();n.copy(smoothed);
    const guide=right.clone().addScaledVector(up,under?.16:.46).projectOnPlane(n);
    if(guide.lengthSq()<.012)guide.copy(up).projectOnPlane(n);
    if(guide.lengthSq()<.001)guide.copy(right).projectOnPlane(n);
    guide.normalize();
    if(!ready)tangent.copy(guide);
    tangent.projectOnPlane(n);
    if(tangent.lengthSq()<.001)tangent.copy(guide);
    if(guide.dot(tangent)<0)guide.negate();
    tangent.normalize().lerp(guide,1-Math.exp(-5*dt)).normalize();
    const axis=tangent.clone().addScaledVector(n,under?.81:p.zone==='head'?.22:.63).normalize();
    const cross=new V().crossVectors(axis,n).normalize();
    const out=new V().crossVectors(cross,axis).normalize();
    mat.makeBasis(axis,out,cross);q.setFromRotationMatrix(mat);
    const away=Math.max(clamp(lift-.16,0,1)/.84,p.arriving&&!u.still?1-smooth(.005,.182,t-p.begin):0);
    if(p.zone==='cheek')pos.addScaledVector(n,.063*(1-(p.weight||0)));
    pos.addScaledVector(n,lift*.59+(p.zone==='tummy'?.03:.005)).addScaledVector(retreat,away**1.8*1.53);
    if(!ready){tip.copy(pos).addScaledVector(retreat,.65);root.quaternion.copy(q);ready=true}
    const alpha=u.still?1:1-Math.exp(-(p.down?36:16)*dt);
    tip.lerp(pos,alpha);root.position.copy(tip);
    root.quaternion.rotateTowards(q,u.still?Math.PI:Math.min(dt*8,.49));
    root.scale.setScalar(p.zone==='nose'?.48:under?.62:.74);
    root.traverse(o=>{
      if(o.isMesh){
        o.material.transparent=true;
        const stillWeight=style==='tip'?1-.9*(p.weight||0):o.userData.cuff?.67:1;
        o.material.opacity=stillWeight*smooth(.015,.57,p.amount);
      }
    });
    root.visible=true;p.tip=tip;
  }
  return {root,begin,move,end,hover,leave,reset,pat,update,show};
}
