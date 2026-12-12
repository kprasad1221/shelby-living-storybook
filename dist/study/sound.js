import {testTone} from './test-tones.js';
import {log} from './visit.js';
const music=['keys','guitar','breeze','creek'];
const voices=['murmur','question','chuckle','peep','snooze','sniff','breath'];
const field=['bird','breeze','creek','whoom','petal'];
const names=[...new Set([...music,...voices,...field,'whole','morsel','divide','second','brush','glide','cotton','honey'])];
const group=k=>voices.includes(k)?'voice':field.includes(k)?'valley':music.includes(k)?'music':'touch';
const defaults={touch:1,voice:1,valley:.68,music:.7};
const pans={creek:.26,breeze:-.15,bird:-.44,whoom:-.26,petal:-.32,guitar:-.08,keys:.07};
export function meadowSound(button,u){
  const samples={},beds={},buses={},levels={...defaults},last={},active=new Set(),m=u.mind;
  let context,main,enabled=false,loaded,start,nextBird=4,nextTurn=1,nextSleep=0,theme=-45,voiceEnd=-5,quietAt=0;
  // Diagnostics stay in this tab. A request may be queued, throttled,
  // stopped or completed. Starting a bed is distinct from finishing a cue.
  const ledger=Object.fromEntries(names.map(k=>[k,{bus:group(k),loop:music.includes(k),
    loaded:false,started:0,finished:0,stopped:0,skipped:0,queued:0}]));
  const pending=new Map(),loops=new Set();
  const muted=document.getElementById('muted');
  const area=document.getElementById('mix');
  const sliders=[...area.querySelectorAll('input')];
  function signal(){
    button.setAttribute('aria-pressed',enabled);
    button.setAttribute('aria-label',enabled?'Turn sound off':'Turn sound on');
    button.title=enabled?'Turn sound off':'Turn sound on';muted.style.display=enabled?'none':'';
  }
  function route(channel,level){
    const g=context.createGain();g.gain.value=level;g.connect(main);
    buses[channel]=g;
    if(channel==='touch'||channel==='voice'){
      // Short, low-passed outdoor reflections shared by cloth and voice.
      for(const [time,pan,wet] of [[.037,-.4,.076],[.073,.36,.041]]){
        const d=context.createDelay(),f=context.createBiquadFilter(),s=context.createStereoPanner(),w=context.createGain();
        d.delayTime.value=time;f.frequency.value=2660;s.pan.value=pan;w.gain.value=wet;
        g.connect(d).connect(f).connect(s).connect(w).connect(main);
      }
    }
  }
  function apply(){
    for(const el of sliders){
      el.value=levels[el.dataset.bus]*100;
      buses[el.dataset.bus]?.gain.setTargetAtTime(el.value/100,context.currentTime,.054);
    }
  }
  for(const el of sliders)el.oninput=()=>{levels[el.dataset.bus]=+el.value/100;apply()};
  area.querySelector('[data-quiet]').onclick=()=>{Object.assign(levels,{voice:1,touch:1,music:0,valley:0});apply()};
  area.querySelector('[data-full]').onclick=()=>{Object.assign(levels,defaults);apply()};
  function started(e){
    if(!e.started&&!e.cut&&context.currentTime>=e.when&&levels[e.bus]>0&&enabled&&start){
      e.started=true;
      if(ledger[e.name])ledger[e.name].started++;
      log(u,'started',{name:e.name,owner:e.id});
    }
  }
  function track(node,g,name,when,stop,bus,loop=false){
    const entry={node,g,name,when,stop,bus,id:m.serial};
    if(loop){loops.add(entry);return}
    active.add(entry);
    node.onended=()=>{
      active.delete(entry);
      if(entry.cut)return;
      started(entry);
      if(entry.started&&ledger[name])ledger[name].finished++;
      log(u,'ended',{name,owner:entry.id});
    };
  }
  function source(name,gain,rate,when,loop=false){
    const node=context.createBufferSource(),level=context.createGain(),pan=context.createStereoPanner(),bus=group(name);
    node.buffer=samples[name];node.playbackRate.value=rate;node.loop=loop;level.gain.value=gain;
    pan.pan.value=pans[name]??(bus==='touch'?u.pet.side*.084:0);
    node.connect(level).connect(pan).connect(buses[bus]);node.start(when);
    track(node,level.gain,name,when,when+node.buffer.duration/rate,bus,loop);
    return level.gain;
  }
  function stop(e,reason){
    const t=context.currentTime;
    if(e.stop<=t){active.delete(e);return}
    started(e);e.cut=true;if(ledger[e.name])ledger[e.name].stopped++;
    e.g.cancelScheduledValues(t);e.g.setTargetAtTime(0,t,.011);e.node.stop(t+.045);
    active.delete(e);log(u,'cancel-sound',{name:e.name,owner:e.id,reason,future:e.when>t});
  }
  function cancel(reason){
    const hard=['hidden','mute','mode','cancel','withdraw'].includes(reason);
    for(const [k,p] of pending)if(hard||p.id===m.serial){pending.delete(k);ledger[k].skipped++}
    voiceEnd=-10;
    for(const e of active){
      if(e.bus==='valley'&&!['hidden','mute'].includes(reason))continue;
      // Already sounding fruit, breath and replies can decay across a
      // new gesture. Cancel unplayed cues and friction from the old owner.
      if(!hard&&e.when<=context.currentTime&&e.name!=='brush'&&e.bus!=='music'){
        if(e.bus==='voice')voiceEnd=Math.max(voiceEnd,e.stop);
        continue;
      }
      stop(e,reason);
    }
    if(hard){m.voicesAt=-90;m.lastVoice='';for(const k in last)delete last[k]}
  }
  function hush(name){
    pending.delete(name);
    for(const e of active)if(e.name===name){
      const time=context.currentTime;
      if(e.when>time){stop(e,'still');continue}
      // The last grain of contact rolls away. Leave its natural tail
      // connected at a lower level while the hand comes to rest.
      if(!e.released){e.released=true;e.g.setTargetAtTime(.019,time,.046)}
    }
  }
  function play(name,gain=.3,rate=1,delay=0){
    const bus=group(name),voice=bus==='voice',now=context?.currentTime??0;
    const event=log(u,'sound',{name,bus,gain,delay,rate,variants:voice?[.965,1,1.035]:[1]});
    const skip=reason=>{event.result=reason;if(ledger[name])ledger[name].skipped++;return false};
    if(!enabled||document.hidden)return skip('muted');
    if(!start){
      if(!ledger[name])return skip('unknown');
      pending.set(name,{id:m.serial,at:now,gain,rate,delay});
      ledger[name].queued++;event.result='queued';return true;
    }
    if(!samples[name])return skip('unavailable');
    if(!levels[bus])return skip('bus off');
    if(now-(last[name]??-50)<({brush:.42,whoom:3,cotton:.49,divide:.16,snooze:7}[name]||.26))return skip('recent');
    if(voice){
      if(voiceEnd>now+delay||u.time-m.voicesAt+delay<.86)return skip('space');
      if(m.lastVoice===name&&u.time-m.voicesAt<2.32)return skip('repeat');
      m.lastVoice=name;m.voicesAt=u.time;
      rate*=event.variants[m.serial%3];event.rate=rate;
      voiceEnd=now+delay+samples[name].duration/rate;
    }
    last[name]=now;source(name,gain,rate,now+delay);event.result='scheduled';
    return true;
  }
  function chime(){
    if(!enabled||!loaded||!start||!levels.music||document.hidden||context.currentTime-theme<26||voiceEnd>context.currentTime)return;
    theme=context.currentTime;
    for(const [delay,key] of [[0,66],[.56,69],[1.28,74]]){
      const at=theme+delay+.05,osc=context.createOscillator(),env=context.createGain();
      osc.frequency.value=440*2**((key-69)/12);osc.connect(env).connect(buses.music);const g=env.gain;
      g.setValueAtTime(.00001,at);g.linearRampToValueAtTime(.021,at+.033);
      g.exponentialRampToValueAtTime(.00004,at+1.83);
      osc.start(at);osc.stop(at+1.91);track(osc,g,'answer',at,at+1.91,'music');
    }
    log(u,'answer');
  }
  async function load(){
    await Promise.all(names.filter(name=>!samples[name]).map(async name=>{
      try{
        if(new URLSearchParams(location.search).has('recordings')){
          const r=await fetch(new URL('./music/'+name+'.mp3',import.meta.url));
          if(!r.ok)throw Error(name);
          samples[name]=await context.decodeAudioData(await r.arrayBuffer());
        }else samples[name]=testTone(context,names.indexOf(name),group(name),music.includes(name));
        ledger[name].loaded=true;
      }catch{delete samples[name];ledger[name].loaded=false}
    }));
    if(!Object.keys(samples).length)throw Error('No sound could be decoded');
    start||=context.currentTime+.025;
    for(const name of music)if(samples[name]&&!beds[name])beds[name]=source(name,0,1,Math.max(start,context.currentTime),true);
    for(const [name,p] of pending){
      const age=context.currentTime-p.at;
      if(enabled&&!document.hidden&&p.id===m.serial&&age-p.delay<.58)
        play(name,p.gain,p.rate,.043+Math.max(0,p.delay-age));
      else {ledger[name].skipped++;log(u,'expired',{name,owner:p.id})}
    }
    pending.clear();
    if(Object.keys(samples).length<names.length){u.tell('Some sounds are missing. Tap the note off and on to retry.');loaded=null}
  }
  button.onclick=async()=>{
    enabled=!enabled;signal();
    try{
      if(!context){
        context=new (window.AudioContext||window.webkitAudioContext)();
        main=context.createGain();main.gain.value=0;
        const limiter=context.createDynamicsCompressor();limiter.threshold.value=-13;limiter.ratio.value=3;
        main.connect(limiter).connect(context.destination);
        for(const [name,val] of Object.entries(levels))route(name,val);
      }
      if(enabled){
        await context.resume();
        if(!enabled)return;
        loaded??=load();await loaded;
        if(!enabled)return;
        nextBird=context.currentTime+4.1;nextTurn=context.currentTime+.13;quietAt=context.currentTime;
        main.gain.setTargetAtTime(1.35,context.currentTime,.046);
      }else{
        cancel('mute');main.gain.setTargetAtTime(0,context.currentTime,.035);
        setTimeout(()=>{if(!enabled&&context.state==='running')context.suspend().catch(()=>{})},235);
      }
    }catch{enabled=false;loaded=null;signal();u.tell('The audio could not start. Tap to retry.')}
  };
  document.addEventListener('visibilitychange',()=>{
    if(!enabled||!context)return;
    if(document.hidden){cancel('hidden');main.gain.setTargetAtTime(0,context.currentTime,.01);context.suspend().catch(()=>{})}
    else{context.resume().catch(()=>{});main.gain.setTargetAtTime(1.35,context.currentTime,.15)}
  });
  let mixAt=-1;
  function update(){
    if(!enabled||!start||context.state!=='running')return;
    const now=context.currentTime;
    if(now-mixAt<.064)return;
    mixAt=now;
    const nap=u.emotion==='dreaming'||u.emotion==='sleepy',warm=u.emotion==='affectionate'||u.food?.honey;
    const rest=(now-quietAt)%48>33||nap;
    for(const e of loops)started(e);
    for(const e of active)started(e);
    const close=voiceEnd>now||u.pet.down||u.food.phase==='chew'||u.food.dragging;
    const duck=close?.55:1;
    const level={keys:rest?0:(warm?.41:.32+.08*m.affection)*duck,guitar:rest?0:(warm?.16:.135)*duck,
      creek:.134*duck,breeze:(.078+.10*u.wind)*duck};
    for(const [name,param] of Object.entries(beds))param.setTargetAtTime(level[name],now,close?.084:name==='breeze'?.35:.63);
    if(now>=nextTurn){play('whoom',.147+.035*u.wind,.92);nextTurn=now+5.45}
    if(now>=nextBird){if(!nap&&!warm){play('bird',.087,1.05);nextBird=now+23+4*Math.sin(now)}else nextBird=now+2.45}
    if(now>nextSleep&&u.emotion==='dreaming')nextSleep=now+(play('snooze',.21)?11.72:1);
    if(u.pet.follow&&u.time-u.pet.off>1.95&&u.time-u.pet.off<2.46&&m.serial%3===1)chime();
    for(const entry of active)if(entry.stop<now)active.delete(entry);
  }
  signal();apply();
  return {play,chime,update,cancel,hush,levels,ledger,get ready(){return Object.keys(samples).length},
    get total(){return names.length},get enabled(){return enabled},get playing(){return [...active].map(a=>a.name)}};
}
