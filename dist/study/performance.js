import * as T from './vendor/three.module.js';
const {sin,cos,exp,max,min}=Math;
const {smoothstep,damp,clamp}=T.MathUtils;
const s=(lo,hi,t)=>smoothstep(t,lo,hi),windowed=(a,b,c,d,t)=>s(a,b,t)*(1-s(c,d,t));
const bell=(t,a,r)=>exp(-(((t-a)/r)**2));
import {recordPose,log} from './visit.js';
export {freshMind} from './visit.js';

// Pose channels are probabilities of closing the lids, opening the original
// lip, then amounts of reach, nuzzle, upper-back wave, tail wave, crown
// pressure, chin lift, lateral lean, head turn, compression and cheek air.
// These are starting poses. The performance below phrases each one in time.
const poses={
 curious:      [0,.48, .58, .16, .14, .01,-.11, .20, .02, .02,-.06, 0],
 happy:        [0,.29, .06, .57, .08, .15,-.04, .19, .12, .14,-.04,.08],
 bashful:      [.25,.09,-.38,-.23,-.24,-.09, .18,-.12,-.35,-.35, .19,.16],
 delighted:    [0,.88, .25, .65, .43, .56,-.21, .52, .00, .09,-.15,.34],
 giggling:     [1,.97, .11, .49, .42, .64, .15, .25, .03, .01, .02,.48],
 affectionate: [.54,.22,.08, .55, .17, .03, .13, .16, .73, .37, .06,.40],
 surprised:    [0,.91,-.40, .22, .31,-.26,-.36, .75, .04, .00,-.21,.14],
 proud:        [0,.36,-.06, .61, .54, .71,-.18, .81, .02, .16,-.30,.18],
 content:      [.36,.08,.17,-.02,-.12,-.05, .34, .06, .05, .09, .30,.19],
 sleepy:       [.69,.03,.21,-.33,-.20,-.24, .48,-.16, .37, .01, .51,.08],
 dreaming:     [1,.06, .26,-.28,-.39,-.17, .69,-.23, .46,-.16, .68,.16],
 hopeful:      [0,.16, .83, .50, .11, .05,-.05, .54, .13, .15,-.05, 0],
 resting:      [.01,.07,0,0,0,0,0,0,0,0,0,0]
};
function interests(u,quiet){
  const m=u.mind,t=u.time;
  if(quiet<.18&&t>3){m.since=t;m.until=t+3.7;m.interest='visitor'}
  if(t>m.until){
    const previous=m.interest;
    const choices=['daisy','river','sun','petal','stretch','daisy'];
    if(m.appetite>.62)choices.push('basket');
    if(m.energy<.56)choices.push('sun','settle');
    if(m.curiosity>.67)choices.push('petal');
    m.interest=previous==='flower'||previous!=='visitor'&&m.random()<.51+m.affection*.34?
      'visitor':choices[Math.floor(m.random()*choices.length)];
    if(m.interest===previous)m.interest='settle';
    m.since=t;m.until=t+2.62+m.random()*3.3;
    m.curiosity=clamp(m.curiosity+(m.interest==='visitor'?.08:-.037),.1,1);
  }
  const napAfter=Math.max(35,m.napDelay-14*m.affection-10*(1-m.appetite));
  if(quiet>napAfter+9)m.nap=true;
  if(m.nap)return 'nap';
  if(quiet>napAfter)return 'yawn';
  if(u.basking)return 'breeze';
  if(u.shake&&!u.still)return 'ticklish petal';
  if(quiet>4&&u.flutter)return 'butterfly';
  if(quiet>4&&t-(u.lastFlight??-60)<1.48)return 'visitor';
  if(quiet>4&&u.scent>0)return 'inspection';
  if(quiet>4&&u.petal&&!u.still)return 'petal';
  return m.interest;
}
export function performancePose(u){
  const m=u.mind,p=u.pet,f=u.food,t=u.time,dt=u.dt,quiet=t-u.quiet;
  m.attention=damp(m.attention,p.down||p.hover||u.mode==='berry'?1:quiet>6?.22:.82,1.6,dt);
  m.energy=clamp(m.energy+dt*(u.emotion==='dreaming'?.023:-.0053),0,1);
  m.appetite=min(1,m.appetite+.0029*dt);
  m.affection=max(.12,m.affection-dt*.00068);
  const interest=interests(u,quiet);
  let emotion='resting',gaze=.13,up=0,fruit=0,closed=.01,joy=.07,laugh=0,round=false,skew=0;
  let reach=0,nuzzle=0,back=0,tail=0,press=0,lift=0,lean=0,turn=0,spread=0,puff=0;
  const pose=key=>{
    emotion=key;
    [closed,joy,reach,nuzzle,back,tail,press,lift,lean,turn,spread,puff]=poses[key];
    round=key==='curious'||key==='surprised';
    if(key==='bashful'){up=-.72;gaze=-.42}
    if(key==='hopeful')up=.64;
    if(key==='giggling')laugh=1;
  };
  const elapsed=t-p.begin,rel=t-(p.off??-100),wave=t-p.wave;
  const viewer=clamp(sin(u.view.yaw)*1.05,-1,1);
  const visitor=()=>{gaze=viewer;turn=.52*viewer;up=clamp(u.view.pitch*1.8-.12,0,.85)};
  const target=pt=>{
    if(!pt)return;
    gaze=clamp(pt.x*.88,-1,1);up=clamp((pt.y-.82)*1.03,-.83,.93);
    turn=gaze*.51;
  };
  if(u.mode==='berry'&&f&&(f.phase!=='done'||t-f.since<5.4)){
    const age=t-f.since,notice=t-f.notice,near=f.near;
    const gold=f.honey,favorite=f.kind==='favorite',sour=f.kind==='sour';
    const little=f.count>1,first=f.count===f.left,last=f.left===1;
    const waking=t-(f.wakeAt??-100),honeyAge=t-f.drizzle;
    const offer=f.phase==='offer',taste=f.phase==='chew';
    if(f.phase==='done'){
      const look=s(.62,1.4,age),leanIn=s(1.38,2.36,age);
      pose(age<.85?'curious':age<1.72?'happy':age<3.85?'affectionate':'content');
      if(age<.85)target(f.empty);else visitor();
      const d=f.giver;
      up=-.79+look*1.16;gaze=age<1.5?gaze*(1-look)+viewer*look:d*.53;
      reach=.43*(1-leanIn);lean=d*(.16+.85*leanIn);turn=d*(.18+.44*leanIn);
      lift=.41*look-.38*leanIn;closed=.98*leanIn*(1-s(4.06,5.14,age));joy=.1+.2*bell(age,1.27,.42);
      nuzzle=.33+.24*leanIn;press=.28*leanIn;
      if(f.finish==='little lift')lift+=.26*bell(age,1.36,.29);
      if(f.finish==='look')up+=.22*bell(age,1.47,.35);
    }else if(taste){
      const a=age/f.chew,k=little?.59:1;
      const chew=(.5-.5*cos((little?2:4)*Math.PI*s(0,.72,a)))*(1-s(.55,.79,a));
      const tart=sour&&first,smile=gold&&a>.56;
      pose(tart&&a>.12&&a<.5?'surprised':sour&&a>=.5?'curious':
        favorite&&!gold&&last&&a>.61?'proud':smile?'delighted':a>.78&&!gold?'happy':'content');
      closed=.98*(1-s(.57,.85,a));joy=.044+.145*chew*k;round=false;
      nuzzle=.1+.13*chew;press=.12+.11*chew;lift=-.06;reach=.51*(1-s(.36,.7,a));
      puff=chew*k;spread=.05+.13*chew*k;gaze=0;
      if(tart&&a>.12&&a<.52){
        const wobble=windowed(.16,.22,.38,.485,a);
        closed=1-s(.115,.191,a)+bell(a,.323,.052);
        turn=.35*sin((a-.19)*30)*wobble;lean=.16*turn;round=true;
        lift=.51*wobble;reach=-.32*wobble;joy=.64;up=.44;press=-.21;
      }
      if(gold&&a>.48)puff+=.33*bell(a,.635,.076);
      if(sour&&a>=.5){
        const backForMore=s(.5,.87,a);closed=.24*(1-backForMore);reach=.84*backForMore;
        joy=.19+.29*backForMore;lift=.16;target(last?f.empty:f.waiting);round=true;
      }else if(a>.55){
        const bloom=s(.55,.81,a);
        if(!last)target(f.waiting);else visitor();
        if(gold){
          const savor=bell(a,.617,.086),glow=s(.69,.84,a);
          closed=.976-.27*glow;joy=.07+.27*savor+.62*glow;press=.26-.31*glow;
          lift=.16+.35*glow;nuzzle=.18+.47*glow;tail=.68*bell(a,.88,.08);
          if(favorite&&last)lift+=.26*bloom;
        }else{
          lift+=bloom*(favorite&&last?.99:.46);press-=.28*bloom;
          joy+=bloom*(favorite?.4:.23);nuzzle+=.48*bloom;
          if(favorite&&last){tail=.73*bloom;spread=-.15*bloom}
        }
      }
    }else{
      const a=offer?age/f.offerTime:0,recognize=t-f.spotted;
      const ready=favorite&&first&&recognize<1.67,drizzle=gold&&honeyAge<1.44;
      const patient=!offer&&!f.dragging&&age>3.65&&age<5.94;
      const asking=!offer&&(patient||f.invite>.24);
      pose(drizzle||ready?'delighted':asking?'hopeful':sour?'curious':!first?'hopeful':'happy');
      target(drizzle?f.thread:f.position);fruit=.23+.62*near;
      if(!offer&&little&&notice<1.82&&notice>.96)target(f.waiting);
      lift=.18+.25*up;press=.08;reach=.17+.27*near;joy=.19+.24*near;
      if(ready){
        const ripple=q=>bell(recognize,q,.182)-.41*bell(recognize,q+.31,.16);
        nuzzle=.29+.56*ripple(.21);back=.9*ripple(.33);tail=1.19*ripple(.49);
        lean=.49*ripple(.29);joy=.09+.68*s(.46,.83,recognize);
      }
      if(drizzle){joy=.17+.67*s(.1,.52,honeyAge);round=false;lift+=.2*bell(honeyAge,.44,.34)}
      if(asking){
        const w=patient?windowed(3.65,4.2,5.16,5.94,age):f.invite;
        reach+=.71*w;lift+=.41*w;lean+=gaze*.31*w;joy+=.22*w;
        if(patient){const k=bell(age,4.35,.39);gaze+=k*(viewer-gaze);up+=k*(.58-up)}
      }
      if(offer){
        const close=s(.56,.98,a);
        round=false;joy=Math.max(joy,.92*s(.39,.82,a));closed=.94*s(.72,1,a);
        lift=.14-.18*close;reach=.25+(sour?.47:.66)*close;up=-.36;
        if(!ready)press=.14*bell(a,.15,.15);
      }
      if(waking<1.51){
        closed=Math.max(closed,1-s(.16,1.13,waking));skew=.22*bell(waking,.55,.2);
        spread+=.5*(1-s(.49,1.42,waking));lift-=.37*(1-s(.32,1.32,waking));
      }
    }
  }else if(p.down||!p.cancel&&rel<0&&p.release>-99){
    const d=p.side,hold=s(.27,1.28,elapsed),activity=p.press;
    if(p.sleepy&&elapsed<.83){
      pose('dreaming');press+=.16*activity;lean=.38*d;
    }else if(p.zone==='head'){
      const stroke=p.travel>.068||elapsed>.61;
      pose(stroke?'content':'delighted');
      press=activity*(stroke?.23:1.03);spread=(stroke?.055:.32)*activity;
      nuzzle=stroke?.56+.14*sin(elapsed*4):.07;lift=(stroke?.63:.06)-p.stroke*.21;
      closed=s(stroke?.36:.07,stroke?.86:.29,elapsed);joy=stroke?.11:.59;
      lean=d*.22*hold;turn=.1*d;
    }else if(p.zone==='nose'){
      pose(elapsed<.43?'surprised':'curious');reach=-.57*bell(elapsed,.226,.18)+.37*s(.37,.81,elapsed);
      closed=bell(elapsed,.139,.079);lift=.57*bell(elapsed,.266,.28);
      turn=.13*d;
    }else if(p.zone==='tummy'){
      pose('content');spread=.58+.27*activity;lean=-.22*d;press=.14;closed=.39+.58*hold;
      nuzzle=.18+.17*sin(elapsed*2.21);joy=.13;
    }else if(p.zone==='chin'){
      pose('affectionate');lift=1.25*activity;reach=.22;lean=.19*d;closed=.96*s(.09,.53,elapsed);joy=.26;
    }else if(p.zone==='back'){
      pose('content');closed=.24+.56*hold;
      back=-.72*bell(wave,.19,.21)+.91*bell(wave,.5,.22);
      tail=-.43*bell(wave,.37,.19)+1.22*bell(wave,.72,.26);turn=.46*d;gaze=.81*d;
    }else{
      const w=p.weight||0,meet=p.returning?.55:.11;
      pose('affectionate');lean=d*(meet+(1.19-meet)*w);turn=d*(.15+.54*w);
      lift=.19+(p.approach==='up'?.37:0)*(1-w)-.15*p.stroke;
      reach=.19+.17*w;closed=(p.returning?.42:.08)+w*(p.returning?.58:.92);
      skew=.09*d*bell(elapsed,.23,.17);
      nuzzle=.26+.41*w;joy=.065+.107*(1-w);gaze=.57*d;up=.41*(1-w);
      back=.44*bell(t-p.stopped,.58,.23);tail=.5*bell(t-p.stopped,.79,.235);
      press=.27*w;spread=.21*w;
    }
  }else if(!p.cancel&&rel>=0&&t<p.until){
    const d=p.side,r=rel,soft=1-s(.85,1.81,r);
    if(p.ending==='one eye'||p.ending==='dream'){
      pose('dreaming');
      const peek=p.ending==='one eye'?windowed(.38,.86,1.39,2.15,r)*.59:0;
      closed=1-peek*.5;skew=-d*peek*.5;gaze=d*.77;
    }else if(p.follow){
      const unfolding=s(.59,1.24,r),ask=windowed(.54,1.44,2.04,2.84,r);
      pose(r<.86?'affectionate':r<2.54?'hopeful':'bashful');
      if(r<2.54){
        closed=1-unfolding;gaze=d*(.87-.29*s(1.49,2.39,r));up=.74*unfolding;
        lean=d*(.92-.66*unfolding+.14*ask);turn=d*(.54+.14*ask);
        reach=.15+.94*ask;nuzzle=.35+.29*ask;lift=.13+.66*ask;
        joy=.081+.135*bell(r,1.57,.28);press=.26*(1-s(.03,.4,r));
        tail=.27*bell(r,1.3,.27);
      }else{lean=-d*.21;turn=d*.25;gaze=.57*d}
    }else if(p.intent==='cheek'){
      pose(p.ending==='tuck'&&r>.76?'bashful':'affectionate');
      lean=d*.9*soft;turn=.46*d*soft;closed=.99*soft;press=.28*soft;
      if(p.ending==='tuck'){lift=-.31*soft;reach=-.22;up=-.62}
      else {lift=.19;gaze=d*.4}
      joy=.075;
    }else if(p.intent==='pat'){
      const peek=s(p.ending==='peek'?.77:1.02,1.94,r);
      pose(r<.57?'delighted':r<1.44?'sleepy':'happy');
      press=.92*(1-s(.0,.43,r))-.18*bell(r,.57,.15);
      closed=1-peek;spread=.29*(1-s(.07,.56,r));lift=.16+.2*peek;
      joy=.12+.53*bell(r,.33,.21)+.13*peek;nuzzle=.42*bell(r,.63,.27);visitor();
    }else if(p.intent==='stroke'){
      pose('content');closed=.96*soft;lift=(p.ending==='stretch'?.68:.39)*soft;
      nuzzle=.66*soft;spread=-.13*soft;press=-.11*soft;
    }else if(p.intent==='nose'){
      pose('curious');visitor();reach=.74*bell(r,.69,.49);turn=d*.25;
      if(p.ending==='peek')closed=.62*bell(r,.39,.105);
    }else if(p.intent==='chin'){
      pose('affectionate');lift=1.16*(1-s(p.ending==='lift'?.62:.32,1.42,r));
      closed=.96*soft;lean=.14*d;reach=.17;joy=.13;
    }else if(p.intent==='back'){
      pose('curious');turn=.96*d*soft;gaze=d*.97;up=.18;reach=-.14*soft;
      tail=(p.ending==='echo'?1.1:.7)*bell(r,.57,.32);back=.48*bell(r,.29,.19);joy=.22;
    }else if(p.intent==='rub'){
      pose('content');spread=.84*soft;press=.24*soft;nuzzle=.3*bell(r,.91,.42);
      closed=.96*soft;lean=-.2*d*soft;lift=(p.ending==='breathe'?.39:.13)*bell(r,1.12,.43);
    }else{
      pose(r<.54?'content':'bashful');gaze=p.ending==='side eye'?d*.96:-d*.46;turn=d*.54;up=-.47;
    }
  }else if(p.hover&&p.point){
    pose('curious');target(p.point);lift=up*.52;reach=.38;joy=.38;
  }else{
    const age=t-m.since;
    if(interest!==m.idle){
      m.idle=interest;log(u,'idle',{interest});
    }
    switch(interest){
      case 'breeze':{
        const a=u.basking,b=windowed(.06,.91,2.64,4.47,a);
        pose(a<2.9?'content':'happy');
        lift=.18+.78*b;turn=-.76*b;lean=-.31*b;gaze=-.67;
        closed=.10+.9*b;joy=.12+.24*bell(a,3.23,.55);
        back=.54*bell(a,1.19,.62);tail=.72*bell(a,1.73,.61);break;
      }
      case 'ticklish petal':{
        const a=u.shake,k=windowed(1.89,2.15,2.69,3.28,a);
        pose(a<1.96?'curious':a<2.86?'surprised':'happy');
        target(u.petal);up=.86-.79*s(2.64,4.23,a);turn+=.63*k*sin(13*a);
        press=.45*bell(a,2.13,.19)-.39*bell(a,2.58,.18);
        closed=bell(a,2.19,.117);joy=.19+.47*k;tail=.85*bell(a,2.87,.32);
        break;
      }
      case 'inspection':{
        const b=u.scent;
        pose(b>2.9?'content':'curious');target(u.flower);reach=.23+.72*windowed(.32,1.84,2.81,3.93,b);
        turn=-.82;lean=-.49;closed=windowed(1.34,1.99,3,3.89,b);
        lift=-.31*closed+.71*bell(b,3.41,.46);joy=.09+.21*bell(b,3.73,.46);round=b<1.4;break;
      }
      case 'nap':pose('dreaming');tail+=.29*bell(quiet%14,5.77,.2);break;
      case 'yawn':pose('sleepy');joy+=.71*bell(quiet-Math.max(35,m.napDelay-14*m.affection-10*(1-m.appetite)),3,1.39);
        closed+=.29*bell(t%4,2,.91);break;
      case 'flower':case 'daisy':pose(interest==='flower'?'resting':'curious');target(u.flower);
        lean=-.22;reach=.20+.32*s(.48,1.97,age);turn=-.56;joy=round?.32:.08;
        if(age>2.75){closed=windowed(2.65,3.03,3.9,4.54,age);lift+=.64*s(3.4,4.7,age)}
        break;
      case 'butterfly':pose('curious');target(u.flutter);
        if(u.lost){gaze=.56;closed=.68;up=.33}
        m.chase=damp(m.chase||0,gaze,3.45,dt);m.trail=damp(m.trail||0,up,3.35,dt);
        turn=m.chase*.62;lean=m.chase*.32;lift=m.trail*.55;break;
      case 'petal':pose('curious');target(u.petal||new T.Vector3(.61,.24,1.7));lean=gaze*.4;lift=up*.34;break;
      case 'sun':pose('content');closed=.97;lift=.76;turn=-.41;spread=-.097;break;
      case 'stretch':pose('happy');lean=.41*sin(age*4.11);back=.55*sin(age*4.11-.42);tail=.87*sin(age*4.11-1.27);break;
      case 'river':turn=.85;gaze=.97;up=.13;lift=.15;lean=.24;break;
      case 'basket':pose('hopeful');target(new T.Vector3(1.5,.67,-.7));break;
      case 'settle':pose('content');spread+=.24*bell(age,.99,.59);turn=-.32;break;
      default:
        pose(age<1.25&&t>1.57&&t<2.85?'happy':age<1.68&&m.affection>.35?'bashful':m.affection>.58?'happy':'resting');
        if(emotion!=='bashful')visitor();
        if(age<1.59&&t>1.4){reach+=.51*bell(age,.69,.48);lift+=.31*bell(age,.78,.39)}
        if(m.attention<.55)gaze+=.135*sin(t*1.65);
    }
  }
  if(u.mode==='pet'&&p.down&&p.warm){
    const a=t-p.warmAt;
    const meet=windowed(0,.39,1.11,1.93,a),peek=bell(a,1.39,.29);
    if(p.zone==='cheek'){
      lean+=p.side*.22*meet;press+=.14*meet;skew=p.side*.23*peek;
      closed-=.23*peek;nuzzle+=.33*meet;
    }else if(p.zone==='head'||p.zone==='chin'){
      lift+=.38*meet;joy+=.18*meet;closed-=.48*peek;up=.67;
    }else if(p.zone==='back'||p.zone==='tummy'){
      spread+=.16*meet;tail+=.83*bell(a,.64,.27);lift+=.42*meet;
      closed-=.34*peek;gaze=.81*p.side;
    }
  }
  if(p.down||p.hover||u.mode==='berry'&&f.phase!=='done'||t<p.until)m.idle='';
  const gig=t-p.quick;
  if(u.mode==='pet'&&!p.cancel&&gig<1.13){
    const pulse=bell(gig,.22,.12)+.74*bell(gig,.62,.15);
    pose('giggling');laugh=.48+.51*pulse;joy=.25+.73*pulse;lean=.32*sin(gig*10);
    spread=.23-.38*pulse;nuzzle=.21+.62*pulse;back=.73*bell(gig,.39,.17);
    tail=.99*bell(gig,.54,.15)+.64*bell(gig,.91,.14);puff=.61*pulse;
  }
  if(t>m.nextBlink){
    m.blink=t;m.blinks++;m.nextBlink=t+2.83+m.random()*3.67;
  }
  if(!u.still&&closed<.61&&emotion!=='surprised'&&emotion!=='delighted'){
    const blink=t-m.blink;
    closed=max(closed,windowed(0,.089,.105,.236,blink));
  }
  const slow=emotion==='dreaming'||emotion==='sleepy';
  const breath=u.still?0:sin(t*(slow||p.down&&p.zone==='tummy'?1.54:2.45)+.08*sin(t));
  nuzzle+=breath*(slow?.114:.058);back+=.116*breath;
  const flop=u.still?0:.14*sin(t*2.8)+.17*lean-.25*press+.26*bell(rel,.41,.17);
  m.late=damp(m.late||0,emotion==='dreaming'?1:0,emotion==='dreaming'?.72:4,dt);
  const values=[reach,nuzzle,back,tail,press,lift,lean,turn,spread,puff,flop,m.late];
  if(u.still)for(let i=0;i<values.length;i++)values[i]*=.55;
  const face={still:u.still,left:clamp(closed-skew,0,1),right:clamp(closed+skew,0,1),
    joy:clamp(joy,0,1),look:clamp(gaze,-1,1),up,fruit,round,laugh,patch:p.patch};
  if(emotion!==u.emotion&&['hopeful','giggling','dreaming','affectionate','surprised'].includes(emotion)){
    u.note(({hopeful:'She stretches after you.',giggling:'She giggles.',dreaming:'Shelby has fallen asleep.',
      affectionate:'She leans in.',surprised:'A tiny surprised squeak.'})[emotion])
  }
  return recordPose(u,{values,face,emotion});
}
