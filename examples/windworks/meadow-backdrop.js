// The garden was rendered in Blender around the live character's exact orbit.
// Draw to a separate canvas so pointer capture, WebGL and software eyes all share it.
const TAU = Math.PI * 2;
const HOME_VIEW = 19;
const VIEWS = 20;
const FRAMES = 120;
const FPS = 30;
const START = .8;
const HOME = START + HOME_VIEW * TAU / VIEWS;
const PITCH = Math.atan2(1.05, 5.4);
const TAN_FOV = Math.tan(16 * Math.PI / 180);
const asset = name => new URL('./meadow/' + name, import.meta.url).href;
const wrap = (n, period) => (n % period + period) % period;
const difference = (a, b) => wrap(a - b + Math.PI, TAU) - Math.PI;

export function createMeadowBackdrop(stage) {
  const canvas = document.createElement('canvas');
  const character = stage.querySelector('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {position:'absolute', inset:'0', width:'100%', height:'100%', pointerEvents:'none'});
  canvas.style.filter='saturate(1.14) contrast(1.06) blur(.58px)';
  canvas.style.transform='scale(1.026)';
  stage.insertBefore(canvas, character);
  if (character) character.style.position = 'relative';
  stage.style.background = 'url("' + asset('clearing.webp') + '") center/cover';
  const brush = canvas.getContext('2d');
  const sheets = [];
  const movie = document.createElement('video');
  const filmFrame = document.createElement('canvas');
  const filmBrush = filmFrame.getContext('2d');
  movie.preload = 'auto';
  movie.muted = true;
  movie.playsInline = true;
  movie.setAttribute('muted','');
  movie.setAttribute('playsinline','');
  let pitch=.21,angle=HOME, last='', disposed=false, seek=null, decoded=-1, wanted=114, mediaFailed=false, repaint=0;

  function invalidate() {
    if(disposed || repaint)return;
    repaint=requestAnimationFrame(()=>{repaint=0;last='';draw(angle);});
  }
  function load(name) {
    const image=new Image();
    image.decoding='async';
    image.onload=invalidate;
    image.src=asset(name);
    return image;
  }
  const home=load('clearing.webp');
  sheets[1]=load('views-1.webp');
  sheets[0]=load('views-0.webp');

  function seekToWanted() {
    if(mediaFailed || seek!==null || movie.readyState<2 || decoded===wanted)return;
    // A seek in flight finishes normally. Its callback immediately picks up the
    // latest desired angle. No queue of old drags accumulates on mobile Safari.
    seek=wanted;
    try {movie.currentTime=(wanted+.30)/FPS;}
    catch {seek=null;mediaFailed=true;}
  }
  function captureFrame(number) {
    if(!movie.videoWidth || movie.readyState<2)return;
    if(filmFrame.width!==movie.videoWidth || filmFrame.height!==movie.videoHeight){
      filmFrame.width=movie.videoWidth;filmFrame.height=movie.videoHeight;
    }
    filmBrush.drawImage(movie,0,0);decoded=number;
  }
  function ready() {if(decoded<0)captureFrame(0);seekToWanted();invalidate();}
  function seeked() {
    const index=seek===null?Math.min(FRAMES-1,Math.round(movie.currentTime*FPS)):seek;
    seek=null;captureFrame(index);invalidate();seekToWanted();
  }
  function failed() {mediaFailed=true;seek=null;invalidate();}
  movie.addEventListener('loadeddata',ready);
  movie.addEventListener('seeked',seeked);
  movie.addEventListener('error',failed);
  if(movie.canPlayType('video/mp4')) {movie.src=asset('orbit.mp4');movie.load();}
  else mediaFailed=true;

  function paint(img,rect,offset,width,height) {
    const [left,top,partW,partH]=rect;
    const scale=Math.max(width/partW,height/partH);
    const sw=width/scale,sh=height/scale,x0=left+(partW-sw)/2,y0=top+(partH-sh)/2;
    if(Math.abs(offset)<.0009) {brush.drawImage(img,x0,y0,sw,sh,0,0,width,height);return;}
    // Residual yaw is at most half a filmed step after a seek. The lawn moves
    // by depth and the distant ridge turns with the lens. Native strips handle
    // this small correction while the decoder prepares the next real view.
    const bands=32;
    const focal=height/(2*TAN_FOV),s=Math.sin(PITCH),c=Math.cos(PITCH);
    for(let row=0;row<bands;row++){
      const f=row/bands,next=(row+1)/bands,center=(f+next)/2,v=(.5-center)*2*TAN_FOV;
      const dy=c*v-s,depth=dy<-.065?Math.min(39,-2.135/dy):39;
      const shift=offset*focal*(c-5.4/depth);
      const y=Math.round(f*height),end=Math.round(next*height),h=end-y;
      const sourceY=y0+sh*f,sourceH=sh/bands;
      brush.drawImage(img,x0,sourceY,sw,sourceH,shift,y,width,h);
      if(shift>0)brush.drawImage(img,x0,sourceY,1,sourceH,0,y,shift+.5,h);
      if(shift<0)brush.drawImage(img,x0+sw-1,sourceY,1,sourceH,width+shift-.5,y,-shift+.5,h);
    }
  }
  // When WebGL is unavailable, use transparent views of the very same
  // near-field geometry behind the continuously posed CPU character.
  let near=null;
  function useBakedPlants(){
    const layer=document.createElement('canvas');
    layer.setAttribute('aria-hidden','true');
    Object.assign(layer.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
    stage.insertBefore(layer,character);
    near={layer,ctx:layer.getContext('2d'),views:[load('garden-0.webp'),load('garden-1.webp')]};
  }
  function plants(yaw,w,h){
    if(!near)return;
    const {layer,ctx,views}=near;
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
    const t=wrap(yaw-HOME,TAU)*40/TAU;
    const lower=Math.floor(t);
    ctx.clearRect(0,0,w,h);
    const place=(j,weight)=>{
      const i=j%40,sheet=views[Math.floor(i/20)];
      if(!sheet.naturalWidth||weight<.001)return;
      const y=Math.floor(i%20/5);
      ctx.globalAlpha=weight;
      const width=Math.max(w,h*760/536);
      ctx.drawImage(sheet,(i%5)*760,y*362,760,362,(w-width)*.5,h*174/536,width,h*362/536);
    };
    place(lower,1);place(lower+1,t-lower);ctx.globalAlpha=1;
  }
  // Low bands of ochre and blue below the towers stay on the same hillside
  // as the orbit changes. Draw to a single offscreen panorama, once.
  let meadowStrip;
  function farFlowers(yaw,w,h) {
    if(!meadowStrip){
      const band=document.createElement('canvas');
      band.width=6500;band.height=164;
      const ink=band.getContext('2d');
      let seed=187;
      const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      for(let i=0;i<290;i++){
        const x=rand()*band.width,y=rand()*111+19+11*Math.sin(x*.008);
        const color=['#9f873738','#f8c036aa','#fff8ddd4','#747a3e68','#eff0b299','#796fa478'][i%6];
        for(let j=0;j<59;j++){
          const u=x+54*(rand()+rand()-1),v=y+12*(rand()+rand()-1);
          const r=(.5+1.7*rand())*(.39+v/133);
          ink.fillStyle=color;ink.beginPath();ink.ellipse(u,v,r*1.48,r*.76,0,0,TAU);ink.fill();
        }
      }
      meadowStrip=band;
    }
    const width=TAU*h/(2*TAN_FOV);
    const left=wrap(difference(yaw,HOME)*h/(2*TAN_FOV),width);
    brush.save();brush.globalAlpha=.73;
    brush.drawImage(meadowStrip,left-width,h*.216,width,h*.222);
    brush.drawImage(meadowStrip,left,h*.216,width,h*.222);
    brush.restore();
  }
  // Rotor updates are cheap and independent of video decoding or the
  // high resolution field. Erase only the strip containing the turbines.
  let clock=0,turnMark='',previousTop=0;
  const rotors=document.createElement('canvas');
  rotors.setAttribute('aria-hidden','true');
  Object.assign(rotors.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',transform:'scale(1.026)',filter:'blur(.58px)'});
  stage.insertBefore(rotors,character);
  function skyline(yaw,w,h,delta){
    const active=Math.abs(difference(yaw,HOME))<.9+w/h*.3&&delta>-.279;
    const mark=active?[Math.round(clock*16),yaw,w,h,delta].join(','):'off';
    if(mark===turnMark)return;
    turnMark=mark;
    if(rotors.width!==w||rotors.height!==h){rotors.width=w;rotors.height=h;}
    const brush=rotors.getContext('2d');
    brush.clearRect(0,previousTop-4,w,.31*h+10);
    if(!active)return;
    previousTop=h*delta;
    brush.save();brush.translate(0,previousTop);
    brush.globalAlpha=.77;

    // Track the paling towers on the distant Windworks ridge. The tall
    // blades catch glints of sun along their upper edge.
    const pan=difference(yaw,HOME)*h/(2*TAN_FOV);
    for(const [u,v,size,spin] of [[.708,.166,.069,1.25],[.774,.138,.115,.27],[.906,.154,.082,2.67]]){
      const height=size*h, x=u*w+pan;
      if(x<-height || x>w+height)continue;
      brush.save();brush.translate(x,h*v);brush.scale(height,height);
      brush.fillStyle='#758397b6';
      brush.beginPath();brush.moveTo(-.022,0);brush.lineTo(-.052,.94);
      brush.lineTo(.038,.94);brush.lineTo(.025,0);brush.fill();
      brush.fillStyle='#fff9dfde';
      brush.fillRect(-.033,0,.026,.93);
      brush.rotate(spin+clock*(.335+size*.42));
      for(let k=0;k<3;k++){
        brush.rotate(TAU/3);
        brush.beginPath();brush.moveTo(-.014,0);brush.lineTo(-.047,-.19);
        brush.lineTo(.017,-.59);brush.lineTo(.024,-.16);brush.lineTo(.012,0);
        brush.fillStyle='#85979eae';brush.fill();
        brush.beginPath();brush.moveTo(-.014,0);brush.lineTo(-.047,-.19);brush.lineTo(.017,-.59);
        brush.lineWidth=.019;brush.strokeStyle='#fffde6dd';brush.stroke();
      }
      brush.restore();
    }
    brush.restore();
  }
  function pollen(yaw,w,h){
    const pan=difference(yaw,HOME)*h/(2*TAN_FOV);
    // Fine backlit pollen over the soft middle distance.
    for(let i=0;i<33;i++){
      const u=wrap(.2+Math.sin(i*17.87)*.832+pan*.72/w,1);
      const y=.535-.321*(.5+.5*Math.sin(i*49.13));
      const r=.0026+.008*Math.cos(i*23.7)**4;
      const light=brush.createRadialGradient(u*w,h*y,0,u*w,h*y,r*h);
      light.addColorStop(0,'#fffde8ee');light.addColorStop(.59,'#fffbcdcc');light.addColorStop(1,'#fff99c00');
      brush.fillStyle=light;brush.fillRect(u*w-r*h,y*h-r*h,r*h*2,r*h*2);
    }
  }
  function draw(yaw,tilt=pitch,seconds=clock) {
    clock=seconds;
    pitch=tilt;
    if(disposed || !Number.isFinite(yaw))return;
    angle=yaw;
    const fraction=wrap(yaw-START,TAU)/TAU;
    wanted=Math.round(fraction*FRAMES)%FRAMES;
    seekToWanted();
    const w=Math.max(1,Math.round(Math.min(1620,stage.clientWidth*Math.min(2,window.devicePixelRatio||1))));
    const h=Math.max(1,Math.min(1720,Math.round(w*stage.clientHeight/Math.max(1,stage.clientWidth))));
    const delta=Math.max(-.61,Math.min(.30,(.216-tilt)*1.6));
    skyline(yaw,w,h,delta);
    const index=Math.round(fraction*VIEWS)%VIEWS;
    const sheet=sheets[Math.floor(index/10)];
    let image=null,rect=null,reference=HOME,id='';
    if(index===HOME_VIEW && home.naturalWidth) {
      image=home;rect=[0,0,home.naturalWidth,home.naturalHeight];id='home';
    } else if(sheet?.naturalWidth) {
      const ix=index%10,sw=sheet.naturalWidth/5,sh=sheet.naturalHeight/2;
      image=sheet;rect=[(ix%5)*sw,Math.floor(ix/5)*sh,sw,sh];reference=START+index*TAU/VIEWS;id='s'+index;
    }
    const videoYaw=START+decoded*TAU/FRAMES;
    if(!mediaFailed && decoded>=0 &&
      (!image || Math.abs(difference(yaw,videoYaw))+.0005<Math.abs(difference(yaw,reference)) || (id!=='home' && decoded===wanted))){
      image=filmFrame;rect=[0,0,filmFrame.width,filmFrame.height];reference=videoYaw;id='v'+decoded;
    }
    if(!image)return;
    const offset=difference(yaw,reference);
    const mark=[id,Math.round(offset*650),w,h,Math.round(tilt*125)].join(',');
    if(mark===last)return;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    last=mark;
    brush.fillStyle='#9db65f';brush.fillRect(0,0,w,h);
    brush.save();
    if(delta>0){
      const sky=brush.createLinearGradient(0,0,0,delta*h+6);
      sky.addColorStop(0,'#7ebcdd');sky.addColorStop(1,'#c0dcea');
      brush.fillStyle=sky;brush.fillRect(0,0,w,h);
    }
    // Continue the flower bed at steep pitches, without cutting a horizon across the blanket.
    const [rx,ry,rw,rh]=rect;
    if(delta<0){
      const line=Math.floor(h*(1+delta))-3;
      brush.save();brush.translate(0,line);brush.scale(1,-1);
      brush.drawImage(image,rx,ry+rh*.60,rw,rh*.397,0,-(h-line),w,h-line);
      brush.restore();
    }
    brush.translate(0,h*delta);paint(image,rect,offset,w,h);
    // Honey light on the left, cooler air in the distant hills.
    const sky=brush.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#519fe973');sky.addColorStop(.28,'#fff0c423');
    sky.addColorStop(.56,'#dfb35537');sky.addColorStop(1,'#8e944024');
    brush.fillStyle=sky;brush.fillRect(0,0,w,h);
    const sun=brush.createRadialGradient(w*.09,h*.04,0,w*.09,h*.04,h*.84);
    sun.addColorStop(0,'#fff2b579');sun.addColorStop(1,'#fff8cd00');
    brush.fillStyle=sun;brush.fillRect(0,0,w,h);
    farFlowers(yaw,w,h);pollen(yaw,w,h);brush.restore();
    if(delta>0){
      const wash=brush.createLinearGradient(0,0,0,(delta+.145)*h);
      wash.addColorStop(0,'#91c9e8');wash.addColorStop(delta/(delta+.145),'#bcddec');
      wash.addColorStop(1,'#f8ecd100');brush.fillStyle=wash;brush.fillRect(0,0,w,h);
    }
    if(near)near.layer.style.opacity=1-Math.min(1,Math.max(0,(tilt-.28)*3.1));
    plants(yaw,w,h);
  }
  return {draw,useBakedPlants,dispose(){
    rotors.remove();near?.layer.remove();
    disposed=true;if(repaint)cancelAnimationFrame(repaint);
    movie.removeEventListener('loadeddata',ready);movie.removeEventListener('seeked',seeked);movie.removeEventListener('error',failed);
    movie.removeAttribute('src');movie.load();canvas.remove();
  }};
}
