# Dựng hình

## Kế hoạch một tập

`ke-hoach-v9.json` là nguồn duy nhất. Mẫu có sẵn chạy được ngay, sửa từ đó.

```json
{
  "anchors":{"dat":"Đặt xuống"},
  "duration":{"anchor":"end","offset":0.7},
  "cast":{"an":{"identity":"an-xanh"}},
  "props":{"may":{"pos":[-0.04,1.04,0.22],"owner":"an","side":"R","power":0.85}},
  "shots":[{
    "id":"cho","start":0,"room":"nha","time":"day","purpose":"Thấy điện thoại",
    "actors":{"an":{"pos":[-0.28,0,0],"expr":"neutral"}},"show":["may"],
    "camera":{"eye":[0,1.22,2.9],"look":[-0.12,1,0.1],"endEye":[0.1,1.22,2.65],"fov":40,"settle":1}
  }],
  "events":[]
}
```

- Mốc giờ nhận số giây, tên neo, hoặc `{"anchor","offset"}`. Neo là cụm chữ có đúng trong `voice/moc-chu.json`. `end` là lúc dứt lời.
- Cảnh đầu bắt đầu từ 0. Cảnh kết thúc khi cảnh sau bắt đầu.
- `actors` chỉ có người đang ở đó. `pos` và `to` tính bằng mét.
- `time`: `dawn`, `day`, `sunset`, `night`. `lamp:[x,y,z]` đặt đúng chỗ bóng đèn thấy được.
- `avoid:[[y1,y2]]` là vùng cấm phụ đề trên khung cao 1920.

## Đồ vật có tiếp xúc

Đăng ký trong `canh.js` bằng `api.prop('may',khoi,{grip,normal,ground,width,depth})`. Gốc của khối nằm ở đáy.

| Sự kiện | Trường chính |
|---|---|
| `look` | `actor`, `target` là mã vai, mã vật hoặc điểm 3D |
| `place` | `prop`, `at` là khung chạm, `to` là điểm đặt, `lead`, `release`, `arc`, `turn` |
| `pickup` | `prop`, `actor`, `at` là khung bắt đầu nâng |
| `screen` | bật tắt màn hình |

Sự kiện nào có tiếng thì gắn `sound` ngay vào nó, xem [âm thanh](am-thanh.md).

## Bối cảnh

`canh.js` xuất `build(api)`. Dựng vào `api.room(id)`. Ưu tiên theo thứ tự: mô hình có sẵn trong kho của dự án, mô hình CC0 tải thêm, rồi mới tự dựng khối. Tìm mẫu Poly Haven:

```powershell
python -I dong-co/scripts/polyhaven.py search chair --type models --goc tai-nguyen
python -I dong-co/scripts/polyhaven.py get model:<mã> --goc tai-nguyen
```

Khối tự dựng dùng `roundedV9` để có cạnh bo. Tỷ lệ theo mét thật: mặt bàn 0,75, mặt ghế 0,43, cửa cao 2,1.

## Bộ hình ảnh V14

`const d=api.dep14,g=api.room('khu')`.

| Phần | Lệnh |
|---|---|
| Nắng qua cửa | `d.nang(g,{z:-1.5,cua:[{x,y,w,h}]})`, `z` là mặt tường |
| Đèn | `d.den(g,[x,y,z],{power,ngay,dem})` |
| Sàn | `d.san(g,'xuong-ca',{w,d,pos})`, thêm `uot` 0–0.8 để phản chiếu |
| Mặt nước | `d.nuoc(g,{w,d,pos})` |
| Tiền cảnh | `d.truoc(g,'la',{pos,cao})`, còn có `hoa`, `canh` |
| Lớp xa | `d.xa(g,'pho',{z})` hoặc `nui` |
| Chuyển động nhỏ | `d.rem`, `d.la`, `d.hoi`, `d.suong`, `d.bongLa` |
| Chất liệu vật chính | `d.chat('son-mai',{size})`, còn có `dong`, `go-cu`, `giay`, `su`, `thep` |
| Cỏ, đá, chiếu | `d.co`, `d.tang`, `d.chieu` |

Sàn: `gach-bong`, `xuong-ca`, `da-am`, `gach-tau`, `via-he`, `go-sang`, `co`, `da-dat`.

Màu và nắng đặt chung ở `dep14`, ghi đè từng cảnh ở `dep`:

- `mau`: `tuoi`, `am`, `xanh`, `chieu`, `dem`.
- `nen` 0.6–0.85 là ánh sáng nền. Cảnh ngày nhạt màu thì hạ số này trước.
- `nang` 1.1–1.35, `vien` 0.8–1, `huong:[x,y,z]` là chỗ mặt trời.

Quy tắc dựng:

- Mỗi góc một loại sàn và một bảng màu.
- Mỗi khung có vật gần, người, nền xa. Máy xoay chéo 15–25 độ.
- Một vật chính mỗi tập, dựng kỹ để chịu được cận sát.
- Góc trong nhà có một nguồn sáng thấy được.
- Đừng ghi đè `scene.environmentIntensity` hay `envMapIntensity`. Làm vậy đồ vật sẽ sáng sai giờ và lệnh xuất sẽ dừng.

Nước chảy, khuấy, lắng: trường `water14` trong `mrdee.json`, `kind` là `stream`, `ice`, `stir`, `settle`.

Bánh xe quay, ngựa phi: `banhXe`, `nguaPhi`, `nuong` trong `vat-song14.js`.

## Xem ảnh thử

```powershell
node dong-co/lap-v9.mjs VIDEO/<tập>
python -I dong-co/may-chu.py . VIDEO/<tập>/_tmp_frames
node dong-co/chup.mjs "http://127.0.0.1:8766/VIDEO/<tập>/video.html" VIDEO/<tập>/duyet-hinh 0.7 2.5
node dong-co/chup-canh.mjs "http://127.0.0.1:8766/VIDEO/<tập>/video.html" VIDEO/<tập>/duyet-hinh/lan-1
python -I dong-co/scripts/luoi_khung.py VIDEO/<tập>/duyet-hinh/lan-1 --cot 5
```

Máy chủ chạy ở cửa sổ riêng. Ảnh duyệt luôn chụp từ `video.html`, đừng làm trang xem riêng, vì hình sẽ khác phim.

Máy kiểm, chạy trước khi gửi hình:

```powershell
node dong-co/mrdee/soi-khop14.mjs VIDEO/<tập>
node dong-co/mrdee/do-phim14.mjs VIDEO/<tập>
```

Máy báo tay hụt vật, khuỷu giật, chân lún hoặc hở đất, mông không chạm ghế, tay chân lòi khỏi vải, khung đen. Máy không thay được mắt: phóng to từng cảnh ngồi, cầm, đi.
