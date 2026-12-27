"""MrDee 14: encode independently decodable H.264 shots, then copy the bitstream.
The source frames and captions are immutable during export. All paths are local.
"""
from pathlib import Path
import hashlib, json, os, re, subprocess, sys, time
import cv2
import numpy as np

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")

FPS = 30
PROFILE = ['-c:v','libx264','-crf','16','-preset','medium','-pix_fmt','yuv420p',
           '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
           '-color_range','tv','-video_track_timescale','90000']
COLOR = 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p'
LIMIT = 3 * 1024**3

def sha(file):
    with file.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

def key(obj):
    return hashlib.sha256(json.dumps(obj, separators=(',',':'), sort_keys=True).encode()).hexdigest()

def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))

def write(p, data):
    temp=p.with_name(p.name+'.%d.tmp'%os.getpid())
    temp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    os.replace(temp,p)

def ff(work, args):
    subprocess.run(['ffmpeg','-nostdin','-n','-loglevel','error',*map(str,args)],cwd=work,check=True)

def verify_clock(file, n):
    rows=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
        '-show_entries','stream=codec_name,width,height,time_base,pix_fmt:packet=pts,dts,flags',
        '-of','json',str(file)]))
    v=rows['streams'][0]
    packets=rows['packets']
    if (v['codec_name'],v['width'],v['height'],v['pix_fmt'],v['time_base'])!=('h264',1080,1920,'yuv420p','1/90000'):
        raise ValueError('Sai định dạng hình')
    if (len(packets)!=n or 'K' not in packets[0]['flags'] or
        sorted(r['pts'] for r in packets)!=[i*3000 for i in range(n)] or
        any(a['dts']>=b['dts'] for a,b in zip(packets,packets[1:]))):
        raise ValueError('Sai nhịp nối cảnh '+file.name)

def subtitle_keys(ass,shots):
    # Keep the original global ASS clock, including overlapping lines/fades at cuts.
    def cs(s):
        h,m,s,c=map(int,re.split('[:.]',s.strip()))
        return ((h*60+m)*60+s)*100+c
    header,events=[],[]
    for line in ass.splitlines():
        if line.startswith('Dialogue:'):
            fields=line.split(',',3)
            events.append((cs(fields[1]),cs(fields[2]),line))
        else:
            header.append(line)
    return [key([header,[text for a,b,text in events if a*FPS<s['b']*100 and b*FPS>s['a']*100]]) for s in shots]

def split_cut(delta1, delta2):
    """Detect an occluder switching a frame apart from a cut, in either order."""
    for local, cut in ((delta1,delta2),(delta2,delta1)):
        if local[0] > 24 and local[1] < 4 and min(cut) > 20:
            return True
    return False


def inspect(frames, shot, hashes):
    # One pass over clean pictures. Retain local motion warnings even if the movie passes.
    prev=older=gray=last_delta=None
    hold=0
    flags={'black':[],'white':[],'frozen':[],'flicker':[],'split_cut':[]}
    for i in range(shot['a'],shot['b']):
        f=frames/('f%04d.jpg'%i)
        raw=f.read_bytes()
        if hashlib.sha256(raw).hexdigest()!=hashes[i]:
            raise ValueError('Khung đã đổi '+str(i))
        img=cv2.imdecode(np.frombuffer(raw,dtype=np.uint8),cv2.IMREAD_REDUCED_COLOR_2)
        if img is None or img.shape[:2]!=(960,540):
            raise ValueError('Sai JPEG '+str(i))
        rgb=cv2.resize(img,(180,320),interpolation=cv2.INTER_AREA)
        luma=cv2.cvtColor(rgb,cv2.COLOR_BGR2GRAY).astype(np.float32)
        y=luma.mean()/255
        if y<.04: flags['black'].append(i)
        if y>.93: flags['white'].append(i)
        if prev is not None:
            hold=hold+1 if cv2.absdiff(rgb,prev).mean()<.02 else 0
            if hold==11: flags['frozen'].append(i-11)
        if gray is not None:
            delta=cv2.absdiff(luma,gray)
            bands=(float(delta[:90].mean()),float(delta[100:].mean()))
            if last_delta is not None and split_cut(last_delta,bands):
                flags['split_cut'].append(i-1)
            last_delta=bands
        if older is not None:
            ratio=np.mean((abs(gray-older)>12)&(abs(luma-gray)>12)&(abs(luma-older)<6))
            if ratio>.015: flags['flicker'].append(i)
        prev,older,gray=rgb,gray,luma
    return flags

