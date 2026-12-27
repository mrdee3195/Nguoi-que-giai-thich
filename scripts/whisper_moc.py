"""Lấy mốc từng chữ của giọng đọc có sẵn. © 2026 MrDee.

    python -I whisper_moc.py <thư mục tập> [--giong voice/voice-sach.wav] [--co medium] [--tieng vi]

Ghi voice/moc-chu.json dạng [{"w","s","e","role","line"}]. Whisper có thể nghe sai chữ, nên khi tập có
voice/loi-doc.txt thì chữ lấy theo lời đọc, Whisper chỉ cho thời gian. Giọng tạo bằng giong_v10.py đã có mốc sẵn.
"""
import sys
import argparse
import difflib
import json
import re
import unicodedata
from pathlib import Path

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")


def tron(chu):
    chu = unicodedata.normalize("NFD", chu.lower().replace("đ", "d"))
    return re.sub(r"[^a-z0-9]", "", chu)


def nghe(tep, co, tieng):
    from faster_whisper import WhisperModel
    from faster_whisper.audio import decode_audio
    song = decode_audio(str(tep), sampling_rate=16000)
    loi = None
    for may, kieu in (("cuda", "float16"), ("cpu", "int8")):
        try:
            doan, _ = WhisperModel(co, device=may, compute_type=kieu).transcribe(song, language=tieng, word_timestamps=True)
            return [(w.word.strip(), w.start, w.end) for d in doan for w in d.words]
        except (RuntimeError, ValueError, OSError) as exc:
            loi = exc
            print(f"Không chạy được trên {may}: {str(exc)[:100]}")
    raise SystemExit(f"Không nhận dạng được giọng: {loi}")


def theo_loi_doc(nghe_duoc, loi):
    """Gán thời gian nghe được cho từng chữ của lời đọc. Chỗ nghe thiếu thì chia đều khoảng trống."""
    ra = [None] * len(loi)
    khop = difflib.SequenceMatcher(None, [tron(w) for w, _, _ in nghe_duoc], [tron(w) for w in loi], autojunk=False)
    for a, b, n in khop.get_matching_blocks():
        for k in range(n):
            ra[b + k] = nghe_duoc[a + k][1:]
    lech = sum(x is None for x in ra)
    i = 0
    while i < len(ra):
        if ra[i] is not None:
            i += 1
            continue
        j = i
        while j < len(ra) and ra[j] is None:
            j += 1
        dau = ra[i - 1][1] if i else 0.0
        cuoi = ra[j][0] if j < len(ra) else max(nghe_duoc[-1][2], dau + .2 * (j - i))
        buoc = max(cuoi - dau, .01 * (j - i)) / (j - i)
        for k in range(i, j):
            ra[k] = (dau + buoc * (k - i), dau + buoc * (k - i + 1))
        i = j
    return ra, lech


def main():
    doc = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    doc.add_argument("tap", type=Path)
    doc.add_argument("--giong", default="voice/voice-sach.wav")
    doc.add_argument("--co", default="medium")
    doc.add_argument("--tieng", default="vi")
    chon = doc.parse_args()
    ket = nghe(chon.tap / chon.giong, chon.co, chon.tieng)
    if not ket:
        raise SystemExit("Không nghe thấy lời nào")
    van = chon.tap / "voice/loi-doc.txt"
    chu, moc = [w for w, _, _ in ket], [(s, e) for _, s, e in ket]
    if van.is_file():
        chu = [w for w in van.read_text("utf-8-sig").split() if tron(w)]
        moc, lech = theo_loi_doc(ket, chu)
        print(f"{len(chu)} chữ, {lech} chữ phải ước lượng thời gian")
    ra = [dict(w=w, s=round(s, 3), e=round(e, 3), role="narrator", line=0) for w, (s, e) in zip(chu, moc)]
    (chon.tap / "voice/moc-chu.json").write_text(json.dumps(ra, ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(f"Lời kết thúc ở giây {ra[-1]['e']}")


if __name__ == "__main__":
    main()
