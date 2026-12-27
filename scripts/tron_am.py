"""Phối giọng, nhạc nền, tiếng động và tiếng môi trường theo timeline của tập. © 2026 MrDee.

    python -I tron_am.py <thư mục tập> [--studio-out <thư mục trong tập>]

Đọc am-thanh/tron-am.json, ghi mix.wav, nhac-nen.wav, sfx.wav, ambience.wav và moc-da-dung.json.

    {
      "voice": "voice/voice-sach.wav",
      "nhac": {"file": "am-thanh/nhac/nen.mp3", "muc_db": -27, "ha_duoi_giong_db": -6, "bat_dau": 0,
               "doan": [{"tu": "turn", "den": "@het", "gain": 0.7}],
               "ngat": [{"tai": "turn", "dai": 0.25}]},
      "sfx": [{"t": {"neo": "hook", "lech": 0.15}, "file": "am-thanh/sfx/go.wav", "db": -17}],
      "ambience": [{"tu": 0, "den": 12, "file": "am-thanh/sfx/pho.wav", "db": -34}]
    }

Mốc thời gian là số giây, tên trong anchors hoặc events của kế hoạch, {"neo", "lech"}, hoặc "@het" là lúc dứt lời.
Tiếng động gắn trong events của kế hoạch được cộng tự động. Mức LUFS cuối do bước ghép phim chỉnh.
"""
import argparse
import hashlib
import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, lfilter, sosfilt

sys.path.insert(0, str(Path(__file__).resolve().parent))
from nhac_nen import nhac_studio, noi_nhac
from nhip_v9 import sound_cues, timeline

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")

SR = 48000
RAW = ["-f", "f32le", "-ar", str(SR), "-ac", "2"]
db = lambda x: 10 ** (np.asarray(x, dtype=float) / 20)


class Tap:
    """Một tập phim: tệp, thời lượng và cách đổi mốc ra giây."""

    def __init__(self, thu_muc):
        self.goc = Path(thu_muc).resolve()
        self.plan = timeline(self.goc)
        if not self.plan:
            sys.exit("Tập chưa có timeline-v9.json")
        self.n = self.plan["frames"] * SR // 30
        ho_so = self.goc / "project.mrdee"
        self.ho_so = json.loads(ho_so.read_text("utf-8-sig")) if ho_so.is_file() else {}
        self.words = json.loads(self.tep("voice/moc-chu.json").read_text("utf-8-sig"))
        self.neo = {**self.plan["times"], **{e["id"]: e["f"] / 30 for e in self.plan["events"]}, "@het": self.words[-1]["e"]}

    def tep(self, ten):
        rieng, ten = self.goc / ten, str(ten).replace("\\", "/")
        if rieng.exists() or ten not in self.ho_so.get("media", {}):
            return rieng
        # Bản nhân dùng chung bản thu gốc, chỉ đọc.
        kho = self.goc.parent.resolve()
        chung = (kho.parent / self.ho_so["mediaRoot"] / ten).resolve()
        if not chung.is_relative_to(kho):
            raise ValueError("Sai đường dẫn âm thanh dự án")
        return chung

    def giay(self, moc):
        if isinstance(moc, dict):
            return self.giay(moc["neo"]) + float(moc.get("lech", 0))
        if isinstance(moc, str):
            if moc not in self.neo:
                sys.exit(f"Kế hoạch không có mốc {moc}")
            return self.neo[moc]
        return float(moc)

    def doc(self, ten):
        ket = subprocess.run(["ffmpeg", "-v", "error", "-i", str(self.tep(ten)), *RAW, "-"], capture_output=True)
        if ket.returncode:
            raise ValueError(f"Không đọc được {ten}: {ket.stderr.decode(errors='replace')[:200]}")
        return np.frombuffer(ket.stdout, "<f4").reshape(-1, 2).astype(float)

    def trong(self):
        return np.zeros((self.n, 2))


