"""Máy chủ trong máy: phát tệp dự án cho trang video và cất khung hình trang gửi về. © 2026 MrDee.

    python -I dong-co/may-chu.py <gốc dự án> <thư mục khung> [cổng, mặc định 8766]

Chỉ nghe ở 127.0.0.1. Khung gửi bằng POST /save?name=f0000.jpg.
"""
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

for luong in (sys.stdout, sys.stderr):
    luong.reconfigure(encoding="utf-8")

TEN_KHUNG = re.compile(r"f\d{4,6}\.(jpg|png)")


class PhatVaCat(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    khung: Path

    def log_message(self, *_):
        """Không in từng yêu cầu, mỗi phim có hàng nghìn khung."""

    def tra_loi(self, ma, chu):
        than = chu.encode()
        self.send_response(ma)
        self.send_header("Content-Length", str(len(than)))
        self.end_headers()
        self.wfile.write(than)

    def do_POST(self):
        duong = urlsplit(self.path)
        ten = parse_qs(duong.query).get("name", [""])[0]
        anh = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        if duong.path != "/save" or not TEN_KHUNG.fullmatch(ten) or not anh:
            return self.tra_loi(400, "Tên khung hoặc dữ liệu không hợp lệ")
        tam = self.khung / (ten + ".tam")
        tam.write_bytes(anh)
        tam.replace(self.khung / ten)
        return self.tra_loi(200, "ok")


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    PhatVaCat.khung = Path(sys.argv[2])
    PhatVaCat.khung.mkdir(parents=True, exist_ok=True)
    cong = int(sys.argv[3]) if len(sys.argv) > 3 else 8766
    may = ThreadingHTTPServer(("127.0.0.1", cong), partial(PhatVaCat, directory=sys.argv[1]))
    print(f"http://127.0.0.1:{cong}/", flush=True)
    may.serve_forever()


if __name__ == "__main__":
    main()
