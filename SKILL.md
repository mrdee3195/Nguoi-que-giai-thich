---
name: nguoi-que-giai-thich
description: Viết kịch bản video ngắn kiểu giải thích (một câu hỏi, một điều hay hiểu sai, một cơ chế, một ví dụ đời thường) và dựng thành phim dọc bằng người que 2D trong bối cảnh Three.js 3D với MrDee Studio V14, gồm duyệt hình, giọng, phân cảnh, âm thanh, phụ đề, kiểm lỗi và xuất MP4. Dùng khi người dùng muốn làm video giải thích, viết kịch bản người que, dựng tập, sửa cảnh hoặc xuất phim người que.
---

# Người que giải thích · MrDee Studio V14

Nhân vật là hình vẽ phẳng nét đen. Thế giới quanh họ là 3D thật, có bóng, chất liệu và máy quay. Đầu ra là MP4 1080 × 1920, 30 fps.

Trả lời người dùng bằng tiếng Việt, câu ngắn. Chạy mọi lệnh từ **thư mục gốc dự án**.

## Cài một lần

Cần Node.js 20+, Python 3.10+, FFmpeg có ffprobe trên PATH, Chrome hoặc Edge.

```powershell
python -m pip install numpy scipy soundfile pillow opencv-python faster-whisper
python -I <thư-mục-skill>/scripts/khoi_tao.py kiem-tra
python -I <thư-mục-skill>/scripts/khoi_tao.py du-an .
npm ci --prefix dong-co
python -I dong-co/scripts/khoi_tao.py tai-nguyen .
python -I dong-co/scripts/kiem_thu.py
```

Lệnh `tai-nguyen` tải khoảng 130 MB hình CC0 của Poly Haven và phông Lilita One. Lệnh cuối dựng một phim thử năm giây rồi tự xóa. Đủ bốn dòng PASS là máy sẵn sàng.

## Quy trình một tập

Mỗi mốc ⛔ phải dừng chờ người dùng duyệt. Lệnh chạy được không có nghĩa là đã duyệt.

1. **Kịch bản.** Đọc [cách viết giải thích](references/kich-ban-giai-thich.md). Kiểm chứng nguồn trước khi viết. ⛔ Chốt lời.
2. **Tạo tập.** `python -I dong-co/scripts/khoi_tao.py video . 01-ten-tap`. Lưu lời vào `VIDEO/01-ten-tap/kich-ban.md`.
3. **Mặt bằng.** Xếp các góc diễn và đường máy theo [không gian và máy](references/khong-gian-va-may.md). ⛔ Duyệt chỗ đứng và cú máy bằng bản khối.
4. **Nhân vật, đồ vật, bối cảnh.** Đọc [nhân vật](references/nhan-vat.md) và [dựng hình](references/dung-hinh.md). ⛔ Duyệt đủ ba nhóm.
5. **Giọng.** Đọc [âm thanh](references/am-thanh.md). Tạo giọng có tính phí thì báo số ký tự và chờ đồng ý.
6. **Bảng phân cảnh** theo mốc giọng thật. ⛔ Duyệt bảng.
7. **Xuất và kiểm** theo [xuất phim](references/xuat-phim.md). Xem lại chính tệp MP4 trước khi gửi.

Ghi từng lần duyệt vào `approved` trong `ke-hoach-v9.json`: `script`, `cast`, `props`, `rooms`, `board`. Thiếu một mục thì phim không xuất được. Không tự bật thay người dùng.

## Tệp trong một tập

| Tệp | Việc |
|---|---|
| `kich-ban.md` | Lời, nguồn, danh sách vai |
| `ke-hoach-v9.json` | Cảnh, vai, đồ vật, máy, sự kiện, mốc duyệt |
| `cast.js` | Dáng, tóc, quần áo từng vai |
| `canh.js` | Dựng bối cảnh và đồ vật 3D |
| `video.html` | Trang phim. Ảnh thử và phim đều vẽ từ đây |
| `mrdee.json` | Chỉnh sửa lưu từ Studio |
| `voice/`, `am-thanh/` | Giọng, mốc chữ, nhạc, tiếng động |
| `timeline-v9.json` | Máy tự lập từ kế hoạch. Không sửa tay |

Sửa gì cũng chạy lại `node dong-co/lap-v9.mjs VIDEO/<tập>`.

## Luật giữ chất lượng

- Mặt nhân vật sáng hơn nền và không bị nhoè. Tiền cảnh, tia nắng, phụ đề không phủ lên mặt.
- Chân đứng trên sàn, mông chạm ghế, tay chạm vật. Vật không tự hiện ra trong tay.
- Người đang đi, cưỡi, lái thì quay thân về phía đi.
- Sửa cảnh nào chỉ dựng lại cảnh đó rồi ghép. Lệnh xuất tự làm việc này.
- Không ghi khóa API, mật khẩu hay token vào tệp dự án.
- Chỉ dùng nhạc, tiếng động, mô hình và phông có quyền dùng. Ghi nguồn lại.

Bản quyền: xem [LICENSE](LICENSE) và [NOTICE.md](NOTICE.md).
