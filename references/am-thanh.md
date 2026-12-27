# Âm thanh

## Lời đọc

`voice/loi-doc.txt` chỉ có lời, không đề mục. Lời này là bản gốc cho phụ đề.

**Có sẵn tệp giọng.** Đặt WAV vào `voice/voice-sach.wav`, rồi lấy mốc từng chữ:

```powershell
python -I dong-co/scripts/whisper_moc.py VIDEO/<tập>
```

Lần đầu Whisper tự tải mô hình. Chạy được trên CPU, có GPU thì nhanh hơn. Đọc lại `voice/moc-chu.json` ở các từ dùng làm neo.

**Tạo bằng ElevenLabs.** Điền `giong.voice_id` trong `cau-hinh.json`. Khóa đặt ở biến môi trường `ELEVENLABS_API_KEY` trên máy, không ghi vào tệp. Viết `voice/thoai.json`:

```json
{"voices":{"khach":"mã-giọng"},"lines":[{"role":"narrator","text":"Câu dẫn."},{"role":"khach","text":"Câu thoại.","pauseBefore":0.3}],"tail":1.2}
```

```powershell
python -I dong-co/scripts/giong_v10.py VIDEO/<tập>
python -I dong-co/scripts/giong_v10.py VIDEO/<tập> --create --max-chars 900
```

Lệnh đầu chỉ đếm ký tự, chưa tốn tiền. Báo số đó và **chờ người dùng đồng ý** rồi mới chạy lệnh sau. Câu đã tạo nằm trong `voice/cache`, sửa một câu chỉ tính tiền câu đó.

Giọng xong thì đổi mốc giây tạm trong kế hoạch thành neo chữ, chạy lại `lap-v9.mjs`.

## Tiếng động

Tiếng của một hành động gắn thẳng vào sự kiện, nên luôn rơi đúng khung chạm:

```json
{"id":"cham","kind":"place","at":"dat","prop":"may","actor":"an","to":[0.08,0.79,0.29],
 "sound":{"file":"am-thanh/sfx/go.wav","db":-18,"pan":-0.2,"distance":1.3},"duck":{"before":0.2,"after":0.65,"db":-14}}
```

- Khai một lần duy nhất, đừng ghi thêm vào `tron-am.json`.
- Ưu tiên tiếng thật: chạm, đặt, bước chân, vải. Tránh tiếng vút ở mỗi lần chuyển cảnh.
- `ambience` trong kế hoạch là tiếng nền theo bối cảnh: `start`, `end`, `file`, `db`, `fade`.

Tìm tiếng trên Freesound, sinh kèm `manifest.jsonl` ghi giấy phép:

```powershell
python -I dong-co/scripts/fetch_freesound.py am-thanh-tai 3 "wood knock" "paper rustle"
```

Âm CC BY phải ghi tên tác giả ở phần mô tả video.

## Nhạc

Bài mặc định của dự án khai trong `cau-hinh.json`: `{"nhac":{"giai-thich":{"file":"tai-nguyen/nhac/nen.mp3"}}}`. Tập nào muốn khác thì chọn trong Studio, thẻ âm thanh.

`am-thanh/tron-am.json` chỉnh chi tiết. Đầu tệp `tron_am.py` có đủ trường. Mức khởi đầu: nhạc −27 dB, hạ thêm 6 dB khi có lời, ngắt 0,25 giây trước câu trả lời.

Nghe lại bằng loa điện thoại. Nghe không rõ lời thì hạ nhạc trước, đừng tăng giọng.

## Phụ đề

```powershell
python -I dong-co/scripts/phu_de.py VIDEO/<tập>/voice VIDEO/<tập>/phu-de.ass tu-su
```

- `tu-su`: cụm trọn ý, hợp lời bình thản.
- `nhanh`: một hoặc hai chữ mỗi nhịp, phông Lilita One.
- `captions` trong kế hoạch chọn kiểu cho lúc xuất.
- `voice/ngat-phu-de.json`: tự chọn chỗ ngắt cụm.
- `voice/chu-to.json`: chữ lớn ở nửa trên cho từ khóa hoặc con số.

Đặt `avoid` ở cảnh có mặt người hoặc màn hình nằm trong vùng phụ đề.
