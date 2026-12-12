"""Controlled 3D performances for review_companion.py --sequence. No source media embedded."""
from pathlib import Path
import json,base64,subprocess,time

def capture_visit(args, page, out):
    ev=page.evaluate
    seq=args.sequence
    fps=args.fps
    length={'cheek':8,'gestures':21,'picnic':41,'quiet':120,'controls':11,'sound':18}[seq]
    ev("window.filmTime=0;document.getElementById('sound').click()")
    page.wait_for_function("proof.sound.ready===(proof.sound.total||12)")
    if seq=='sound':ev("document.querySelector('[data-quiet]').click()")
    if seq=='controls':ev("document.getElementById('sound').click()")
    ev("([a,b,z])=>proof.move(a,b,z)",{'cheek':[.49,.114,.84],'gestures':[1.018,.24,1.01],'picnic':[.48,.24,.98]}.get(seq,[.521,.223,1]))
    events={}
    def at(t,fn):events.setdefault(round(t*fps),[]).append(fn)
    def click(t,selector):at(t,lambda:ev("s=>document.querySelector(s).click()",selector))
    def key(t,k):at(t,lambda:page.keyboard.press(k))
    def point(t,xyz,hold,dx=0,dy=0,duration=.55,tickle=False):
        def press():
            x,y=ev("""arr=>{const v=proof.u.lip().p;return proof.screen(v.set(...arr)).toArray()}""",xyz)
            page.mouse.move(x,y);page.mouse.down()
            for j in range(1,round(duration*fps)+1):
                a=j/round(duration*fps)
                offset=dx*((-1)**j if tickle else a)
                at((round(t*fps)+j)/fps,lambda x=x+offset,y=y+a*dy:page.mouse.move(x,y))
        at(t,press);at(t+hold,lambda:page.mouse.up())
    cheek=[.79,.77,1.09];crown=[.35,2.06,.68];tummy=[.84,.23,.415];back=[.55,.84,-.54]
    if seq=='cheek':
        point(.77,cheek,2.63,6,-15,.6);point(5.1,cheek,1.36,3,-6,.47)
    if seq=='gestures':
        point(.7,crown,.17);point(3.5,cheek,2.52,5,-12,.5)
        point(9.2,back,1.05,24,7,.81);point(12.5,tummy,1.87,13,1,1.38)
        point(16.46,tummy,1.18,10,1,.84,True)
    if seq=='controls':
        key(.7,'p');key(3.5,'c');key(8,'t')
    if seq=='picnic':
        click(1,'#berry');click(2,'#offer')
        for t,flavor in [(6,'favorite'),(11,'sour'),(16.35,'fresh'),(22,'favorite')]:
            click(t,'[data-flavor='+flavor+']')
        click(7.45,'#offer');click(12.17,'#offer');click(16.8,'#honey');click(18.13,'#offer')
        click(22.66,'#turn');click(23.36,'#split');click(24.95,'#split');click(26.42,'#turn')
        for t in [27.13,29.22,31.28,34.65]:click(t,'#offer')
    if seq=='quiet':key(100,'p')
    if seq=='sound':
        for t in [.4,1.22,2.04,2.88,3.71]:point(t,crown,.19)
        for t,name in [(5,'berry'),(5.37,'honey'),(5.81,'split'),(6.53,'split'),(7.55,'offer'),(9.95,'offer'),(12.35,'offer'),(14.85,'offer')]:click(t,'#'+name)
    capture="""([i,fps])=>{
      window.filmTime=i/fps;
      const count=Math.ceil(10/fps);
      for(let j=0;j<count;j++)proof.step(1/(count*fps));
      proof.render();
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
      const {pet,food,emotion}=proof.u;
      return [shot.toDataURL('image/jpeg',.946).split(',')[1],emotion,pet.zone,food.phase,food.left]
    }"""
    moods=[]
    for i in range(length*fps):
        for fn in events.get(i,[]):fn()
        if i<round(args.resume_at*fps):
            if not (out/('%04d.jpg'%i)).exists():raise ValueError('Missing earlier frame')
            state=ev('''([i,fps])=>{window.filmTime=i/fps;const count=Math.ceil(10/fps);
               for(let j=0;j<count;j++)proof.step(1/(count*fps));
               const {pet,food,emotion}=proof.u;return [emotion,pet.zone,food.phase,food.left]}''',[i,fps])
            if not moods or moods[-1][1:]!=state:moods.append([i/fps,*state])
            continue
        data,*state=ev(capture,[i,fps])
        (out/('%04d.jpg'%i)).write_bytes(base64.b64decode(data))
        if i%fps==0:print(i,*state,time.strftime('%H%M%S'),flush=True)
        if not moods or moods[-1][1:]!=state:moods.append([i/fps,*state])
    report=ev("proof.u.mind.log||[]")
    (out/'events.json').write_text(json.dumps(dict(moods=moods,events=report),indent=1))
    audio=ev("""async()=>{
      const result=await filmBus.startRendering();
      const pcm=new Int16Array(result.length*2);
      for(let ch=0;ch<2;ch++){
        const x=result.getChannelData(ch);
        for(let i=0;i<x.length;i++)pcm[i*2+ch]=Math.round(Math.max(-1,Math.min(1,x[i]))*32767);
      }
      const bytes=new Uint8Array(pcm.buffer);let str='';
      for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return btoa(str);
    }""")
    (out/'picnic.raw').write_bytes(base64.b64decode(audio))
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate',str(fps),'-i',str(out/'%04d.jpg'),'-f','s16le','-ar','48000','-ac','2','-i',str(out/'picnic.raw'),'-t',str(length),'-vf','crop=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','18','-threads','3','-pix_fmt','yuv420p','-preset','fast','-movflags','+faststart','-af','afade=out:st='+str(length-.55)+':d=0.55','-c:a','aac','-b:a','160k',str(out/(seq+'.mp4'))],check=True)
