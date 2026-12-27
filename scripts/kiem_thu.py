"""Chạy thử trọn đường làm phim trên một tập tạm: kế hoạch, duyệt, phụ đề, phối âm, dựng, ghép, kiểm MP4. © 2026 MrDee.

    python -I dong-co/scripts/kiem_thu.py [--giu <mp4>]     chạy từ gốc dự án, sau npm ci và tai-nguyen

Giọng thử là tiếng tổng hợp trong máy. Không gọi dịch vụ ngoài. Tập tạm tự xóa.
"""
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf

sys.stdout.reconfigure(encoding="utf-8")
DAY = Path(__file__).resolve().parent
GOC = DAY.parents[1]
MAY = GOC / "dong-co"
SR = 48000


def chay(*lenh, hong=False):
    ket = subprocess.run([str(x) for x in lenh], cwd=GOC, capture_output=True, encoding="utf-8", errors="replace")
    chu = ket.stdout + ket.stderr
    if (ket.returncode != 0) != hong:
        raise AssertionError(chu[-3000:])
    return chu


def py(ten, *con, **k):
    return chay(sys.executable, "-I", "-X", "utf8", DAY / (ten + ".py"), *con, **k)


def main():
    with tempfile.TemporaryDirectory(prefix="kiem-thu-", dir=GOC / "VIDEO") as tam:
        tap = Path(tam)
        doc = lambda n: json.loads((tap / n).read_text("utf-8"))
        ghi = lambda n, x: (tap / n).write_text(x if isinstance(x, str) else json.dumps(x, ensure_ascii=False), "utf-8")
        lap = lambda *co, **k: chay("node", MAY / "lap-v9.mjs", tap, *co, **k)
        py("khoi_tao", "video", GOC, tap.name)
        py("khoi_tao", "video", GOC, tap.name, hong=True)
        assert not doc("timeline-v9.json")["ready"]
        for dich in ("createV9", "lao-tu"):
            assert dich not in (tap / "video.html").read_text("utf-8")
        print("PASS · tạo tập, không ghi đè")

        loi = "An nhìn điện thoại. Đặt xuống bàn, An thở nhẹ hẳn."
        chu, t, moc = loi.split(), .1, []
        for w in chu:
            moc.append(dict(w=w, s=round(t, 3), e=round(t + .22, 3), role="narrator", line=0))
            t += .3 + (.35 if w[-1] in ".," else 0)
        dai = 5
        ghi("voice/loi-doc.txt", loi)
        ghi("voice/moc-chu.json", moc)
        ghi("voice/doan.json", dict(frames=dai * 30, lines=[]))
        ghi("voice/thoai.json", dict(lines=[]))
        gio = np.arange(dai * SR) / SR
        noi = np.zeros_like(gio)
        for m in moc:
            noi[(gio >= m["s"]) & (gio < m["e"])] = 1
        sf.write(tap / "voice/voice-sach.wav", .1 * np.sin(2 * np.pi * 210 * gio) * noi, SR)
        sf.write(tap / "am-thanh/nhac/nen.wav", .05 * np.sin(2 * np.pi * 330 * gio), SR)
        sf.write(tap / "am-thanh/sfx/go.wav", .4 * np.exp(-gio[:9600] * 30) * np.cos(2 * np.pi * 900 * gio[:9600]), SR)
        ghi("am-thanh/tron-am.json", dict(voice="voice/voice-sach.wav", nhac=dict(file="am-thanh/nhac/nen.wav"), sfx=[]))
        kh = doc("ke-hoach-v9.json")
        kh.update(demo=False, anchors={"dat": "Đặt xuống"}, duration=dai)
        kh["events"][1].update(sound={"file": "am-thanh/sfx/go.wav", "pan": -.7}, duck={"db": -18})
        ghi("ke-hoach-v9.json", kh)
        assert "đã cũ" in lap("--check", hong=True)
        lap()
        assert not doc("timeline-v9.json")["ready"], "chưa duyệt thì không được dựng"
        kh["approved"] = dict.fromkeys(kh["approved"], True)
        ghi("ke-hoach-v9.json", kh)
        lap()
        assert doc("timeline-v9.json")["ready"]
        print("PASS · mốc giọng, cổng duyệt")

        py("phu_de", tap / "voice", tap / "thu.ass")
        note = doc("thu.ass.json")
        gon = lambda x: re.sub(r"\W", "", unicodedata.normalize("NFC", x))
        assert gon("".join(e["text"] for e in note["events"])) == gon(loi)
        py("phu_de", tap / "voice", tap / "nhanh.ass", "nhanh")
        ghi("voice/chu-to.json", [dict(tu=[4, 6], den=3.4, chu="Đặt xuống / bàn")])
        py("phu_de", tap / "voice", tap / "to.ass")
        assert "Đặt xuống" not in " ".join(e["text"] for e in doc("to.ass.json")["events"])
        (tap / "voice/chu-to.json").unlink()
        py("tron_am", tap)
        cham = doc("timeline-v9.json")["events"][1]["f"] * SR // 30
        a, _ = sf.read(tap / "am-thanh/sfx.wav")
        assert len(a) == dai * SR and np.abs(a[:cham - 600]).max() == 0 and np.abs(a[cham:cham + 4800, 0]).max() > np.abs(a[cham:cham + 4800, 1]).max() > 0
        n, _ = sf.read(tap / "am-thanh/nhac-nen.wav")
        assert np.abs(n).max() > 0
        mix, _ = sf.read(tap / "am-thanh/mix.wav")
        assert np.abs(mix).max() <= 10 ** (-1 / 20) + 1e-3
        print("PASS · phụ đề hai kiểu, chữ to, tiếng động đúng khung chạm, phối âm")

        ra = chay("node", MAY / "mrdee/finish.mjs", tap)
        phim = list(tap.glob("nhap-v14-*.mp4"))
        assert len(phim) == 1, ra[-1500:]
        qa = tap / "_qa"
        py("kiem_loi_video", phim[0], qa, "--timeline", tap / "timeline-v9.json", "--strict")
        ket = json.loads((qa / "qa-metrics.json").read_text("utf-8"))
        assert ket["blocking"] == [] and ket["frames"] == dai * 30
        ban = tap / "sao.mp4"
        shutil.copyfile(phim[0], ban)
        kiem = [phim[0], qa, "--timeline", tap / "timeline-v9.json", "--strict", "--verify", qa / "qa-metrics.json", "--doi-chieu"]
        py("kiem_loi_video", *kiem, ban)
        with ban.open("r+b") as f:
            f.seek(5000)
            f.write(b"hong")
        py("kiem_loi_video", *kiem, ban, hong=True)
        den = tap / "den.mp4"
        chay("ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=black:s=1080x1920:r=30:d=1", den)
        py("kiem_loi_video", den, tap / "_den", "--strict", hong=True)
        print("PASS · dựng", ket["frames"], "khung, ghép MP4, kiểm lỗi, đối chiếu bản sao, chặn phim đen")
        if "--giu" in sys.argv:
            shutil.copyfile(phim[0], sys.argv[sys.argv.index("--giu") + 1])


if __name__ == "__main__":
    main()