def ghi(tep, song):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *RAW, "-i", "-", "-c:a", "pcm_s16le", str(tep)],
                   input=np.clip(song, -1, 1).astype("<f4").tobytes(), check=True)


def dat(nen, mau, giay):
    i = round(giay * SR)
    if 0 <= i < len(nen):
        doan = mau[:len(nen) - i]
        nen[i:i + len(doan)] += doan


def bien_mem(song, vao, ra):
    """Mở dần và tắt dần hai đầu, tính bằng giây. Sửa tại chỗ."""
    for giay, lat in ((vao, 1), (ra, -1)):
        k = min(len(song), round(giay * SR))
        if k > 1:
            song[::lat][:k] *= np.linspace(0, 1, k)[:, None]
    return song


def rms_norm(a, target_db=-22.0, max_peak_db=-1.5):
    nghe = np.abs(a).mean(1) > db(-50)
    muc = math.sqrt(np.mean((a[nghe] if nghe.any() else a) ** 2)) or 1e-9
    out, tran = a * (db(target_db) / muc), db(max_peak_db)
    return np.tanh(out / tran) * tran if np.abs(out).max() > tran else out


def cua(n, tu, den, giay_mem):
    """Hình thang 0..1 trên cả phim, bằng 1 từ tu tới den, hai sườn dài giay_mem nằm bên trong."""
    t = np.arange(n) / SR
    return np.clip(np.minimum(t - tu, den - t) / giay_mem, 0, 1)[:, None]


def lam_nhac(tap, cfg, quiet):
    if not cfg.get("file"):
        return tap.trong()
    bai = tap.doc(cfg["file"])[round(float(cfg.get("bat_dau", 0)) * SR):]
    if "lap_tu" in cfg:
        nhac = noi_nhac(bai, tap.n, SR, cfg)
    else:
        nhac = tap.trong()
        dat(nhac, bai, 0)
    for d in cfg.get("doan", []):
        nhac *= 1 + (float(d["gain"]) - 1) * cua(tap.n, tap.giay(d["tu"]), tap.giay(d["den"]), .12)
    for d in cfg.get("ngat", []):
        tai = tap.giay(d["tai"])
        nhac *= 1 - cua(tap.n, tai - float(d.get("dai", .2)), tai, .03)
    muc = math.sqrt(np.mean(nhac ** 2))
    if muc:
        nhac *= db(float(cfg.get("muc_db", -27))) / muc
    for start, end, gain in quiet:
        if end <= start or gain > 0:
            raise ValueError("Khoảng hạ nhạc không hợp lệ")
        nhac *= db(gain * cua(tap.n, start, end, .075))
    return bien_mem(nhac, .25, 1.2)


