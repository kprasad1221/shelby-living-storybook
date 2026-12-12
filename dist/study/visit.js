// All memory is local to this visit. Replay with ?seed=11.
export function freshMind(seed=(Math.random()*4294967296)>>>0){
  let state=seed>>>0;
  return {seed, random:()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296),
    attention:.74,affection:.18,curiosity:.78,energy:.91,appetite:.73,
    nextBlink:2.89,blink:-10,interest:'flower',since:0,until:1.6,meal:-500,blinks:0,
    recent:[],bags:{},log:[],serial:0,lastCheek:-90,lastAsk:-90,lastLaugh:-90,nap:false,
    lastStrong:'',lastVoice:'',voicesAt:-90,napDelay:82};
}
export function log(u,event,data={}){
  const m=u.mind;
  if(m.log.length>=800)m.log.splice(0,100);
  const item={at:+u.time.toFixed(3),id:m.serial,event,...data};
  m.log.push(item);return item;
}
export function action(u,name,details={}){
  const m=u.mind;
  u.sound.cancel?.(name);
  if(m.action){
    if(m.segment)m.segment.exit=name;
    log(u,'exit',{action:m.action,to:name,interrupted:!!m.active});
    m.segment=null;
  }
  m.serial++;m.action=name;m.active=true;
  log(u,'start',{action:name,...details});
}
export function draw(m,key,list){
  const set=key+':'+list.join(',');
  let pool=m.bags[set];
  if(!pool?.length){
    pool=m.bags[set]=list.slice();
    for(let i=pool.length-1;i>0;i--){
      const k=Math.floor(m.random()*(i+1));[pool[k],pool[i]]=[pool[i],pool[k]];
    }
  }
  let i=pool.findIndex(x=>!m.recent.includes(x));
  if(i<0)i=pool.findIndex(x=>x!==m.recent.at(-1));
  const value=pool.splice(Math.max(0,i),1)[0];
  m.recent=[...m.recent.slice(-1),value];return value;
}
export function recordPose(u,pose){
  const m=u.mind,{emotion,values:v,face:f}=pose;
  if(m.segment?.pose!==emotion){
    if(m.segment)m.segment.exit=emotion;
    m.segment=log(u,'pose',{pose:emotion,action:m.action||'meadow',peak:false,visible:0});
  }
  const a=m.segment,shut=(f.left+f.right)/2;
  // Thresholds describe the authored curves, not an observer's recognition.
  const strength=u.still?.55:1;
  const level={hopeful:v[0]>.6*strength&&shut<.4,affectionate:Math.abs(v[6])>.45*strength||v[5]>.75*strength,
    content:shut>.32,delighted:f.joy>.55,giggling:f.laugh>.45&&f.joy>.52,
    proud:v[5]>.57*strength,curious:shut<.45&&f.round,dreaming:shut>.9,sleepy:shut>.55,
    bashful:f.up<-.37,surprised:f.joy>.5,happy:f.joy>.17&&shut<.51}[emotion];
  if(level){
    if(!a.peak)a.peakAt=+u.time.toFixed(3);
    a.peak=true;a.visible=+(a.visible+u.dt).toFixed(4);
    const seen=m.seen??={};
    seen[emotion]=Math.max(seen[emotion]||0,a.visible);
  }
  return pose;
}
