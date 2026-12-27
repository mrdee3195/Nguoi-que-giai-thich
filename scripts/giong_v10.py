"""ElevenLabs role tracks. Dry-run unless --create is explicitly supplied. Run at project root.
Voice comes from cau-hinh.json: {"giong": {"voice_id": "...", "model_id": "eleven_v3"}}. Key comes from ELEVENLABS_API_KEY."""
import sys
from pathlib import Path
import argparse,base64,hashlib,io,json,os,re,urllib.request,urllib.error
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from math import gcd

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")
R=48000
def load(p): return json.loads(p.read_text('utf-8-sig'))
def dump(p,data):
    tmp=p.with_suffix(p.suffix+'.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n','utf8')
    tmp.replace(p)
def words10(a,line,idx,offset,duration):
    text=''.join(a['characters'])
    if text.strip()!=line['text'].strip(): raise ValueError('Sai nguyên văn dòng '+str(idx))
    for tok in re.finditer(r'\S+',text):
        if not any(c.isalnum() for c in tok.group()):continue
        start=a['character_start_times_seconds'][tok.start()]
        end=min(duration,a['character_end_times_seconds'][tok.end()-1])
        if not 0<=start<end: raise ValueError('Mốc lỗi '+tok.group())
        yield dict(w=tok.group(),s=round(offset+start,6),e=round(offset+end,6),role=line['role'],line=idx)
def fetch(cache,req,ident,key):
    pending=cache.with_suffix('.pending')
    # Exclusive marker survives timeouts. Never retry ambiguous billed calls automatically.
    with pending.open('x') as f:f.write(str(os.getpid()))
    try:
        msg=urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/'+ident+'/with-timestamps?output_format=mp3_44100_128',
          json.dumps(req).encode(),headers={'xi-api-key':key,'Content-Type':'application/json'})
        with urllib.request.urlopen(msg,timeout=100) as res:
            raw=res.read()
            print('character-cost',res.headers.get('character-cost'),flush=True)
    except urllib.error.HTTPError as e:
        if 400<=e.code<500 and e.code!=408:pending.unlink()
        raise RuntimeError('ElevenLabs HTTP '+str(e.code)) from None
    temp=cache.with_suffix('.download')
    temp.write_bytes(raw);temp.replace(cache);pending.unlink()
def mono(raw):
    x,s=sf.read(io.BytesIO(base64.b64decode(raw)),always_2d=True,dtype='float32')
    g=gcd(s,R); y=resample_poly(x.mean(axis=1),R//g,s//g)
    if len(y)<R*.15 or np.max(abs(y))<.002: raise ValueError('Đoạn voice trống')
    y*=min(6, .125/(np.mean(y*y)**.5),.88/np.max(abs(y)))
    ramp=np.linspace(0,1,240)
    y[:240]*=ramp;y[-240:]*=ramp[::-1]
    return y
def render_bus(samples,spans):
    # A close, centred narrator. Short early reflections only on the in-room dialogue.
    bus=np.column_stack((samples,samples)).astype("float32")
    for span in spans:
        if span['role']=='narrator':continue
        a,b=[round(span[k]*R) for k in ('start','end')]
        for ch,times in enumerate(((.017,.038,.059),(.024,.043,.062))):
            for delay,gain in zip(times,(.088,.052,.03)):
                n=round(delay*R);count=min(b-a,len(samples)-a-n)
                if count>0:bus[a+n:a+n+count,ch]+=samples[a:a+count]*gain
    return bus/max(1.,float(np.max(np.abs(bus)))/.95)
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('video',type=Path)
    parser.add_argument('--create',action='store_true')
    parser.add_argument('--max-chars',type=int,default=0)
    args=parser.parse_args()
    v=args.video.resolve();folder=v/'voice';spec=load(folder/'thoai.json')
    config=load(Path('cau-hinh.json'))['giong']
    model=spec.get('model',config['model_id'])
    voices=dict(spec['voices'],narrator=config['voice_id'])
    queue=[];cost={}
    for i,line in enumerate(spec['lines']):
        ident=voices[line['role']]
        if not re.fullmatch(r'[a-zA-Z0-9_-]+',ident):raise SystemExit('Chưa có mã giọng cho vai '+line['role']+'. Điền giong.voice_id trong cau-hinh.json, hoặc voices trong thoai.json')
        req=dict(text=line['text'],model_id=model,language_code='vi')
        sig=hashlib.sha256((ident+json.dumps(req,sort_keys=True)).encode()).hexdigest()
        cache=folder/'cache'/f'{sig}.json'
        if not cache.exists():cost[sig]=len(line['text'])
        queue.append((cache,line,req,ident))
    print('PID',os.getpid(),'lines',len(queue),'uncached characters',sum(cost.values()),flush=True)
    if cost and not args.create:return
    if sum(cost.values())>args.max_chars:raise ValueError('Vượt mức ký tự chỉ định')
    if cost:
        key=os.environ.get('ELEVENLABS_API_KEY')
        if not key:raise ValueError('Đặt khóa vào biến môi trường ELEVENLABS_API_KEY trên máy bạn, không ghi vào tệp dự án')
        (folder/'cache').mkdir(exist_ok=True)
    audio=[];marks=[];spans=[];at=0
    for i,(cache,line,req,ident) in enumerate(queue):
        if not cache.exists():fetch(cache,req,ident,key)
        obj=load(cache); y=mono(obj['audio_base64'])
        gap=round(line.get('pauseBefore',.18)*R)
        audio += [np.zeros(gap,dtype='float32'),y];at+=gap
        w=list(words10(obj['alignment'],line,i,at/R,len(y)/R))
        marks.extend(w)
        spans.append(dict(role=line['role'],start=at/R,end=(at+len(y))/R,first=w[0]['s'],last=w[-1]['e'],hash=cache.stem))
        print(i,line['role'],w[0]['s'],w[-1]['e'],len(w),cache.stem[:10],flush=True)
        at+=len(y)
    count=int(np.ceil((at+spec.get('tail',1.2)*R)/1600))
    audio.append(np.zeros(count*1600-at,dtype='float32'))
    sf.write(folder/'voice-sach.wav',render_bus(np.concatenate(audio),spans),R,subtype='PCM_24')
    dump(folder/'moc-chu.json',marks);dump(folder/'doan.json',dict(frames=count,lines=spans))
    (folder/'loi-doc.txt').write_text('\n\n'.join(row['text'] for row in spec['lines'])+'\n','utf8')
    print('frames',count,'seconds',count/30,flush=True)
if __name__=='__main__':main()
