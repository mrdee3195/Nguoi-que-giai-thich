# Nhân vật

Mã vẽ: `dong-co/character.js`. Tóc và đạo cụ cầm tay: `dong-co/nhan-vat-chung.js`. Chiều dài trong mã tính theo `D`, đường kính đầu, 1 D là 50 cm.

Xem nhanh cả dàn vai bằng `xem-nhan-vat.html` trong thư mục tập: bật máy chủ `python -I dong-co/may-chu.py . VIDEO/<tập>/_tmp_frames` rồi mở `http://127.0.0.1:8766/VIDEO/<tập>/xem-nhan-vat.html`.

## Khai báo vai

Trong `cast.js`, khóa của `window.CAST` là mã vai. `cast` trong kế hoạch dùng đúng mã đó, `identity` là mô tả nhận diện và phải khác nhau.

```js
window.CAST={
  an:{name:'An',build:'normal',seed:21,shoes:'#282637',body:{color:'#416795',dark:'#202638'}}
};
```

- `build`: `kid`, `thin`, `normal`, `round`. `foot` là chiều cao hông, mặc định 2.68. `bodyW` chỉnh bề ngang thân.
- Hàm vẽ thêm: `clothes`, `clothesBack`, `hairTop`, `hairBackView`, `hat`, `neckFront`. Hàm nhận `ctx` và `D`, tự trả lại trạng thái nét vẽ.
- Phân biệt vai bằng tóc, dáng và một món đồ, đừng chỉ đổi màu áo.

**Biểu cảm** (`expr`): `neutral`, `blink`, `happy`, `laugh`, `smug`, `surprised`, `awe`, `worried`, `angry`, `sad`, `thinking`, `peaceful`, `tired`.

## Quần áo

Hai cách, dùng cách nào cũng xem cả mặt trước, sau, lúc cúi và lúc với tay.

**Bộ may riêng.** `video.html` nạp sẵn `may14.js`. Trong `cast.js`, sau khi có `window.CAST`:

```js
const {may,quan,vay,mu,hoa,tron,coTronLen}=window.May14;
may('an',{kieu:'Áo thun xanh, quần dài be',tay:{mau:'#5fae6b',tayDai:true},than(k,sau){/* thân áo */},duoi(k,f,sau){/* quần */}});
```

**Tủ đồ Studio.** Thẻ **Nhân vật**: áo trong, lớp giữa, áo ngoài, quần, váy, bộ phối sẵn, tóc, kính, đồng hồ, vòng. Lưu vào `mrdee.json` theo từng cảnh.

```json
{"version":11,"shots":{"C01":{"actors":{"an":{"shirt":"collar","color":"#f2e5cf","middle":"vest","middleColor":"#326376","pants":"suit","watch":"classic"}}}}}
```

- Quần dài chạm giày. Váy phủ ngoài chân.
- Cảnh liền nhau trong cùng tình huống giữ nguyên bộ đồ, kể cả cảnh máy trượt.
- Thêm mẫu cắt mới thì chạy `node dong-co/mrdee/do-vai14.mjs`, kết quả phải là 0 chỗ lỗi.

**Giày ảnh.** `giay:'chay-trang'`. Có sẵn `vai-xanh`, `do-trang`, `di-bo-reu`, `chay-trang`, `vai-cu-xam`. Trẻ con thêm `giayCo:1.3`. Giày riêng: `May14.napGiay({ten:{anh,truoc,dai,ngang}})`.

## Khớp người

Tập mới bật sẵn `"khop14":1` và `"dang14":1`. Viết diễn xuất trong `api.perform10`.

