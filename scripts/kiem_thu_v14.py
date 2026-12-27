"""Local regression tests. No production project, voice provider or network required."""
from pathlib import Path
import tempfile,runpy,os,sys,subprocess,json,shutil
import cv2, numpy as np

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")

lib=runpy.run_path(str(Path(__file__).with_name('phan_canh_v14.py')))
sha,run,write,read=[lib[s] for s in ('sha','run','write','read')]
print('PID',os.getpid(),flush=True)
header="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Plain,Arial,110,&H00FFFFFF,&H00FFFFFF,&H00000000,&H77000000,0,0,0,0,100,100,0,0,1,3,1,5,20,20,20,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.42,0:00:00.83,Plain,,0,0,0,,SECOND
Dialogue: 0,0:00:00.90,0:00:01.13,Plain,,0,0,0,,CROSS
"""
def stamp():
    with (frames/'verified.jsonl').open('w') as f:
        for i in range(53):
            s=next(x for x in shots if x['a']<=i<x['b'])
            print(json.dumps(dict(f=i,key=s['cacheKey'],sha=sha(frames/('f%04d.jpg'%i)))),file=f)
def export(k,want,ass=header):
    work=folder/str(k)
    work.mkdir()
    (work/'fonts').mkdir()
    (work/'sub.ass').write_text(ass,'utf8')
    shutil.copyfile(folder/'mix.wav',work/'mix.wav')
    name='nhap-v14-'+str(k)+'.mp4'
    run(folder,work,name)
    metrics=read(work/'segments.json')
    assert metrics['encoded']==want and metrics['reused']==3-want and metrics['streamCopy'],metrics
    return work/name,metrics
def picture(i,value):
    img=np.full((1920,1080,3),(70,105,110),np.uint8)
    cv2.circle(img,(value*15+50,360),50,(40,190,250),-1)
    assert cv2.imwrite(str(frames/('f%04d.jpg'%i)),img)
with tempfile.TemporaryDirectory(prefix='studio14-') as tmp:
    root=Path(tmp)
    folder=root/'VIDEO'/'demo'
    frames=folder/'_tmp_frames/mrdee'
    frames.mkdir(parents=True)
    shots=[dict(a=a,b=b,id='S'+str(a),cacheKey=str(a)) for a,b in [(0,12),(12,29),(29,53)]]
    write(folder/'timeline-v9.json',dict(shots=shots,frames=53))
    for i in range(53):picture(i,i)
    stamp()
    subprocess.run(['ffmpeg','-nostdin','-v','error','-f','lavfi','-i','sine=d=1.767:r=48000','-ac','2',str(folder/'mix.wav')],check=True)
    first,info=export(1,3)
    cap=cv2.VideoCapture(str(first))
    masks=[]
    for i in range(53):
        ok,im=cap.read()
        assert ok
        masks.append(int(im[800:1120].max())>200)
    cap.release()
    assert [i for i,v in enumerate(masks) if v]==list(range(13,25))+list(range(27,34)),masks
    second,_=export(2,0)
    def packets(p):
        return subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-map','0:v','-c','copy','-f','hash','-'])
    assert packets(first)==packets(second)
    export(3,1,header.replace('SECOND','CHANGED'))
    export(4,2,header.replace('CROSS','TWO'))
    (root/'.mrdee/cache/v14'/(info['shots'][0]['key']+'.mp4')).write_bytes(b'corrupt')
    export(5,1)
    picture(41,35)
    stamp()
    export(6,1)
    for j in range(12):picture(j,1)
    stamp()
    try:export(7,0)
    except ValueError as exc:assert 'S0' in str(exc)
    else:raise AssertionError('missed held frames')
    print('PASS V14 · exact PTS, ASS across cuts, cache 3/3, title invalidation, corrupt recovery, single-frame edit and freeze rejection')
