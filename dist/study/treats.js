import * as T from './vendor/three.module.js';
import {piece,matte,cord,oval} from './picnic.js';
import {berry,section} from './cut.js';
import {action,log,draw} from './visit.js';
import {hand as makeHand} from './touch.js';

const {PI,sin,cos}=Math,by=k=>document.getElementById(k),V=T.Vector3;
const {damp,clamp}=T.MathUtils,s=(lo,hi,t)=>T.MathUtils.smoothstep(t,lo,hi);
const flavors={fresh:[0xce3145,0xff736c,0xffb385],sour:[0x97b52e,0xe7d842,0xfff2a4],favorite:[0x554295,0xbb7fd1,0xfbb6cf]};

export function makeTreats(u){
  const root=new T.Group();root.name='Something for Shelby';u.scene.add(root);
  const f=u.food={kind:'fresh',honey:false,phase:'none',since:-10,count:1,left:1,near:0,
    position:new V(),waiting:new V(),notice:-10,drizzle:-20};
  const gold=new T.MeshPhysicalMaterial({color:0xffb116,roughness:.16,clearcoat:1,clearcoatRoughness:.122});
  const juice=matte(0xcb3453,.31),drops=new T.Group();root.add(drops);
  const drop=oval(drops,juice,[.139,-.005,-.002],[.024,.025,.012]);
  oval(drops,juice,[.18,.012,-.005],[.011,.011,.008]);
  oval(drops,juice,[.16,-.018,.003],[.009,.009,.005]);
  const thread=new T.Group();root.add(thread);
  const pour=piece(thread,new T.CylinderGeometry(.008,.022,1,12),gold);
  oval(thread,gold,[0,0,0],[.029,.042,.027]);
  const spoonTip=new T.Group();thread.add(spoonTip);
  const ash=matte(0xb98145),beech=matte(0xe3ad62);
  const handle=piece(spoonTip,new T.CylinderGeometry(.017,.017,.65,12),ash,[.236,.227,0]);
  handle.rotation.z=-.84;
  oval(spoonTip,ash,[.475,.444,0],[.028,.028,.028]);
  for(let i=0;i<5;i++){
    const ring=piece(spoonTip,new T.CylinderGeometry(i===0||i===4?.062:.074,.07,.033,17),i%2?gold:beech,
      [(i-2)*.032,(i-2)*.028,0]);ring.rotation.z=-.84;
  }
  oval(spoonTip,gold,[-.028,-.06,0],[.051,.039,.056]);
  root.visible=thread.visible=drops.visible=false;
  const target=new V(),origin=new V(),hand=new V(),m=u.mind,scale=1.36;
  const Y=new V(0,1,0),Z=new V(0,0,1),X=new V(1,0,0);
  const palm=makeHand();root.add(palm);
  const pantry={},kindKeys=[...document.querySelectorAll('[data-flavor]')];
  Object.assign(f,{empty:new V(),thread:new V(),spotted:-100,wakeAt:-100,giver:1});
  let pieces=[],selected,model,axes,dragging=false,travel=0,x0,y0,turn=0,staged=-100,hitPiece;
  const available=()=>pieces.filter(a=>!a.eaten);
  const copyPose=a=>({p:a.group.position.clone(),q:a.group.quaternion.clone()});
  function place(item,pose){
    item.group.position.copy(pose.p);item.group.quaternion.copy(pose.q);
    item.group.scale.setScalar(scale);item.group.visible=true;root.add(item.group);
  }
  function discard(){
    for(const item of pieces){
      root.remove(item.group);
      if(item.group===model?.whole)continue;
      item.group.traverse(o=>{
        if(!o.isMesh)return;
        if(!o.geometry.index)o.geometry.dispose();
        if(!model.surfaces.some(a=>a.mat===o.material))o.material.dispose();
      });
    }
    hitPiece=null;pieces=[];
  }
  function phase(key){
    f.phase=key;f.since=u.time;f.missed=-90;
    f.dragging=false;f.invite=0;f.close=false;f.dwell=0;f.waited=false;f.tasted=false;
    dragging=false;
  }
  function controls(){
    const held=f.phase==='offer',busy=held||f.phase==='chew',done=f.phase==='done';
    by('split').textContent=f.count===1?'Halve':f.count===2?'Quarter':'Whole';
    by('split').disabled=busy||f.left<f.count&&!done;
    by('honey').disabled=busy;
    by('honey').setAttribute('aria-pressed',f.honey);
    by('turn').disabled=busy||done;
    by('offer').disabled=f.phase==='chew';
    by('offer').textContent=done?'Another berry':held?'Withdraw':busy?'Tasting…':f.count===1?'Offer berry':'Offer · '+f.left+' left';
    for(const b of kindKeys){b.disabled=busy;b.setAttribute('aria-pressed',b.dataset.flavor===f.kind)}
  }
  function fresh(kind,keep=false){
    const old=keep&&selected?copyPose(selected):null;
    discard();model=pantry[kind]??=berry(kind,gold);
    selected={group:model.whole,glaze:model.glaze,id:0};pieces=[selected];
    f.missed=-90;
    if(!keep){f.honey=false;f.drizzle=-50;f.spotted=u.time}
    action(u,'fruit',{kind});turn=0;staged=-100;
    f.count=f.left=1;f.kind=kind;f.notice=u.time;f.near=0;
    platter();place(selected,old||{p:target,q:new T.Quaternion().setFromAxisAngle(Y,.12)});
    f.position.copy(selected.group.position);f.waiting.copy(target);f.empty.copy(target);
    selected.glaze.visible=f.honey;dragging=false;phase('ready');controls();u.wake();
  }
  function reset(active){
    root.visible=active;dragging=false;thread.visible=drops.visible=palm.visible=false;
    if(active){
      f.wakeAt=m.nap||u.emotion==='dreaming'?u.time:-100;
      m.nap=false;fresh('fresh');
    }else{phase('none');f.honey=false}
  }
  function honey(){
    if(!root.visible||['offer','chew'].includes(f.phase))return;
    if(f.phase==='done')fresh(f.kind);
    action(u,'honey');f.honey=!f.honey;f.notice=u.time;f.drizzle=f.honey?u.time:-20;
    if(f.honey){u.sound.play('honey',.335,.92,.09);u.note('A thread of honey falls onto the berry.')}
    controls();u.wake();
  }
  for(const b of kindKeys)b.onclick=()=>fresh(b.dataset.flavor);
  by('honey').onclick=honey;
  function split(){
    if(f.phase==='done')fresh(f.kind);
    if(f.phase!=='ready'||f.left!==f.count)return;
    if(f.count===4){fresh(f.kind,true);return}
    action(u,'split',{kind:f.kind,count:f.count*2,honey:f.honey});
    const previousId=selected.id,prev=pieces.map(copyPose),n=f.count;
    if(n===1){
      // Freeze the camera's horizontal at the first cut in unturned fruit space.
      const inv=prev[0].q.clone().invert(),cam=u.camera.quaternion;
      axes=[X.clone().applyQuaternion(cam).applyQuaternion(inv),Z.clone().applyQuaternion(cam).applyQuaternion(inv)];
    }
    discard();turn=0;staged=u.time;f.count=f.left=2*n;
    for(let i=0;i<2*n;i++){
      const part=section(model,f.kind,axes,i,2*n),start=prev[i%n];
      place(part,start);part.glaze.visible=f.honey;
      const normal=axes[n-1].clone().applyQuaternion(start.q).multiplyScalar(n===1?part.h:part.k);
      const side=n===1?part.h:part.k;
      const out=normal.multiplyScalar(n===1?.158:.106);
      if(n===2)out.addScaledVector(Y,side*.106);
      part.start=start;part.open={p:start.p.clone().add(out),q:start.q.clone()};
      part.open.q.premultiply(new T.Quaternion().setFromAxisAngle(n===1?Y:X,side*(n===1?.5:.35)));
      // Lay the first cut on the cotton. A quarter still shows its other
      // cut. Rotate around the blanket normal to show two different views.
      const toTop=new T.Quaternion().setFromUnitVectors(part.inside.clone().applyQuaternion(part.open.q),Y);
      part.laid=part.open.q.clone().premultiply(toTop);
      if(n===2){
        const out=axes[1].clone().multiplyScalar(-part.k).applyQuaternion(part.laid);
        part.laid.premultiply(new T.Quaternion().setFromAxisAngle(Y,.25+.64*(i-2)-Math.atan2(out.x,out.z)));
      }
      part.id=i;pieces.push(part);
    }
    selected=pieces[previousId];f.notice=u.time;controls();u.wake();u.sound.play('divide',.33,n===1?.94:1.086);
    u.note(f.count+' pieces. Select one on the napkin, or offer the one she is watching.');
  }
  by('split').onclick=split;
  function rotate(){
    if(f.phase!=='ready')return;
    turn+=PI*.65;f.notice=u.time;m.curiosity=Math.min(1,m.curiosity+.14);u.wake();
  }
  by('turn').onclick=rotate;
  function offer(){
    if(!root.visible)return;
    if(f.phase==='done'){fresh(f.kind);return}
    if(f.phase!=='ready')return;
    action(u,'offer',{piece:selected.id,flavor:f.kind,portion:f.count,honey:f.honey,left:f.left});
    f.offerTime=(f.count===1?.94:.76)+(f.kind==='sour'?.17:0)+Math.max(0,.8-(u.time-f.drizzle),f.kind==='favorite'?.74-(u.time-f.spotted):0);
    f.chew=(f.count===1?2.09:f.count===2?1.44:1.05)+(f.kind==='sour'&&f.count===f.left?.35:0)+(f.honey?.38:0);
    f.giver=Math.sin(u.view.yaw)<0?-1:1;
    f.finish=draw(m,'bite',['look','still','little lift']);
    f.empty.copy(f.position);origin.copy(f.position);dragging=false;staged=-100;
    u.wake();phase('offer');controls();u.note('She leans the last little distance to take a bite.');
  }
  function withdraw(){
    if(f.phase!=='offer')return;
    u.sound.cancel?.('withdraw');log(u,'withdraw',{left:f.left,piece:selected.id,honey:f.honey});m.active=false;
    phase('ready');controls();u.note('She waits. The same piece is still there.');
  }
  by('offer').onclick=()=>f.phase==='offer'?withdraw():offer();
  function hit(x,y){
    if(!root.visible||f.phase!=='ready')return false;
    hitPiece=null;let best=Infinity;
    for(const a of available()){
      const at=u.screen(a.group.position);
      const px=Math.hypot(x-at.x,y-at.y);
      const d=u.ray.ray.distanceToPoint(a.group.position);
      const score=Number.isFinite(px)?px:d*100;
      if(score<best&&(d<.28||px<26)){hitPiece=a;best=score}
    }
    return !!hitPiece;
  }
  function begin(x,y){
    if(f.phase!=='ready')return;
    if(hitPiece&&hitPiece!==selected){
      selected=hitPiece;turn=0;f.position.copy(selected.group.position);
      log(u,'select',{piece:selected.id});staged=-100;
    }
    x0=x;y0=y;f.dragging=dragging=true;f.dwell=0;travel=0;hand.copy(f.position);f.notice=u.time;
  }
  function offscreen(x,y,depth){
    const w=u.canvas.clientWidth,h=u.canvas.clientHeight;
    // At fixed camera depth, the projected fruit stays exactly under a pointer.
    const v=new V(2*x/w-1,1-2*y/h,.2).unproject(u.camera).sub(u.camera.position);
    return v.multiplyScalar(depth/v.dot(u.camera.getWorldDirection(new V()))).add(u.camera.position);
  }
  function move(x,y){
    if(!dragging)return;
    travel+=Math.hypot(x-x0,y-y0);turn+=(x-x0)*.006;x0=x;y0=y;
    const lip=u.lip().p;
    hand.copy(offscreen(x,y,-lip.applyMatrix4(u.camera.matrixWorldInverse).z-.32));
    hand.y=Math.max(.225,hand.y);
  }
  function nearLips(at){
    const v=u.screen(u.lip().p);
    const r=Math.min(u.canvas.clientHeight,u.canvas.clientWidth)*.116;
    return clamp(1-v.distanceTo(u.screen(at))/Math.max(124,r*2.81),0,1);
  }
  function end(abort){
    if(!dragging)return;f.dragging=dragging=false;
    if(!abort){
      if(travel<7)rotate();
      else if(nearLips(hand)>.49||f.near>.64){f.position.copy(hand);offer()}
      else f.missed=u.time;
    }else f.missed=-90;
    f.close=false;f.dwell=0;
    if(abort)f.invite=0;
  }
  function platter(){
    const lip=u.lip().p,at=u.screen(lip),w=u.canvas.clientWidth,h=u.canvas.clientHeight;
    const mult=Math.min(w,h)/Math.max(.81,u.view.zoom),side=at.x<.266*w?1:-1;
    const compact=w/h<1.24;
    const x=compact?w*.77:clamp(at.x+side*mult*.331,w*.1,w*.9);
    const y=compact?at.y-mult*.03:clamp(at.y-mult*.133,.215*h,h*.64);
    const depth=-lip.applyMatrix4(u.camera.matrixWorldInverse).z;
    target.copy(offscreen(x,y,depth-(compact?.72:.37)));
  }
  const places=[[.61,.225,1.55],[.745,.225,1.54],[1.06,.225,1.62],[1.33,.225,1.48]];
  function update(){
    if(!root.visible)return;
    if(f.phase!=='done')u.quiet=u.time;
    if(f.phase==='ready'&&dragging&&travel>7){
      const proximity=nearLips(hand);
      // Crossing arms the response. A pause can finish it. There is no
      // second bite on release or while the same pointer remains down.
      f.close=proximity>(f.close?.43:.54);
      f.dwell=f.close?f.dwell+u.dt:0;
      if(f.dwell>=.56){
        log(u,'hand-fed',{left:f.left});
        f.position.copy(hand);offer();
      }
    }
    const age=u.time-f.since;platter();
    if(f.phase==='ready'){
      f.near=nearLips(f.position);
      f.invite=damp(f.invite,dragging?Math.max(f.near,.36):0,8,u.dt);
      if(!dragging&&age>3.65&&!f.waited){
        f.waited=true;log(u,'waiting',{kind:f.kind,left:f.left})
      }
      if(dragging)f.position.lerp(hand,1-Math.exp(-27*u.dt));
      else f.position.lerp(target,u.still?1:1-Math.exp(-6*u.dt));
    }else if(f.phase==='offer'){
      f.near=s(0,f.offerTime,age);
      if(age>=f.offerTime){
        phase('chew');controls();log(u,'bite',{piece:selected.id,left:f.left-1,finish:f.finish});
        const gain=f.count===1?.39:f.count===2?.315:.27;
        u.sound.play(f.count===1?'whole':'morsel',gain,({sour:1.035,fresh:.945,favorite:.89})[f.kind]+.041*selected.id);
        if(f.honey)u.sound.play('second',gain*.73,.91,f.chew*.595);
        if(f.kind==='sour'&&f.count===f.left)u.sound.play('sniff',.32,.88,f.chew*.18);
        m.appetite=clamp(m.appetite-.235/f.count,0,1);
        m.affection=Math.min(1,m.affection+(f.honey?.12:.04)/f.count);m.meal=u.time;
        m.energy=clamp(m.energy+(f.kind==='favorite'?.16:.05)/f.count,0,1);
        m.napDelay=43;u.note('Shelby chews slowly.');
      }
    }else if(f.phase==='chew'&&!f.tasted&&age>=.73*f.chew){
      f.tasted=true;
      // Reserve the sweetest answer for a final taste. Let the nose
      // lead the first tart bite and keep the intermediate portions quiet.
      if(f.left===1){
        if(f.honey)u.sound.play('murmur',.345,.965);
        else if(f.kind==='favorite')u.sound.play('peep',.31,1.04);
        else if(f.kind==='sour')u.sound.play('question',.28,1);
      }
    }else if(f.phase==='chew'&&age>=f.chew){
      selected.group.visible=false;selected.eaten=true;f.left--;m.active=false;
      if(f.left){
        selected=available()[0];turn=0;
        f.position.copy(selected.group.position);phase('ready');f.notice=u.time;u.note('She watches the next piece.');
      }else{phase('done');u.note('She looks down, then back up at you.')}
      controls();
    }
    f.thread.copy(f.position);f.thread.y+=.48;
  }
  function show(){
    if(!root.visible)return;
    const age=u.time-f.since,lip=u.lip(),spoon=lip.p.clone().addScaledVector(lip.n,.11);
    const time=u.time-f.drizzle,splitAge=u.time-staged;
    if(f.phase==='offer'){
      const a=s(.02,.88,age/f.offerTime);
      f.position.copy(origin).lerp(spoon,a);f.position.y-=.087*sin(a*PI);
    }
    if(f.phase==='chew')f.position.copy(spoon).lerp(lip.p,s(0,.19,age));
    const cam=u.camera.quaternion;
    for(const a of available()){
      const {group,glaze}=a;
      if(splitAge<.65&&!dragging&&!u.still){
        const amt=s(0,.53,splitAge);
        group.position.lerpVectors(a.start.p,a.open.p,amt);
        group.quaternion.copy(a.start.q).slerp(a.open.q,amt);
        if(a===selected)f.position.copy(group.position);
      }else if(a!==selected){
        if(splitAge<1.58&&!u.still)group.position.lerpVectors(a.open.p,new V(...places[a.id]),s(.65,1.53,splitAge));
        else group.position.set(...places[a.id]);
        group.quaternion.copy(a.open.q).slerp(a.laid,u.still?1:s(.71,1.52,splitAge));
      }else{
        const size=f.phase==='chew'?1-s(0,.255,age):1;
        group.visible=size>.016;group.scale.setScalar(scale*Math.max(size,.001));
        group.position.copy(f.position);
        if(u.still&&a.open&&a.start){group.quaternion.copy(a.open.q);a.start=null}
        const d=turn*(u.still?1:1-Math.exp(-7*u.dt));
        group.rotateY(d);turn-=d;
      }
      glaze.visible=f.honey&&time>.161;glaze.scale.setScalar(.02+.98*s(.16,.64,time));
    }
    const next=available().find(a=>a!==selected);
    if(next)f.waiting.copy(next.group.position);else f.waiting.copy(f.empty);
    f.nextId=selected.id;
    palm.visible=f.phase==='done'&&age<4.64;
    if(palm.visible){
      const sign=f.giver;
      const at=u.cheekAt?.(sign);
      const pos=at?.p||lip.p.clone().add(new V(sign*.7,.126,-.31));
      const reach=s(.42,1.84,age),leave=s(3.61,4.64,age);
      // Stay beside the face, leaving both eyes clear on the way in.
      palm.position.copy(pos).add(new V(sign*(.29*(1-reach)+leave*.86),-.31*(1-reach),.12*(1-reach)));
      const along=X.clone().applyQuaternion(cam).multiplyScalar(sign);
      const normal=at?.n||Z,axis=along.addScaledVector(Y,.23).addScaledVector(normal,.25).normalize();
      const across=new V().crossVectors(axis,normal).normalize();
      palm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,new V().crossVectors(across,axis).normalize(),across));
      palm.scale.setScalar(.7);
      palm.traverse(o=>{if(o.isMesh)o.material.opacity=s(0,.32,age)*(1-leave)*(o.userData.cuff?.68:1)});
      if(age>1.91&&!f.landed){f.landed=true;u.sound.play('cotton',.19,.92)}
    }else f.landed=false;
    thread.visible=f.honey&&time<1.111&&f.left>0;
    if(thread.visible){
      const h=.76*(1-s(.63,1.11,time)),y=h*(1-s(.015,.25,time));
      thread.position.copy(f.position);thread.position.x+=.056*sin(time*8);
      thread.position.y+=.151+y;
      spoonTip.position.y=h-y;spoonTip.scale.setScalar(1-s(.62,.96,time));
      spoonTip.quaternion.copy(cam);pour.scale.y=Math.max(.003,h-y);pour.position.y=(h-y)/2;
    }
    drops.visible=f.phase==='chew'||f.phase==='done'&&age<(f.honey?1.36:.54);
    if(drops.visible){
      drops.position.copy(lip.p).addScaledVector(lip.n,.016);drops.position.y+=.011;
      drops.quaternion.setFromUnitVectors(new V(0,0,1),lip.n);
      drops.scale.setScalar(f.phase==='done'?1-s(.08,1.21,age):s(.112,.28,age));
      drop.scale.y=f.honey?.047-.021*s(.58,.72,age/f.chew):.022;juice.color.setHex(f.honey?0xf79d0e:flavors[f.kind][0]);
    }
  }
  return {root,hit,begin,move,end,offer,honey,reset,update,show,withdraw,get pieces(){return pieces}};
}
