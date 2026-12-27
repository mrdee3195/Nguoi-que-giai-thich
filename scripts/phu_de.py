"""Phụ đề ASS theo lời đọc gốc và mốc giọng của tập. © 2026 MrDee.

    python -I phu_de.py <thư mục voice của tập> <tệp .ass> [tu-su|nhanh]

tu-su   cụm trọn ý ở vùng dưới, hợp lời kể bình thản. Mặc định.
nhanh   một hoặc hai chữ mỗi nhịp, chữ to đậm, hợp phim nhịp gấp.

Tùy chọn trong thư mục voice:
  ngat-phu-de.json   [số thứ tự chữ bắt đầu cụm mới, ...] khi muốn tự chọn chỗ ngắt
  chu-to.json        [{"tu":[chữ đầu, chữ cuối], "den":giây tắt, "nhan":"dòng nhỏ", "chu":"dòng một / dòng hai"}]
"""
import difflib
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from nhip_v9 import caption_y, chunks_vi, reading_starts, timeline

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")

KIEU = {
    # tên: phông, cỡ, viền, bóng, chỗ đứng mặc định, thời gian giữ thêm
    "tu-su": dict(phong="Segoe UI Semibold", co=56, vien=3.5, bong=1.5, y=1600, giu=.65),
    "nhanh": dict(phong="Lilita One", co=84, vien=7.5, bong=3, y=1480, giu=.45),
}
COT = ("Name Fontname Fontsize PrimaryColour SecondaryColour OutlineColour BackColour Bold Italic Underline StrikeOut "
       "ScaleX ScaleY Spacing Angle BorderStyle Outline Shadow Alignment MarginL MarginR MarginV Encoding").split()


def tron(chu):
    chu = unicodedata.normalize("NFD", chu.lower().replace("đ", "d"))
    return "".join(c for c in chu if c.isascii() and c.isalnum())


def gio(giay):
    phan = max(0, round(giay * 100))
    phut, phan = divmod(phan, 6000)
    return f"{phut // 60}:{phut % 60:02d}:{phan // 100:02d}.{phan % 100:02d}"


def kieu_chu(ten, phong, co, vien, bong, mau="&H00F4EFE6", neo=2, dam=0):
    gia = dict.fromkeys(COT, 0) | dict(Name=ten, Fontname=phong, Fontsize=co, PrimaryColour=mau, SecondaryColour=mau,
        OutlineColour="&H0018151B", BackColour="&H78000000", Bold=dam, ScaleX=100, ScaleY=100, BorderStyle=1,
        Outline=vien, Shadow=bong, Alignment=neo, MarginL=80, MarginR=80, Encoding=1)
    return "Style: " + ",".join(str(gia[c]) for c in COT)


def dong(a, b, ten, chu, lop=0):
    return f"Dialogue: {lop},{gio(a)},{gio(b)},{ten},,0,0,0,,{chu}"


def dung_chinh_ta(words, van):
    """Chữ hiển thị lấy theo lời đọc đã duyệt. Trả về một chuỗi cho mỗi mốc, mốc thừa thì rỗng."""
    goc = re.sub(r"\[.*?\]|<.*?>", " ", van).split()
    ra = [w["w"] for w in words]
    so = difflib.SequenceMatcher(None, [tron(w) for w in ra], [tron(w) for w in goc], autojunk=False)
    for viec, a, b, c, d in so.get_opcodes():
        if b - a == d - c:
            ra[a:b] = goc[c:d]
        elif viec == "replace":
            ra[a:b] = [" ".join(goc[c:d])] + [""] * (b - a - 1)
    return ra


def cum_nhanh(items):
    """Ghép hai chữ ngắn đọc liền nhau, không vượt dấu câu."""
    ra = []
    for it in items:
        truoc = ra[-1] if ra else None
        if (truoc and len(truoc) == 1 and truoc[0]["w"][-1].isalnum() and it["s"] - truoc[0]["e"] < .22
                and len(truoc[0]["w"]) + len(it["w"]) <= 10):
            truoc.append(it)
        else:
            ra.append([it])
    return ra


def chia_cum(items, kieu, tep_ngat):
    if kieu == "nhanh":
        return cum_nhanh(items)
    if not tep_ngat.is_file():
        return chunks_vi(items)
    moc = json.loads(tep_ngat.read_text("utf-8-sig"))
    if not isinstance(moc, list) or any(type(i) is not int or not 0 < i < len(items) for i in moc) or moc != sorted(set(moc)):
        raise ValueError("ngat-phu-de.json cần các số thứ tự chữ tăng dần")
    bien = [0, *moc, len(items)]
    return [c for a, b in zip(bien, bien[1:]) for c in chunks_vi(items[a:b])]


