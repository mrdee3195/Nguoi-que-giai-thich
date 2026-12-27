"""Tải hình ảnh CC0 của Poly Haven cho kho tai-nguyen của dự án. © 2026 MrDee.

  python -I polyhaven.py co-ban [--goc tai-nguyen]        bầu trời và chất liệu bộ dựng cần để chạy
  python -I polyhaven.py core   [--goc tai-nguyen]        thêm bộ mô hình và chất liệu hay dùng
  python -I polyhaven.py search <từ...> [--type textures|hdris|models] [--cat skies]
  python -I polyhaven.py get <hdri|tex|model>:<id> ... [--res 1k|2k|4k] [--goc tai-nguyen]

Mỗi ảnh trời .hdr được tách thành <id>_cam.jpg cho máy quay và <id>_ibl.hdr đã cắt đỉnh chói cho ánh sáng môi trường.
Bản 1k nằm ở polyhaven/. Bản nét hơn cho khung cuối nằm ở v6/2k và v6/4k.
"""
import concurrent.futures
import json
import os
import sys
import urllib.request
from pathlib import Path
import numpy as np

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

UA = {"User-Agent": "mrdee-studio-assets/14"}
API = "https://api.polyhaven.com"
DEFAULT_ROOT = Path("tai-nguyen")
MAPS = ("Diffuse", "nor_gl", "Rough", "Displacement", "AO")

# Bộ tối thiểu: loại, mã, thư mục trong tai-nguyen, độ nét. nen.js đọc đúng các chỗ này.
SKY = "kloofendal_48d_partly_cloudy_puresky"
MATERIALS = {"wood_floor_deck": "4k", "white_plaster_rough_01": "2k", "concrete_floor_02": "2k",
             "castle_brick_01": "2k", "cobblestone_05": "2k", "fabric_pattern_07": "2k"}
BASE_KIT = [("hdri", SKY, "polyhaven", "2k"), ("hdri", SKY, "v6/4k", "4k"),
            *[("tex", ten, "polyhaven", "1k") for ten in MATERIALS],
            *[("tex", ten, "v6/" + res, res) for ten, res in MATERIALS.items()]]

# Curated CC0 Core Kit for Three.js V5 (Day/Golden/Overcast/Night skies + 15 PBR textures + key 3D glTF models)
CORE_KIT = {
    "hdri": [
        "kloofendal_48d_partly_cloudy_puresky",  # Bright blue sky + real cumulus clouds (Day)
        "kloppenheim_06_puresky",                # Warm golden afternoon / sunset sky (Golden)
        "kloofendal_48d_clear_puresky",          # Crisp clean sky / morning garden
        "kloppenheim_07_puresky",                # Deep blue-violet twilight / night sky (Night)
    ],
    "tex": [
        "sparse_grass",            # Natural grass ground
        "leafy_grass",             # Lush garden grass
        "park_dirt",               # Garden soil / path
        "gravel_road",             # Stepping gravel / road shoulder
        "weathered_planks",        # Warm aged wooden planks
        "rough_wood",              # Fence / crates / timber
        "wood_floor_deck",         # Office / interior wood floor
        "white_plaster_rough_01",  # Painted matte office / interior wall
        "castle_brick_01",         # Classic brick wall / ancient market
        "cobblestone_05",          # Ancient market / garden stone path
        "asphalt_02",              # City street / road
        "concrete_floor_02",       # Modern office / supermarket floor
        "fabric_pattern_07",       # Office carpet / fabric texture
        "hessian_230",             # Burlap / woven cloth / ancient awning
        "rusty_metal_04",          # Aged metal / hardware / urban accents
    ],
    "model": [
        "grass_medium_01",         # Real 3D grass tufts (foreground & garden)
        "watering_can_metal_01",   # Real metal watering can
        "wooden_crate_01",         # Market / supermarket / storage crate
        "wooden_barrels_01",       # Ancient market / garden barrels
        "ceramic_vase_02",         # Pottery / garden / tea room
        "Lantern_01",              # Warm practical lantern
        "potted_plant_01",         # Office / indoor plant
        "coffee_cart_01",          # Office / breakroom / market prop (checked via API)
        "rock_07",                 # Natural garden / mountain boulder
        "painted_wooden_stool",    # Tea room / garden / market stool
    ],
}


