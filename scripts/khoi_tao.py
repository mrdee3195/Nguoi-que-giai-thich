"""Khởi tạo và kiểm tra dự án video người que giải thích. © 2026 MrDee.

    python -I khoi_tao.py kiem-tra                     xem máy còn thiếu công cụ gì
    python -I khoi_tao.py du-an <thư mục dự án>        chép bộ dựng vào <dự án>/dong-co, tạo cau-hinh.json
    python -I khoi_tao.py tai-nguyen <thư mục dự án>   tải phông chữ, bầu trời và chất liệu CC0 của Poly Haven, khoảng 130 MB
    python -I khoi_tao.py video <thư mục dự án> <NN-ten-video>   tạo tập mới từ mẫu

Chạy được cả từ thư mục skill lẫn từ <dự án>/dong-co/scripts.
"""
import importlib.util
import json
import re
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")

DAY = Path(__file__).resolve().parent
TRONG_DU_AN = DAY.parent.name == "dong-co"
MAY = DAY.parent if TRONG_DU_AN else DAY.parent / "assets/dong-co"
MAU = DAY.parent / "mau" if TRONG_DU_AN else DAY.parent / "assets/mau"
SERIES = "giai-thich"
THU_VIEN = {"numpy": "numpy", "scipy": "scipy", "soundfile": "soundfile", "PIL": "pillow", "cv2": "opencv-python", "faster_whisper": "faster-whisper"}
BO_QUA = shutil.ignore_patterns("node_modules", "__pycache__", "*.pyc")


def json_dep(du_lieu):
    return json.dumps(du_lieu, ensure_ascii=False, indent=2) + "\n"


def ghi_moi(tep, chu):
    tep.parent.mkdir(parents=True, exist_ok=True)
    with tep.open("x", encoding="utf-8", newline="\n") as f:
        f.write(chu)


def kiem_tra():
    thieu = []

    def bao(ten, duoc, cach_cai):
        print(("có    " if duoc else "THIẾU ") + ten)
        if not duoc:
            thieu.append(cach_cai)

    for ten, cai in (("node", "Node.js 20 trở lên: https://nodejs.org"), ("npm", "npm đi kèm Node.js"),
                     ("ffmpeg", "ffmpeg có libass: https://ffmpeg.org"), ("ffprobe", "ffprobe đi kèm ffmpeg")):
        bao(ten, shutil.which(ten), cai)
    for goi, ten in THU_VIEN.items():
        bao("python " + ten, importlib.util.find_spec(goi), "python -m pip install " + ten)
    if (MAY / "node_modules/puppeteer-core").is_dir():
        thu = f"import('{(MAY / 'trinh-duyet.mjs').as_uri()}').then(m=>m.timTrinhDuyet())"
        bao("Chrome hoặc Edge", subprocess.run(["node", "-e", thu], capture_output=True).returncode == 0, "Google Chrome hoặc Microsoft Edge")
    else:
        print("chưa  Chrome hoặc Edge, kiểm lại trong dự án sau khi chạy npm ci")
    if thieu:
        sys.exit("\nCần cài:\n  " + "\n  ".join(thieu))
    print("\nĐủ công cụ.")


