"""Exercise the real scene deterministically. Run at the checkout root.

Requires Python Playwright and Chromium. Set CHROME_PATH for a custom executable.
Use --movie for the standalone video with the Web Audio graph (requires FFmpeg).
No HTTP server or writes to the site are involved.
"""
import os
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse, unquote
from pathlib import Path
import json,mimetypes,argparse,math,base64,time
parser=argparse.ArgumentParser()
parser.add_argument("target")
parser.add_argument("--sw", action="store_true", help="Check the CPU renderer")
parser.add_argument("--mobile", action="store_true")
parser.add_argument("--reduced", action="store_true")
parser.add_argument("--movie", action="store_true")
parser.add_argument("--audit", action="store_true", help="Exercise the full visit with a live audio clock")
parser.add_argument("--frames",action="store_true",help="Capture key moments during the audit")
parser.add_argument("--views-only", action="store_true", help="Capture camera references without rehearsing interactions")
parser.add_argument("--views", default="")
parser.add_argument("--width", type=int, default=928)
parser.add_argument("--height", type=int, default=594)
parser.add_argument("--sequence",choices=['quiet','cheek','gestures','picnic','controls','sound'])
parser.add_argument("--hand",default='palm',choices=['palm','tip'])
parser.add_argument("--fps",type=int,default=15)
parser.add_argument("--resume-at",type=float,default=0,help="Keep prior images before this second after replaying all inputs")
parser.add_argument('--golden',action='store_true',help='Use the authored 127-second visit with offline audio')
parser.add_argument('--bedless',action='store_true',help='Omit four loops, bird and turbine in the golden pass')
parser.add_argument('--start',type=float,default=0)
parser.add_argument('--end',type=float,default=127)
parser.add_argument('--skip',type=int,default=1)
parser.add_argument('--probe',action='store_true',help='Evaluate inputs without saving images')
parser.add_argument('--sound',action='store_true',help='Write 129s of stereo PCM, including handles')
parser.add_argument('--scale',type=float,default=1.5)
args=parser.parse_args()
if args.golden:
 if not (0<=args.start<args.end<=127) or args.skip<1:parser.error('Check start, end and skip values')
 args.width,args.height=1280,720
 if args.fps!=18:parser.error('Golden visit needs --fps 18 for the included cut list')