def _get(url, path: Path = None):
    req = urllib.request.Request(url, headers=UA)
    data = urllib.request.urlopen(req, timeout=120).read()
    if path is not None:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(path.suffix + ".part")
        tmp.write_bytes(data)
        os.replace(tmp, path)
    return data


def get_files(aid: str):
    return json.loads(_get(f"{API}/files/{aid}"))


def catalogue(t: str, cache_dir: Path):
    cache = cache_dir / f"_ph_cat_{t}.json"
    if not cache.exists():
        cache_dir.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(_get(f"{API}/assets?t={t}"))
    return json.loads(cache.read_text(encoding="utf-8"))


def make_split_sky_assets(hdr_path: Path):
    """Split one Poly Haven .hdr into:
      1) <stem>_cam.jpg: crisp sRGB photographic sky dome for camera (boosted saturation, ACES-friendly, zero washed look)
      2) <stem>_ibl.hdr: hotspot-clamped HDRI (<= 3.0 linear) so IBL fills shadows gently WITHOUT casting a 2nd sun shadow!
    """
    import cv2
    cam_jpg = hdr_path.with_name(hdr_path.stem + "_cam.jpg")
    ibl_hdr = hdr_path.with_name(hdr_path.stem + "_ibl.hdr")
    if cam_jpg.exists() and ibl_hdr.exists():
        return

    img = cv2.imread(str(hdr_path), cv2.IMREAD_ANYDEPTH | cv2.IMREAD_COLOR)
    if img is None:
        print(f"  [WARN] cv2 could not read HDR {hdr_path}")
        return
    # BGR float32 linear
    lin = np.maximum(img.astype(np.float32), 0.0)

    # 1) IBL HDR: clamp bright sun hotspot to <= 3.0 and downscale to 1024x512 (fast PMREM load!)
    if not ibl_hdr.exists():
        ibl = np.minimum(lin, 3.0)
        ibl_sm = cv2.resize(ibl, (1024, 512), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(ibl_hdr), ibl_sm)

    # 2) Camera Sky Dome JPG: gentle filmic exposure + saturation boost (1.22x)
    if not cam_jpg.exists():
        # Auto-expose using median of upper hemisphere (sky) so day skies sit bright ~0.55 and night stays moody
        h = lin.shape[0]
        upper = lin[: int(h * 0.45)]
        med = float(np.percentile(upper, 70))
        is_night = med < 0.08
        target_ev = 0.22 if is_night else 0.72
        gain = target_ev / max(med, 0.005)
        gain = min(max(gain, 0.25), 6.0)
        ex = lin * gain
        # Soft Reinhard/ACES-like rolloff so bright cumulus clouds stay creamy white without harsh clipping
        tm = (ex * (2.51 * ex + 0.03)) / (ex * (2.43 * ex + 0.59) + 0.14)
        tm = np.clip(tm, 0.0, 1.0)
        srgb = np.where(tm <= 0.0031308, tm * 12.92, 1.055 * np.power(tm, 1.0 / 2.4) - 0.055)
        u8 = np.clip(srgb * 255.0, 0, 255).astype(np.uint8)
        # Boost sky saturation subtly in HSV so sky reads vivid
        hsv = cv2.cvtColor(u8, cv2.COLOR_BGR2HSV).astype(np.float32)
        hsv[..., 1] = np.clip(hsv[..., 1] * (1.18 if not is_night else 1.25), 0, 255)
        u8 = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
        # Preserve genuine 4K sky detail. Never enlarge a smaller source.
        if u8.shape[1] > 4096:
            u8 = cv2.resize(u8, (4096, 2048), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(cam_jpg), u8, [int(cv2.IMWRITE_JPEG_QUALITY), 93])


