// Xuất khung hình của một video, xác nhận từng khung trước khi ghi. © 2026 MrDee.
//   node dong-co/render.mjs <url video.html> [khung đầu] [khung cuối]
// Studio gọi lệnh này qua hàng đợi, đặt thêm MRDEE_JOB và MRDEE_RANGES để dựng nhiều dải rời nhau.
import {setTimeout as nghi} from 'node:timers/promises';
import {moTrinhDuyet, ghiLoi} from './trinh-duyet.mjs';
import {preflight} from './phien-ban.mjs';

const TREO = 90; // giây không có khung mới thì coi là treo
const [url, from, to] = process.argv.slice(2), job = process.env.MRDEE_JOB;
const plan = preflight(url, true);
if (!plan) throw Error('Cần tập có timeline-v9.json đã duyệt');
let expected = Number(from ?? 0);
const cuoi = Number(to ?? plan.frames - 1);
const ranges = JSON.parse(process.env.MRDEE_RANGES || '[]');
const saiDai = () => ranges.some(([a, b], i) => ![a, b].every(Number.isSafeInteger) || a < 0 || a > b || b >= plan.frames || (i && a <= ranges[i - 1][1]));
if (ranges.length && (!plan.v11 || !job || ranges[0][0] !== expected || ranges.at(-1)[1] !== cuoi || saiDai())) throw Error('Sai dải xuất');

// Dải mở giữa phim: vẽ khung 0 trước, không lưu, để mọi trạng thái lỡ khoá theo cảnh vẽ đầu tiên giống hệt phim xuất liền.
const lam=!!plan&&expected>0;
let choLam = lam, cursor = 0, hong = null;
const goc = new URL(url).origin, cungGoc = req => job && new URL(req.url()).origin === goc;
const tenKhung = f => 'f' + String(f).padStart(4, '0') + '.jpg';

function doiChieu(proof, name) {
  if (choLam) {
    if (proof?.engine !== plan.engine || proof.frame !== 0 || name !== tenKhung(0)) throw Error('Không vẽ được khung 0 trước dải ' + expected);
    return;
  }
  const shot = plan.shots.find(s => s.a <= expected && expected < s.b);
  const khop = shot && proof && proof.engine === plan.engine && proof.frame === expected && proof.shot === shot.id
    && proof.time === (shot.studio?.time ?? shot.time) && name === tenKhung(expected)
    && (!plan.v10 || proof.v10) && (!plan.v11 || (proof.v11 && proof.v13));
  if (!khop) throw Error('Sai bộ dựng, ánh sáng hoặc số khung V9 tại ' + expected);
}

async function nhan(trang, req) {
  if (req.method() !== 'POST') {
    // Máy chủ Studio chụp lại nguồn của đúng lượt này. Đầu mục khác với x-mrdee-job để không mở đường ghi khung.
    return req.continue(cungGoc(req) ? {headers: {...req.headers(), 'x-mrdee-nguon': job}} : {});
  }
  try {
    doiChieu(await trang.evaluate(() => window.__v9Frame), new URL(req.url()).searchParams.get('name'));
    if (choLam) {
      choLam = false;
      return await req.respond({status: 200, body: 'ok'});
    }
    expected = expected === ranges[cursor]?.[1] && cursor + 1 < ranges.length ? ranges[++cursor][0] : expected + 1;
    await req.continue(cungGoc(req) ? {headers: {...req.headers(), 'x-mrdee-job': job}} : {});
  } catch (e) {
    hong = e.message;
    await req.abort().catch(() => {});
  }
}

async function doiXong(trang) {
  let thay = '', moc = Date.now();
  for (;;) {
    if (hong) throw Error('Dừng xuất · ' + hong);
    const nay = await trang.title();
    if (nay === 'done') return;
    if (nay.startsWith('error:')) throw Error('Dừng xuất · ' + nay);
    if (nay !== thay) {
      [thay, moc] = [nay, Date.now()];
      const so = Number(nay.split(' ')[1]);
      if (so && !(so % 150)) console.log('Đã vẽ tới khung', so);
    } else if (Date.now() - moc > TREO * 1000) throw Error(`Không có khung mới trong ${TREO} giây, dừng ở ${thay || 'lúc mở trang'}`);
    await nghi(120);
  }
}

const batDau = performance.now(), may = await moTrinhDuyet();
try {
  const trang = await may.newPage(), diaChi = new URL(url);
  ghiLoi(trang);
  trang.on('pageerror', e => { hong = e.message; });
  for (const [k, v] of Object.entries({render: 1, from, to})) if (v !== undefined) diaChi.searchParams.set(k, v);
  if (ranges.length || lam) await trang.evaluateOnNewDocument(ds => { window.__mrdeeRanges = ds; },
    [...(lam ? [[0, 0]] : []), ...(ranges.length ? ranges : [[expected, cuoi]])]);
  await trang.setRequestInterception(true);
  trang.on('request', req => nhan(trang, req));
  await trang.goto(diaChi.href);
  await doiXong(trang);
  if (expected !== cuoi + 1) throw Error('Thiếu khung V9');
  console.log('Xuất đủ khung trong', Math.round((performance.now() - batDau) / 100) / 10, 'giây');
} finally {
  await may.close();
}