def run(folder,work,name):
    start=time.monotonic()
    folder=folder.resolve()
    frames=folder/'_tmp_frames/mrdee'
    plan=read(folder/'timeline-v9.json')
    shots=plan['shots']
    if not shots or shots[0]['a']!=0 or shots[-1]['b']!=plan['frames'] or any(
        s['a']>=s['b'] or (i and shots[i-1]['b']!=s['a']) for i,s in enumerate(shots)):
        raise ValueError('Mốc cảnh không liên tục')
    if not re.fullmatch('nhap-v14-[0-9.TZ-]+[.]mp4',name): raise ValueError('Sai tên phim')
    cache=folder.parent.parent/'.mrdee/cache/v14'
    if not cache.resolve().is_relative_to(folder.parent.parent): raise ValueError('Kho ngoài dự án')
    cache.mkdir(exist_ok=True,parents=True)
    size=sum(f.stat().st_size for f in cache.glob('*.mp4') if f.is_file())
    stamps={}
    for line in (frames/'verified.jsonl').read_text('utf8').splitlines():
        try:
            row=json.loads(line)
            stamps[row['f']]=row
        except (ValueError,KeyError,TypeError):
            continue
    hashes=[stamps[i]['sha'] for i in range(plan['frames'])]
    checks=[]
    captions=subtitle_keys((work/'sub.ass').read_text('utf-8-sig'),shots)
    fonts=sorted((p.name,sha(p)) for p in (work/'fonts').iterdir() if p.is_file())
    ffver=subprocess.check_output(['ffmpeg','-version']).decode(errors='replace')
    profile=key([sha(Path(__file__)),PROFILE,COLOR,fonts,ffver,cv2.__version__])
    report={'version':14,'revision':sha(folder/'timeline-v9.json'),'pid':os.getpid(),
            'total':len(shots),'encoded':0,'reused':0,'review':[],'shots':checks}
    ctx=folder/'.mrdee/context'
    ctx.mkdir(parents=True,exist_ok=True)
    def save(stage):
        report.update(stage=stage,elapsed=round(time.monotonic()-start,2))
        write(work/'segments.json',report)
        write(ctx/'segments.json',{**report,'shots':len(checks),'directory':work.name})
        print('V14',stage,len(checks),len(shots),report['encoded'],report['reused'],flush=True)
    save('inspect')
    pieces=[]
    for i,s in enumerate(shots):
        a,b=s['a'],s['b']
        if any(stamps[j]['key']!=s['cacheKey'] for j in range(a,b)):
            raise ValueError('Khóa ảnh thay đổi '+s['id'])
        uid=key([profile,a,b,hashes[a:b],captions[i]])
        target,info=cache/(uid+'.mp4'),cache/(uid+'.json')
        if any(x.resolve().parent!=cache for x in (target,info)):
            raise ValueError('Đường dẫn gói ngoài kho')
        hit=False
        if target.is_file() and info.is_file():
            try:
                record=read(info)
                hit=(record['key']==uid and record['sha']==sha(target) and
                     record['proof']==key([uid,record['sha'],record['qa']]))
            except (ValueError,TypeError,KeyError,OSError):
                hit=False
        flags=record['qa'] if hit else inspect(frames,s,hashes)
        checks.append({'id':s['id'],'a':a,'b':b,'key':uid,'hit':hit,'qa':flags})
        if any(flags.values()):report['review'].append(s['id'])
        pieces.append((target,info))
    report['splitCuts']={x['id']:x['qa']['split_cut'] for x in checks if x['qa'].get('split_cut')}
    save('checked')
    for item in checks:
        if item['qa'].get('split_cut'):
            print('V14 · so mốc ẩn/hiện tiền cảnh với máy quay', item['id'],item['qa']['split_cut'],flush=True)
    bad=[x['id'] for x in checks if any(x['qa'][k] for k in ('black','white','frozen'))]
    if bad:
        save('blocked')
        raise ValueError('Rà hình trước mã hóa '+', '.join(bad)+' · segments.json')
    concat=['ffconcat version 1.0']
    for i,(item,(target,info)) in enumerate(zip(checks,pieces)):
        a,b,uid=item['a'],item['b'],item['key']
        local=work/('piece-%04d.mp4'%i)
        if item['hit']:
            report['reused']+=1
        else:
            # Image2 starts at zero even for -start_number > 0. Restore global time only for libass.
            graph=COLOR+f',settb=1/30,setpts=N+{a},ass=sub.ass:fontsdir=fonts,setpts=PTS-STARTPTS'
            ff(work,['-framerate',FPS,'-start_number',a,'-start_number_range',1,
                '-i',frames/'f%04d.jpg','-frames:v',b-a,'-an','-vf',graph,*PROFILE,local])
            verify_clock(local,b-a)
            d=sha(local)
            record={'key':uid,'sha':d,'qa':item['qa'],'proof':key([uid,d,item['qa']])}
            n=local.stat().st_size
            if size+n<=LIMIT:
                # Same volume. Existing open readers keep their own hard link.
                tmp=target.with_suffix('.%d.part'%os.getpid())
                try:
                    import shutil
                    shutil.copyfile(local,tmp)
                    os.replace(tmp,target)
                    write(info,record)
                    size+=n
                finally:
                    tmp.unlink(missing_ok=True)
            report['encoded']+=1
        if item['hit']:
            try: os.link(target,local)
            except OSError:
                import shutil
                shutil.copyfile(target,local)
            if sha(local)!=read(info)['sha']:raise ValueError('Gói đã đổi '+item['id'])
        # Time in microseconds from cumulative frame indices avoids drift after many cuts.
        duration=round(b*1e6/FPS)-round(a*1e6/FPS)
        concat.extend(["file '"+local.name+"'",'duration %.6f'%(duration/1e6)])
        item['sha']=sha(local)
        report['complete']=i+1
        save('segment')
    (work/'join.ffconcat').write_text('\n'.join(concat)+'\n',encoding='ascii')
    save('mux')
    ff(work,['-f','concat','-safe','1','-i','join.ffconcat','-i','mix.wav',
        '-map','0:v:0','-map','1:a:0','-c:v','copy','-video_track_timescale','90000',
        '-t',str(plan['frames']/FPS),'-af','loudnorm=I=-14:TP=-2.0:LRA=7','-ar','48000',
        '-c:a','aac','-b:a','256k','-movflags','+faststart',name])
    verify_clock(work/name,plan['frames'])
    for i in range(len(checks)):
        (work/('piece-%04d.mp4'%i)).unlink()
    report['streamCopy']=True
    save('joined')

if __name__=='__main__':
    run(Path(sys.argv[1]),Path.cwd(),sys.argv[2])