def lam_tieng_dong(tap, cues, loc_hz):
    kenh = tap.trong()
    for c in cues:
        mau = tap.doc(c["file"])
        to = np.flatnonzero(np.abs(mau).max(1) > db(-48))
        if not len(to):
            raise ValueError("Mẫu âm trống " + c["file"])
        # Bỏ khoảng lặng đầu mẫu để tiếng nổ đúng khung chạm.
        mau = mau[max(0, to[0] - SR // 200):]
        if c.get("dai"):
            mau = mau[:round(float(c["dai"]) * SR)].copy()
        mau = rms_norm(bien_mem(mau, 0, .06), float(c.get("db", -17)))
        xa, lech = max(1, float(c.get("distance", 1))), float(c.get("pan", 0))
        if xa > 1:
            mau = sosfilt(butter(2, max(1400, 8200 / xa), fs=SR, output="sos"), mau, axis=0) / xa
        dat(kenh, mau * np.sqrt([1 - lech, 1 + lech]), tap.giay(c["t"]))
    return sosfilt(butter(2, loc_hz, fs=SR, output="sos"), kenh, axis=0)


def lam_moi_truong(tap, beds):
    kenh = tap.trong()
    for a in beds:
        tu, den = tap.giay(a["tu"]), tap.giay(a["den"])
        dai = round((den - tu) * SR)
        if dai <= 0:
            continue
        mau = rms_norm(tap.doc(a["file"]), float(a.get("db", -24)))
        doan = np.resize(mau, (dai, 2))
        mem = min(float(a.get("fade", .35)), (den - tu) / 2)
        dat(kenh, bien_mem(doan, mem, mem), tu)
    return kenh


def lam_giong(tap, ten):
    rieng = tap.plan.get("voice12")
    if rieng:
        ten = rieng["file"]
        if hashlib.sha256(tap.tep(ten).read_bytes()).hexdigest() != rieng["sha256"]:
            raise ValueError("Sai bản đọc Studio")
    giong = tap.trong()
    dat(giong, tap.doc(ten), 0)
    noi = np.abs(giong).mean(1) > db(-40)
    if not noi.any():
        raise ValueError("Không có tín hiệu giọng đọc đủ lớn")
    return giong * db(-16) / math.sqrt(np.mean(giong[noi] ** 2))


def do_noi(giong):
    """0 khi im, 1 khi đang nói. Lên nhanh, xuống chậm để nhạc không nhấp nhô giữa hai chữ."""
    muc = np.sqrt(uniform_filter1d((giong ** 2).mean(1), SR // 32, mode="constant"))
    noi = (muc > db(-38)).astype(float)
    def theo(giay):
        he = math.exp(-1 / (giay * SR))
        return lfilter([1 - he], [1, -he], noi)
    return np.maximum(theo(.045) * noi, theo(.36))[:, None]


def main():
    doc = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    doc.add_argument("tap")
    doc.add_argument("--studio-out", type=Path)
    chon = doc.parse_args()
    tap = Tap(chon.tap)
    ra = (chon.studio_out or tap.goc / "am-thanh").resolve()
    if not ra.is_dir() or not ra.is_relative_to(tap.goc):
        sys.exit("Thư mục âm thanh phải nằm trong dự án")
    cfg = json.loads((tap.goc / "am-thanh/tron-am.json").read_text("utf-8-sig"))
    cues, beds, quiet = sound_cues(tap.plan)
    nhac_cfg = nhac_studio(tap.goc, tap.plan, cfg.get("nhac") or {})
    giong = lam_giong(tap, cfg.get("voice", "voice/voice-sach.wav"))
    kenh = {
        "nhac-nen": lam_nhac(tap, nhac_cfg, quiet),
        "sfx": lam_tieng_dong(tap, cfg.get("sfx", []) + cues, float(cfg.get("sfx_loc_hz", 6500))),
        "ambience": lam_moi_truong(tap, cfg.get("ambience", []) + beds),
    }
    noi = do_noi(giong)
    ha = {"nhac-nen": float(nhac_cfg.get("ha_duoi_giong_db", -6)), "sfx": -3, "ambience": -2.5}
    mix = giong + sum(song * db(ha[ten] * noi) for ten, song in kenh.items())
    # Chỉ tắt dần sau chữ cuối.
    bien_mem(mix, 0, min(.4, max(0, tap.n / SR - tap.neo["@het"])))
    dinh = np.abs(mix).max()
    if dinh > db(-1):
        mix *= db(-1) / dinh
    for ten, song in {**kenh, "mix": mix}.items():
        ghi(ra / (ten + ".wav"), song)
    (ra / "moc-da-dung.json").write_text(json.dumps(dict(
        timeline_sha256=tap.plan["hash"], dai_giay=tap.n / SR, moc=tap.neo, nhac=nhac_cfg, foley=cues, duck=quiet), ensure_ascii=False, indent=1), "utf-8")
    print(f"Đã phối {tap.n / SR:.2f} giây, {len(cues) + len(cfg.get('sfx', []))} tiếng động, đỉnh {20 * math.log10(np.abs(mix).max()):.1f} dBFS")


if __name__ == "__main__":
    main()
