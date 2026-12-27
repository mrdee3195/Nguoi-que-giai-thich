"""Fetch real CC0 / CC BY Foley sound effects from Freesound previews (HQ mp3), skipping AI-generated tags.
Usage:
  python -I fetch_freesound.py <out_dir> <per_query> "query 1" "query 2" ...
Writes <out_dir>/<id>_<slug>.mp3 and <out_dir>/manifest.jsonl.
"""
import html
import json
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

if len(sys.argv) < 4:
    print(__doc__)
    sys.exit(1)

out = pathlib.Path(sys.argv[1])
per = int(sys.argv[2])
queries = sys.argv[3:]
out.mkdir(parents=True, exist_ok=True)
man = out / "manifest.jsonl"
seen = {json.loads(l)["id"] for l in man.read_text(encoding="utf-8").splitlines() if l.strip()} if man.exists() else set()
UA = {"User-Agent": "mrdee-studio-sfx/1.0"}
LIC = '(license:"Creative Commons 0" OR license:"Attribution")'


def fetch_bytes(url):
    req = urllib.request.Request(url, headers=UA)
    return urllib.request.urlopen(req, timeout=30).read()


for q in queries:
    url = "https://freesound.org/search/?" + urllib.parse.urlencode({"q": q, "f": LIC, "s": "Downloads (most first)"})
    try:
        page = fetch_bytes(url).decode("utf-8", errors="ignore")
    except Exception as e:
        print(f"ERR query {q}: {e}", flush=True)
        continue
    ids = []
    for u, i in re.findall(r'href="/people/([^/"]+)/sounds/(\d+)/"', page):
        if (u, i) not in ids:
            ids.append((u, i))
    got = 0
    for user, sid in ids:
        if got >= per:
            break
        if sid in seen:
            continue
        try:
            sp = fetch_bytes(f"https://freesound.org/people/{user}/sounds/{sid}/").decode("utf-8", errors="ignore")
        except Exception:
            continue
        tags = [t.lower() for t in re.findall(r'href="/browse/tags/([^/"]+)/"', sp)]
        if any(t in ("genai", "ai", "ai-generated", "aigenerated", "suno", "udio", "elevenlabs") for t in tags):
            continue
        m = re.search(r'(https://cdn\.freesound\.org/previews/\d+/\d+_\d+-hq\.mp3)', sp)
        lic = re.search(r'creativecommons\.org/(publicdomain/zero|licenses/by)/[\d.]+', sp)
        title = re.search(r'<meta property="og:title" content="([^"]+)"', sp)
        if not m or not lic:
            continue
        if "licenses/by-" in sp[lic.start():lic.start() + 60]:
            continue
        name = html.unescape(title.group(1)) if title else sid
        slug = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")[:40]
        f = out / f"{sid}_{slug}.mp3"
        try:
            f.write_bytes(fetch_bytes(m.group(1)))
        except Exception:
            continue
        rec = {
            "id": sid, "file": f.name, "query": q, "title": name, "user": user,
            "licence": "CC0" if "zero" in lic.group(1) else "CC BY " + lic.group(0).split("/")[-1],
            "page": f"https://freesound.org/people/{user}/sounds/{sid}/", "tags": tags[:10],
        }
        with man.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
        seen.add(sid)
        got += 1
        time.sleep(0.5)
    print(f"{q}: {got} saved ({len(ids)} found)", flush=True)
    time.sleep(0.8)
