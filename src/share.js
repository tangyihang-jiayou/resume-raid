(() => {
  'use strict';

  // Version 5-Q QR for https://tangyihang-jiayou.github.io/resume-raid/
  // One 37-bit number per row. No remote chart request, image or runtime library.
  const qr = [
    0x1fc2d00b7f, 0x10455cf541, 0x1759ba935d, 0x1745ea0f5d, 0x175f30665d,
    0x1057a0c141, 0x1fd555557f, 0x0004cbb800, 0x095482fbb4, 0x1c1dd72446,
    0x12fa49ae94, 0x0b114297b6, 0x044a86b1e4, 0x0612c62394, 0x08668ae25c,
    0x0b33269436, 0x08774922ec, 0x028d86df30, 0x0250ccf6f4, 0x040748a726,
    0x13fec3d2c5, 0x101761aa18, 0x17e0f2f384, 0x079787b524, 0x0f64bade75,
    0x122cadf9f8, 0x03d1b7b5bc, 0x0525c2b07e, 0x19d726d3f7, 0x001728e518,
    0x1fc2463d5c, 0x1048bc6714, 0x17526651fc, 0x17457b0b6e, 0x1740f9484a,
    0x105e2cd6d6, 0x1fc803e237
  ];

  // Prefer a break after punctuation, then balance the two lines.
  function wrap(quote) {
    if (quote.length <= 12) return [quote];
    const mid = Math.ceil(quote.length / 2);
    const boundaries = Intl.Segmenter && new Set(
      Array.from(new Intl.Segmenter('zh', {granularity: 'word'}).segment(quote), word => word.index)
    );
    let best = Infinity, split = mid;
    for (let i = Math.max(2, quote.length - 13); i <= 13 && i < quote.length; i++) {
      if (/[。，！？、；：…」”’）,.!?]/.test(quote[i])) continue;
      const cost = Math.abs(mid - i) + (/[，。！？；：、,.!?]/.test(quote[i - 1]) ? 0 : 4)
        + (boundaries && !boundaries.has(i) ? 3 : 0)
        + (/[0-9a-zA-Z]/.test(quote[i - 1]) && /[0-9a-zA-Z]/.test(quote[i]) ? 8 : 0);
      if (cost < best) { best = cost; split = i; }
    }
    return [quote.slice(0, split).trim(), quote.slice(split).trim()];
  }

  window.makePoster = async function ({id, title, quote, salary, shot, kills, combo, win, images}) {
    if (document.fonts) {
      await Promise.allSettled([
        document.fonts.load('900 80px Heavy', title + quote + '我的求职战报到手月薪当前身价投出简历击退怪物最高连击你能打出多少？扫码开始海投￥'),
        document.fonts.load('100px Pop', '0123456789,')
      ]);
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const c = canvas.getContext('2d', {alpha:false});
    const ink = '#090e34', white = '#fff', gold = '#ffe313';
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.textAlign = 'center';
    c.imageSmoothingQuality = 'high';
    const heavy = 'Heavy, "PingFang SC", "Microsoft YaHei", sans-serif';
    function gradient(y1, y2, ...colors) {
      const g = c.createLinearGradient(0, y1, 0, y2);
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
      return g;
    }
    function poly(points, color, width = 0, edge = ink) {
      c.beginPath();
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      if (width) {
        c.strokeStyle = edge;
        c.lineWidth = width;
        c.stroke();
      }
    }
    function star(x, y, r, fill = gold) {
      const h = r * .24;
      poly([x,y-r, x+h,y-h, x+r*.8,y, x+h,y+h, x,y+r, x-h,y+h, x-r*.8,y, x-h,y-h], fill, r*.13);
    }
    function dots(y1, y2, color) {
      c.beginPath();
      for (let y = y1, i = 0; y < y2; y += 15, i++) {
        for (let x = i%2 * 9; x < 1090; x += 18) {
          const r = 5.7 * Math.abs(x-540)/540 + .5;
          c.moveTo(x+r, y);
          c.arc(x, y, r, 0, 2*Math.PI);
        }
      }
      c.fillStyle = color;
      c.fill();
    }
    function label(value, x, y, size, width, fill = ink, strokes = [], pop = false) {
      c.font = pop ? size+'px Pop, sans-serif' : '900 '+size+'px '+heavy;
      const m = c.measureText(value);
      const baseline = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      for (const [w, color, dy = 0] of strokes) {
        c.lineWidth = w;
        c.strokeStyle = color;
        c.strokeText(value, x, baseline + dy, width);
      }
      c.fillStyle = fill;
      c.fillText(value, x, baseline, width);
    }

    // Cover panel.
    c.fillStyle = '#f6fcff';
    c.fillRect(0, 0, 1080, 1920);
    dots(900, 1660, '#d6ecff');
    c.drawImage(images.splash, -279, 0, 1360, 765);
    c.drawImage(images.logo, 32, 46, 456, 228);
    c.save();
    c.translate(225, 359);
    c.rotate(-.097);
    poly([-176,-39, 198,-39, 172,39, 121,39, 151,77, 57,39, -200,39], ink, 9);
    c.translate(0, -8);
    poly([-176,-39, 198,-39, 172,39, 121,39, 151,77, 57,39, -200,39], white, 8);
    label('我的求职战报', 0, 0, 47, 302);
    c.restore();
    star(62, 486, 34);
    star(123, 463, 17, white);

    // Ending sticker breaking through the frame.
    c.save();
    c.transform(1, -.066, 0, 1, 0, 751);
    poly([-5,0, 1085,0, 1085,339, -5,339], gradient(0,339,'#ffcc04','#fff641','#ffcc04'), 18);
    c.save();
    c.clip();
    for (let i = -10; i <= 10; i++) {
      const y = i*104;
      poly([150,170, 1240,y, 1240,y+47], '#fff78480');
    }
    dots(0, 342, '#ff8e193b');
    c.restore();
    c.save();
    c.translate(233, 142);
    c.rotate(.01);
    c.shadowColor = '#09102fe6';
    c.shadowOffsetY = 11;
    c.drawImage(images['end'+id] || images.hero, -211, -211, 422, 422);
    c.restore();
    c.save();
    c.translate(753, 109);
    c.transform(1,0,-.09,1,0,0);
    label(title, 0, 0, 116, 542, ink, [[20, '#ed4700', 10], [16, white]]);
    c.restore();
    const lines = wrap(quote);
    lines.forEach((line, i) => label(line, 748, 244 + (i - (lines.length-1)/2)*56, 44, 555));
    c.restore();

    // Paycheck and run statistics.
    c.save();
    c.translate(540, 1083);
    poly([-174,-37, 197,-37, 170,37, -197,37], ink, 4);
    label(win ? '到手月薪' : '当前身价', 0, 0, 49, 277, white);
    star(-139, 0, 21);
    star(139, 0, 21);
    c.restore();
    const pay = Math.round(salary).toLocaleString('en-US');
    c.save();
    c.translate(540, 1248);
    c.font = '234px Pop, sans-serif';
    const digits = c.measureText(pay).width;
    const width = 152 + digits;
    const scale = Math.min(1, 846/width);
    c.scale(scale, 1);
    c.transform(1,0,-.08,1,0,0);
    const fill = gradient(-80, 78, '#ff9b13', '#ff510b', '#fd1e15');
    const stroke = [[25, ink, 13], [21,ink], [9,white]];
    label('￥', 75-width/2, 16, 156, 154, fill, stroke);
    label(pay, 76, 0, 234, digits+1, fill, stroke, true);
    c.restore();
    const edge = (1080 - width*scale)/2;
    star(edge-52, 1233, 48);
    star(edge-84, 1300, 20, white);
    star(1127-edge, 1211, 44);
    star(1150-edge, 1144, 20, white);
    c.save();
    c.strokeStyle = '#909ebc';
    c.lineWidth = 4;
    c.setLineDash([9,14]);
    c.beginPath();
    c.moveTo(81, 1385);
    c.lineTo(999, 1385);
    c.stroke();
    c.restore();
    [shot, kills, combo].forEach((n,i) => {
      const x = 216 + 324*i;
      label(n.toString(), x, 1460, 98, 270, ink, [], true);
      label(['投出简历', '击退怪物', '最高连击'][i], x, 1544, 39, 250, '#1257bd');
      if (i < 2) {
        c.fillStyle = '#bbd9f3';
        c.fillRect(x + 160, 1435, 5, 120);
      }
    });

    // A four-module quiet zone surrounds the QR. Keep this area on the pixel grid.
    poly([-10,1637, 1090,1577, 1090,1930, -10,1930], gradient(1590,1920,'#006eff','#0035b4'), 14);
    c.save();
    c.clip();
    dots(1574, 1930, '#00209d6b');
    c.restore();
    c.save();
    c.translate(377, 1730);
    c.rotate(-.05);
    label('你能打出多少月薪？', 0, 0, 72, 637, gold, [[15,ink,6], [13,ink]]);
    label('扫码开始海投', -89, 98, 48, 350, white);
    const arrow = new Path2D('M94 100 Q195 129 249 78 L240 56 L321 58 L285 132 L271 107 Q195 162 94 100 Z');
    c.fillStyle = white;
    c.fill(arrow);
    c.restore();
    c.fillStyle = ink;
    c.fillRect(728, 1592, 290, 300);
    c.fillStyle = white;
    c.fillRect(738, 1602, 270, 270);
    c.fillStyle = ink;
    qr.forEach((row, y) => {
      for (let x=0; x<qr.length; x++) {
        if (Math.floor(row / 2 ** (36 - x)) % 2) c.fillRect(762 + x*6, 1626 + y*6, 6, 6);
      }
    });
    return canvas;
  };
})();
