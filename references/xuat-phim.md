# Xuất phim và kiểm

## Studio

Bấm `MrDee Studio.cmd` ở gốc dự án, hoặc:

```powershell
node dong-co/mrdee/server.mjs --open
```

Studio chạy trên máy, không gửi dữ liệu ra ngoài. Trong đó xem phim, đổi máy, quần áo, động tác, nhạc, ghi chú từng cảnh, hoàn tác và lưu. Bản lưu có mã `studioRevision` mới thì phải duyệt lại bảng, rồi ghi nhận:

```powershell
node dong-co/mrdee/server.mjs confirm VIDEO/<tập> <studioRevision>
```

Muốn mở thành ứng dụng Windows riêng thì cài thêm Electron: `npm ci --prefix dong-co/mrdee/desktop`.

## Trước khi xuất

1. `node dong-co/lap-v9.mjs VIDEO/<tập> --check` không báo tệp cũ.
2. `ready` bằng `true` trong timeline, nghĩa là đủ năm mốc duyệt, có giọng và mốc chữ.
3. Đã xem lưới ảnh từng cảnh và phóng to cảnh ngồi, cầm, đi.
4. Rà chuyển động mà chưa dựng khung nào:

```powershell
node dong-co/mrdee/flow14.mjs VIDEO/<tập> preview
```

## Xuất

```powershell
node dong-co/mrdee/flow14.mjs VIDEO/<tập> movie
```

Một lệnh làm hết: rà chuyển động, dựng khung, phối âm, ghép phụ đề, mã hóa và kiểm MP4. Phim ra ở `VIDEO/<tập>/nhap-v14-*.mp4`, báo cáo ở `.mrdee/qa/movie-*`.

| Lệnh | Khi nào |
|---|---|
| `status` | Xem đang ở bước nào |
| `frames` | Chỉ dựng khung |
| `movie` | Dựng và ghép trọn phim |
| `existing` | Khung đã đủ, chỉ ghép lại |

- Bị ngắt giữa chừng thì chạy lại đúng lệnh cũ. Khung đã đạt được giữ nguyên.
- Mã thoát 3: máy dừng để hỏi, vì phải dựng lại hơn nửa phim. Báo người dùng số cảnh và lý do. Đồng ý thì thêm `--dung-lai-het`.
- Đừng xóa `.mrdee/cache` khi phim còn có thể sửa. Thiếu nó thì sửa một cảnh cũng phải dựng lại nhiều.
- Đừng mở hai lệnh xuất cho cùng một tập.

## Kiểm

Bước ghép tự chạy `kiem_loi_video.py` và chặn giao phim khi có khung đen, trắng, đứng hình, sai cỡ, sai số khung hoặc âm lượng lệch. Chạy riêng:

```powershell
python -I dong-co/scripts/kiem_loi_video.py <phim.mp4> <thư mục báo cáo> --timeline VIDEO/<tập>/timeline-v9.json --strict
```

Sau đó xem và nghe trọn phim ở tốc độ thật:

- [ ] Năm giây đầu có hành động
- [ ] Tay chạm vật đúng lúc có tiếng
- [ ] Không có người đổi dáng đột ngột ở chỗ nối cảnh
- [ ] Phụ đề đúng dấu, không che mặt
- [ ] Nghe rõ lời trên loa điện thoại

## Kiểm bộ dựng sau khi nâng cấp

```powershell
python -I dong-co/scripts/kiem_thu.py
python -I dong-co/scripts/kiem_thu_v14.py
node dong-co/mrdee/test.mjs
node dong-co/mrdee/test-studio.mjs
node dong-co/mrdee/test-khop14.mjs --gpu
node dong-co/mrdee/test-truot14.mjs --gpu
node dong-co/mrdee/test-dep14.mjs --gpu
node dong-co/mrdee/test-nguon14.mjs --gpu
node dong-co/mrdee/test-actions14.mjs
node dong-co/mrdee/test-arms14.mjs
node dong-co/mrdee/test-audio-check14.mjs
node dong-co/mrdee/do-vai14.mjs
```