- **Tay không giãn.** Vật gần thì khuỷu gập, vật xa thì người nghiêng tối đa khoảng 14 độ. Vẫn hụt thì dời vai lại gần, đừng kéo tay.
- **Cầm vật 3D.** Vật khai `owner` trong kế hoạch thì tay tự nắm. Muốn tự đặt: `api.khop14.cham(ctx,'R',[x,y,z],{vat})`. Chỉ chạm, không nắm: `nam:false`.
- **Đi ngang.** Vai có `to` tự xoay người về phía đi. Muốn giữ mặt nhìn thẳng: `"xoay14":false`. Khi nối sang cảnh trượt, cho vai đứng lại trước mép cắt hoặc tắt xoay, nếu không người sẽ quay đột ngột.
- **Gối.** Hạ `st.foot` hoặc nhấc `liftL`, `liftR`, máy tự tính chỗ đầu gối. Đẩy, kéo, tiếp đất đều phải khuỵu gối.
- **Ngồi xe, cưỡi ngựa.** `api.khop14.ngoi(ctx,{yen,chan,tay:{L,R},mat,truoc})`. Xe máy thêm `xoay:1.6,giau:'khong'`.
- **Ngồi bậc.** `api.khop14.ngoiBac(ctx,{bac:[x,y,z],san,mat})`. **Leo thang:** `thangDeu`, `buocThang` rồi `api.khop14.leo`.
- **Nằm giường.** `api.khop14.nam(ctx,{hong,dau,t,giuong})`, máy nhìn xuống khoảng 65 độ.
- **Chống hông.** `api.khop14.chongHong(ctx,{ben:'L',k})`.
- **Điện thoại trên bàn.** `phoneHands` trong `arms14.js`.

Khung cầm cốc: quai hướng về người và phía máy, bàn tay trước quai. Màn hình và trang sách quay về mắt người cầm.

**Nhịp diễn** nằm ở `nhip14.js`: `roi`, `nem`, `chong`, `daVuot`, `tre`, `nang`. Lấy đà 2–4 khung, vượt đích 5–15% rồi lắng. Phản ứng đến sau nguyên nhân 1–3 khung.

## Thoại

`speech:[[t0,t1]]` cho đoạn vai đang nói. `v11.softSpeech:true` giữ miệng mở nhỏ. Vai cười lớn hoặc hét thì đặt `softSpeech:false` ở vai đó trong cảnh.

## Kho động tác

Trong Studio: vai → **Biểu cảm và hành động** → **Kho động tác V14**. Hoặc ghi vào `mrdee.json`:

```json
{"action14":{"code":"D23","speed":1,"start":0,"loop":false,"props":true}}
```

| Mã | Động tác |
|---|---|
| T01, T01A, T01B | Đi ngang, đi tới máy, đi xa |
| T02–T06 | Quan sát, giơ tay gật đầu, ngồi ghế, lên bậc, xuống bậc |
| D01–D06 | Nhấc thìa, cầm cốc, đẩy kéo hộp, nhấn nút, bê thùng, vặn nắp |
| D07–D12 | Nhặt, thả, ném, đỡ bóng, đưa hộp, nhận hộp |
| D13–D15C | Mở cửa, kéo ngăn, bấm, nghe, lướt điện thoại |
| D17, D18 | Rót nước, uống nước |
| D19–D24 | Nhấc tạ, kéo thùng, đẩy thùng, tuột tay, rơi điện thoại, thử lại |
| N01–N05 | Vấp, ngã ngửa, nhún nhảy, ngồi bệt, đứng dậy |
| N06–N09 | Ngồi xuống ghế, đứng lên, nằm xuống, ngồi dậy |
| N10, N11 | Nhảy bậc thang (`bac`, `rong`, `cao`), nhảy nhún (`lan`) |

Bài D dài 5 giây, bài T dài 6 giây ở tốc độ 1. `speed` từ 0.1 đến 6. Mỗi vai một mã trong một cảnh, đừng chồng thêm hành động tay khác. Bài đã có di chuyển thì không thêm `to`. N08 nằm giường thì `st.y` bằng mặt nệm. N02 cần khoảng 1,6 m trống phía sau.
