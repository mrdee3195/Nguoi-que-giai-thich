"""Shared consumer for compiled V9 frame times, audio cues and safe caption areas."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path


def timeline(folder):
    folder = Path(folder).resolve()
    src = folder / 'ke-hoach-v9.json'
    dest = folder / 'timeline-v9.json'
    if not src.exists() and not dest.exists():
        return None
    subprocess.run(['node', str(folder.parents[1]/'dong-co/lap-v9.mjs'), str(folder), '--check'],
                   check=True, stdout=subprocess.DEVNULL)
    p = json.loads(dest.read_text('utf-8-sig'))
    if p['demo']:
        sys.exit('V9 đang dùng cảnh mẫu. Hoàn thiện kế hoạch tập trước khi phối âm hoặc làm phụ đề.')
    p['hash'] = hashlib.sha256(dest.read_bytes()).hexdigest()
    return p


def sound_cues(plan):
    events, beds, quiet = [], [], []
    for e in [*plan['events'], *plan.get('sounds11', [])]:
        t = e['f']/30
        if 'sound' in e:
            sound = e['sound']
            if e['kind'] in ('cut', 'transition'):
                raise ValueError('Không dùng Foley cho chuyển cảnh '+e['id'])
            events.append({**sound, 't': t, 'event': e['id']})
        if 'duck' in e:
            d = e['duck']
            quiet.append((t - d.get('before', .18), t + d.get('after', .55), d.get('db', -12)))
    for b in plan['ambience']:
        beds.append({**b, 'tu': b['a']/30, 'den': b['b']/30})
    return events, beds, quiet


def chunks_vi(items, cps=20):
    # Dynamic programming favours punctuation, complete phrases and time to read.
    n = len(items)
    cost, end = [float('inf')]*n+[0.], [0]*n
    for i in reversed(range(n)):
        for j in range(i+1, min(n, i+8)+1):
            text = ' '.join(w['w'] for w in items[i:j])
            if j>i+1 and (len(text)>34 or items[j-1]['s']-items[j-2]['e']>.4):
                break
            last = items[j-1]
            dur = min(last['e']+.65, items[j]['s'] if j<n else last['e']+.65)-items[i]['s']
            score = cost[j]+1 + 3*max(0,.86-dur)**2 + .22*max(0,len(text)/max(.01,dur)-cps)**2
            if j<n and not text.endswith(('.',',','?','!','…',';',':')):
                score += 1.8
                if last['w'].lower() in ('của','mà','và','với','để','khi','ở','từ','nhưng','thì'):
                    score += 4
            if score < cost[i]:
                cost[i], end[i] = score, j
            # A quoted reply ends before the narrator resumes.
            if text.rstrip('”’"»').endswith(('.','!','?','…')):
                break
    i, result = 0, []
    while i<n:
        j = end[i]
        if j<=i:
            raise ValueError('Không thể chia phụ đề tại '+str(i))
        result.append(items[i:j])
        i = j
    return result


def reading_starts(chunks, cps=20):
    """Borrow at most 90 ms from silence, never from the previous spoken word."""
    starts = [c[0]['s'] for c in chunks]
    for i in range(1,len(chunks)):
        prev, cur = chunks[i-1:i+1]
        dur = lambda c: len(' '.join(x['w'] for x in c).rstrip(',;:')) / cps
        end = min(cur[-1]['e']+.65, starts[i+1]) if i+1<len(chunks) else cur[-1]['e']+.65
        if end-starts[i] >= dur(cur):
            continue
        floor = max(prev[-1]['e'], starts[i-1]+dur(prev), starts[i]-.09)
        starts[i] = min(starts[i], floor)
    return starts


def caption_y(plan, start, end, default):
    # ASS an2, bottom-centre. Reserve two lines, including stroke.
    bands = [r for s in plan['shots'] if s['a']<end*30 and s['b']>start*30 for r in s.get('avoid', [])]
    for y in dict.fromkeys([default, 1600, 1460, 1260, 1090, 890, 690, 490, 320]):
        if all(y+16<=top or y-185>=bottom for top,bottom in bands):
            return y
    raise ValueError(f'Không đủ chỗ cho phụ đề tại {start:.2f}s. Tách cụm hoặc sửa bố cục.')
