/* Decorative masthead. Draw once per size / theme change, independent of the clock. */
(() => {
  const can = document.getElementById('landscape');
  const c = can.getContext('2d');
  if (!c) return;
  const system = matchMedia('(prefers-color-scheme: dark)');
  function draw() {
    const w = can.clientWidth,
      h = can.clientHeight;
    if (!w || !h) return;
    const dark = (document.documentElement.dataset.theme || (system.matches ? 'dark' : 'light')) === 'dark';
    const scale = Math.min(devicePixelRatio || 1, 2);
    can.width = Math.round(w * scale);
    can.height = Math.round(h * scale);
    const compact = w < 700;
    const width = compact ? 1.52 * w : w;
    const height = h;
    const x0 = compact ? w - width : 0,
      y0 = h - height;
    c.scale(scale, scale);
    c.fillStyle = dark ? '#132e36' : '#eaf5f4';
    c.fillRect(0, 0, w, h);
    c.translate(x0, y0);
    c.scale(width / 1200, height / 228);
    let seed = 3721;
    function rnd() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function gradient(x, y, X, Y, ...stops) {
      const g = c.createLinearGradient(x, y, X, Y);
      stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
      return g;
    }
    function patch(color, x, y, r) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    }
    function line(points, color, size = 1, fill = false) {
      c.beginPath();
      c.moveTo(...points[0]);
      for (const p of points.slice(1)) c.lineTo(...p);
      if (fill) {
        c.fillStyle = color;
        c.fill();
      } else {
        c.lineWidth = size;
        c.strokeStyle = color;
        c.stroke();
      }
    }
    const sky = dark ? ['#102836', '#275065', '#47777e'] : ['#c8e7e9', '#f1f5e9', '#fff4da'];
    const lake = dark ? ['#44777d', '#2d606b', '#153940'] : ['#f0f7ed', '#cde6df', '#8cc8c4'];
    c.fillStyle = gradient(0, 0, 0, 157, ...sky);
    c.fillRect(0, 0, 1200, 157);
    const sx = compact ? 1040 : 856,
      sy = compact ? 51 : 69;
    const halo = c.createRadialGradient(sx, sy, 20, sx, sy, 242);
    halo.addColorStop(0, dark ? '#fff7c734' : '#ffedcbec');
    halo.addColorStop(1, '#fff8db00');
    c.fillStyle = halo;
    c.fillRect(0, 0, 1200, 167);
    if (dark) for (let i = 0; i < 64; i++) patch('#ecffffab', rnd() * 1200, rnd() * 114, rnd() * 0.85);
    const round = height / 228 / (width / 1200);
    c.save();
    c.translate(sx, sy);
    c.scale(round, 1);
    c.translate(-sx, -sy);
    patch(dark ? '#fff4cb' : gradient(sx, sy - 32, sx, sy + 35, '#ff9b64', '#ffc98e'), sx, sy, compact ? 22 : 31);
    c.restore();
    // Thin horizontal streaks of haze cross the sun.
    for (let i = 0; i < 36; i++) {
      const x = 400 + rnd() * 760,
        y = 65 + rnd() * 66;
      c.fillStyle = gradient(x, y, x + 140, y, '#ffffff00', dark ? '#e6fffa22' : '#fffff660', '#ffffff00');
      c.fillRect(x, y, 140, 0.35 + rnd() * 2);
    }
    c.fillStyle = gradient(0, 156, 0, 228, ...lake);
    c.fillRect(0, 156, 1200, 72);
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * 1200,
        y = 156 + rnd() * 72;
      c.fillStyle = rnd() > 0.35 ? '#ffffff4a' : '#246e7715';
      c.fillRect(x, y, rnd() ** 3 * 37 + 1, 0.25 + rnd() * 0.65);
      if (i % 6 === 0) {
        c.fillStyle = dark ? '#faffee5a' : '#fff6d7cf';
        c.fillRect(sx + (rnd() - 0.5) * (y - 110) * 0.85, y, rnd() * 16, 0.3 + rnd() * 0.82);
      }
    }
    function pine(x, y, size, color) {
      c.fillStyle = color;
      c.fillRect(x - 0.013 * size, y - size, 0.028 * size, size);
      for (let i = 1; i <= 7; i++) {
        const a = y - size + i * size * 0.12,
          b = size * (i + 2) * 0.018;
        line(
          [
            [x, a - size * 0.25],
            [x - b * (rnd() * 0.7 + 0.64), a],
            [x, a - size * 0.043],
            [x + b * (rnd() * 0.7 + 0.64), a + size * 0.01],
          ],
          color,
          0,
          true
        );
      }
    }
    function ridge(knots, base, light, night, texture = 0, trees = 0) {
      const [top, bottom] = dark ? night : light;
      const profile = [];
      function segment(x, y, X, Y) {
        if (X - x <= 1) {
          profile.push([x, y]);
          return;
        }
        const mx = (x + X) / 2,
          my = (y + Y) / 2 + (rnd() - 0.5) * Math.pow(X - x, 0.71) * texture;
        segment(x, y, mx, my);
        segment(mx, my, X, Y);
      }
      for (let i = 1; i < knots.length; i++) segment(...knots[i - 1], ...knots[i]);
      profile.push(knots[knots.length - 1]);
      const left = profile[0][0],
        right = profile[profile.length - 1][0];
      const peak = Math.min(...knots.map((p) => p[1]));
      const paint = gradient(0, peak, 0, base, top, bottom);
      line([[left, base], ...profile, [right, base]], paint, 0, true);
      for (const [x, y] of profile) {
        if (y >= base) continue;
        const depth = base - y;
        c.fillStyle = dark ? '#1022350b' : '#23646309';
        c.fillRect(x, y, 0.1 + rnd() * 1.6, depth * rnd() * 0.58);
        if (trees && rnd() < 0.48) pine(x, y + 1, Math.min(depth * 0.85, trees * (0.18 + rnd() ** 3)), top);
        if (base > 156 && base < 220) {
          c.fillStyle = top + '22';
          c.fillRect(x, base, 0.9, depth * 0.16 * rnd());
        }
      }
    }
    ridge(
      [
        [120, 156],
        [391, 109],
        [484, 119],
        [575, 85],
        [623, 96],
        [714, 64],
        [770, 90],
        [794, 84],
        [856, 113],
        [930, 86],
        [1039, 56],
        [1200, 33],
      ],
      156,
      ['#a4ccd0', '#f5f8e9'],
      ['#315e72', '#70959a'],
      0.71
    );
    ridge(
      [
        [272, 156],
        [451, 128],
        [509, 95],
        [577, 122],
        [632, 107],
        [670, 119],
        [752, 91],
        [778, 96],
        [842, 129],
        [913, 104],
        [965, 122],
        [1100, 64],
        [1200, 86],
      ],
      156,
      ['#86b8c0', '#e0eee5'],
      ['#1e4358', '#5a858a'],
      0.61
    );
    ridge(
      [
        [350, 157],
        [470, 127],
        [541, 138],
        [607, 118],
        [660, 92],
        [696, 100],
        [754, 125],
        [789, 133],
        [855, 157],
      ],
      157,
      ['#6aa9ad', '#d4e9dc'],
      ['#1b4252', '#487780'],
      0.87
    );
    ridge(
      [
        [794, 157],
        [860, 144],
        [910, 114],
        [946, 105],
        [978, 79],
        [1014, 88],
        [1094, 43],
        [1121, 53],
        [1200, 12],
      ],
      157,
      ['#599da7', '#c9e2da'],
      ['#13384a', '#386574'],
      0.75,
      2.8
    );
    ridge(
      [
        [913, 163],
        [961, 143],
        [990, 147],
        [1042, 107],
        [1075, 100],
        [1140, 66],
        [1200, 51],
      ],
      163,
      ['#34808f', '#a5cfc8'],
      ['#0d2b3b', '#30535d'],
      0.75,
      6
    );
    ridge(
      [
        [0, 174],
        [90, 139],
        [262, 162],
        [378, 115],
        [447, 131],
        [532, 105],
        [570, 127],
        [592, 118],
        [629, 133],
        [672, 148],
        [708, 151],
        [751, 174],
      ],
      174,
      ['#468f94', '#abcfc4'],
      ['#174452', '#437079'],
      0.68,
      6
    );
    ridge(
      [
        [0, 197],
        [204, 148],
        [320, 154],
        [396, 130],
        [470, 157],
        [512, 142],
        [550, 145],
        [588, 168],
        [609, 165],
        [653, 187],
        [699, 197],
      ],
      197,
      ['#216b71', '#6aa7a1'],
      ['#0c2e3a', '#28505a'],
      0.59,
      15
    );
    ridge(
      [
        [962, 182],
        [989, 175],
        [1020, 154],
        [1068, 149],
        [1102, 125],
        [1144, 119],
        [1170, 96],
        [1200, 86],
      ],
      182,
      ['#17606a', '#529391'],
      ['#081f2d', '#224750'],
      0.69,
      14
    );
    ridge(
      [
        [1014, 209],
        [1062, 202],
        [1100, 177],
        [1136, 172],
        [1172, 154],
        [1200, 136],
      ],
      209,
      ['#0d4a52', '#266a6b'],
      ['#061c22', '#14353e'],
      0.57,
      29
    );
    ridge(
      [
        [1072, 234],
        [1116, 216],
        [1152, 206],
        [1182, 182],
        [1200, 177],
      ],
      235,
      ['#0b3d43', '#124d4f'],
      ['#06171f', '#0c2630'],
      0.46,
      35
    );
    // A small wooden boat with a ribbed, ochre sail.
    c.save();
    c.translate(compact ? 950 : 887, 189);
    c.scale(compact ? round * 0.54 : 0.85, compact ? 0.6 : 0.85);
    const ink = dark ? '#061822' : '#204c4d';
    for (let j = 0; j < 13; j++) {
      c.fillStyle = j % 3 === 0 ? '#34626251' : '#ea935953';
      c.fillRect(-19 + rnd() * 18, 1 + j * 1.32, (27 + rnd() * 12) * (1 - j / 16), 1);
    }
    line(
      [
        [-29, -5],
        [8, -4],
        [26, -7],
        [19, -1],
        [13, 0],
        [-23, 0],
      ],
      ink,
      0,
      true
    );
    line(
      [
        [-5, -51],
        [-5, -3],
      ],
      ink,
      1.3
    );
    line(
      [
        [-6, -48],
        [-20, -34],
        [-23, -12],
        [-6, -9],
      ],
      dark ? '#daa570' : '#c66335',
      0,
      true
    );
    line(
      [
        [-4, -46],
        [8, -35],
        [13, -14],
        [-4, -10],
      ],
      dark ? '#f7d4a6' : '#fbad5f',
      0,
      true
    );
    for (let j = 0; j < 5; j++)
      line(
        [
          [-20 - j * 0.6, -33 + j * 5.1],
          [-5, -36 + j * 5.7],
          [7 + j, -34 + j * 4.5],
        ],
        '#552b2270',
        0.68
      );
    line(
      [
        [-6, -47],
        [-26, -5],
      ],
      ink,
      0.54
    );
    line(
      [
        [-4, -46],
        [20, -5],
      ],
      ink,
      0.54
    );
    c.restore();
    for (const [x, y, s, a] of [
      [655, 40, 1.06, 0.15],
      [682, 50, 0.69, -0.18],
      [708, 34, 0.79, -0.19],
      [570, 57, 0.58, 0.2],
      [600, 49, 0.81, -0.23],
      [750, 42, 0.44, 0.17],
    ]) {
      if (compact && x < 650) continue;
      c.save();
      c.translate(x + (compact ? 250 : 0), y);
      c.rotate(a);
      c.scale(s, s * (compact ? 0.56 : 1));
      c.fillStyle = dark ? '#c0d9d9' : '#2d5a5c';
      c.beginPath();
      c.moveTo(-11, -4);
      c.quadraticCurveTo(-4, -4, 0, 0);
      c.quadraticCurveTo(5, -7, 11, -6);
      c.quadraticCurveTo(5, -5, 0, 3);
      c.quadraticCurveTo(-4, -2, -11, -4);
      c.fill();
      c.restore();
    }
    const veil = dark ? '#132e36' : '#eaf5f4';
    c.fillStyle = gradient(0, 0, compact ? 960 : 730, 0, veil, veil + 'fa', veil + 'ed', veil + '95', veil + '00');
    c.fillRect(0, 0, 1200, 228);
    if (compact) {
      c.fillStyle = gradient(0, 0, 0, 43, veil + 'dd', veil + '55', veil + '00');
      c.fillRect(0, 0, 1200, 43);
      c.fillStyle = gradient(710, 0, 1030, 0, veil + 'cb', veil + 'b5', veil + '00');
      c.fillRect(0, 0, 1200, 228);
    }
  }
  new ResizeObserver(draw).observe(can);
  new MutationObserver(draw).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  system.addEventListener('change', draw);
})();
