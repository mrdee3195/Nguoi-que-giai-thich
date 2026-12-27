// Chụp mỗi cảnh một ảnh và các mốc chạm để duyệt cả phim. © 2026 MrDee.
//   node dong-co/chup-canh.mjs <url video.html> <thư mục ảnh>
// Ghép thành một tấm bằng dong-co/scripts/luoi_khung.py.
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {moTrinhDuyet, moVideo} from './trinh-duyet.mjs';
import {preflight} from './phien-ban.mjs';

const [url, out] = process.argv.slice(2);
const plan = preflight(url);
if (!plan) throw Error('Cần tập có timeline-v9.json');
await mkdir(out, {recursive: true});

const viec = plan.shots.map((s, i) => {
  // Giữa cảnh, nhưng cảnh dài thì lấy trong bốn giây đầu, lúc hành động chính đã rõ.
  const giua = (s.a + Math.min(s.b, s.a + 120)) / 60;
  return {ten: `s${String(i).padStart(3, '0')}_${giua.toFixed(2)}`, giay: giua};
});
plan.review.forEach((r, i) => viec.push({
  ten: `c_${String(i).padStart(3, '0')}_${r.label.replace(/[^\w-]/g, '_')}_f${r.frame}`, giay: r.frame / 30
}));

const b = await moTrinhDuyet();
try {
  const trang = await moVideo(b, url);
  for (const {ten, giay} of viec) {
    const proof = await trang.evaluate(async t => {
      window.__v9Frame = null;
      await window.renderAt(t);
      return window.__v9Frame;
    }, giay);
    const dung = proof && proof.engine === plan.engine && (!plan.v10 || proof.v10) && Math.abs(proof.frame - giay * 30) <= 1;
    if (!dung) throw Error('Không xác nhận được khung vừa vẽ ở ' + ten);
    await trang.screenshot({path: join(out, ten + '.png')});
  }
  console.log('Đã chụp', viec.length, 'ảnh vào', out);
} finally {
  await b.close();
}