def the_chu_to(tep, words, chu):
    """Câu mang về hiện chữ to ở vùng trên, thay phụ đề thường của đúng những chữ ấy."""
    if not tep.is_file():
        return [], [], set()
    the, dongs, an = json.loads(tep.read_text("utf-8-sig")), [], set()
    het = -1
    for t in the:
        a, b = t["tu"]
        if not het < a <= b < len(words) or not words[a]["s"] < t["den"]:
            raise ValueError("Sai mốc chữ to " + str(t))
        if tron(t["chu"].replace("/", "")) != tron("".join(chu[a:b + 1])):
            raise ValueError("Chữ to khác lời đọc: " + t["chu"])
        het = b
        an.update(range(a, b + 1))
        hang, tu, den = t["chu"].split(" / "), max(0, words[a]["s"] - .12), t["den"]
        day = 275 + 98 * (len(hang) - 1)
        # Nền tối mềm sau chữ, để chữ rõ trên trời sáng.
        dongs.append(dong(tu, den, "To", r"{\an7\pos(0,0)\bord0\shad0\blur55\1c&H140A08&\1a&H66&\fad(200,200)\p1}"
                          f"m -200 -200 l 1280 -200 1280 {day} -200 {day}"))
        if t.get("nhan"):
            dongs.append(dong(tu, den, "ToNhan", r"{\pos(540,114)\fad(200,220)}" + t["nhan"], 6))
        dongs += [dong(tu, den, "To", rf"{{\pos(540,{200 + 98 * i})\fad(200,220)}}{h}", 6) for i, h in enumerate(hang)]
    kieu = [kieu_chu("To", "Segoe UI Black", 86, 5, 2, "&H00F2FBFF", 5), kieu_chu("ToNhan", "Segoe UI Semibold", 48, 3.5, 1, "&H0085D7FF", 5)]
    return kieu, dongs, an


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    voice, ra = Path(sys.argv[1]), Path(sys.argv[2])
    plan = timeline(voice.parent)
    if not plan:
        sys.exit("Tập chưa có timeline-v9.json")
    kieu = sys.argv[3] if len(sys.argv) > 3 else plan.get("captions", "tu-su")
    if kieu not in KIEU:
        sys.exit("Kiểu phụ đề: " + ", ".join(KIEU))
    k = KIEU[kieu]
    words = json.loads((voice / "moc-chu.json").read_text("utf-8-sig"))
    chu = dung_chinh_ta(words, (voice / "loi-doc.txt").read_text("utf-8-sig"))
    them_kieu, dongs, an = the_chu_to(voice / "chu-to.json", words, chu)
    items = [dict(w=c, s=float(w["s"]), e=float(w["e"]), i=i) for i, (c, w) in enumerate(zip(chu, words)) if c]
    cums = [[it for it in c if it["i"] not in an] for c in chia_cum(items, kieu, voice / "ngat-phu-de.json")]
    cums = [c for c in cums if c]
    het = plan["frames"] / 30
    vao = reading_starts(cums) if kieu == "tu-su" else [c[0]["s"] for c in cums]
    ghi = []
    for i, c in enumerate(cums):
        a = vao[i]
        b = min(c[-1]["e"] + k["giu"], het, vao[i + 1] if i + 1 < len(cums) else het)
        if round(a, 2) >= round(b, 2):
            raise ValueError(f"Mốc chữ chồng tại {a}s")
        cau = " ".join(it["w"] for it in c).rstrip(",;:")
        y = caption_y(plan, a, b, k["y"])
        dongs.append(dong(a, b, "Loi", rf"{{\an2\pos(540,{y})" + (r"\fad(140,140)}" if kieu == "tu-su" else "}") + cau))
        nhip = round(len(cau) / (b - a), 1)
        ghi.append(dict(s=a, e=b, y=y, text=cau, cps=nhip, review=nhip > 20))
    kieu_loi = kieu_chu("Loi", k["phong"], k["co"], k["vien"], k["bong"], "&H00F4EFE6" if kieu == "tu-su" else "&H00FFFFFF")
    ra.write_text("\n".join([
        "[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "WrapStyle: 2", "",
        "[V4+ Styles]", "Format: " + ", ".join(COT), kieu_loi, *them_kieu, "",
        "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text", *dongs, ""]), "utf-8")
    Path(str(ra) + ".json").write_text(json.dumps(dict(
        timeline_sha256=plan["hash"], ass_sha256=hashlib.sha256(ra.read_bytes()).hexdigest(), events=ghi), ensure_ascii=False, indent=2), "utf-8")
    print(f"{len(cums)} cụm phụ đề kiểu {kieu}, {sum(g['review'] for g in ghi)} cụm đọc nhanh hơn 20 ký tự mỗi giây, {ra}")


if __name__ == "__main__":
    main()
