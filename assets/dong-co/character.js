// Bộ vẽ nhân vật người que 2D của MrDee Studio. © 2026 MrDee.
// Mọi số đo tính theo D, đường kính đầu. Gốc toạ độ của người là điểm giữa hai bàn chân, của mặt là tâm đầu.
// Cách dùng và danh sách biểu cảm: references/nhan-vat.md.
(function () {
  const INK = '#231826', TRON = Math.PI * 2;
  const LIGHT = [0.42, -0.907];
  const kep = (v, a, b) => v < a ? a : v > b ? b : v;
  const tron = u => u * u * (3 - 2 * u);
  const ngau = (i, s) => { const v = Math.imul((i | 0) ^ 0x5bd1e995, 0x27d4eb2d) + Math.imul(Math.round(s * 1000) + 17, 0x165667b1), w = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d); return ((w ^ (w >>> 13)) >>> 0) / 4294967296; };
  const hash = ngau;

  // ---------- đường nét: danh sách điểm, mỗi mảnh liền là một mảng ----------
  // Bézier tính bằng phép nội suy lồng nhau (de Casteljau) nên bậc hai, bậc ba dùng chung một vòng.
  function cong(diem, n, ghi) {
    for (let i = 1; i <= n; i++) {
      let hang = diem;
      while (hang.length > 1) hang = hang.slice(1).map((q, j) => [hang[j][0] + (q[0] - hang[j][0]) * i / n, hang[j][1] + (q[1] - hang[j][1]) * i / n]);
      ghi.push(hang[0]);
    }
  }
  class P {
    subs = [];
    get cur() { return this.subs.at(-1); }
    m(x, y) { this.subs.push(Object.assign([[x, y]], { closed: false })); return this; }
    l(...xy) { for (let i = 0; i < xy.length; i += 2) this.cur.push([xy[i], xy[i + 1]]); return this; }
    q(ax, ay, x, y, n = 16) { cong([this.cur.at(-1), [ax, ay], [x, y]], n, this.cur); return this; }
    c(ax, ay, bx, by, x, y, n = 22) { cong([this.cur.at(-1), [ax, ay], [bx, by], [x, y]], n, this.cur); return this; }
    arc(cx, cy, rx, ry, tu, den, n = Math.max(10, Math.ceil(Math.abs(den - tu) * 12))) {
      const diem = Array.from({ length: n + 1 }, (_, i) => { const g = tu + (den - tu) * i / n; return [cx + rx * Math.cos(g), cy + ry * Math.sin(g)]; });
      if (!this.cur) this.m(...diem.shift());
      this.cur.push(...diem); return this;
    }
    ell(cx, cy, rx, ry) { return this.m(cx + rx, cy).arc(cx, cy, rx, ry, TRON / 52, TRON * 51 / 52, 50).z(); }
    z() { this.cur.closed = true; return this; }
    path() {
      const d = this.subs.map(s => 'M' + s.map(q => q[0].toFixed(5) + " " + q[1].toFixed(5)).join('L') + (s.closed ? 'Z' : '')).join('');
      return new Path2D(d);
    }
  }
  const newP = () => new P();
  const bounds = p => {
    const xs = p.subs.flatMap(s => s.map(q => q[0])), ys = p.subs.flatMap(s => s.map(q => q[1])), x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  };
  const to = (ctx, p, mau) => { ctx.fillStyle = mau; ctx.fill(p.path()); };

  // ---------- nét mực ----------
  // w: bề dày · taper: thuôn hai đầu nét hở · weight: nét kín đậm dần về phía khuất sáng · wobble: độ rung tay.
  // Mỗi khúc là một hình thang, mỗi khớp là một chấm tròn, tất cả tô chung một lượt nên khớp gập gắt vẫn kín.
  function ink(ctx, p, { w, taper = 0, weight = 1, seed = 1, wobble = 0.1, color = INK, lightDir = [-0.45, -0.89] } = {}) {
    const sang = Math.hypot(...lightDir) || 1, net = new Path2D();
    for (const s of p.subs) {
      const vong = s.closed ? [...s, s[0]] : s, cuoi = vong.length - 1;
      if (cuoi < 1) continue;
      const di = [0]; for (let i = 1; i <= cuoi; i++) di.push(di[i - 1] + Math.hypot(vong[i][0] - vong[i - 1][0], vong[i][1] - vong[i - 1][1]));
      const tong = di[cuoi] || 1, tam = [0, 1].map(k => s.reduce((t, q) => t + q[k], 0) / s.length);
      const day = vong.map(([x, y], i) => {
        let k = 1;
        if (s.closed) { const dx = x - tam[0], dy = y - tam[1], r = Math.hypot(dx, dy) || 1, khuat = .5 - (dx * lightDir[0] + dy * lightDir[1]) / (2 * r * sang); k = 1 - weight * .5 * (1 - tron(khuat)); }
        else if (taper) k = 1 - taper * (1 - 4 * (di[i] / tong) * (1 - di[i] / tong)) ** 2;
        const o = di[i] / (w * 7), c = Math.floor(o), rung = s.closed && i === cuoi ? 0 : ngau(c, seed) * (1 - tron(o - c)) + ngau(c + 1, seed) * tron(o - c) - .5;
        return Math.max(w * .06, w * k * (1 + wobble * rung) / 2);
      });
      if (s.closed) day[cuoi] = day[0];
      vong.forEach(([x, y], i) => {
        net.moveTo(x + day[i], y); net.arc(x, y, day[i], 0, TRON);
        if (!i) return;
        const [a, b] = vong[i - 1], l = Math.hypot(x - a, y - b); if (l < 1e-6) return;
        const nx = (b - y) / l, ny = (x - a) / l, r = day[i - 1], q = day[i];
        // Đi cùng chiều với cung tròn để luật nonzero không khoét lỗ.
        net.moveTo(a - nx * r, b - ny * r); net.lineTo(x - nx * q, y - ny * q); net.lineTo(x + nx * q, y + ny * q); net.lineTo(a + nx * r, b + ny * r); net.closePath();
      });
    }
    ctx.save(); ctx.fillStyle = color; ctx.fill(net); ctx.restore();
  }

  // ---------- tô khối hai tông ----------
  // Nền sáng, mảng tối là phần nằm ngoài chính hình đó khi dời về phía đèn. Mép tối mềm nhờ bóng đổ của canvas.
  function shadeFill(ctx, p, sang, toi, { size = 100, shift = 0.14, blur = 0.036, tex, hi, glint, rim, flipShade } = {}) {
    const hinh = p.path(), dx = LIGHT[0] * (flipShade ? -1 : 1) * size, dy = LIGHT[1] * size, o = bounds(p);
    ctx.save(); ctx.clip(hinh);
    ctx.fillStyle = toi; ctx.fillRect(o.x - 2, o.y - 2, o.w + 4, o.h + 4);
    ctx.save(); ctx.filter = 'blur(' + size * blur + 'px)'; ctx.translate(dx * shift, dy * shift); ctx.fillStyle = sang; ctx.fill(hinh); ctx.restore();
    tex?.(ctx);
    if (hi) {
      const g = ctx.createLinearGradient(o.x + o.w / 2 + dx * .5, o.y, o.x + o.w / 2 - dx * .4, o.y + o.h * .7);
      g.addColorStop(0, '#ffffff33'); g.addColorStop(1, '#ffffff00'); ctx.fillStyle = g; ctx.fill(hinh);
    }
    const vien = (mau, day, k) => { ctx.save(); ctx.translate(dx * k, dy * k); ctx.strokeStyle = mau; ctx.lineWidth = day; ctx.stroke(hinh); ctx.restore(); };
    if (glint) vien('#ffffff60', Math.max(1.4, size * .017), .034);
    if (rim) { ctx.globalAlpha *= .75; vien(rim, size * .02, -.036); }
    ctx.restore();
  }

  // ---------- vân vải ----------
  const TEX = {
    stripes(ctx, o, mau, cach, day, goc = 0) {
      const r = (o.w + o.h) / 2, n = Math.ceil(r / cach);
      ctx.save(); ctx.translate(o.x + o.w / 2, o.y + o.h / 2); ctx.rotate(goc); ctx.fillStyle = mau;
      for (let i = -n; i <= n; i++) ctx.fillRect(i * cach - day / 2, -r, day, 2 * r);
      ctx.restore();
    },
    plaid(ctx, o, dam, nhat, cach, day) {
      const lech = { ...o, x: o.x + cach / 2, y: o.y + cach / 2 };
      for (const goc of [0, Math.PI / 2]) { TEX.stripes(ctx, o, dam, cach, day, goc); TEX.stripes(ctx, lech, nhat, cach, day * .4, goc); }
    },
    grain(ctx, o, mau, n, seed = 1) {
      ctx.save(); ctx.fillStyle = mau;
      for (let i = 0; i < n; i++) ctx.fillRect(o.x + ngau(i, seed) * o.w, o.y + ngau(i, seed + 5.3) * o.h, 1.5, 1.5);
      ctx.restore();
    },
  };

  // ---------- đầu và mặt ----------
  const headPath = D => newP().ell(0, 0, D * .5, D * .482);
  const DA = '#fcfafb', DA_TOI = '#ddd3e6', LUOI = '#e8707f', KHOANG = '#35141b';

  // Mỗi mắt vẽ trong khung đơn vị D, tâm ở (0,0), x dương hướng ra tai.
  const net = (ctx, p, w, taper = .5) => ink(ctx, p, { w, taper, weight: 0 });
  const bau = (ctx, x, y, rx, ry, mau = INK) => to(ctx, newP().ell(x, y, rx, ry), mau);
  const nuaTron = (ctx, x, y, rx, ry) => to(ctx, newP().m(x - rx, y).arc(x, y, rx, ry, Math.PI, TRON).z(), INK);
  const MAT = {
    dot: c => bau(c, 0, 0, .036, .05),
    lid: c => { bau(c, 0, .014, .044, .044); c.fillStyle = INK; net(c, newP().m(-.066, -.016).q(0, -.034, .066, -.012), .036, .35); },
    happy: c => net(c, newP().m(-.056, .022).q(0, -.062, .056, .022), .036),
    closed: c => net(c, newP().m(-.056, -.004).q(0, .02, .056, -.004), .034),
    peaceful: c => net(c, newP().m(-.056, -.012).q(0, .05, .056, -.012), .032),
    soft: c => { nuaTron(c, 0, .03, .042, .054); net(c, newP().m(-.054, -.026).q(.01, -.018, .062, .012), .03); },
    thought: c => { bau(c, .012, -.008, .04, .044); net(c, newP().m(-.058, -.044).q(0, -.058, .058, -.04), .03, .4); },
    squint: c => net(c, newP().m(.056, -.036).l(-.028, 0).l(.056, .036), .034, .4),
    wide: (c, gx, gy) => { const tr = newP().ell(0, 0, .074, .084); to(c, tr, '#fff'); ink(c, tr, { w: .027, weight: 0 }); bau(c, gx, gy, .026, .03); },
    sparkle: (c, gx, gy) => { const tr = newP().ell(0, 0, .072, .08); to(c, tr, '#fff'); ink(c, tr, { w: .025, weight: 0 }); bau(c, gx, gy, .043, .05); bau(c, gx - .015, gy - .018, .015, .017, '#fff'); bau(c, gx + .016, gy + .017, .008, .008, '#fff'); },
  };
  // Miệng: tâm ở (0,0), khoang miệng cắt theo hình rồi mới viền.
  const khoang = (ctx, p, trong, mau = KHOANG, w = .023) => { to(ctx, p, mau); ctx.save(); ctx.clip(p.path()); trong?.(); ctx.restore(); ink(ctx, p, { w, weight: .4 }); };
  const cuoi = (rong, sau, vong) => newP().m(-rong, -.03).q(0, -.03 + vong, rong, -.03).c(rong * .92, sau * .8, rong * .4, sau, 0, sau).c(-rong * .4, sau, -rong * .92, sau * .8, -rong, -.03).z();
  const MIENG = {
    small: c => bau(c, 0, 0, .024, .013),
    flat: c => net(c, newP().m(-.046, 0).l(.046, 0), .028, .3),
    sad: c => net(c, newP().m(-.056, .024).q(0, -.032, .056, .024), .028),
    serene: c => net(c, newP().m(-.062, -.008).q(0, .046, .062, -.008), .028),
    hmm: c => net(c, newP().m(-.03, .008).q(.012, -.012, .056, .004), .027),
    smirk: c => net(c, newP().m(-.05, .002).q(.03, .034, .074, -.034), .03, .6),
    wavy: c => { const p = newP().m(-.078, 0); for (let i = 1; i <= 24; i++) p.l(-.078 + .0065 * i, -.013 * Math.sin(i / 24 * TRON * 1.5)); net(c, p, .028); },
    open: c => khoang(c, newP().ell(0, .012, .06, .046), () => bau(c, 0, .046, .04, .02, LUOI)),
    o: c => khoang(c, newP().ell(0, .01, .042, .056), () => bau(c, 0, .05, .03, .018, LUOI)),
    wideopen: c => khoang(c, cuoi(.13, .13, -.014), () => { bau(c, 0, .12, .072, .046, LUOI); c.fillStyle = '#fff'; c.fillRect(-.14, -.06, .28, .062); }, KHOANG, .026),
    laugh: c => khoang(c, cuoi(.148, .15, .004), () => { bau(c, 0, .138, .08, .05, LUOI); c.fillStyle = '#fff'; c.fillRect(-.16, -.06, .32, .068); }, KHOANG, .026),
    grin: c => khoang(c, cuoi(.14, .085, .03), () => { bau(c, 0, .09, .056, .03, LUOI); to(c, newP().m(-.15, -.06).l(.15, -.06).l(.15, -.006).q(0, .036, -.15, -.006).z(), '#fff'); }, KHOANG, .026),
    teeth: c => { const p = newP().m(-.1, -.046).l(.1, -.046).q(.14, -.046, .134, 0).q(.13, .046, .1, .046).l(-.1, .046).q(-.13, .046, -.134, 0).q(-.14, -.046, -.1, -.046).z(); khoang(c, p, () => { c.fillStyle = INK; c.fillRect(-.15, -.006, .3, .013); for (const x of [-.078, -.026, .026, .078]) c.fillRect(x - .006, -.06, .012, .12); }, '#fff', .026); },
  };
  // Một dòng một biểu cảm: mắt, miệng, [nghiêng, nâng] chân mày trái và phải. Nghiêng dương là chau vào.
  const BIEU = {
    neutral: ['lid', 'small', [.1, 0], [-.2, .022]],
    blink: ['closed', 'small', [.1, 0], [-.2, .022]],
    happy: ['happy', 'grin', [-.28, .022], , { ma: .7 }],
    laugh: ['happy', 'laugh', [-.36, .042], , { ma: .75 }],
    smug: ['lid', 'smirk', [.34, 0], [-.55, .045]],
    surprised: ['wide', 'o', [-.32, .066]],
    awe: ['sparkle', 'o', [-.22, .056]],
    worried: ['dot', 'wavy', [-1, .008], , { moHoi: true }],
    angry: ['squint', 'teeth', [1.15, -.006]],
    sad: ['soft', 'sad', [-.7, .01]],
    thinking: ['thought', 'hmm', [.2, .012], [-.35, .042]],
    peaceful: ['peaceful', 'serene', [.12, .014], , { ma: .28 }],
    tired: ['lid', 'flat', [-.35, -.01], , { quang: true }],
  };
  // Chân mày: hạt gạo dày phía sống mũi, thon về phía tai.
  function drawWedgeBrow(ctx, ben, x, y, D, nghieng) {
    ctx.save(); ctx.translate(x, y); ctx.scale(ben * D, D); ctx.rotate(-Math.atan(nghieng * .46));
    to(ctx, newP().m(-.08, -.004).c(-.084, -.036, -.03, -.044, .012, -.034).q(.06, -.022, .088, .008).q(.04, .002, -.02, .015).q(-.072, .026, -.08, -.004).z(), INK);
    ctx.restore();
  }
  function maHong(ctx, a) {
    ctx.save(); ctx.globalAlpha *= a;
    for (const b of [-1, 1]) { ctx.save(); ctx.translate(b * .27, .135); ctx.scale(1, .52); const g = ctx.createRadialGradient(0, 0, .02, 0, 0, .078); g.addColorStop(0, '#f58f9f'); g.addColorStop(.6, '#f58f9fcc'); g.addColorStop(1, '#f58f9f00'); ctx.fillStyle = g; ctx.fillRect(-.09, -.09, .18, .18); ctx.restore(); }
    ctx.restore();
  }
  function giotMoHoi(ctx) {
    const p = newP().m(.36, -.31).q(.43, -.2, .418, -.165).arc(.36, -.172, .058, .054, .12, Math.PI - .12).q(.29, -.2, .36, -.31).z();
    shadeFill(ctx, p, '#aee4ff', '#5cb3e4', { size: .16 }); ink(ctx, p, { w: .02, weight: .5 }); bau(ctx, .342, -.186, .011, .021, '#fff');
  }
  function drawFace(ctx, D, expr, face = {}) {
    const [mat, mieng, mayT, mayP = mayT, them = {}] = BIEU[expr] || BIEU.neutral;
    ctx.save(); ctx.translate((face.shift || 0) * D, 0);
    const donVi = ve => { ctx.save(); ctx.scale(D, D); ve(); ctx.restore(); };
    donVi(() => { if (them.ma || face.blush) maHong(ctx, them.ma || .45); if (them.moHoi || face.sweat) giotMoHoi(ctx); });
    face.under?.(ctx, D, expr);
    donVi(() => {
      const kieu = face.blink ? 'closed' : mat !== 'wide' && face.eyes || mat, gx = (face.gazeX || 0) * .027, gy = (face.gazeY || 0) * .024, to2 = kieu === 'wide' || kieu === 'sparkle';
      for (const b of [-1, 1]) {
        ctx.save(); ctx.translate(b * .16 + (to2 ? 0 : gx), to2 ? 0 : gy); ctx.scale(kieu === 'thought' ? 1 : b, 1); // mắt suy nghĩ nhìn cùng một phía
        (MAT[kieu] || MAT.lid)(ctx, to2 ? b * gx : 0, to2 ? gy : 0); ctx.restore();
        if (them.quang) { ctx.save(); ctx.globalAlpha *= .3; net(ctx, newP().m(b * .16 - .044, .086).q(b * .16, .11, b * .16 + .044, .086), .017); ctx.restore(); }
      }
      ctx.translate(0, .2); (MIENG[face.mouth || mieng] || MIENG.small)(ctx);
    });
    for (const [b, [nghieng, nang]] of [[-1, mayT], [1, mayP]]) drawWedgeBrow(ctx, b, b * .16 * D, -(.132 + nang + (face.browLift || 0)) * D, D, nghieng);
    face.after?.(ctx, D, expr);
    ctx.restore();
  }

  // ---------- thân: nửa bề ngang tính theo độ cao rồi soi gương ----------
  const BUILD = { thin: { w: 0.6, belly: 0, bot: 1.48 }, normal: { w: 0.8, belly: 0.3, bot: 1.41 }, fat: { w: 1.2, belly: 1, bot: 1.45 } };
  function bodyPath(cx, top, w, h, belly = 0) {
    const vai = .3 + .05 * belly, no = .475 + .035 * belly, dinh = .62 + .06 * belly, N = 40, phai = [];
    for (let i = 0; i <= N; i++) {
      const u = (1 - Math.cos(Math.PI * i / N)) / 2;
      const r = u > dinh ? no * (1 - ((u - dinh) / (1 - dinh)) ** 2.5) ** (1 / 2.1)
        : (vai + (no - vai) * Math.sin(Math.PI / 2 * kep((u - .06) / (dinh - .06), 0, 1))) * Math.sqrt(1 - (1 - Math.min(1, u / .17)) ** 2);
      phai.push([r * w, top + (.015 + .985 * u) * h]);
    }
    const p = newP().m(cx, phai[0][1]);
    for (const [r, y] of phai.slice(1)) p.l(cx + r, y);
    for (const [r, y] of phai.slice(1, -1).reverse()) p.l(cx - r, y);
    return p.z();
  }

  // ---------- xoay người theo hướng đi ----------
  // Vẽ một lớp ra tấm phụ rồi cuốn quanh trục đứng: giữa lớp dạt về phía mặt, viền đứng yên, phía xa hẹp lại.
  // nua(y): nửa bề ngang ở độ cao y, nên đầu cuốn như quả cầu, thân cuốn theo đúng dáng thân · k(y): mức dạt, 0 đến .48.
  const tamPhu = [];
  // Các nút dáng: cuonMin viền mịn, khuyuTay khuỷu thật, dauDui giấu khớp hông khi ngồi, giayThang mũi giày hướng ra máy.
  // Tập có "dang14":1 thì khop14-canh.js đặt vào spec.dang14. Tập 23 đặt thẳng lên StickKit. Không đặt thì vẽ như cũ.
  let nut = {};
  function cuon(ctx, [bx0, by0, bx1, by1], nua, k, [y0, y1, hang], ve, bac = 0, k2 = 0) {
    const m = ctx.getTransform(), co = Math.max(.05, Math.hypot(m.a, m.b)), W = Math.ceil((bx1 - bx0) * co), H = Math.ceil((by1 - by0) * co), le = (nut.cuonMin ? 1.6 : .6) / co;
    const c = tamPhu[bac] || (tamPhu[bac] = document.createElement('canvas'));
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    if (nut.cuonMin) hang = Math.max(hang, Math.ceil((y1 - y0) * co / nut.cuonMin)); // tập nào bật thì dải mỏng theo điểm ảnh, viền hết răng cưa
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.save(); g.setTransform(co, 0, 0, co, -bx0 * co, -by0 * co); ve(g); g.restore();
    // Chồng mép hơn nửa điểm ảnh để không hở kẽ.
    const noi = nut.cuonMin ? 1 : 0; // nới cả ảnh nguồn theo phần chồng, dải mỏng khỏi bị kéo giãn thành sọc
    const dan = (x0, x1, ya, yb, a = x0, b = x1) => ctx.drawImage(c, (x0 - bx0) * co, (ya - by0) * co, (x1 - x0) * co * (1 + noi * (x1 < bx1 && b > a ? le / (b - a) : 0)), (yb - ya + noi * (yb < by1 ? le : 0)) * co, a, ya, b - a + (x1 < bx1 ? le : 0), yb - ya + (yb < by1 ? le : 0));
    dan(bx0, bx1, by0, y0);
    for (let i = 0; i < hang; i++) {
      const ya = y0 + (y1 - y0) * i / hang, yb = y0 + (y1 - y0) * (i + 1) / hang, y = (ya + yb) / 2, r = nua(y), kk = k(y), n = nut.cuonMin ? 36 : 18;
      if (!(r > 2 / co) || kk < .004) { dan(bx0, bx1, ya, yb); continue; }
      // k2: phần xoay sâu hơn, ánh xạ vẫn đơn điệu nên mắt không chồng lên nhau.
      const f = v => { const a = v + kk * (1 - v * v); return (k2 ? a + ((v + .7) / (1 + .7 * v) - a) * k2 : a) * r; };
      dan(bx0, -r, ya, yb);
      for (let q = 0; q < n; q++) { const v = -1 + 2 * q / n, u = v + 2 / n; dan(v * r, u * r, ya, yb, f(v), f(u)); }
      dan(r, bx1, ya, yb);
    }
    dan(bx0, bx1, y1, by1);
  }

  // Khớp khuỷu thật: hai đoạn tay dài bằng nhau .37 D, gập về phía điểm điều khiển của khopTay. a = [dx, dy, cx, cy], trả chỗ khuỷu tính từ vai.
  // Chỉ dùng khi tập bật nút khuyuTay, tập cũ vẫn vẽ tay một đường cong. Cùng công thức với khuyuDiem trong mrdee/ong14.js.
  function khuyuDiem(a) {
    if (nut.khuyuTay === 2) return [a[0] / 2 + (a[2] || 0), a[1] / 2 + (a[3] || 0)]; // tập bật dang14: khopTay đã tính sẵn chỗ khuỷu
    const d = Math.hypot(a[0], a[1]) || 1e-4, n = [-a[1] / d, a[0] / d], h = Math.sqrt(Math.max(0, .1369 - d * d / 4)), c = (a[2] || 0) * n[0] + (a[3] || 0) * n[1], k = Math.max(-1, Math.min(1, c / Math.max(.02, h * .5)));
    return [a[0] / 2 + n[0] * h * k, a[1] / 2 + n[1] * h * k];
  }

  function drawCharacter(ctx, spec, o) {
    nut = spec.dang14 || window.StickKit || {};
    const { D, anim: A = {} } = o, b = BUILD[spec.build] || BUILD.normal;
    const pose = Object.assign({ armL: [-0.2, 0.7, 0.12], armR: [0.2, 0.7, -0.12], legL: 0.03, legR: -0.03, lean: 0, bend: 0 }, spec.pose || {}, o.pose || {});
    const foot = (o.foot || spec.foot || 2.68) * D;
    const hy = -foot;
    // A.xoay 0→1: nhìn thẳng → quay về phía mặt (+x, lật gương thì −x). Công thức hông, vai, bề ngang giống ong14.js.
    const xoay = Math.min(2, Math.max(0, A.xoay || 0)), X = Math.min(1, xoay), X2 = xoay - X; // X2: xoay quá ba phần tư, tới 2 là gần nghiêng hẳn
    const bw = (spec.bodyW || b.w) * D * (1 - .1 * X) * (1 - .1 * X2), top = hy + 0.3 * D, bot = hy + (spec.bodyBot || b.bot) * D;
    const limbW = D * 0.058, chanW = limbW * (1 + .22 * X); // quay ngang thì chân dày hơn một chút
    const sq = A.squash || 1;
    // Rung gồng cảm xúc nhẹ nhàng nhịp 10fps (tránh rung 30fps gây nháy hình!)
    const jit = A.jitter ? A.jitter * D * 0.015 : 0;
    const jx = jit ? (hash(Math.round((A.jitSeed || 0) * 10), 17) - 0.5) * 2 * jit : 0;
    const jy = jit ? (hash(Math.round((A.jitSeed || 0) * 10), 53) - 0.5) * 2 * jit : 0;
    // Gập eo (bend = rad, tới +-1.05 rad ~ +-60°) quanh đáy thân mà 2 chân vẫn cắm chặt sàn!
    const bend = (pose.bend || 0) + (A.bend || 0);
    const hipPivotY = bot - D * 0.12;

    ctx.save();
    ctx.translate(o.x + jx, o.y + jy);
    ctx.rotate(pose.lean);
    ctx.save();
    ctx.scale(1 + (1 - sq) * 0.55, sq);

    if (o.shadow ?? true) { const r = Math.max(.35 * D, .6 * bw), g = ctx.createRadialGradient(0, 0, r * .3, 0, 0, r); g.addColorStop(0, '#2a201855'); g.addColorStop(1, '#2a201800'); ctx.save(); ctx.scale(1, .18); ctx.fillStyle = g; ctx.fillRect(-r, -r, 2 * r, 2 * r); ctx.restore(); }


    // 1. CHÂN: luôn cắm chặt mặt đất (y = 0) dù thân trên gập eo 60°!
    const hipX = Math.min(bw * 0.25, D * 0.2) * (1 - .5 * X) * (1 - .6 * X2);
    for (const s of X ? [1, -1] : [-1, 1]) {
      // Ngồi nghiêng trên ngựa, trên xe: chân bên kia bị che. A.anChan = 'L' | 'R' | 'LR'.
      if (A.anChan && A.anChan.includes(s < 0 ? 'L' : 'R')) continue;
      const lb = s < 0 ? pose.legL : pose.legR, y0 = bot - D * 0.08;
      const fx = s * (hipX + D * 0.02) + ((s < 0 ? A.footL : A.footR) ?? (s * (A.stepX || 0))) * D;
      const fy = -D * 0.004 - (s < 0 ? (A.liftL || 0) : (A.liftR || 0)) * D;
      // Khớp gối thật: đùi và ống chân là hai đoạn dài cố định, bo nhẹ ở gối. A.gapL/gapR là chỗ đầu gối, tính từ khớp hông eo.
      const gap = s < 0 ? A.gapL : A.gapR;
      const doi = A.giay ?? spec.giay, ga = doi && !A.tat ? window.StickKit?.giayAnh?.[doi] : null; // ảnh chụp nghiêng của giày 3D, mũi quay phải: xỏ vào vẫn đúng đôi để ngoài. dai tính bằng D
      const co3 = !!ga?.anh.naturalWidth, mu0 = fy - .05 * D; let fc = co3 ? mu0 : fy, mui = co3 ? 0 : D * .085; const gc = spec.giayCo || 1; // có ảnh giày thì ống chân dừng trong cổ giày
      const nhinThang = nut.giayThang && X <= .3 && !A.huong && !(s < 0 ? A.huongL : A.huongR); // tập bật giayThang: đứng nhìn ra máy thì mũi giày cũng hướng ra máy
      if (nhinThang) { mui = 0; fc = mu0; }
      let leg;
      if (gap) {
        const hx = s * hipX, kx = gap[0] * D, ky = gap[1] * D + hipPivotY, a1 = Math.hypot(kx - hx, ky - y0) || 1, a2 = Math.hypot(fx - kx, fy - ky) || 1, r1 = Math.min(.27 * D, .45 * a1) / a1, r2 = Math.min(.27 * D, .45 * a2) / a2;
        const dd = (nut.dauDui || 0) * Math.min(1, Math.abs(kx - hx) / a1); // mặc quần dài mà ngồi thì đùi que bắt đầu quá hông một đoạn, đứng thì vẫn nối liền thân
        leg = newP().m(hx + (kx - hx) * dd, y0 + (ky - y0) * dd).l(kx + (hx - kx) * r1, ky + (y0 - ky) * r1).q(kx, ky, kx + (fx - kx) * r2, ky + (fy - ky) * r2).l(fx, fc).l(fx + ((s < 0 ? A.huongL : A.huongR) || A.huong || (X > .3 ? 1 : s)) * mui, fc);
      } else leg = newP().m(s * hipX, y0).q(s * hipX - lb * D * 2.5, (y0 + fy) / 2 + ((s < 0 ? A.goiL : A.goiR) || 0) * D, fx, fc).l(fx + ((s < 0 ? A.huongL : A.huongR) || A.huong || (X > .3 ? 1 : s)) * mui, fc);
      ink(ctx, leg, { w: chanW, weight: 0, wobble: 0.06, seed: s + 3 });
      if (nhinThang && !o.back && ga?.truoc?.naturalWidth) {
        const dg = ga.ngang * 1.15 * gc * D, cg = dg * ga.truoc.naturalHeight / ga.truoc.naturalWidth;
        ctx.save(); ctx.translate(fx, fy); ctx.scale(s, 1); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(ga.truoc, .012 * D - dg / 2, -cg, dg, cg); ctx.restore();
      } else if (nhinThang && A.shoes) {
        const co = (spec.giayTo || 1) * (A.tat ? .95 : 1.18), h = A.tat ? .19 : .125;
        ctx.save(); ctx.translate(fx, fy); ctx.scale(s * co, co); ctx.lineWidth = D * .021 / co; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = A.shoes;
        ctx.beginPath(); ctx.moveTo(-.056 * D, 0); ctx.bezierCurveTo(-.072 * D, -.05 * D, -.05 * D, -.08 * D, -.042 * D, -h * D); ctx.lineTo(.044 * D, -h * D); ctx.bezierCurveTo(.054 * D, -.08 * D, .084 * D, -.05 * D, .068 * D, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (!A.tat) {
          ctx.lineWidth = D * .011 / co; ctx.strokeStyle = '#ffffff66'; ctx.beginPath(); ctx.moveTo(-.034 * D, -.056 * D); ctx.quadraticCurveTo(.004 * D, -.078 * D, .046 * D, -.058 * D); ctx.stroke();
          ctx.fillStyle = '#f6ebd7'; ctx.beginPath(); ctx.moveTo(-.052 * D, -.004 * D); ctx.quadraticCurveTo(-.056 * D, -.022 * D, -.05 * D, -.026 * D); ctx.quadraticCurveTo(.008 * D, -.014 * D, .064 * D, -.026 * D); ctx.quadraticCurveTo(.07 * D, -.018 * D, .063 * D, -.004 * D); ctx.closePath(); ctx.fill();
          if (!o.back) { ctx.lineWidth = D * .009 / co; ctx.strokeStyle = '#f6ebd7'; ctx.beginPath(); for (const v of [.078, .096, .113]) { ctx.moveTo(-.018 * D, -v * D); ctx.lineTo(.022 * D, -v * D); } ctx.stroke(); }
        }
        ctx.restore();
      } else if (ga?.anh.naturalWidth) {
        const dg = ga.dai * gc * D, cg = dg * ga.anh.naturalHeight / ga.anh.naturalWidth;
        ctx.save(); ctx.translate(fx, fy); ctx.scale((s < 0 ? A.huongL : A.huongR) || A.huong || (X > .3 ? 1 : s), 1);
        ctx.imageSmoothingQuality = 'high'; ctx.drawImage(ga.anh, .09 * D - dg / 2, -cg, dg, cg); ctx.restore();
      } else if (A.shoes) {
        const co = (spec.giayTo || 1) * (A.tat ? .74 : 1); // giayTo: tập nào cần giày vẽ to bằng giày 3D thì đặt trong spec · A.tat: đang đi tất
        ctx.save(); ctx.translate(fx,fy); ctx.scale(((s<0?A.huongL:A.huongR)||A.huong||(X>.3?1:s))*co,co);
        ctx.lineWidth=D*.021/co;ctx.strokeStyle=INK;ctx.fillStyle=A.shoes;
        ctx.beginPath();if(A.tat){ctx.moveTo(-.065*D,0);ctx.lineTo(-.056*D,-.2*D);ctx.lineTo(.046*D,-.2*D);ctx.quadraticCurveTo(.05*D,-.11*D,.1*D,-.082*D);}else{ctx.moveTo(-.065*D,0);ctx.lineTo(-.062*D,-.094*D);
        ctx.quadraticCurveTo(.035*D,-.133*D,.083*D,-.078*D);}
        ctx.quadraticCurveTo(.188*D,-.069*D,.175*D,0);ctx.closePath();
        ctx.fill();ctx.stroke();if(!A.tat){ctx.fillStyle='#f6ebd7';ctx.fillRect(-.055*D,-.026*D,.219*D,.021*D);if(spec.giayTo){ctx.lineWidth=D*.011/co;ctx.lineCap='round';ctx.strokeStyle='#f6ebd7';ctx.beginPath();for(const u of [.03,.058,.086]){ctx.moveTo((u-.014)*D,-.098*D+u*.2*D);ctx.lineTo((u+.012)*D,-.07*D+u*.12*D)}ctx.stroke()}}
        ctx.restore();
      }
    } // hết hai chân

    // 2. THÂN TRÊN + TAY + ĐẠO CỤ: xoay quanh khớp hông (hipPivotY) khi gập eo bend!
    ctx.save();
    ctx.translate(0, hipPivotY);
    ctx.rotate(bend);
    ctx.translate(0, -hipPivotY);

    const bh = bot - top, bx = -.5 * bw, bp = bodyPath(0, top, bw, bh, b.belly), mat = o.back ? 'clothesBack' : 'clothes';
    const mac = (ten, c) => spec[ten]?.(c, D, bx, top, bw, bh, K);
    const veThan = (ctx) => {
      shadeFill(ctx, bp, spec.body.color, spec.body.dark, {
        size: Math.max(bw, bh), hi: true, glint: true, rim: spec.body.rim || '#ffffff7a',
        tex: c => { spec.body.tex?.(c, bounds(bp), D); mac(mat, c); },
      });
    ink(ctx, bp, { w: D * 0.062, seed: 2 });
      mac(mat + 'Over', ctx);
    };
    let than;
    if (!X) veThan(ctx);
    else {
      // Vẽ thân ra tấm phụ trước để quần áo kịp ghi chỗ vai, dán lên sau cánh tay bên xa.
      const eo = hipPivotY - D * .06;
      const diem = bp.subs.flat(), rongO = y => { let m = 0; if (nut.cuonMin) { for (let i = 0; i < diem.length; i++) { const p = diem[i], q = diem[(i + 1) % diem.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) m = Math.max(m, Math.abs(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]))); } return m || bw * .4; } for (const q of diem) if (Math.abs(q[1] - y) < D * .035) m = Math.max(m, Math.abs(q[0])); return m || bw * .4; };
      const nua = y => (y > eo - D * .1 ? bw * .5 : rongO(y)) - D * .03, giam = y => { const u = Math.min(1, Math.max(0, (y - eo) / (D * .3))); return .38 * X * (1 - u * u * (3 - 2 * u)); };
      than = () => cuon(ctx, [-D * 1.6, hy - D * .3, D * 1.6, D * .3], nua, giam, [top, eo + D * .3, 34], veThan, 0, X2 * .5);
      spec.khoVai14?.(D, bx, top, bw, bh);
    }

    // Hai tay. hands giữ chỗ bàn tay để lớp tay áo và đạo cụ bám theo.
    const shY = hy + 0.66 * D, hands = {};
    const veTay = [];
    for (const s of [-1, 1]) {
      const a = s < 0 ? pose.armL : pose.armR;
      const x0 = bw * (s * 0.4 + X * (s < 0 ? .16 : -.1)) * (1 - .6 * X2), y0 = shY;
      let x1 = x0 + a[0] * D, y1 = y0 + a[1] * D;
      const goal = s < 0 ? A.handL : A.handR;
      if (goal) {
        // Invert upper-body bend so the wrist stays on the prop throughout the reach.
        const [x,y,k] = goal, dy = y*D - hipPivotY;
        x1 += (Math.cos(bend)*x*D + Math.sin(bend)*dy - x1)*k;
        y1 += (hipPivotY - Math.sin(bend)*x*D + Math.cos(bend)*dy - y1)*k;
      }
      const kt = nut.khuyuTay && khuyuDiem([(x1 - x0) / D, (y1 - y0) / D, a[2], a[3] || 0]);
      if (kt) { const e = [x0 + kt[0] * D, y0 + kt[1] * D], g = (p, q) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, k = Math.min(.1 * D, .45 * l) / l; return [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k]; }, A1 = g([x0, y0], e), B1 = g([x1, y1], e); veTay[s] = () => ink(ctx, newP().m(x0, y0).l(...A1).q(...e, ...B1).l(x1, y1), { w: limbW, weight: 0, wobble: 0.06, seed: s + 9 }); }
      else veTay[s] = () => ink(ctx, newP().m(x0, y0).q((x0 + x1) / 2 + a[2] * D, (y0 + y1) / 2 + (a[3] || 0) * D, x1, y1), { w: limbW, weight: 0, wobble: 0.06, seed: s + 9 });
      if (!X) veTay[s]();
      hands[s] = [x1, y1];
    } // hết hai tay
    const hand = (s) => { const [x, y] = hands[s]; ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, D * 0.050, 0, Math.PI * 2); ctx.fill(); };
    // Đưa tay lên mặt (uống nước, nghe máy) thì cẳng tay nằm trước đầu.
    const tayGan = () => { veTay[-1](); if (spec.propBehind) spec.propBehind(ctx, D, hands, K, -1); hand(-1); }, truocMat = X && hands[-1][1] < hy + D * .5;
    if (X) {
      // Tay bên xa nằm sau thân, tay bên gần nằm trước. Tham số cuối cho lớp tay áo biết đang vẽ bên nào.
      veTay[1](); if (spec.propBehind) spec.propBehind(ctx, D, hands, K, 1); hand(1);
      than();
      if (!truocMat) tayGan();
    } else {
      spec.propBehind?.(ctx, D, hands, K); [-1, 1].forEach(hand);
    }
    if (!o.noSpecProp) spec.prop?.(ctx, D, hands, K);
    if (o.prop) o.prop(ctx, D, hands, K);
    // Ngón tay nằm trước đạo cụ 2D. A.nam = { L: góc, R: góc }.
    if (A.nam) for (const s of [-1, 1]) { const r = s < 0 ? A.nam.L : A.nam.R; if (r != null) namTay(ctx, hands[s][0], hands[s][1], D, r); }

    // 3. ĐẦU: đi theo thân gập eo + nghiêng đầu riêng + lò xo mũ (hatLift/hatRot) + rage purple wash
    ctx.save();
    ctx.translate((A.headDx || 0) * D + .05 * X * D, hy + (A.headDy || 0) * D);
    ctx.rotate(A.headRot || 0);
    // Phóng nhẹ 1/sq theo trục y để đầu không bị bẹp méo bất thường khi thân co giãn nhẹ
    const veDau = (ctx) => drawHeadOnly(ctx, spec, D, o.expr || 'neutral', {
      shift: A.faceShift || 0, mouth: A.mouth, eyes: A.eyes, browLift: A.browLift || 0,
      gazeX:A.gazeX, gazeY:A.gazeY, blink:A.blink,
      sweat: A.sweat, rage: A.rage || 0, hatLift: A.hatLift || 0, hatRot: A.hatRot || 0,
    }, !!o.back);
    if (X) cuon(ctx, [-D * 1.1, -D * 1.1, D * 1.1, D * 1.1], y => Math.sqrt(Math.max(0, D * D * .2209 - y * y)), () => .47 * X, [-D * .47, D * .47, 60], veDau, 1, X2); else veDau(ctx);
    ctx.restore(); // kết thúc đầu
    if (truocMat) tayGan();

    if (o.prop && o.prop.overHead) {
      o.prop.overHead(ctx, D, hands, K, hy);
    }

    ctx.restore(); // kết thúc khớp gập eo
    ctx.restore(); // kết thúc squash
    ctx.restore(); // kết thúc gốc tọa độ
  }

  function drawHeadOnly(ctx, spec, D, expr, faceOv = {}, back = false) {
    spec.hairBack?.(ctx, D, K);
    const hp = headPath(D);
    shadeFill(ctx, hp, spec.head?.skin || DA, spec.head?.shadow || DA_TOI, { size: D, shift: .18, blur: .045, rim: '#ffffff66' });
    // Lớp ánh tím giận dữ dâng từ cằm lên
    if (faceOv.rage > 0.02) {
      ctx.save();
      ctx.clip(hp.path());
      const r = D * 0.55;
      const g = ctx.createLinearGradient(0, r, 0, -r * 0.7);
      g.addColorStop(0, `rgba(128, 38, 175, ${Math.min(0.75, faceOv.rage * 0.72)})`);
      g.addColorStop(0.55, `rgba(155, 58, 195, ${Math.min(0.42, faceOv.rage * 0.38)})`);
      g.addColorStop(1, 'rgba(155, 58, 195, 0)');
      ctx.fillStyle = g;
      ctx.fill(hp.path());
      ctx.restore();
    }
    // QUY TẮC BẮT BUỘC: luôn vẽ viền đầu TRƯỚC tóc để tóc che kín hoàn toàn đỉnh đầu!
    ink(ctx, hp, { w: D * 0.070, seed: spec.seed || 1 });
    const toc = back && spec.hairBackView ? spec.hairBackView : spec.hairFront;
    toc?.call(spec, ctx, D, K, hp);
    if (spec.hairTop) {
      ctx.save();
      ctx.translate(0, -(faceOv.hatLift || 0) * D);
      ctx.rotate(faceOv.hatRot || 0);
      spec.hairTop(ctx, D, K, back);
      ctx.restore();
    }
    if (back) return;
    drawFace(ctx, D, expr, { ...spec.face, ...faceOv });
    spec.headOver?.(ctx, D, K);
  }
  const drawHead = (ctx, spec, x, y, D, expr) => { ctx.save(); ctx.translate(x, y); drawHeadOnly(ctx, spec, D, expr); ctx.restore(); };

  // Bàn tay nắm lại: nét mực đặc, ba khe ngón sáng.
  function namTay(ctx, x, y, D, goc = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(goc); ctx.scale(D, D); ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(0, 0, 0.074, 0.064, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6a5d74'; ctx.lineWidth = 0.011; ctx.lineCap = 'round';
    for (const u of [-0.031, 0, 0.031]) { ctx.beginPath(); ctx.moveTo(u, -0.036); ctx.quadraticCurveTo(u + 0.011, 0, u, 0.031); ctx.stroke(); }
    ctx.restore();
  }

  const K = { P, newP, ink, shadeFill, bounds, TEX, INK, LIGHT, headPath, drawWedgeBrow };
  window.StickKit = Object.assign(K, { drawCharacter, drawHead, drawFace, BUILD, namTay, khuyuDiem });
})();