def du_an(goc):
    if TRONG_DU_AN:
        sys.exit("Tạo dự án mới bằng khoi_tao.py trong thư mục skill")
    dich = goc / "dong-co"
    shutil.copytree(MAY, dich, dirs_exist_ok=True, ignore=BO_QUA)
    shutil.copytree(DAY, dich / "scripts", dirs_exist_ok=True, ignore=BO_QUA)
    shutil.copytree(MAU, dich / "mau", dirs_exist_ok=True)
    shutil.copyfile(MAY.parent / "MrDee Studio.cmd", goc / "MrDee Studio.cmd")
    for ten in ("VIDEO", "tai-nguyen"):
        (goc / ten).mkdir(exist_ok=True)
    cau_hinh = goc / "cau-hinh.json"
    if not cau_hinh.exists():
        ghi_moi(cau_hinh, json_dep({
            "dong_co": "threejs-v9", "anh_sang": "v9",
            "v9": {"engine": "dong-co/v9.js", "timeline": "timeline-v9.json", "fps": 30, "output": [1080, 1920],
                   "series": {SERIES: {"voice": "giong", "captions": "tu-su"}}, "legacy": []},
            "giong": {"nen_tang": "elevenlabs", "voice_name": "", "voice_id": "", "model_id": "eleven_v3", "language_code": "vi"},
            "nhac": {},
        }))
    print(f"Đã chép bộ dựng vào {dich}\nTiếp theo, trong thư mục đó: npm ci\nRồi: python -I dong-co/scripts/khoi_tao.py tai-nguyen .")


def tai_nguyen(goc):
    chu = goc / "tai-nguyen/fonts/LilitaOne-Regular.ttf"
    if not chu.is_file():
        chu.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen("https://raw.githubusercontent.com/google/fonts/main/ofl/lilitaone/LilitaOne-Regular.ttf", timeout=60) as r:
            chu.write_bytes(r.read())
        print("  got  phông Lilita One (giấy phép OFL)")
    lenh = [sys.executable, "-I", "-X", "utf8", str(DAY / "polyhaven.py")]
    sys.exit(subprocess.run([*lenh, "co-ban", "--goc", str(goc / "tai-nguyen")]).returncode)


def nhac_mac_dinh(goc, tap):
    spec = importlib.util.spec_from_file_location("nhac_nen", DAY / "nhac_nen.py")
    mo = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mo)
    return mo.mac_dinh(tap, SERIES)


def video(goc, ten):
    if not re.fullmatch(r"[\w][\w -]*", ten):
        sys.exit("Tên tập chỉ gồm chữ, số, gạch nối, ví dụ 01-vi-sao-hanh-cay-mat")
    if not (goc / "dong-co/lap-v9.mjs").is_file():
        sys.exit("Thư mục này chưa có bộ dựng. Chạy lệnh du-an trước.")
    tap = goc / "VIDEO" / ten
    if tap.exists() and any(tap.iterdir()):
        sys.exit(f"Tập {tap} đã có dữ liệu, giữ nguyên")
    shutil.copytree(MAU / SERIES, tap, dirs_exist_ok=True)
    for con in ("voice", "am-thanh/sfx", "am-thanh/nhac", "duyet-hinh", "BAN-CUOI"):
        (tap / con).mkdir(parents=True, exist_ok=True)
    # Tập giữ riêng bản tay này, động cơ đổi về sau thì phim đã duyệt vẫn y nguyên.
    shutil.copyfile(goc / "dong-co/mrdee/arms14.js", tap / "arms14.js")
    ghi_moi(tap / "mrdee.json", '{"version":11,"shots":{}}\n')
    ghi_moi(tap / "project.mrdee", json_dep({"version": 12, "title": ten, "engine": 11, "mediaRoot": f"VIDEO/{ten}", "media": {}}))
    ghi_moi(tap / "am-thanh/tron-am.json", json_dep({"voice": "voice/voice-sach.wav", "nhac": nhac_mac_dinh(goc, tap), "sfx": []}))
    subprocess.run(["node", str(goc / "dong-co/lap-v9.mjs"), str(tap)], check=True, stdout=subprocess.DEVNULL)
    print("Đã tạo", tap)


def main():
    lenh, *con = sys.argv[1:] or [""]
    viec = {"kiem-tra": (kiem_tra, 0), "du-an": (du_an, 1), "tai-nguyen": (tai_nguyen, 1), "video": (video, 2)}
    if lenh not in viec or len(con) != viec[lenh][1]:
        sys.exit(__doc__)
    ham, _ = viec[lenh]
    ham(*[Path(con[0]).resolve(), *con[1:]] if con else [])


if __name__ == "__main__":
    main()
