// Input choreography for Shelby's V12 picnic. Times are on the visit clock.
const ids = k=>document.querySelector(k),{u,screen,desired,touch}=proof;
let path,placing,hold;
const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)));
const stages=[
 [0,.521,.223,1.06],[2.95,.521,.223,.998],[4.25,.53,.202,.91],[11,.53,.202,.91],
 [13.1,.187,.183,.972],[17.72,.187,.183,.972],[19.6,.823,.258,.998],[26.0,.823,.258,.998],
 [27.66,.50,.226,.963],[33,.50,.226,.963],[36.3,.43,.219,.962],[47.76,.43,.219,.962],
 [50.5,.46,.284,1.02],[59,.46,.284,1.02],[62,.562,.342,1.04],[75,.562,.342,1.04],
 [78.8,.523,.196,1.043],[82,.523,.196,1.043],[85.25,.523,.196,.92],[87.2,.523,.196,.92],
 [90.3,.523,.213,1.091],[97.2,.523,.213,1.091],[100.8,.523,.189,.987],[103.6,.523,.189,.987],
 [105.6,.523,.216,1.125],[110,.523,.216,1.125],[115.1,.523,.198,.939],[121.9,.523,.198,.939],
 [127,.523,.198,1.075]
];
const cues=[
 [1.73,'head'],[4.20,'cheek',3.26],[9.36,'cheek',1.51],
 [13.16,'nose'],[16,'chin'],[19.68,'back'],[23.13,'tickle',2.45],
 [27.82,'#berry'],[29.37,'#offer'],[33.05,'[data-flavor=sour]'],[34.62,'#offer'],
 [38.97,'[data-flavor=favorite]'],[43.25,'drag',1.57],[48.66,'[data-flavor=fresh]'],
 [49.95,'#honey'],[51.62,'#split'],[52.88,'#turn'],[53.89,'#offer'],[57.43,'#offer'],
 [61,'[data-flavor=favorite]'],[62.28,'#split'],[63.62,'#split'],[65,'#offer'],
 [67.43,'#offer'],[69.77,'#offer'],[72.11,'#offer'],[76.5,'#pet']
];
const dot=document.createElement('div');
dot.style.cssText='position:absolute;z-index:50;pointer-events:none;width:24px;height:24px;border-radius:50%;background:#fff9e6e5;border:2px solid #814236;box-shadow:0 1px 6px #53302172;display:none';
document.getElementById('world').append(dot);
const css=document.createElement('style');
css.textContent='*{transition:none!important} #scene:focus{outline:none} #tools{opacity:0!important} #bottom{transition:none!important}#speech{font-size:29px}';
document.head.append(css);
let prev=-.001;
function tap(type,x,y){
 const o={clientX:x,clientY:y,pointerId:12,pointerType:'touch',button:0,buttons:type==='pointerup'?0:1,bubbles:true};
 u.canvas.dispatchEvent(new PointerEvent(type,o));
}
u.canvas.setPointerCapture=()=>{};
const pos=xyz=>screen(u.lip().p.set(...xyz));
window.runFrame=(i,fps,draw)=>{
 const t=i/fps;window.filmTime=t;
 const f=u.food;
 let j=0;while(j<stages.length-2&&stages[j+1][0]<=t)j++;
 const a=stages[j],b=stages[j+1],d=ease((t-a[0])/(b[0]-a[0]));
 ['yaw','pitch','zoom'].forEach((k,h)=>desired[k]=a[h+1]+(b[h+1]-a[h+1])*d);
 if(!i)Object.assign(proof.view,desired);
 dot.style.display='none';
 for(const [at,key,life] of cues){
   let z=t-at;
   if(key.startsWith('#')||key.startsWith('[')){
     const btn=ids(key);
     if(z>=-.36&&z<.32){
       const r=btn.getBoundingClientRect();
       if(r.width){
         const x=r.x+r.width*.5-12,y=r.bottom-15+12*ease(-z/.36);
         dot.style.display='block';dot.style.left=x+'px';dot.style.top=y+'px';
         dot.style.opacity=Math.min(ease((z+.36)/.24),ease((.32-z)/.22));
         dot.style.transform='scale('+(1-.36*Math.exp(-z*z*150))+')';
       }
     }
     if(prev<at&&at<=t){if(btn.disabled)throw Error('Disabled '+key+' at '+t);btn.click()}
   }else if(life){
     if(prev<at&&at<=t){
       let p=key==='drag'?screen(f.position):key==='cheek'?pos([.773,.775,1.08]):pos([.829,.24,.47]);
       path=p;tap('pointerdown',p.x,p.y);
     }
     if(z>=0&&z<life){
       if(key==='drag'){
         const aim=screen(u.lip().p),g=ease(z/.97);
         tap('pointermove',path.x+(aim.x-17-path.x)*g,path.y+(aim.y-path.y)*g-35*Math.sin(Math.PI*g))
       }else if(key==='cheek'){
         const g=ease(z/.61);if(z<.72)tap('pointermove',path.x+21*g,path.y-30*g);
       }else{
         tap('pointermove',path.x+18*ease(z/.79)+13*Math.sin(Math.max(0,z-.92)*16),path.y+2*Math.sin(z*6))
       }
     }
     if(prev<at+life&&at+life<=t)tap('pointerup',path.x,path.y);
   }else if(prev<at&&at<=t){touch.pat(key)}
 }
 prev=t;
 proof.step(1/fps);
 if(draw)proof.render();
 const hud=ids('#bottom');
 hud.style.opacity=t>76.7?String(1-ease((t-77.4)/1.15)):1;
 const sp=ids('#speech');
 return [u.emotion,u.pet.down?u.pet.zone:'',f.phase,f.left,u.mind.idle||'',sp.hidden?'':ids('#letters').textContent]
}
