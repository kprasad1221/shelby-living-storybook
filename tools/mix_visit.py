"""Edit two passes through the same Web Audio graph, preserving event sync and the music bed."""
import numpy as np
from pathlib import Path
from scipy.ndimage import uniform_filter1d
import json,sys,subprocess
rate=48000
fps=18
clock=lambda i:round(i*rate/fps)
def read(src):
    return np.fromfile('captures/'+src+'/picnic.raw','<i2').reshape(-1,2).astype('f')/32768
def ramp(s):
    return (.5-.5*np.cos(np.linspace(0,np.pi,int(rate*s),dtype='f')))[:,None]
full,foley=read('marks'),read('fx')
assert json.load(open('captures/marks/events.json'))==json.load(open('captures/fx/events.json')), "Both passes must have identical input"
cuts=json.load(open('cuts.json'))
assert all(0<=a<b<=127*fps for a,b,_ in cuts)
D=sum(b-a for a,b,_ in cuts)
bed=full-foley
def mix(fx,air,target):
    n=len(air)
    # Keep warmth in the room but pull back the strongest honey and peep transients.
    voice=fx.copy()
    voice*=1.14
    voice=np.tanh(voice/.179)*.179
    power=uniform_filter1d(np.max(np.abs(voice),axis=1),size=10500)
    duck=1-.26*np.clip(power/.023,0,1)
    duck=uniform_filter1d(duck,5500)
    music=air*duck[:,None]
    if target=='teaser':
        # Pull music away to let the last sleepy exhale land in meadow air.
        t=np.arange(n)/rate
        fade=np.clip((t-51.8)/2.45,0,1)
        quiet=bed[clock(112):clock(112)+n-int(rate*51)]
        j=int(rate*51)
        weight=(.5-.5*np.cos(np.pi*fade[j:]))[:,None]
        music[j:]=music[j:]*(1-weight)+quiet*weight
    track=voice+music
    intro=ramp(.25);outro=ramp(1.92 if target=='teaser' else 2.1)
    track[:len(intro)]*=intro;track[-len(outro):]*=outro[::-1]
    params=['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(rate),'-ac','2','-i','-','-af','highpass=f=36,volume=16.4dB,alimiter=limit=0.775:attack=5:release=78:level=0:latency=1','-c:a','pcm_s24le','captures/'+target+'.wav']
    subprocess.run(params,input=track.astype('<f4').tobytes(),check=True)
mix(foley[:clock(127*fps)],bed[:clock(127*fps)],'visit')
fx=np.zeros_like(foley[:clock(D)])
cursor=0
for i,(a,b,k) in enumerate(cuts):
    start=clock(cursor)
    stop=clock(cursor+b-a)
    source=clock(a)
    head=min(4200,start,source)
    tail=min(4200,len(fx)-stop)
    seg=foley[source-head:source+stop-start+tail].copy()
    if head:seg[:head*2]*=np.sin(np.linspace(0,np.pi/2,2*head))[:,None]
    if tail:seg[-2*tail:]*=np.cos(np.linspace(0,np.pi/2,2*tail))[:,None]
    fx[start-head:stop+tail]+=seg
    print('%06.3f - %06.3f | %06.3f - %06.3f | %s'%(start/rate,stop/rate,a/fps,b/fps,k))
    cursor+=b-a
mix(fx,bed[:len(fx)],'teaser')
