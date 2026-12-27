// Tóc, râu và vài hàm tô dùng chung cho cast.js. © 2026 MrDee.
// Nạp sau character.js, trước cast.js của tập. Mọi số đo tính theo D, đường kính đầu, gốc ở tâm đầu.
{
  const K = window.StickKit;

  /** Tô một màu phẳng. */
  K.fillP = (ctx, net, mau) => {
    ctx.save();
    ctx.fillStyle = mau;
    ctx.fill(net.path());
    ctx.restore();
  };

  /** Khối nhỏ có sáng tối và viền mảnh, dùng cho cúc, huy hiệu, kẹp tóc. */
  K.solid = (ctx, net, sang, toi, D, co = .3 * D, them) => {
    K.shadeFill(ctx, net, sang, toi, {size: co, shift: .16, ...them});
    K.ink(ctx, net, {w: .021 * D, weight: .55});
  };

  /**
   * Mảng tóc ôm nửa trên đầu.
   * start: mái xuống thấp bao nhiêu radian dưới đường ngang giữa đầu. fringe: cao độ đường mái ở giữa trán.
   * curve: hai bên mái võng xuống. tilt: mái lệch. jag: độ sâu răng cưa của mái. spikes, spikeH: số chỏm và chiều cao chỏm.
   */
  K.hairCap = (ctx, D, {base, dark, strand = dark, shine = '#ffffff', start = .1, fringe = -.2, curve = .14, tilt = 0, jag = 0, spikes = 0, spikeH = 0}) => {
    const R = .508 * D, net = K.newP(), quet = Math.PI + 2 * start;
    // Vòng ngoài: đi từ tai trái qua đỉnh đầu sang tai phải. Chỏm cao nhất ở đỉnh, tắt dần về hai tai.
    const vien = v => {
      const goc = Math.PI - start + v * quet, chom = spikes ? spikeH * D * Math.sqrt(Math.abs(Math.sin(v * spikes * Math.PI))) * Math.sin(v * Math.PI) : 0;
      return [(R + chom) * Math.cos(goc), (R + chom) * Math.sin(goc)];
    };
    net.m(...vien(0));
    for (let i = 1; i <= 56; i++) net.l(...vien(i / 56));
    // Mái: quay về từ phải sang trái.
    const [mep] = vien(1), mai = x => fringe * D + curve * D * (x / R) ** 2 + tilt * x;
    if (jag) {
      const rang = 5;
      for (let i = 0; i < rang; i++) {
        const dau = mep * (1 - 2 * i / rang), cuoi = mep * (1 - 2 * (i + 1) / rang), nhon = dau * .45 + cuoi * .55;
        net.l(nhon, mai(nhon) + jag * D).l(cuoi, mai(cuoi));
      }
    } else for (let i = 0; i <= 12; i++) { const x = mep * (1 - i / 6); net.l(x, mai(x)); }
    net.z();
    K.shadeFill(ctx, net, base, dark, {size: D, shift: .13, rim: 'rgba(255,255,255,.28)', tex(c) {
      c.save();
      c.lineCap = 'round';
      // Sợi tóc toả từ xoáy ở đỉnh đầu xuống mái.
      c.strokeStyle = strand; c.lineWidth = .011 * D;
      c.beginPath();
      for (let i = -4; i <= 4; i++) {
        c.moveTo(.02 * i * D, -.5 * D);
        c.quadraticCurveTo(.1 * i * D, -.46 * D, .115 * i * D, -.2 * D);
      }
      c.stroke();
      // Vệt bóng bên phải, cùng phía ánh sáng của mặt.
      c.globalAlpha = .45; c.strokeStyle = shine; c.lineWidth = .026 * D;
      c.beginPath(); c.ellipse(0, 0, .41 * D, .39 * D, 0, -1.25, -.6); c.stroke();
      c.restore();
    }});
    K.ink(ctx, net, {w: .048 * D});
    return net;
  };

  /** Cụm bông tròn nhiều múi: tóc xù, búi tóc, bông mũ. */
  K.puff = (ctx, x, y, rx, ry, base, dark, D, seed = 1) => {
    const mui = 8, net = K.newP(), diem = (i, k = 1) => {
      const g = (i / mui) * 2 * Math.PI - Math.PI / 2;
      return [x + rx * k * Math.cos(g), y + ry * k * Math.sin(g)];
    };
    net.m(...diem(0));
    for (let i = 0; i < mui; i++) net.q(...diem(i + .5, 1.34), ...diem(i + 1));
    net.z();
    K.shadeFill(ctx, net, base, dark, {size: rx + ry, shift: .17, rim: 'rgba(255,255,255,.5)'});
    K.ink(ctx, net, {w: .038 * D, seed});
  };

  /** Ria mép hai cánh. y0 là mép trên, y1 là chóp ria, w là nửa bề ngang. */
  K.mustache = (ctx, D, base, dark, y0 = .1, y1 = .17, w = .17) => {
    const net = K.newP().m(0, y0 * D);
    net.c(.05 * D, (y0 - .03) * D, w * .8 * D, (y0 - .01) * D, w * D, y1 * D);
    net.c(w * .65 * D, (y1 + .005) * D, w * .3 * D, y1 * D, 0, (y0 + .045) * D);
    net.c(-w * .3 * D, y1 * D, -w * .65 * D, (y1 + .005) * D, -w * D, y1 * D);
    net.c(-w * .8 * D, (y0 - .01) * D, -.05 * D, (y0 - .03) * D, 0, y0 * D).z();
    K.shadeFill(ctx, net, base, dark, {size: .3 * D, shift: .18});
    K.ink(ctx, net, {w: .021 * D, weight: .5});
  };
}
