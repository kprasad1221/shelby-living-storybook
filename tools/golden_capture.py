"""Rehearse golden.js at a fixed time step. Use the same graph for sound and isolated effects."""
from pathlib import Path
import time,json,base64

def capture(options,page,out):
 fps=options.fps
 ev=page.evaluate
 ev('window.filmTime=0;window.trackCues=[];document.getElementById("sound").click()')
 page.wait_for_function("proof.sound.ready===proof.sound.total")
 ev("()=>{"+Path('golden.js').read_text()+"}")
 page.wait_for_function('Array.from(document.images).every(x=>x.complete)')
 ev('document.fonts.ready')
 trans=[]
 start=time.monotonic()
 for i in range(round(options.end*fps)):
    t=i/fps
    dest=out/('%05d.jpg'%i)
    draw=not options.probe and t>=options.start and i%options.skip==0 and not dest.exists()
    state=ev('a=>runFrame(...a)', [i,fps,draw])
    if not trans or trans[-1][1:]!=state:trans.append([round(t,3),*state])
    if draw:
        frame=page.screenshot(type='jpeg',quality=95,timeout=90000)
        dest.write_bytes(frame)
    if i%fps==0 and (draw or options.probe):print(i,t,*state,round(time.monotonic()-start,1),flush=True)
 log=ev('()=>({events:proof.u.mind.log,cues:window.trackCues,looks:proof.u.mind.seen})')
 log.update(fps=fps,timeline=trans)
 (out/'events.json').write_text(json.dumps(log,indent=1))
 if options.sound:
    ev('async()=>{window.result=await filmBus.startRendering();return result.length}')
    with (out/'picnic.raw').open('wb') as raw:
     for off in range(0,129,3):
      audio=ev('''off=>{
       const pcm=new Int16Array(3*48000*2);
       for(let ch=0;ch<2;ch++){
        const x=result.getChannelData(ch);
        for(let j=0;j<48000*3;j++)pcm[j*2+ch]=Math.round(Math.max(-1,Math.min(1,x[j+off*48000]))*32767);
       }
       const bytes=new Uint8Array(pcm.buffer);let str='';
       for(let j=0;j<bytes.length;j+=16384)str+=String.fromCharCode(...bytes.subarray(j,j+16384));
       return btoa(str);
      }''',off)
      raw.write(base64.b64decode(audio))
