"""Mix local, rights-cleared source takes. Requires FFmpeg, Numpy and SciPy.
python3 tools/mix_meadow.py /path/to/private/takes
Source WAV filenames are named in this recipe. No network access.
"""
from pathlib import Path
import sys,subprocess
import numpy as np
from scipy.signal import butter,sosfilt,resample
root=Path('dist/study/music')
raw=Path(sys.argv[1])
root.mkdir(exist_ok=True,parents=True)
hz=48000
def size(t):return int(round(hz*t))
def clip(src,a,b,lo=100,hi=3900,rate=1):
    src=raw/(src+'.wav') if (raw/(src+'.wav')).exists() else root/(src+'.mp3')
    cmd=['ffmpeg','-loglevel','error','-ss',str(a),'-i',str(src),'-t',str(b-a),'-ac','1','-ar',str(hz),'-f','f32le','-']
    x=np.frombuffer(subprocess.check_output(cmd),dtype='f4')
    x=sosfilt(butter(3,[lo,hi],fs=hz,output='sos',btype='bandpass'),x)
    x=resample(x,round(len(x)/rate))
    return normalize(x*np.hanning(len(x))**.61)
def rms(x):return np.sqrt(np.mean(x*x))
def normalize(x):return x/max(1.e-6,rms(x))
def layers(length,*items):
    y=np.zeros(size(length))
    for start,x,amp in items:
        y[size(start):size(start)+len(x)]+=amp*x[:len(y)-size(start)]
    return y
def hum(length,freq,curves):
    t=np.arange(size(length))/hz
    hzline=np.interp(t,np.linspace(0,length,len(curves)),curves)*freq+2*np.sin(29*t)
    phi=np.cumsum(hzline)*np.pi*2/hz
    env=np.sin(np.pi*t/length)**1.55*(1+.14*np.sin(35*t))
    return normalize((np.sin(phi)+.25*np.sin(2*phi)+.049*np.sin(3*phi))*env)
def write(name,x,loud=-22):
    y=normalize(x)*10**(loud/20)
    y=.72*np.tanh(y/.72)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','48000','-ac','1','-i','-','-b:a','128k',str(root/(name+'.mp3'))],input=y.astype('f4').tobytes(),check=True)
    return y
breath=clip('nestle',.49,.825,130,2500,1.04)
for q in [False,True]:
    # A closed, resonant center and a little air. Let the end do the asking.
    v=clip('nuzzleB' if q else 'nuzzleA',.266 if q else .161,.9 if q else .793,152,1240)
    voice=layers(.66,(0,v,.62),(.04,breath,.38),(.073,hum(.563,346,[.84,1.02,1,.98,1.12] if q else [.92,1.02,.99,.91,.85]),.73))
    write('question' if q else 'murmur',voice,-21)
write('brush',clip('brush',.13,.713,251,4470,.91),-24)
write('cotton',layers(.37,(0,clip('cloth',.13,.4,60,1020,.79),.54),(.027,clip('breeze',2.4,2.69,68,335),.56)),-23)
write('petal',clip('brush',.285,.62,1400,5100,1.16),-26)
write('glide',layers(.472,(0,clip('creek',3.41,3.8,128,1250,.89),.66),(.09,clip('brush',.32,.564,242,2698,.78),.43),(.11,hum(.298,178,[.83,.99,1.31,1.02]),.27)),-21)
write('peep',layers(.42,(0,breath,.51),(.075,hum(.318,424,[.79,1,1.33,1.24,.97]),.87),(.147,clip('peep',.22,.351,235,1860,.52),.13)),-21)
write('chuckle',layers(.87,(0,breath,.43),(.026,clip('chuckle',.56,.811,177,2140,.95),.92),
    (.027,hum(.22,367,[.94,1.18,.91]),.38),(.412,clip('chuckle',.887,1.071,165,1890,.91),.68),
    (.425,hum(.18,355,[1,1.1,.91]),.3),(.56,breath,.21)),-21)
write('snooze',clip('snooze',3.74,5.683,100,1490,.87),-24)
write('sniff',clip('sniff',.13,.415,355,2542),-25)
water=clip('creek',5.3,5.52,226,1713)
write('divide',layers(.33,(0,clip('divide',.487,.754,120,2340),.81),(.045,water,.57)),-21)
write('whole',layers(.36,(0,clip('bite',.07,.402,140,2641),.62),(.075,water,.67)),-23)
write('morsel',layers(.23,(0,clip('morsel',.042,.194,146,1803),.61),(.012,water,.74)),-23)
write('second',layers(.17,(0,clip('honey',.141,.27,123,1530),.56),(.017,clip('creek',6.051,6.193,155,1480),.62)),-24)
# The blade pass is outdoor air. It belongs to the valley's clock.
air=clip('breeze',3.25,5.56,49,419,.68)
t=np.linspace(0,1,len(air))
write('whoom',air*(1-t)**1.31,-19)
