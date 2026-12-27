"""Xếp ảnh chụp thành một tấm lưới có nhãn để duyệt cả phim trong một lần nhìn. © 2026 MrDee.

    python -I luoi_khung.py <thư mục ảnh> [--mau "s*.png"] [--cot 8] [--ra luoi.jpg]
"""
import sys
import argparse
import math
import re
from pathlib import Path

from PIL import Image, ImageDraw

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")

O = (270, 480)


def thu_tu(tep):
    """Tên có số thì xếp theo giá trị số, không theo mặt chữ."""
    return [float(so) if so else 0 for so in re.findall(r"\d+(?:\.\d+)?", tep.stem)], tep.name


def main():
    doc = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    doc.add_argument("thu_muc", type=Path)
    doc.add_argument("--mau", default="s*.png")
    doc.add_argument("--cot", type=int, default=8)
    doc.add_argument("--ra", type=Path)
    chon = doc.parse_args()
    anh = sorted(chon.thu_muc.glob(chon.mau), key=thu_tu)
    if not anh:
        doc.error(f"không có ảnh nào khớp {chon.mau} trong {chon.thu_muc}")
    cot = min(chon.cot, len(anh))
    tam = Image.new("RGB", (cot * O[0], math.ceil(len(anh) / cot) * O[1]), "#15151a")
    but = ImageDraw.Draw(tam)
    for i, tep in enumerate(anh):
        x, y = i % cot * O[0], i // cot * O[1]
        with Image.open(tep) as goc:
            tam.paste(goc.convert("RGB").resize(O, Image.Resampling.LANCZOS), (x, y))
        but.rectangle((x, y, x + 7 * len(tep.stem) + 10, y + 18), fill="#15151a")
        but.text((x + 5, y + 3), tep.stem.encode("ascii", "ignore").decode(), fill="#ffe2a8")
    ra = chon.ra or chon.thu_muc / "luoi.jpg"
    tam.save(ra, quality=88)
    print(f"{len(anh)} ảnh, {ra}")


if __name__ == "__main__":
    main()
