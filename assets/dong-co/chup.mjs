// Chụp vài thời điểm để soi nhanh. © 2026 MrDee.
//   node dong-co/chup.mjs <url video.html> <thư mục ảnh> <giây> [giây ...]
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {moTrinhDuyet, moVideo} from './trinh-duyet.mjs';

const [diaChi, thuMuc, ...moc] = process.argv.slice(2);
if (!moc.length) throw Error('Cần địa chỉ, thư mục ảnh và ít nhất một thời điểm tính bằng giây');
mkdirSync(thuMuc, {recursive: true});
const may = await moTrinhDuyet();
try {
  const trang = await moVideo(may, diaChi);
  for (const giay of moc.map(Number)) {
    await trang.evaluate(g => window.renderAt(g), giay);
    await trang.screenshot({path: join(thuMuc, `c_${giay}.png`)});
  }
} finally {
  await may.close();
}
