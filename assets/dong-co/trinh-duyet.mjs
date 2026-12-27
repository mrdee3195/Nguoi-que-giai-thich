// Tìm Chrome hoặc Edge đã cài và mở ở chế độ ẩn. © 2026 MrDee.
// Trình duyệt nằm chỗ khác thì đặt biến TRINH_DUYET trỏ thẳng tới tệp chạy.
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import puppeteer from 'puppeteer-core';

function* danhSach() {
  const {env, platform} = process;
  if (env.TRINH_DUYET) yield env.TRINH_DUYET;
  if (platform === 'win32') {
    const goc = ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].map(k => env[k]).filter(Boolean);
    for (const duoi of [['Google', 'Chrome', 'Application', 'chrome.exe'], ['Microsoft', 'Edge', 'Application', 'msedge.exe']])
      for (const g of goc) yield join(g, ...duoi);
  } else if (platform === 'darwin') {
    for (const ten of ['Google Chrome', 'Microsoft Edge', 'Chromium']) yield `/Applications/${ten}.app/Contents/MacOS/${ten}`;
  } else {
    const ten = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'];
    for (const thuMuc of (env.PATH || '/usr/bin').split(':')) for (const t of ten) yield join(thuMuc, t);
  }
}

export function timTrinhDuyet() {
  for (const tep of danhSach()) if (existsSync(tep)) return tep;
  throw Error('Máy chưa có Chrome hoặc Edge. Cài một trong hai, hoặc đặt TRINH_DUYET.');
}

export function moTrinhDuyet(rong = 1080, cao = 1920) {
  const co = ['use-angle=default', 'ignore-gpu-blocklist', 'enable-gpu', 'hide-scrollbars',
    // Cửa sổ ẩn vẫn phải chạy đủ tốc độ khi xuất khung.
    'disable-renderer-backgrounding', 'disable-background-timer-throttling'];
  return puppeteer.launch({
    headless: 'new', executablePath: timTrinhDuyet(), pipe: !!process.env.MRDEE_JOB,
    defaultViewport: {width: Number(rong), height: Number(cao)}, args: co.map(c => '--' + c)
  });
}

/** In lỗi của trang ra màn hình lệnh. Bỏ qua tệp không có, vì trang tự báo khi tệp đó bắt buộc. */
export function ghiLoi(trang) {
  trang.on('console', tin => {
    const chu = tin.text();
    if (tin.type() === 'error' && !chu.includes('404')) console.error('[trang]', chu);
  });
  trang.on('pageerror', loi => console.error('[trang hỏng]', loi.message));
}

/** Mở một video ở chế độ xem trước, đợi dựng xong cảnh. */
export async function moVideo(trinhDuyet, diaChi, hanGiay = 120) {
  const trang = await trinhDuyet.newPage(), u = new URL(diaChi);
  if (u.searchParams.has('render')) throw Error('Chỉ dùng địa chỉ xem trước');
  u.searchParams.set('t', '0');
  ghiLoi(trang);
  await trang.goto(u.href);
  const tieuDe = await trang.waitForFunction(() => /^(ready$|error:)/.test(document.title) && document.title, {timeout: hanGiay * 1000});
  const ketQua = await tieuDe.jsonValue();
  if (ketQua !== 'ready') throw Error(ketQua);
  return trang;
}
