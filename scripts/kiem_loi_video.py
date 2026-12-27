"""Kiểm tệp MP4 trước khi giao: thông số, âm lượng, khung đen, trắng, đứng hình, nhấp nháy. © 2026 MrDee.

    python -I kiem_loi_video.py <video.mp4> <thư mục QA> [--timeline timeline-v9.json] [--strict]
        đo rồi ghi bao-cao-qa.txt, qa-metrics.json và luoi-mp4-qa.jpg. --strict trả mã 2 khi có lỗi chặn.
    ... --verify <qa-metrics.json>
        không đo lại, chỉ xác nhận báo cáo đúng tệp này và đúng bảng cảnh này.
    ... --verify <qa-metrics.json> --timeline <...> --strict --doi-chieu <bản sao.mp4>
        đối chiếu thêm bản đã chép sang nơi khác.
"""
import argparse
import hashlib
import json
import math
import re
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.path.insert(0, str(Path(__file__).resolve().parent))
DAI_LOI = 12        # số khung liên tiếp thì coi là đen, trắng hoặc đứng hình
NHO = (180, 320)


def sha(tep):
    with open(tep, "rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def chay(*lenh):
    return subprocess.run(lenh, capture_output=True, encoding="utf-8", errors="replace")


def bang_canh(tep):
    """Trả về (mã SHA của timeline, danh sách cảnh). Timeline phải khớp kế hoạch hiện tại."""
    if not tep:
        return None, []
    from nhip_v9 import timeline
    plan = timeline(tep.parent)
    if not plan or plan["hash"] != sha(tep):
        sys.exit("Timeline không khớp kế hoạch, chạy lại lap-v9.mjs")
    canh = [dict(id=s["id"], a=s["a"], b=s["b"]) for s in plan["shots"]]
    if not canh or canh[0]["a"] != 0 or any(x["b"] != y["a"] for x, y in zip(canh, canh[1:])):
        sys.exit("Các cảnh phải nối liền nhau từ khung 0")
    return plan["hash"], canh


def do_am(video):
    """LUFS cả bài, dải động và đỉnh thật theo EBU R128."""
    bao = chay("ffmpeg", "-nostdin", "-hide_banner", "-i", str(video), "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-").stderr
    cuoi = bao.rpartition("Summary:")[2]
    ra = {}
    for ten, mau in dict(lufs=r"\bI:\s+(-?[\d.]+|-inf|nan)", lra=r"\bLRA:\s+([\d.]+)", peak=r"\bPeak:\s+(-?[\d.]+|-inf)").items():
        thay = re.search(mau, cuoi)
        so = float(thay[1]) if thay else math.nan
        ra[ten] = so if math.isfinite(so) else None
    return ra


def chuoi_dai(co):
    """Gom các khung liền nhau có cờ bật thành [đầu, cuối], chỉ giữ chuỗi đủ dài."""
    ra, dau = [], None
    for i, x in enumerate([*co, False]):
        if x and dau is None:
            dau = i
        elif not x and dau is not None:
            if i - dau >= DAI_LOI:
                ra.append([dau, i - 1])
            dau = None
    return ra


def do_hinh(video, canh, so_o=20):
    """Đọc một lượt cả phim. Nhấp nháy là điểm ảnh đổi mạnh rồi quay về ngay ở khung sau, không tính qua điểm cắt."""
    mo = cv2.VideoCapture(str(video))
    tong = int(mo.get(cv2.CAP_PROP_FRAME_COUNT))
    lay = {round(x) for x in np.linspace(0, max(0, tong - 1), so_o)}
    dau_canh = {c["a"] for c in canh} or {0}
    sang, doi, nhay, luoi, truoc = [], [], [], [], []
    while True:
        duoc, anh = mo.read()
        if not duoc:
            break
        i = len(sang)
        xam = cv2.cvtColor(cv2.resize(anh, NHO, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.int16)
        if i in dau_canh:
            truoc = []
        sang.append(float(xam.mean()))
        doi.append(float(np.abs(xam - truoc[-1]).mean()) if truoc else 255.0)
        ti_le = 0.0
        if len(truoc) == 2:
            a, b = truoc
            ti_le = float(((np.minimum(abs(b - a), abs(xam - b)) > 14) & (abs(xam - a) < 6)).mean())
        nhay.append(ti_le)
        truoc = [*truoc[-1:], xam]
        if i in lay:
            o = cv2.resize(anh, (216, 384), interpolation=cv2.INTER_AREA)
            cv2.putText(o, f"{i / 30:.1f}s", (8, 24), cv2.FONT_HERSHEY_SIMPLEX, .6, (90, 230, 255), 2)
            luoi.append(o)
    mo.release()
    return np.array(sang), np.array(doi), np.array(nhay), luoi


def do_phim(video, ra, timeline, ma):
    ma_timeline, canh = bang_canh(timeline)
    luong = json.loads(chay("ffprobe", "-v", "error", "-show_streams", "-of", "json", str(video)).stdout or "{}").get("streams", [])
    hinh = next((s for s in luong if s["codec_type"] == "video"), None)
    if not hinh:
        sys.exit("Tệp không có hình")
    am = do_am(video) if any(s["codec_type"] == "audio" for s in luong) else dict(lufs=None, lra=None, peak=None)
    sang, doi, nhay, luoi = do_hinh(video, canh)
    den, trang, dung = chuoi_dai(sang < 4), chuoi_dai(sang > 250), chuoi_dai(doi < .02)
    canh = canh or [dict(id="ca-phim", a=0, b=len(sang))]
    loi = []
    if (hinh["width"], hinh["height"], hinh["r_frame_rate"]) != (1080, 1920, "30/1"):
        loi.append(f"Cần 1080x1920, 30 hình/giây, tệp này {hinh['width']}x{hinh['height']}, {hinh['r_frame_rate']}")
    if canh[-1]["b"] != len(sang):
        loi.append(f"Bảng cảnh dài {canh[-1]['b']} khung, tệp có {len(sang)} khung")
    for ten, doan in (("đen", den), ("trắng", trang), ("đứng hình", dung)):
        if doan:
            loi.append(f"Khung {ten} kéo dài tại {doan}")
    if am["lufs"] is None or am["lufs"] < -60:
        loi.append("Không có âm thanh hoặc không đo được")
    if am["peak"] is not None and am["peak"] >= 0:
        loi.append("Đỉnh âm chạm 0 dBTP")
    for c in canh:
        v = slice(c["a"], c["b"])
        if len(nhay[v]):
            c.update(sang=round(float(sang[v].mean()), 1), nhay=[int(c["a"] + i) for i in np.flatnonzero(nhay[v] > .015)])
    xem = [c["id"] for c in canh if c.get("nhay")]
    so = lambda x: "không đo được" if x is None else x
    dong = [f"Tệp: {video.name}", f"SHA-256: {ma}",
            f"Hình: {hinh['width']}x{hinh['height']}, {hinh['r_frame_rate']} hình/giây, {len(sang)} khung, {len(canh)} cảnh",
            f"Âm: {so(am['lufs'])} LUFS, dải động {so(am['lra'])} LU, đỉnh {so(am['peak'])} dBTP",
            f"Cảnh có nhấp nháy cần xem lại: {', '.join(xem) or 'không'}",
            "Lỗi chặn: " + ("; ".join(loi) or "không")]
    if am["lufs"] is not None and not -16 <= am["lufs"] <= -13:
        dong.append("Lưu ý: âm lượng ngoài khoảng -16 đến -13 LUFS")
    ra.mkdir(parents=True, exist_ok=True)
    while luoi and len(luoi) % 5:
        luoi.append(np.zeros_like(luoi[0]))
    if luoi:
        cv2.imencode(".jpg", np.vstack([np.hstack(luoi[i:i + 5]) for i in range(0, len(luoi), 5)]))[1].tofile(ra / "luoi-mp4-qa.jpg")
    (ra / "bao-cao-qa.txt").write_text("\n".join(dong) + "\n", "utf-8")
    (ra / "qa-metrics.json").write_text(json.dumps(dict(version=9, file=video.name, sha256=ma, timeline_sha256=ma_timeline,
        frames=len(sang), audio=am, black=den, white=trang, frozen=dung, shots=canh, review=xem, blocking=loi), ensure_ascii=False, indent=2), "utf-8")
    print("\n".join(dong))
    return loi


def xac_nhan(video, bao_cao, timeline, ma):
    cu = json.loads(bao_cao.read_text("utf-8"))
    if cu.get("sha256") != ma or cu.get("timeline_sha256") != (sha(timeline) if timeline else None):
        sys.exit("Báo cáo thuộc tệp hoặc bảng cảnh khác, cần đo lại")
    print("Báo cáo khớp", video.name, ma)
    return cu["blocking"]


def main():
    doc = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    doc.add_argument("video", type=Path)
    doc.add_argument("ra", type=Path)
    doc.add_argument("--timeline", type=Path)
    doc.add_argument("--strict", action="store_true")
    doc.add_argument("--verify", type=Path)
    doc.add_argument("--doi-chieu", type=Path)
    chon = doc.parse_args()
    if chon.doi_chieu and not (chon.verify and chon.timeline and chon.strict):
        doc.error("--doi-chieu cần đi cùng --verify, --timeline và --strict")
    ma = sha(chon.video)
    if chon.verify:
        loi = xac_nhan(chon.video, chon.verify, chon.timeline, ma)
    else:
        loi = do_phim(chon.video, chon.ra, chon.timeline, ma)
    if chon.doi_chieu and not loi:
        if not chon.doi_chieu.is_file() or chon.doi_chieu.samefile(chon.video) or sha(chon.doi_chieu) != ma:
            sys.exit("Bản sao thiếu, trùng chính tệp gốc hoặc khác nội dung")
        print("Bản sao giống hệt bản gốc")
    if sha(chon.video) != ma:
        sys.exit("Tệp thay đổi trong lúc kiểm")
    sys.exit(2 if loi and chon.strict else 0)


if __name__ == "__main__":
    main()
