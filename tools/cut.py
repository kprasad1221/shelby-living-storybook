"""Assemble the two edits from captures. Input frame ends are exclusive."""
from pathlib import Path
import json,subprocess,os,shutil
out=Path('captures')
cuts=json.loads(Path('cuts.json').read_text())
fps=18
source=out/'frames'
edit=out/'edit'
edit.mkdir(exist_ok=True)
def encode(folder,count,track):
    dest=out/(track+'.mp4')
    subprocess.run(['ffmpeg','-nostdin','-y','-hide_banner','-loglevel','error',
        '-framerate',str(fps),'-i',str(folder/'%05d.jpg'),'-i',str(out/(track+'.wav')),
        '-t',str(count/fps),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
        '-c:v','libx264','-preset','medium','-crf','19','-threads','3',
        '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
        '-c:a','aac','-b:a','160k','-movflags','+faststart',str(dest)],check=True)
    print(dest)
def image(i):return source/f'{i:05d}.jpg'
for i in range(fps*127):
    if not image(i).is_file():raise FileNotFoundError(image(i))
n=0
for start,end,beat in cuts:
    for i in range(start,end):
        dest=edit/f'{n:05d}.jpg'
        dest.unlink(missing_ok=True)
        try:os.link(image(i),dest)
        except OSError:shutil.copyfile(image(i),dest)
        n+=1
encode(edit,n,'teaser')
encode(source,fps*127,'visit')
