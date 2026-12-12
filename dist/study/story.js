// Observes the live gesture timeline. No timer, sound or visual effect
// here can advance a bite, cause a pose, or consume the visit's random draw.
const by=k=>document.getElementById(k);
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const tips={
  head:'Tap my crown!',cheek:'Hold my cheek…',tummy:'A little wiggle?',
  back:'All the way to my tail!',nose:'Boop?',chin:'Just under here.'
};
const looks={
  curious:'Curious',happy:'Happy',bashful:'Bashful',delighted:'Delighted',giggling:'Giggling',
  affectionate:'Affectionate',surprised:'Surprised',proud:'Proud',content:'Content',
  sleepy:'Sleepy',dreaming:'Dreaming',hopeful:'Hopeful'
};
const lines={cheek:['Right there.','Mm…','So warm.'],heart:['You stayed.','A little closer…','Mmm.'],
  laugh:['Hee hee!','That tickles!','Hihihi!'],pat:['Eep!','Ooh!','Again?'],gold:['Honey!','A golden one!'],
  taste:['So sweet!','Mmm…','Nom.'],berry:['For me?','A berry?'],yes:['Oh! More?','I like it!']};
export function story(u){
  const balloon=by('speech'),ink=by('ink'),circle=by('ready-ring'),words=by('letters');
  const m=u.mind,p=u.pet,f=u.food;
  let spoken='',owner=-1,since=-12,until=-2,accentAt=-8,peek='',hoverAt=-10;
  const times={},turn={},seen=new Set();
  let inkPoint,inkBorn=0,checked=-2;
  function accent(type,point){
    if(u.time-accentAt<.48||!point)return;
    accentAt=inkBorn=u.time;inkPoint=point.clone();
    ink.dataset.mark=type;
  }
  function say(key,line,life=1.9,cool=6,mark,point){
    if(u.time-(times[key]??-99)<cool||spoken===key&&u.time<until)return;
    if(Array.isArray(line)){
      turn[key]=((turn[key]??-1)+1)%line.length;line=line[turn[key]];
    }
    times[key]=u.time;spoken=key;owner=m.serial;
    since=u.time;until=since+life;
    words.textContent=line;by('spoken').textContent=line;
    if(mark)accent(mark,point||u.lip().p);
  }
  function once(id,show){
    if(seen.has(id))return;
    seen.add(id);show();
    if(seen.size>120)seen.delete(seen.values().next().value);
  }
  function pet(){
    const t=u.time,a=t-p.entered,r=t-p.off,q=t-p.quick;
    const point=p.tip||p.point;
    if(p.cancel&&!p.hover)return;
    if(q>.10&&q<1.05){
      once('laugh'+p.quick,()=>say('laugh',lines.laugh,1.5,2.2,'joy',point));return;
    }
    if(p.down){
      if(a>.11)once('tap'+p.entered,()=>accent(p.zone==='nose'?'joy':'spark',point));
      if(p.warm&&a>2.21)once('warm'+p.entered,()=>say('warm',lines.heart,1.86,8,'heart',point));
      else if(p.zone==='cheek'&&p.answered&&a>.51)
        once('answer'+p.entered,()=>say('answer',p.returning?'There you are.':lines.cheek,1.53,3,'heart',point));
      else if(a>.54&&a<1.24&&p.zone!=='cheek')
        say('pet'+p.zone,({tummy:'Wiggle a little?',head:'Mmm…',chin:'Right there.',nose:'Boop!',back:'My tail felt that!'})[p.zone],1.6,9);
      else if(p.zone==='cheek'&&a>.88&&!p.answered)say('pause','Hold still…',1.61,12);
    }else if(!p.cancel&&t<p.until){
      if(p.follow&&r>1.01)say('ask','One more?',1.94,5,'heart');
      else if(p.ending==='one eye'&&r>.69)say('peek','Still here?',1.39,7);
      else if(p.intent==='pat'&&r>.12&&r<.81)say('pat',lines.pat,1.45,3,'joy',p.point);
      else if(p.intent==='nose'&&r>.21)say('nose','Boop!',1.41,5,'joy');
      else if(p.intent==='back'&&r>.23)say('back','My tail felt that!',1.67,10,'spark',p.point);
    }else if(p.hover){
      if(peek!==p.zone){peek=p.zone;hoverAt=t}
      if(t-hoverAt>.32&&t>until)say('help'+peek,tips[peek],1.84,20);
    }else peek='';
  }
  function picnic(){
    const t=u.time,a=t-f.since;
    if(f.phase==='ready'){
      if(f.dragging){
        if(f.close)say('here','Aah…',1.12,2);
        else if(f.invite>.18&&t>until)say('near','A little closer…',1.39,4);
      }else if(t-f.missed<1.5)say('miss','Closer to my lip?',2.1,3);
      else if(t-f.drizzle>.16&&t-f.drizzle<1.16)say('gold',lines.gold,1.7,3,'spark',f.position);
      else if(f.left<f.count&&a>.32&&a<1.25)say('next','One more little bit?',1.69,7);
      else if(f.count>1&&t-f.notice<1.1&&f.left===f.count&&t-f.notice>.21)
        say('split'+f.count,f.count===2?'Two!':'Tiny bites!',1.41,6,'spark',f.position);
      else if(a>.22&&a<1.31&&f.count===1&&!f.honey)
        say('see'+f.kind,f.kind==='favorite'?'My favorite!':f.kind==='sour'?'That green one?':lines.berry,1.78,4,f.kind==='favorite'?'heart':'spark',f.position);
      else if(f.waited&&a<5.3&&t-f.notice>2.2)say('waiting','Bring it to my lip?',2.32,15);
    }else if(f.phase==='chew'){
      const k=a/f.chew;
      if(f.kind==='sour'&&f.left===f.count){
        if(k>.14&&k<.52)say('tart','Ooh!',.93,4,'joy');
        else if(k>.62)say('yes',lines.yes,1.67,5,'heart');
      }else if(k>.51&&f.left===1)say('taste',f.honey?'A little honey left…':lines.taste,1.62,4,'heart');
      else if(k>.28&&k<.56)once('piece'+m.serial,()=>accent('spark',u.lip().p));
    }else if(f.phase==='done'&&a>1.7&&a<3.74)say('stay',lines.heart,2.17,12,'heart',u.cheekAt(f.giver).p);
  }
  function diary(){
    const t=u.time;
    if(!by('book').open||t-checked<.3)return;
    checked=t;
    const ledger=Object.entries(u.sound.ledger);
    const heard=ledger.filter(([,v])=>v.loop?v.started:v.finished);
    const poses=Object.keys(looks).filter(k=>m.seen?.[k]>=.16);
    by('visit-count').textContent=poses.length+' of 12 looks · '+heard.length+' of '+ledger.length+' sounds';
    by('look-list').textContent=poses.map(k=>looks[k]).join(' · ')||'Watch for her first look.';
    by('heard-list').textContent=heard.map(([k])=>k).join(' · ')||'Use the music note to listen.';
    const waiting=ledger.filter(([,v])=>v.loop?!v.started:!v.finished);
    by('missing-list').textContent=waiting.length?waiting.map(([k])=>k).join(' · '):'Everything has played.';
    by('load-state').textContent=u.sound.enabled?u.sound.ready+' of '+ledger.length+' files ready.':'Sound is off.';
  }
  function update(){
    diary();
    const w=u.canvas.clientWidth,h=u.canvas.clientHeight,t=u.time;
    const quiet=by('hide-words').checked||by('book').open;
    if(owner!==m.serial||p.cancel&&u.mode==='pet'&&!p.hover&&!m.idle)until=-1;
    if(u.mode==='pet')pet();else picnic();
    if(t>1.16&&t<3.2&&!m.serial&&!p.hover&&t-u.last>.88)say('hello','Pat my crown?',2.62,80);
    if(!p.down&&!p.hover&&t>until&&t-u.quiet>4){
      if(m.idle==='inspection'&&u.scent>2.48)say('daisy','My flower.',1.89,55);
      if(m.idle==='butterfly'&&u.lost)say('where','Where did it go?',1.64,55);
      if(m.idle==='breeze'&&u.basking>1.12)say('wind','Good wind.',2,60);
      if(m.idle==='ticklish petal'&&u.shake>2.2)say('petal','Ah… choo!',1.4,70,'joy');
      if(m.idle==='nap'&&!times.nap)say('nap','Zzz…',2.44,90);
    }
    balloon.hidden=quiet||t>=until;
    if(!balloon.hidden){
      const lip=u.lip().p,at=u.screen(lip),a=t-since;
      const bw=balloon.offsetWidth,bh=balloon.offsetHeight;
      const narrow=w/h<1.24,space=Math.min(h,w*.9)/u.view.zoom;
      const left=u.mode==='pet'?at.x>w*.22&&at.x<w*.56:at.x>w*.57;
      const edge=left?at.x-space*.195-bw:at.x+space*.465;
      const x=clamp(narrow?(w-bw)/2:edge,14,w-bw-14);
      const y=clamp(narrow?Math.min(h*.238,at.y-space*.53-bh):at.y-space*.425-bh*.6,
        x+bw>w-218?65:16,h*.51-bh*.5);
      balloon.style.left=Math.round(x)+'px';balloon.style.top=Math.round(y)+'px';
      balloon.style.setProperty('--tail',clamp(at.x-x,27,bw-38)+'px');
      balloon.dataset.side=at.x<x+bw/2?'left':'right';
      balloon.style.opacity=u.still?1:Math.min(1,a*10,(until-t)*5);
      balloon.style.transform=u.still?'none':'rotate('+(left?-4:3)+'deg) scale('+(1-.17*Math.exp(-12*a)*Math.cos(16*a))+')';
    }
    const showing=!quiet&&t-inkBorn<.96&&inkPoint;
    ink.toggleAttribute('hidden',!showing);
    if(showing){
      const at=u.screen(inkPoint),a=t-inkBorn,dx=at.x<w*.5?-1:1;
      const lip=u.screen(u.lip().p),scale=Math.min(h,w*.91)/u.view.zoom;
      let x=at.x+dx*(u.mode==='berry'&&!f.dragging?51:43);
      let y=at.y-41-(u.still?0:a*37);
      // Keep the ink outside the eyes, even while the cheek comes forward.
      if(y<lip.y+.064*scale&&y>lip.y-.41*scale&&Math.abs(x-lip.x)<.286*scale){
        x=lip.x+dx*(.30*scale+13);
        if(x<25||x>w-25)y=lip.y-.46*scale;
      }
      ink.style.left=clamp(x,25,w-25)+'px';
      ink.style.top=clamp(y,38,h-60)+'px';
      ink.style.opacity=u.still?1:Math.min(1,a*9,(.96-a)*3.5);
      ink.style.transform='translate(-50%,-50%) rotate('+(dx*13)+'deg) scale('+(u.still?1:1-.58*Math.exp(-9*a))+')';
    }
    circle.hidden=!f.dragging;
    if(!circle.hidden){
      const pt=u.screen(u.lip().p);
      circle.style.left=pt.x+'px';circle.style.top=pt.y+'px';
      circle.style.opacity=f.close?1:.59;
      circle.style.setProperty('--progress',Math.min(1,f.dwell/.56)*360+'deg');
    }
  }
  return update;
}