def fetch_one(kind: str, aid: str, root: Path, res: str = "1k"):
    if kind == "hdri":
        hdir = root / "hdri"
        hdr_dst = hdir / f"{aid}_{res}.hdr"
        if hdr_dst.exists() and hdr_dst.stat().st_size > 1000:
            make_split_sky_assets(hdr_dst)
            return f"have hdri:{aid}({res}) + split sky ready"
        f = get_files(aid)
        blk = f.get("hdri", {}).get(res)
        if not blk or "hdr" not in blk:
            return f"MISS hdri:{aid}"
        _get(blk["hdr"]["url"], hdr_dst)
        make_split_sky_assets(hdr_dst)
        return f"got  hdri:{aid}({res}) + split sky"

    if kind == "tex":
        tdir = root / "textures_pbr" / aid
        marker = tdir / ".done"
        if marker.exists():
            return f"have tex:{aid}"
        f = get_files(aid)
        got = 0
        for mp in MAPS:
            if mp in f and res in f[mp]:
                x = f[mp][res].get("jpg") or f[mp][res].get("png")
                if x:
                    ext = ".png" if x["url"].lower().endswith(".png") else ".jpg"
                    _get(x["url"], tdir / f"{mp}{ext}")
                    got += 1
        if got:
            marker.write_text("ok", encoding="utf-8")
            return f"got  tex:{aid}({res}, {got} maps)"
        return f"MISS tex:{aid}"

    if kind == "model":
        mdir = root / "gltf" / aid
        marker = mdir / ".done"
        if marker.exists():
            return f"have model:{aid}"
        f = get_files(aid)
        gblk = f.get("gltf", {}).get(res) or f.get("gltf", {}).get("1k") or f.get("gltf", {}).get("2k")
        if not gblk or "gltf" not in gblk:
            return f"MISS model:{aid}"
        g = gblk["gltf"]
        _get(g["url"], mdir / os.path.basename(g["url"]))
        cnt = 1
        for rel, inc in (g.get("include") or {}).items():
            _get(inc["url"], mdir / rel)
            cnt += 1
        marker.write_text("ok", encoding="utf-8")
        return f"got  model:{aid}({res}, {cnt} files)"

    return f"UNKNOWN {kind}:{aid}"


def main(argv):
    def opt(k, d):
        return argv[argv.index(k) + 1] if k in argv else d

    top = Path(opt("--goc", str(DEFAULT_ROOT)))
    root = top / "polyhaven"
    res = opt("--res", "1k")
    cmd = argv[0] if argv else "help"

    if cmd == "search":
        t = opt("--type", "textures")
        cat = opt("--cat", None)
        skip = {t, cat, res, opt("--goc", None)}
        words = [w.lower() for w in argv[1:] if not w.startswith("--") and w not in skip]
        for aid, m in catalogue(t, root).items():
            hay = " ".join([aid, m.get("name", "")] + m.get("tags", []) + m.get("categories", [])).lower()
            if all(w in hay for w in words) and (not cat or cat in m.get("categories", [])):
                print(f"{aid:40s} {m.get('name','')}  [{', '.join(m.get('categories', [])[:4])}]")
        return

    if cmd == "get":
        items = [x for x in argv[1:] if x.startswith(("hdri:", "tex:", "model:"))]
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            futs = [ex.submit(fetch_one, *it.split(":", 1), root, "2k" if it.startswith("hdri:") and res == "1k" else res) for it in items]
            for fu in concurrent.futures.as_completed(futs):
                print(" ", fu.result(), flush=True)
        return

    if cmd == "co-ban":
        jobs = [(k, a, top / d, r) for k, a, d, r in BASE_KIT]
        failed = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
            futs = {ex.submit(fetch_one, k, a, d, r): f"{k}:{a} {r}" for k, a, d, r in jobs}
            for fu in concurrent.futures.as_completed(futs):
                try:
                    line = fu.result()
                except Exception as e:
                    line = f"MISS {futs[fu]}: {e}"
                if line.startswith("MISS"):
                    failed.append(line)
                print(" ", line, flush=True)
        if failed:
            sys.exit(f"Còn thiếu {len(failed)} tệp, chạy lại lệnh này để tải tiếp")
        return

    if cmd == "core":
        tasks = []
        for aid in CORE_KIT["hdri"]:
            tasks.append(("hdri", aid, "2k"))  # 2K HDRI -> 2048x1024 crisp cam JPG + 1024x512 clamped IBL HDR
        for aid in CORE_KIT["tex"]:
            tasks.append(("tex", aid, "1k"))
        for aid in CORE_KIT["model"]:
            tasks.append(("model", aid, "1k"))
        print(f"Downloading Poly Haven CC0 Core Kit ({len(tasks)} assets) -> {root}", flush=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            futs = [ex.submit(fetch_one, k, a, root, r) for k, a, r in tasks]
            for fu in concurrent.futures.as_completed(futs):
                try:
                    print(" ", fu.result(), flush=True)
                except Exception as e:
                    print("  ERR:", e, flush=True)
        return

    print(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