out=Path(args.target);out.mkdir(exist_ok=True,parents=True)
root=(Path.cwd()/'dist').resolve()
sceneJS="""
renderer.setAnimationLoop(null);
let sim=0;
let live=renderer.render.bind(renderer);
// Skip the primary draw between frames, but let WebGL render the nested
// garden pass. Silencing it would hide the seam only in the review.
renderer.render=(world,...args)=>{if(world!==scene)live(world,...args)};
function step(s=.05){sim+=s*1000;tick(sim)}
function advance(t){const n=Math.ceil(t*15);for(let i=0;i<n;i++)step(t/n)}
function render(){scene.updateMatrixWorld(true);live(scene,camera)}
window.proof={advance,render,step,u,view,desired,asset,food,touch,mode,screen,onTriangle,meadow,life,sound,
 move:(yaw,pitch,zoom=1)=>{Object.assign(view,{yaw,pitch,zoom});Object.assign(desired,view);step();render()},
 stats:()=>({time:u.time,mood:u.emotion,state:u.mode,view:{...view},renderer:u.gl?'webgl':'software'}),
 capture:()=>canvas.toDataURL('image/jpeg',.93).split(',')[1]
};
advance(.3);render();
"""
def route(r):
 path=unquote(urlparse(r.request.url).path)
 f=(root/path.lstrip('/')).resolve()
 if not f.is_relative_to(root) or not f.is_file():
  r.fulfill(status=404,body='missing');return
 data=f.read_bytes()
 if args.golden:
  if path.endswith('meadow.js'):data=data.replace(b'antialias:true',b'antialias:false')
  if path.endswith('hero.js'):data=data.replace(b'1536,1536',b'1024,1024')
  if path.endswith('garden.js'):data=data.replace(b'Math.floor(flutter.value*15)',b'Math.floor(flutter.value*6)')
  if path.endswith('sound.js'):
   if args.bedless:
    data=data.replace(b'node.connect(level).connect(pan).connect(buses[bus]);',b"node.connect(level).connect(pan);if(!loop&&name!=='bird'&&name!=='whoom')pan.connect(buses[bus]);")
   data=data.replace(b'node.start(when);',b'window.trackCues.push({name,when,rate,gain,loop});node.start(when);')
 if (args.sequence or args.movie or args.golden) and path=='/study/sound.js':
  # Use the same graph with a fixed, offline clock for the film.
  data=data.decode().replace("context=new (window.AudioContext||window.webkitAudioContext)();",'''window.filmBus=new OfflineAudioContext(2,48000*16,48000);
        context=new Proxy(filmBus,{get(target,key){
          if(key==='currentTime')return window.filmTime;
          if(key==='state')return 'running';
          if(key==='resume'||key==='suspend')return async()=>{};
          const a=Reflect.get(target,key,target);return typeof a==='function'?a.bind(target):a;
        }});''').encode()
  if args.golden:data=data.replace(b'48000*16',b'48000*129')
  if args.sequence:data=data.replace(b'48000*16',b'48000*'+str(dict(cheek=8,gestures=21,picnic=41,quiet=120,controls=11,sound=18)[args.sequence]).encode())
 if args.audit and path=='/study/sound.js':
  # Per-source test tap. No writes to destination and no alternative playback.
  data=data.decode().replace("node.start(when);", """const tap=context.createAnalyser();
    tap.fftSize=8192;pan.connect(tap);
    const frame=new Float32Array(tap.fftSize);
    const observed=window.audible??={};
    const timer=setInterval(()=>{
      if(!levels[bus]||!enabled||context.state!=='running')return;
      tap.getFloatTimeDomainData(frame);
      let peak=0;
      for(const x of frame)peak=Math.max(peak,Math.abs(x));
      if(peak>.0002){
        observed[name]=Math.max(observed[name]||0,peak);clearInterval(timer);pan.disconnect(tap);
      }
    },12);
    node.addEventListener('ended',()=>clearInterval(timer));
    node.start(when);""").encode()
 if path=='/study/meadow.js':
  s=data.decode().replace("canvas.getContext('webgl2',{","canvas.getContext('webgl2',{preserveDrawingBuffer:true,")
  s=s.replace("touch=makeTouch(u)","u.handStyle='"+args.hand+"';touch=makeTouch(u)")
  s=s.replace("renderer.setAnimationLoop(tick);",sceneJS)
  if args.sw:s=s.replace("const gl=canvas.getContext(","const gl=false && canvas.getContext(")
  data=s.encode()
 typ=mimetypes.guess_type(f.name)[0] or "application/octet-stream"
 headers={'Accept-Ranges':'bytes'}
 if "range" in r.request.headers and f.suffix in ['.mp4','.mp3']:
  a,b=r.request.headers['range'].replace('bytes=','').split('-');a=int(a or 0);b=int(b or len(data)-1)
  headers['Content-Range']=f'bytes {a}-{b}/{len(data)}'
  r.fulfill(status=206,content_type=typ,body=data[a:b+1],headers=headers);return
 r.fulfill(content_type=typ,body=data,headers=headers)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME_PATH'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(device_scale_factor=args.scale if args.golden else 1,has_touch=args.mobile,viewport={'width':390 if args.mobile else args.width,'height':844 if args.mobile else args.height},reduced_motion='reduce' if args.reduced else 'no-preference')
 errors=[]
 def report(msg):errors.append(str(msg));print(str(msg)[:460],flush=True)
 page.on("pageerror",report)
 page.on("console",lambda e: report(e.text) if e.type=='error' else None)
 page.route('http://shelby.test/**',route);page.goto('http://shelby.test/study/index.html?seed=11'+('&recordings=1' if os.getenv('USE_RECORDINGS')=='1' else ''))
 page.wait_for_function('!!window.proof',timeout=75000)
 ev=page.evaluate
 ev('document.fonts.ready')
 def pic(name):
  ev('proof.render();document.getElementById("scene").toDataURL()');page.screenshot(path=str(out/(name+'.jpg')),quality=93,timeout=60000)
  print(name,ev('proof.stats()'),flush=True)
 views={'hero':[.521,.223],'front':[0,.18],'side':[math.pi/2,.22],'back':[math.pi,.29],'sky':[.61,1.21,1.04],'low':[.5,.033,1.0],'three':[.86,.22],'zoom':[.52,.20,.65],'wide':[.5,.22,1.31],'edge':[.53,.07,1.31],'high':[.42,1.26,1.31],'left':[-.73,.28]}

 for n in args.views.split(','):
  if not n:continue
  ev("v=>proof.move(...v)",views[n]);pic(n)
 if args.golden:
  from golden_capture import capture
  capture(args,page,out)
 elif args.views_only:
  assert args.views
 elif args.audit:
  from audit_visit import audit
  audit(page,out,pic if args.frames else lambda name: None)
 elif args.sequence:
  from record_visit import capture_visit
  capture_visit(args,page,out)
 elif args.movie:
  import subprocess
  ev("window.filmTime=0;document.getElementById('sound').click()")
  page.wait_for_function('proof.sound.ready===proof.sound.total')
  capture='''([i,fps])=>{
    window.filmTime=i/fps;
    const {touch,food}=proof;
    if(i===2*fps)touch.pat('cheek');
    if(i===Math.floor(6.6*fps))touch.pat('tummy');
    if(i===9*fps)proof.mode('berry');
    if(i===Math.floor(10.4*fps))food.honey();
    if(i===12*fps)food.offer();
    proof.step(1/fps);proof.render();
    const actor=document.getElementById('scene'),shot=document.createElement('canvas');
    shot.width=actor.width;shot.height=actor.height;
    const ctx=shot.getContext('2d');
    for(const layer of document.querySelectorAll('#stage canvas[aria-hidden]')){
       ctx.save();ctx.filter=getComputedStyle(layer).filter;
       ctx.globalAlpha=parseFloat(getComputedStyle(layer).opacity);
       let dx=.013*shot.width,dy=.013*shot.height;
       ctx.drawImage(layer,-dx,-dy,shot.width+2*dx,shot.height+2*dy);ctx.restore();
    }
    ctx.drawImage(actor,0,0,shot.width,shot.height);
    return [shot.toDataURL('image/jpeg',.958).split(',')[1],proof.u.emotion]
  }'''
  fps=18
  for i in range(16*fps):
   frame,mood=ev(capture,[i,fps])
   (out/('%04d.jpg'%i)).write_bytes(base64.b64decode(frame))
   if i%fps==0:print(i,mood,time.strftime('%H%M%S'),flush=True)
  audio=ev('''async()=>{
   const result=await filmBus.startRendering();
   const pcm=new Int16Array(result.length*2);
   for(let ch=0;ch<2;ch++){
     const x=result.getChannelData(ch);
     for(let i=0;i<x.length;i++)pcm[i*2+ch]=Math.round(Math.max(-1,Math.min(1,x[i]))*32767);
   }
   const bytes=new Uint8Array(pcm.buffer);let str='';
   for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
   return btoa(str);
  }''')
  (out/'picnic.raw').write_bytes(base64.b64decode(audio))
  subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(fps),'-i',str(out/'%04d.jpg'),'-f','s16le','-ar','48000','-ac','2','-i',str(out/'picnic.raw'),'-vf','crop=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-preset','fast','-movflags','+faststart','-af','afade=out:st=15:d=1','-c:a','aac','-b:a','192k',str(out/'Shelby-One-More-Pat.mp4')],check=True)
 else:
  ev("proof.move(.521,.223);proof.advance(.4)")
  def advance(t):
   ev('x=>proof.advance(x)',t)
  def screen(x,y,z):
   return ev("arr=>{let p=proof.u.lip().p;p.set(...arr);return proof.screen(p).toArray()}",[x,y,z])
  def state():
   return ev("""()=>{const {u}=proof;return [u.emotion,u.pet.zone,u.pet.down,u.food.phase,u.food.left,u.pet.patch?.amount||0,u.mode,u.pet.hover,proof.touch.root.visible]}""")
  def select(what):
   page.locator(what).click(timeout=20000)
   advance(.29)
  def reportstate(k):
   print(k,state(),flush=True)
  def pointOn(x,y,z,dx=0,dy=0):
   a,b=screen(x,y,z)
   page.mouse.move(a+dx,b+dy);advance(.15)
   return a+dx,b+dy
  page.wait_for_function('!!window.proof')
  select('#sound')
  page.wait_for_function("proof.sound.ready===proof.sound.total",timeout=23000)
  assert ev('proof.sound.enabled')
  select('#sound')
  assert not ev('proof.sound.enabled')
  select('#help')
  assert ev('document.getElementById("book").open')
  page.keyboard.press('Escape')
  advance(.51)
  x,y=pointOn(.77,.78,1.13)
  reportstate('hover');assert state()[7]
  advance(3.62);assert not state()[7]
  page.mouse.down()
  advance(.65)
  reportstate('held')
  assert state()[1]=='cheek' and state()[5]>.025
  page.mouse.move(x+5,y-17,steps=4);advance(.42)
  pic('held')
  page.mouse.up()
  advance(.94)
  reportstate('release')
  assert state()[0]=='hopeful' and abs(state()[5])<.001
  pic('release')
  advance(2.85)
  x,y=pointOn(.35,2.06,.68)
  page.mouse.click(x,y)
  advance(.18);reportstate('pat')
  advance(1.81)
  x,y=pointOn(.84,.23,.415)
  page.mouse.down();advance(.59)
  reportstate('tummy');assert state()[1]=='tummy'
  for i in range(6):
   page.mouse.move(x+(-1)**i*19,y+2);advance(.095)
  reportstate('tickle');assert state()[0]=='giggling';page.mouse.up()
  advance(1.6)
  page.mouse.move(17,90)
  page.mouse.down();page.mouse.move(138,158,steps=3);page.mouse.up();advance(.85)
  print('orbit',ev('proof.view'),flush=True)
  assert abs(ev('proof.view.yaw')-.521)>.3
  page.mouse.wheel(0,-280);page.wait_for_timeout(85);advance(.65)
  print('zoom',ev('proof.view.zoom'),flush=True)
  assert ev('proof.view.zoom')<.92
  page.mouse.dblclick(24,92)
  advance(.93)
  assert abs(ev('proof.view.yaw')-.521)<.05
  select('#berry');advance(.67)
  assert ev("proof.u.food.phase==='ready'")
  select('#split');select('#split');select('#honey')
  assert ev('proof.u.food.count===4&&proof.u.food.honey')
  select('#turn')
  x,y=ev("proof.u.screen(proof.u.food.position).toArray()")
  cx,cy=ev("proof.u.screen(proof.u.lip().p).toArray()")
  page.mouse.move(x,y);page.mouse.down()
  page.mouse.move(cx,cy,steps=5);advance(.21)
  page.mouse.up();advance(.19)
  reportstate('drag')
  assert state()[3]=='offer'
  advance(3)
  assert state()[4]==3
  for i in range(3):
   select('#offer')
   advance(3.1)
  assert state()[3]=='done'
  reportstate('last')
  select('#offer')
  assert state()[3]=='ready'
  select('[data-flavor=sour]');select('#offer');advance(1.35)
  assert state()[0]=='surprised'
  advance(2.65);select('[data-flavor=favorite]');advance(.32)
  assert state()[0]=='delighted'
  select('#pet')
  advance(.58);assert state()[6]=='pet'
  advance(114)
  reportstate('nap');assert state()[0]=='dreaming'
  page.keyboard.press('c');advance(1.12);assert state()[0]=='affectionate'
  print('input checks completed',flush=True)
  advance(3.6)
  if args.mobile:
   # Physical touch events from Chromium's emulation path, independent of the mouse trace.
   x,y=screen(.34,2,.67)
   page.touchscreen.tap(x,y);advance(.25)
   assert ev("proof.u.pet.intent==='pat'"),state()
   page.touchscreen.tap(*screen(.78,.77,1.06));advance(.28)
   assert ev("proof.u.pet.intent==='cheek'"),state()
   print('touchscreen taps passed',flush=True)
  advance(2.6)
  select('#sound')
  ev("proof.sound.play('murmur',.2,1,.7);proof.sound.play('glide',.16,1,.89)")
  ev("proof.mode('berry')")
  assert ev("!proof.sound.playing.some(k=>['murmur','glide'].includes(k))")
  ev("document.querySelector('[data-quiet]').click()")
  assert ev("proof.sound.levels.music===0&&proof.sound.levels.valley===0&&proof.sound.levels.voice===1")
  ev("document.querySelector('[data-full]').click()")
  ev("proof.sound.play('whole',.12,.93,.7);document.getElementById('sound').click()")
  assert not ev("proof.sound.enabled||proof.sound.playing.length")
  select('#sound')
  ev('''()=>{
   proof.sound.play('divide',.18,1,.75)
   Object.defineProperty(document,'hidden',{configurable:true,value:true})
   document.dispatchEvent(new Event('visibilitychange'))
   delete document.hidden
   document.dispatchEvent(new Event('visibilitychange'))
  }''')
  assert not ev("proof.sound.playing.length")
  print('audio cancellation checks passed',flush=True)
  select('#sound');select('#split');advance(1.7);select('#honey');advance(1.1)
  ev("proof.food.offer()");advance(.35);page.keyboard.press('Escape');advance(.4)
  assert ev("proof.u.food.phase==='ready'&&proof.u.food.left===2&&proof.u.food.honey")
  pic('withdraw')
  ev("proof.move(.01,.52,1)");advance(.65)
  select('#split');advance(1.72)
  pic('quarters')
  assert ev("proof.food.pieces.every(p=>p.glaze.visible&&p.group.visible)")
  pos=ev("proof.screen(proof.food.pieces[2].group.position).toArray()")
  if args.mobile:page.touchscreen.tap(*pos)
  else:page.mouse.click(*pos)
  advance(.51)
  assert ev("proof.u.food.nextId===2"), [pos,ev("proof.u.food.nextId")]
  print('turn, withdraw and napkin selection passed',flush=True)
  select('#pet');advance(.5)
  # Check that visible controls fit their viewport even at the narrower width.
  select('#help')
  ev("document.querySelector('details').open=true")
  assert ev("document.querySelector('#book').scrollWidth<=document.querySelector('#book').clientWidth+2")
  page.keyboard.press('Escape')

 (out/'verification.json').write_text(json.dumps({'errors':errors,'status':ev('proof.stats()')},indent=2))
 assert not errors
 b.close()
