/* Skyshard graphics: tiles, tall props, battle backdrops. Everything is generated in code as true
   pixels with SNES-style colour ramps (see S3D.ramp), ordered dithering and coloured outlines.
   People live in people.js, monsters in sprite3d.js. */
const GFX = (() => {
  const T = 16;
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x] }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function shade(h, f) { const c = hex(h).map(v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('') }
  const R = (h, i) => { const c = S3D.ramp(h)[i]; return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')' };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const P = (x, X, Y, W, H, col) => { x.fillStyle = col; x.fillRect(X, Y, W, H) };
  function ell(x, cx, cy, rx, ry, col) { x.fillStyle = col; for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / ((ry + .5) * (ry + .5))))); x.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2 + 1, 1) } }
  function poly(x, pts, col) { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) } x.fillStyle = col;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + .5 && b[1] > y + .5) || (b[1] <= y + .5 && a[1] > y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) } xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) x.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1) } }
  /* dithered texture: per-pixel ramp index from smooth noise */
  function tex(x, w, h, base, r, lo, hi, scale, ox, oy) {
    const n = (X, Y) => Math.sin(X * .9 + r() * 0) * .3 + Math.sin(Y * 1.3 + X * .4) * .3;
    const seed = r() * 100;
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      const v = (Math.sin((X + seed) * scale) + Math.sin((y + seed * .7) * scale * 1.3) + Math.sin((X + y) * scale * .7 + seed)) / 6 + .5;
      const t = lo + (hi - lo) * v + (BAY[(y & 3) * 4 + (X & 3)] / 16 - .5) * .9;
      P(x, X + (ox || 0), y + (oy || 0), 1, 1, R(base, Math.max(0, Math.min(5, Math.round(t)))));
    }
  }
  function speck(x, r, n, cols, w, h) { for (let i = 0; i < n; i++) P(x, r() * (w || 16) | 0, r() * (h || 16) | 0, 1, 1, cols[i % cols.length]) }
  function outline(c, col) { const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data, W = c.width, H = c.height, o = new Uint8ClampedArray(a), rgb = hex(col);
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const k = (y * W + i) * 4; if (a[k + 3]) continue; const nb = (i > 0 && a[k - 1]) || (i < W - 1 && a[k + 7]) || (y > 0 && a[k - W * 4 + 3]) || (y < H - 1 && a[k + W * 4 + 3]); if (nb) { o[k] = rgb[0]; o[k + 1] = rgb[1]; o[k + 2] = rgb[2]; o[k + 3] = 255 } }
    d.data.set(o); x.putImageData(d, 0, 0); return c }

  /* ---------------- ground tiles ---------------- */
  const G = '#4aa040', SN = '#dfe8f8', SA = '#e0c888', DI = '#b08a52';
  const TILE = {
    grass(x, r, f, v) { const g = ['#3c9236', '#4aa040', '#58ac46'][v == null ? 1 : v]; tex(x, 16, 16, g, r, 2.2, 3.4, .55); for (let i = 0; i < 7; i++) { const X = r() * 15 | 0, Y = 2 + r() * 13 | 0; P(x, X, Y, 1, 2, R(g, 1)); P(x, X + 1, Y - 1, 1, 1, R(g, 4)) } },
    cobble(x, r) { const B = '#b8a88e'; P(x, 0, 0, 16, 16, R(B, 2)); for (let y = 0; y < 16; y += 4) for (let bx = (y % 8 ? -2 : 0); bx < 16; bx += 4) { const c = 3 + (r() < .35 ? -1 : 0); P(x, bx, y, 3, 3, R(B, c)); P(x, bx, y, 3, 1, R(B, c + 1)) } },
    plains(x, r, f, v) { TILE.grass(x, r, f, v); for (let i = 0; i < 3; i++) { const X = 1 + r() * 13 | 0, Y = 1 + r() * 13 | 0, c = ['#ff9ec7', '#ffe27a', '#ffffff', '#b8a0ff'][i % 4]; P(x, X, Y + 1, 1, 1, R(G, 1)); P(x, X - 1, Y, 3, 1, c); P(x, X, Y - 1, 1, 3, c); P(x, X, Y, 1, 1, '#fff8') } },
    darkgrass(x, r) { tex(x, 16, 16, '#3a8a3a', r, 1.6, 2.8, .6) },
    road(x, r) { tex(x, 16, 16, DI, r, 2.3, 3.5, .9); speck(x, r, 6, [R(DI, 1), R(DI, 4)]) },
    dirt(x, r) { tex(x, 16, 16, DI, r, 2.2, 3.6, .8); speck(x, r, 6, [R(DI, 1), R(DI, 4)]) },
    sand(x, r) { tex(x, 16, 16, SA, r, 2.6, 3.8, .7); speck(x, r, 6, [R(SA, 1), R(SA, 5)]) },
    snow(x, r) { tex(x, 16, 16, SN, r, 2.8, 4.2, .5); speck(x, r, 5, [R(SN, 1), '#ffffff']) },
    hills(x, r) { TILE.grass(x, r) },
    sea(x, r, f) { const B = '#2a5ad0'; tex(x, 16, 16, B, r, 2.2, 3.2, .7); for (let i = 0; i < 4; i++) { const X = (r() * 12 + f * 3) % 13 | 0, Y = r() * 15 | 0; P(x, X, Y, 3, 1, R(B, 4)); P(x, X + 1, Y, 1, 1, R(B, 5)) } },
    water(x, r, f) { const B = '#2a62c8'; tex(x, 16, 16, B, r, 1.8, 3, .8); for (let i = 0; i < 3; i++) P(x, (r() * 12 + f * 4) % 13 | 0, r() * 15 | 0, 3, 1, R(B, 4)) },
    murk(x, r, f) { const B = '#2a7a72'; tex(x, 16, 16, B, r, 1.6, 2.8, .8); for (let i = 0; i < 3; i++) P(x, (r() * 12 + f * 3) % 13 | 0, r() * 15 | 0, 3, 1, R(B, 4)) },
    bridge(x, r) { TILE.water(x, r, 0); P(x, 0, 2, 16, 12, R('#a87040', 3)); for (let i = 0; i < 16; i += 4) { P(x, i, 2, 1, 12, R('#a87040', 1)); P(x, i + 1, 3, 2, 1, R('#a87040', 4)) } P(x, 0, 2, 16, 1, R('#a87040', 5)); P(x, 0, 13, 16, 1, R('#a87040', 0)); P(x, 0, 14, 16, 1, '#0004') },
    planks(x, r) { const B = '#a87040'; P(x, 0, 0, 16, 16, R(B, 3)); for (let i = 0; i < 16; i += 4) { P(x, 0, i, 16, 1, R(B, 1)); P(x, 0, i + 1, 16, 1, R(B, 4)); if (r() < .5) P(x, r() * 12 | 0, i + 2, 2, 1, R(B, 2)) } for (let i = 3; i < 16; i += 8) P(x, i, 0, 1, 16, R(B, 2)) },
    vbridge(x, r) { TILE.sea(x, r, 0); P(x, 2, 0, 12, 16, R('#a87040', 3)); for (let i = 0; i < 16; i += 4) { P(x, 2, i, 12, 1, R('#a87040', 1)); P(x, 3, i + 1, 1, 2, R('#a87040', 4)) } P(x, 2, 0, 1, 16, R('#a87040', 5)); P(x, 13, 0, 1, 16, R('#a87040', 0)); P(x, 14, 0, 1, 16, '#0004') },
    cavefloor(x, r) { const B = '#5e6488'; tex(x, 16, 16, B, r, 2.2, 3.4, .9); speck(x, r, 6, [R(B, 1), R(B, 4)]) },
    ice(x, r) { const B = '#9fd0ff'; tex(x, 16, 16, B, r, 2.6, 3.8, .4); P(x, 2, 3, 6, 1, R(B, 5)); P(x, 9, 10, 5, 1, R(B, 5)) },
    stone(x, r) { const B = '#8c8a96'; for (let by = 0; by < 16; by += 8) for (let bx = (by % 16 ? -4 : 0); bx < 16; bx += 8) { tex(x, 8, 8, B, r, 2.4, 3.4, 1.2, bx, by); P(x, bx, by, 8, 1, R(B, 4)); P(x, bx, by, 1, 8, R(B, 4)); P(x, bx, by + 7, 8, 1, R(B, 1)); P(x, bx + 7, by, 1, 8, R(B, 1)) } },
    ruinfloor(x, r) { const B = '#6c8c84'; for (let by = 0; by < 16; by += 8) for (let bx = 0; bx < 16; bx += 8) { tex(x, 8, 8, B, r, 2.2, 3.2, 1.1, bx, by); P(x, bx, by, 8, 1, R(B, 4)); P(x, bx + 7, by, 1, 8, R(B, 1)); P(x, bx, by + 7, 8, 1, R(B, 1)) } speck(x, r, 3, [R('#3a8a5a', 3)]) },
    wood(x, r) { const B = '#a8743f'; for (let y = 0; y < 16; y += 4) { tex(x, 16, 4, B, r, 2.4, 3.4, 1.4, 0, y); P(x, 0, y, 16, 1, R(B, 1)); P(x, (r() * 14 | 0), y + 2, 2, 1, R(B, 1)) } },
    carpet(x) { const B = '#a8323a'; P(x, 0, 0, 16, 16, R(B, 2)); P(x, 1, 1, 14, 14, R(B, 3)); P(x, 3, 3, 10, 10, R(B, 2)); for (let i = 0; i < 16; i += 2) { P(x, i, 0, 1, 1, R('#d8b04a', 3)); P(x, i, 15, 1, 1, R('#d8b04a', 3)) } P(x, 7, 7, 2, 2, R('#d8b04a', 4)) },
    redcarpet(x) { const B = '#8a1a2a'; TILE.metal(x, rng(5)); P(x, 2, 0, 12, 16, R(B, 3)); P(x, 3, 0, 1, 16, R(B, 4)); P(x, 2, 0, 1, 16, R('#d8b04a', 4)); P(x, 13, 0, 1, 16, R('#d8b04a', 2)) },
    metal(x, r) { const B = '#5a606e'; P(x, 0, 0, 16, 16, R(B, 3)); P(x, 0, 0, 16, 1, R(B, 4)); P(x, 0, 0, 1, 16, R(B, 4)); P(x, 15, 0, 1, 16, R(B, 1)); P(x, 0, 15, 16, 1, R(B, 1)); P(x, 2, 2, 1, 1, R(B, 5)); P(x, 13, 13, 1, 1, R(B, 0)); P(x, 13, 2, 1, 1, R(B, 0)); P(x, 2, 13, 1, 1, R(B, 0)) },
    grate(x) { const B = '#3a3f4c'; P(x, 0, 0, 16, 16, R(B, 0)); for (let i = 0; i < 16; i += 3) { P(x, i, 0, 2, 16, R(B, 3)); P(x, i, 0, 1, 16, R(B, 4)) } },
    flowers(x, r) { TILE.plains(x, r); TILE.plains(x, r) },
    save(x, r, f) { TILE.stone(x, r); const c = f ? '#ffd86b' : '#ffb84a'; ell(x, 8, 9, 6, 4, '#0005'); poly(x, [[8, 1], [12, 8], [8, 14], [4, 8]], R(c, 3)); poly(x, [[8, 1], [12, 8], [8, 8]], R(c, 5)); poly(x, [[8, 8], [8, 14], [4, 8]], R(c, 1)); P(x, 7, 4, 1, 2, '#fff') },
    exit(x, r) { TILE.cavefloor(x, r); for (let i = 0; i < 4; i++) { P(x, 2 + i, 12 - i * 3, 12 - i * 2, 3, R('#8a90b0', 3 + (i & 1))); P(x, 2 + i, 12 - i * 3, 12 - i * 2, 1, R('#8a90b0', 5)) } },
    lever(x, r) { TILE.ruinfloor(x, r) }, leverdown(x, r) { TILE.ruinfloor(x, r) },
    ifloor_n(x, r) { const B = '#6a4a2e'; for (let y = 0; y < 16; y += 4) { const off = (y / 4 % 2) * 7; tex(x, 16, 4, B, r, 2.2, 3.2, 1.2, 0, y); P(x, 0, y, 16, 1, R(B, 0)); P(x, off, y, 1, 4, R(B, 1)); P(x, off + 1, y + 1, 4, 1, R(B, 4)) } },
    ifloor_d(x, r) { const B = '#b8864e'; for (let y = 0; y < 16; y += 4) { const off = (y / 4 % 2) * 7; tex(x, 16, 4, B, r, 2.4, 3.4, 1.2, 0, y); P(x, 0, y, 16, 1, R(B, 1)); P(x, off, y, 1, 4, R(B, 1)); P(x, off + 1, y + 1, 4, 1, R(B, 5)) } },
    iup_n(x, r, f, v) { const B = '#4a3424'; for (let X = 0; X < 16; X += 4) { tex(x, 4, 16, B, r, 1.8, 2.8, 1, X, 0); P(x, X, 0, 1, 16, R(B, 0)); P(x, X + 1, 0, 1, 16, R(B, 3)) } P(x, 0, 0, 16, 4, R('#2a1c12', 2)); P(x, 0, 3, 16, 1, R('#2a1c12', 0)); P(x, 0, 0, 16, 1, R('#80603c', 3));
      if (v === 0) { P(x, 2, 9, 12, 1, R('#80603c', 3)); P(x, 3, 6, 3, 3, '#d8d8e0'); P(x, 4, 7, 1, 1, '#3a6ac8'); P(x, 7, 5, 3, 4, R('#b0603a', 3)); P(x, 11, 6, 2, 3, '#e8e0c0') } else if (v === 1) { P(x, 7, 6, 2, 2, '#2a1c12'); P(x, 6, 8, 1, 6, R('#8a8f9a', 3)); P(x, 9, 8, 1, 5, R('#6a4422', 3)); P(x, 8, 12, 3, 2, R('#8a8f9a', 4)) } },
    iup_d(x, r, f, v) { const B = '#ecdcbc'; tex(x, 16, 16, B, r, 2.6, 3.6, .7); P(x, 0, 0, 16, 4, R('#8a5a2c', 2)); P(x, 0, 3, 16, 1, R('#8a5a2c', 0)); P(x, 0, 0, 16, 1, R('#8a5a2c', 4));
      if (v === 0) { P(x, 4, 6, 8, 7, R('#8a5a2c', 1)); P(x, 5, 7, 6, 5, '#7ab8ec'); P(x, 5, 10, 6, 2, '#5aa84a'); P(x, 8, 8, 2, 2, '#ffe48a') } else if (v === 1) { P(x, 1, 10, 14, 1, R('#8a5a2c', 3)); P(x, 3, 7, 3, 3, '#e8e8f0'); P(x, 4, 8, 1, 1, '#c8384a'); P(x, 9, 6, 2, 4, '#4a8a4a'); P(x, 12, 8, 2, 2, '#e8c84a') } },
    ihood(x, r) { const S = '#7e7e94'; P(x, 2, 0, 12, 16, R(S, 2)); for (let y = 0; y < 16; y += 4) for (let bx = (y % 8 ? -1 : 2); bx < 14; bx += 6) { P(x, Math.max(2, bx), y, 6, 4, R(S, 3)); P(x, Math.max(2, bx), y, 6, 1, R(S, 4)); P(x, Math.min(13, bx + 5), y, 1, 4, R(S, 1)) } P(x, 0, 0, 2, 16, '#0006'); P(x, 14, 0, 2, 16, '#0006'); P(x, 5, 8, 6, 4, R('#c8a040', 3)); P(x, 6, 9, 4, 2, R('#c8a040', 5)) },
    crops(x, r, f, v) { const B = '#7a5230'; P(x, 0, 0, 16, 16, R(B, 2)); for (let y = 0; y < 16; y += 4) { P(x, 0, y + 2, 16, 2, R(B, 1)); P(x, 0, y, 16, 1, R(B, 3));
        for (let X = 1 + (y / 4 % 2) * 2; X < 16; X += 4) { const g = v === 2 ? '#d8b040' : '#4aa040'; P(x, X, y - 1 < 0 ? 0 : y - 1, 2, 2, R(g, 2)); P(x, X, y - 1 < 0 ? 0 : y - 1, 1, 1, R(g, 4)); if (v === 2) P(x, X + 1, y, 1, 1, R(g, 1)) } } },
    plaza(x, r, f, v) { const B = '#c8b898'; P(x, 0, 0, 16, 16, R(B, 1)); for (const [a, b, w, h] of [[0, 0, 7, 7], [8, 0, 8, 4], [8, 5, 8, 6], [0, 8, 7, 8], [8, 12, 8, 4]]) { P(x, a, b, w, h, R(B, 3)); P(x, a, b, w, 1, R(B, 4)); P(x, a, b + h - 1, w, 1, R(B, 2)); if (r() < .3) P(x, a + 2, b + 2, 1, 1, R(B, 2)) } },
    zen(x, r, f, v) { const B = '#d8d0bc'; P(x, 0, 0, 16, 16, R(B, 3)); for (let y = 1; y < 16; y += 3) for (let X = 0; X < 16; X++) P(x, X, y + (((X + v * 3) >> 2) % 2), 1, 1, R(B, 2)); if (v === 1) P(x, 6, 7, 1, 1, R(B, 5)) },
    iup_s(x, r, f, v) { WALL.wall.face(x, r); P(x, 0, 0, 16, 2, R('#3a3a4a', 2)); if (v === 0) { P(x, 4, 2, 8, 12, R('#a8323a', 3)); P(x, 4, 2, 8, 1, R('#d8b04a', 4)); P(x, 5, 3, 1, 11, R('#a8323a', 4)); P(x, 7, 5, 2, 4, R('#d8b04a', 4)); poly(x, [[4, 14], [8, 11], [12, 14]], R('#a8323a', 1)) } else if (v === 1) { P(x, 6, 4, 4, 1, R('#d8b04a', 3)); P(x, 7, 5, 2, 3, R('#ffc860', 4)); P(x, 7, 8, 2, 1, R('#d8b04a', 2)) } },
    irug(x) { const B = '#8a2a3a'; P(x, 0, 0, 16, 16, R(B, 2)); P(x, 0, 2, 16, 12, R(B, 3)); for (let i = 1; i < 16; i += 4) { P(x, i, 4, 2, 2, R('#d8b04a', 3)); P(x, i + 2, 10, 2, 2, R('#d8b04a', 3)) } P(x, 0, 2, 16, 1, R('#d8b04a', 4)); P(x, 0, 13, 16, 1, R('#d8b04a', 2)); P(x, 6, 7, 4, 2, R('#3a6ac8', 3)) },
    void(x) { P(x, 0, 0, 16, 16, '#000') },
  };
  /* walls: a front face (when something walkable is below) and a top (roof/ceiling) */
  const WALL = {
    cavewall: { top: '#1a1c2c', face(x, r) { const B = '#3a3f5a'; tex(x, 16, 16, B, r, 1.4, 3.2, .8); for (let i = 0; i < 4; i++) { const X = r() * 13 | 0, Y = r() * 12 | 0; P(x, X, Y, 3, 1, R(B, 4)); P(x, X, Y + 1, 3, 1, R(B, 0)) } P(x, 0, 15, 16, 1, R(B, 0)) } },
    wall: { top: '#3a3a4a', face(x, r) { const B = '#6a6a80'; for (let y = 0; y < 16; y += 4) for (let bx = (y % 8 ? -4 : 0); bx < 16; bx += 8) { P(x, bx, y, 8, 4, R(B, 2 + (r() < .3 ? 1 : 0))); P(x, bx, y, 8, 1, R(B, 4)); P(x, bx + 7, y, 1, 4, R(B, 0)) } P(x, 0, 15, 16, 1, R(B, 0)) } },
    woodwall: { top: '#8a3a2a', face(x, r) { const B = '#e0d0a8'; tex(x, 16, 16, B, r, 2.6, 3.6, .6); P(x, 0, 0, 16, 2, R('#7a4a22', 2)); P(x, 0, 13, 16, 3, R('#7a4a22', 2)); P(x, 0, 0, 2, 16, R('#7a4a22', 1)); P(x, 0, 13, 16, 1, R('#7a4a22', 4)) }, roof: true },
    ruinwall: { top: '#24363a', face(x, r) { const B = '#4a6c66'; for (let y = 0; y < 16; y += 5) for (let bx = (y % 10 ? -5 : 0); bx < 16; bx += 10) { tex(x, 10, 5, B, r, 1.6, 3, 1, bx, y); P(x, bx, y, 10, 1, R(B, 4)); P(x, bx + 9, y, 1, 5, R(B, 0)) } for (let i = 0; i < 3; i++) P(x, r() * 14 | 0, r() * 10 | 0, 2, 3, R('#3a8a4a', 3)) } },
    metalwall: { top: '#1a1d24', face(x, r) { const B = '#3e4452'; P(x, 0, 0, 16, 16, R(B, 3)); for (let i = 1; i < 16; i += 5) { P(x, i, 2, 3, 10, R(B, 1)); P(x, i, 2, 1, 10, R(B, 4)) } P(x, 0, 0, 16, 1, R(B, 5)); P(x, 0, 13, 16, 3, R(B, 0)); P(x, 6, 5, 4, 2, R('#ff5a3a', 4)) } },
    iwall_n: { top: '#140e0a', face(x, r) { const B = '#4a3424'; for (let X = 0; X < 16; X += 4) { tex(x, 4, 16, B, r, 2, 3, 1, X, 0); P(x, X, 0, 1, 16, R(B, 0)); P(x, X + 1, 0, 1, 16, R(B, 4)) } P(x, 0, 11, 16, 5, R('#2a1c12', 3)); P(x, 0, 11, 16, 1, R('#80603c', 4)); P(x, 0, 15, 16, 1, R(B, 0)) } },
    iwall_d: { top: '#5a3a22', face(x, r) { const B = '#ecdcbc'; tex(x, 16, 11, B, r, 2.8, 3.6, .7); P(x, 0, 11, 16, 5, R('#8a5a2c', 3)); P(x, 0, 11, 16, 1, R('#8a5a2c', 5)); for (let X = 0; X < 16; X += 4) P(x, X, 12, 1, 4, R('#8a5a2c', 1)); P(x, 0, 15, 16, 1, R('#8a5a2c', 0)) } },
    iwall_s: { top: '#2a2a36', face(x, r) { WALL.wall.face(x, r) } },
    iwin_n: { top: '#140e0a', face(x, r) { WALL.iwall_n.face(x, r); P(x, 3, 1, 10, 9, '#24180f'); P(x, 4, 2, 8, 7, '#1e3c6a'); P(x, 4, 2, 8, 2, '#2e5c9a'); for (const [a, b] of [[5, 4], [9, 3], [6, 7], [10, 7], [5, 7]]) P(x, a, b, 1, 1, '#dce6f2'); P(x, 4, 8, 8, 1, '#e8eef8'); P(x, 7, 2, 1, 7, '#24180f'); P(x, 4, 5, 8, 1, '#24180f'); P(x, 2, 10, 12, 1, '#80603c') } },
    iwin_d: { top: '#5a3a22', face(x, r) { WALL.iwall_d.face(x, r); P(x, 3, 1, 10, 9, '#6a4422'); P(x, 4, 2, 8, 7, '#7ab8ec'); P(x, 4, 2, 8, 2, '#c4e8ff'); P(x, 5, 5, 3, 1, '#ffffff'); P(x, 7, 2, 1, 7, '#6a4422'); P(x, 4, 5, 8, 1, '#6a4422'); P(x, 2, 10, 12, 1, '#c48a4a'); P(x, 3, 9, 3, 1, '#d84a6a'); P(x, 10, 9, 3, 1, '#e8c84a') } },
    forge: { top: '#2a2030', face(x, r) { WALL.fireplace.face(x, r); P(x, 1, 4, 14, 2, R('#3a3a48', 3)); P(x, 3, 6, 10, 10, '#1a0a08'); P(x, 4, 10, 8, 6, '#ff5a1a'); P(x, 5, 11, 6, 4, '#ffb030'); P(x, 6, 12, 4, 2, '#fff0a0'); P(x, 3, 15, 10, 1, R('#3a3a48', 2)) } },
    iwin_s: { top: '#3a3a4a', face(x, r) { WALL.wall.face(x, r); P(x, 4, 2, 8, 12, '#2a2030'); ell(x, 8, 5, 3, 3, '#ffa860'); P(x, 5, 5, 6, 8, '#ff9050'); P(x, 5, 9, 6, 4, '#a04a6a'); P(x, 7, 2, 2, 11, '#2a2030'); P(x, 3, 13, 10, 2, R('#8c8a96', 4)) } },
    fireplace: { top: '#2a2030', face(x, r) { const S = '#7e7e94'; P(x, 0, 0, 16, 16, R(S, 2)); for (let y = 0; y < 16; y += 4) for (let bx = (y % 8 ? -3 : 0); bx < 16; bx += 6) { P(x, bx, y, 6, 4, R(S, 3)); P(x, bx, y, 6, 1, R(S, 4)); P(x, bx + 5, y, 1, 4, R(S, 1)) }
      P(x, 3, 6, 10, 10, '#120c18'); P(x, 1, 4, 14, 2, R('#5c4028', 3)); P(x, 1, 4, 14, 1, R('#5c4028', 5)); P(x, 4, 2, 2, 2, R('#c8a040', 4)); P(x, 10, 1, 2, 3, R('#3a6ac8', 3));
      for (const [a, b, h] of [[5, 11, 5], [7, 8, 8], [9, 10, 6]]) { P(x, a, b, 2, h, '#ff6a2a'); P(x, a, b + 2, 2, h - 3, '#ffc840') } P(x, 4, 14, 8, 2, R('#5c4028', 2)); P(x, 6, 13, 4, 1, '#ffe890') } },
    hedge: { top: '#2a6a2a', face(x, r) { const B = '#3a8a3a'; P(x, 0, 0, 16, 16, R(B, 1)); for (let i = 0; i < 14; i++) { ell(x, r() * 16 | 0, r() * 14 | 0, 2, 2, R(B, 2 + (r() * 3 | 0))) } P(x, 0, 15, 16, 1, R(B, 0)) } },
  };
  function wallTile(name, top, variant) {
    const k = 'W' + name + top + variant; if (tileCache[k]) return tileCache[k];
    const [c, x] = canvas(T, T), r = rng(name.length * 31 + variant * 17), w = WALL[name];
    if (top) { const B = w.top; if (w.roof) { for (let y = 0; y < 16; y += 3) { P(x, 0, y, 16, 3, R(B, 2 + ((y / 3) & 1))); P(x, 0, y + 2, 16, 1, R(B, 0)) } } else { tex(x, 16, 16, B, r, 1.6, 2.6, .7); } }
    else w.face(x, r);
    return tileCache[k] = c;
  }

  /* ---------------- tall props (drawn bottom-aligned, overlapping the tile above) ---------------- */
  const PROP = {
    forest(x, r, f, v) { const L = '#2f8a34', crowns = [[6, 9, 7], [17, 8, 7], [11, 15, 8]];
      for (const [cx, cy, rr] of crowns) { const jx = (r() * 3 | 0) - 1, jy = (r() * 3 | 0) - 1; P(x, cx + jx - 1, cy + jy + rr - 2, 3, 5, R('#6a4422', 1)); }
      for (const [cx, cy, rr] of crowns) { const jx = (r() * 3 | 0) - 1, jy = (r() * 3 | 0) - 1, X = cx + jx, Y = cy + jy;
        ell(x, X, Y, rr, rr - 1, R(L, 1)); ell(x, X - 1, Y - 1, rr - 1, rr - 2, R(L, 2)); ell(x, X - 2, Y - 2, rr - 3, rr - 4, R(L, 3)); ell(x, X - 3, Y - 3, 2, 1, R(L, 4));
        for (let i = 0; i < 5; i++) P(x, X - rr + 2 + r() * (rr * 2 - 3) | 0, Y - rr + 3 + r() * (rr * 2 - 4) | 0, 1, 1, R(L, i & 1 ? 4 : 0)) } },
    tree(x, r) { const L = '#3a9a3a'; P(x, 7, 15, 3, 6, R('#7a4a22', 2)); P(x, 7, 15, 1, 6, R('#7a4a22', 4)); ell(x, 8, 21, 6, 2, '#0003');
      ell(x, 8, 10, 7, 7, R(L, 1)); ell(x, 7, 9, 6, 6, R(L, 2)); ell(x, 6, 8, 4, 4, R(L, 3)); ell(x, 5, 6, 2, 2, R(L, 4)); for (let i = 0; i < 6; i++) P(x, 2 + r() * 12 | 0, 4 + r() * 10 | 0, 1, 1, R(L, i & 1 ? 4 : 1)) },
    pine(x, r) { const L = '#2c6a5a'; P(x, 7, 17, 2, 5, R('#7a4a22', 2)); ell(x, 8, 21, 5, 1, '#0003');
      for (const [y, w] of [[3, 3], [8, 5], [13, 7]]) { poly(x, [[8, y - 4], [8 + w, y + 5], [8 - w, y + 5]], R(L, 2)); poly(x, [[8, y - 4], [8 - w, y + 5], [7, y + 5]], R(L, 3)); P(x, 8 - w + 1, y + 4, w * 2 - 1, 1, R(SN, 4)); P(x, 7, y - 3, 1, 2, R(SN, 5)) } },
    mountain(x, r, f, v) { mtn(x, r, v, '#9a7a5a', '#f0f4ff') },
    snowmtn(x, r, f, v) { mtn(x, r, v, '#8c96b8', SN) },
    hill(x, r, f, v) { const L = '#5aaa4a'; if (v % 3 === 1) { P(x, 4 + (r() * 6 | 0), 19, 3, 1, R(L, 1)); return } const ox = (r() * 4 | 0) - 2, w = 5 + (r() * 3 | 0); ell(x, 8 + ox, 18, w, 3, R(L, 1)); ell(x, 7 + ox, 17, w - 1, 2, R(L, 3)); ell(x, 5 + ox, 16, 2, 1, R(L, 4)) },
    rocks(x, r) { const B = '#8a8070'; ell(x, 5, 16, 4, 4, R(B, 2)); ell(x, 4, 15, 3, 3, R(B, 3)); ell(x, 11, 17, 4, 3, R(B, 1)); ell(x, 10, 16, 3, 2, R(B, 3)); P(x, 3, 13, 2, 1, R(B, 5)) },
    barricade(x) { const B = '#6a6f7a'; P(x, 0, 10, 16, 9, R(B, 2)); P(x, 0, 10, 16, 1, R(B, 4)); for (let i = 0; i < 16; i += 4) { P(x, i, 11, 2, 8, R('#c23b3b', 3)); P(x, i, 11, 1, 8, R('#c23b3b', 4)) } P(x, 1, 6, 2, 13, R('#5a3a2a', 2)); P(x, 13, 6, 2, 13, R('#5a3a2a', 2)); P(x, 0, 19, 16, 2, '#0004') },
    town(x, r) { const W = '#e8d8b0'; P(x, 1, 12, 7, 8, R(W, 3)); P(x, 1, 12, 1, 8, R(W, 4)); poly(x, [[0, 12], [4, 6], [9, 12]], R('#b5462f', 3)); poly(x, [[4, 6], [9, 12], [6, 12]], R('#b5462f', 1)); P(x, 3, 15, 2, 5, R('#5a3a1c', 2));
      P(x, 8, 9, 8, 11, R(W, 3)); poly(x, [[7, 9], [12, 3], [17, 9]], R('#3a5fa8', 3)); poly(x, [[12, 3], [17, 9], [14, 9]], R('#3a5fa8', 1)); P(x, 11, 13, 2, 2, R('#ffd86b', 4)); P(x, 13, 16, 2, 4, R('#5a3a1c', 2)) },
    cave(x, r) { const B = '#7a84a4'; ell(x, 8, 14, 8, 8, R(B, 2)); ell(x, 7, 13, 7, 7, R(B, 3)); poly(x, [[8, 4], [12, 9], [4, 9]], R(SN, 5)); ell(x, 8, 17, 4, 5, '#0e1020'); P(x, 4, 20, 8, 2, '#0e1020') },
    monastery(x, r) { const W = '#d8cfb8'; P(x, 2, 9, 12, 12, R(W, 3)); P(x, 2, 9, 2, 12, R(W, 4)); P(x, 12, 9, 2, 12, R(W, 1)); poly(x, [[1, 9], [8, 2], [15, 9]], R('#8a3a2a', 3)); poly(x, [[8, 2], [15, 9], [10, 9]], R('#8a3a2a', 1)); P(x, 7, 0, 2, 3, R('#ffd86b', 4)); P(x, 7, 14, 2, 7, R('#4a2a1a', 2)); P(x, 4, 12, 2, 2, R('#ffd86b', 4)); P(x, 10, 12, 2, 2, R('#ffd86b', 4)) },
    ruins(x, r) { const B = '#a9b8b0'; for (const [X, h] of [[1, 13], [6, 17], [11, 11]]) { P(x, X, 21 - h, 4, h, R(B, 3)); P(x, X, 21 - h, 1, h, R(B, 5)); P(x, X + 3, 21 - h, 1, h, R(B, 1)); P(x, X - 1, 21 - h, 6, 2, R(B, 4)) } P(x, 0, 20, 16, 1, '#0004') },
    tower(x, r) { const B = '#4a4f5c'; P(x, 4, 0, 8, 22, R(B, 3)); P(x, 4, 0, 2, 22, R(B, 4)); P(x, 10, 0, 2, 22, R(B, 1)); P(x, 3, 0, 10, 2, R(B, 0)); for (const y of [4, 9, 14]) P(x, 7, y, 2, 2, R('#ff5a3a', 4)); P(x, 6, 18, 4, 4, '#14161c') },
    crystal(x, r) { const B = '#7fd8ff'; poly(x, [[8, 0], [13, 9], [11, 20], [5, 20], [3, 9]], R(B, 3)); poly(x, [[8, 0], [13, 9], [11, 20], [8, 20]], R(B, 1)); poly(x, [[8, 0], [5, 9], [6, 16]], R(B, 5)); ell(x, 8, 20, 5, 1, '#0004') },
    pillar(x) { const B = '#d8d8e0'; P(x, 4, 2, 8, 19, R(B, 3)); P(x, 4, 2, 2, 19, R(B, 5)); P(x, 10, 2, 2, 19, R(B, 1)); P(x, 3, 0, 10, 3, R(B, 4)); P(x, 3, 20, 10, 2, R(B, 2)); P(x, 3, 22, 10, 1, '#0004') },
    statue(x) { const B = '#c8c0a8'; P(x, 3, 17, 10, 5, R(B, 2)); ell(x, 8, 5, 3, 3, R(B, 3)); P(x, 5, 8, 6, 9, R(B, 3)); P(x, 5, 8, 2, 9, R(B, 4)); P(x, 10, 8, 1, 9, R(B, 1)) },
    shelf(x) { const B = '#6a4422'; P(x, 1, 0, 14, 21, R(B, 2)); P(x, 1, 0, 14, 1, R(B, 4)); for (let y = 2; y < 20; y += 6) { P(x, 2, y, 12, 5, R(B, 0)); for (let i = 3; i < 13; i += 2) P(x, i, y + 1, 1, 4, R(['#c23b3b', '#3a6ac8', '#e8c84a', '#4aa84a'][(i + y) % 4], 3)) } },
    machine(x, r, f) { const B = '#3e4452'; P(x, 1, 3, 14, 18, R(B, 3)); P(x, 1, 3, 14, 1, R(B, 5)); P(x, 1, 3, 1, 18, R(B, 4)); P(x, 3, 6, 10, 7, f ? '#3ad8ff' : '#2a98c8'); P(x, 4, 7, 3, 1, '#ffffffaa'); P(x, 3, 15, 2, 2, '#ff5a3a'); P(x, 11, 15, 2, 2, '#ffd86b'); P(x, 0, 21, 16, 1, '#0004') },
    altar(x) { const B = '#d8cfb8'; P(x, 1, 8, 14, 12, R(B, 3)); P(x, 1, 8, 14, 2, R(B, 5)); P(x, 13, 8, 2, 12, R(B, 1)); P(x, 6, 3, 4, 5, R('#ffd86b', 4)); P(x, 7, 2, 2, 1, '#fff') },
    well(x) { const B = '#8a8a92'; ell(x, 8, 16, 7, 5, R(B, 2)); ell(x, 8, 15, 5, 3, R('#2a62c8', 1)); P(x, 1, 6, 2, 10, R('#6a4422', 2)); P(x, 13, 6, 2, 10, R('#6a4422', 1)); P(x, 0, 4, 16, 3, R('#8a3a2a', 3)) },
    counter(x) { const B = '#8a5a2a'; P(x, 0, 6, 16, 12, R(B, 2)); P(x, 0, 6, 16, 3, R(B, 4)); P(x, 0, 17, 16, 1, '#0004') },
    table(x) { const B = '#8a5a2a'; P(x, 3, 15, 2, 6, R(B, 1)); P(x, 11, 15, 2, 6, R(B, 1)); P(x, 1, 9, 14, 7, R(B, 2)); P(x, 1, 9, 14, 5, R(B, 3)); P(x, 1, 9, 14, 1, R(B, 5)); P(x, 5, 10, 3, 2, '#f4f0e8'); P(x, 10, 10, 2, 3, R('#c8384a', 3)); P(x, 6, 7, 1, 3, '#ffe48a'); P(x, 1, 21, 14, 1, '#0004') },
    bed(x) { const W = '#7a4a22', Q = '#3a6ac8'; P(x, 1, 2, 14, 20, R(W, 1)); P(x, 1, 2, 14, 3, R(W, 3)); P(x, 1, 2, 14, 1, R(W, 5)); P(x, 2, 5, 12, 5, '#f4f0e8'); P(x, 3, 6, 10, 3, '#ffffff'); P(x, 2, 10, 12, 10, R(Q, 3)); P(x, 2, 10, 12, 2, R(Q, 5)); for (let i = 3; i < 14; i += 3) P(x, i, 13, 1, 6, R(Q, 2)); P(x, 2, 19, 12, 1, R(Q, 1)); P(x, 1, 22, 14, 1, '#0004') },
    maple(x, r, f, v) { const L = ['#d8582a', '#e8862a', '#c83a2a'][v % 3]; P(x, 7, 15, 3, 6, R('#5a3a22', 2)); P(x, 7, 15, 1, 6, R('#5a3a22', 4)); ell(x, 8, 21, 6, 2, '#0003');
      ell(x, 8, 10, 7, 7, R(L, 1)); ell(x, 7, 9, 6, 6, R(L, 2)); ell(x, 6, 8, 4, 4, R(L, 3)); ell(x, 5, 6, 2, 2, R(L, 4)); for (let i = 0; i < 9; i++) P(x, 2 + r() * 12 | 0, 4 + r() * 10 | 0, 1, 1, R(i % 3 ? L : '#f0c040', i & 1 ? 4 : 1)) },
    slantern(x) { const S = '#9a96a0'; P(x, 6, 16, 4, 5, R(S, 2)); P(x, 4, 20, 8, 2, R(S, 1)); P(x, 4, 14, 8, 2, R(S, 3)); P(x, 5, 9, 6, 5, R(S, 2)); P(x, 6, 10, 4, 3, '#ffc860'); P(x, 7, 10, 2, 2, '#fff0b0');
      poly(x, [[8, 4], [14, 9], [2, 9]], R(S, 3)); P(x, 2, 8, 12, 1, R(S, 1)); P(x, 7, 2, 2, 2, R(S, 4)); P(x, 3, 22, 10, 1, '#0004') },
    flags(x, r, f, v) { const sag = [0, 1, 2, 2, 3, 3, 3, 2, 2, 1, 0]; for (let i = 0; i < 16; i++) P(x, i, 4 + (sag[Math.round(i * 10 / 15)] || 0), 1, 1, '#d8c8a0');
      const C = ['#c8384a', '#e8c84a', '#3a8ad0', '#4aa84a', '#f0f0f0']; for (let k = 0; k < 4; k++) { const X = 1 + k * 4, Y = 5 + (sag[Math.round(X * 10 / 15)] || 0), c = C[(k + v) % 5]; P(x, X, Y, 3, 4, R(c, 3)); P(x, X, Y, 3, 1, R(c, 4)); P(x, X + 1, Y + 4, 1, 1, R(c, 2)) } },
    censer(x) { const B = '#6a5a3a'; P(x, 3, 17, 10, 4, R(B, 2)); P(x, 4, 20, 2, 2, R(B, 1)); P(x, 10, 20, 2, 2, R(B, 1)); ell(x, 8, 14, 6, 3, R(B, 3)); P(x, 2, 12, 12, 2, R(B, 4)); P(x, 4, 12, 8, 1, '#ff8a3a'); P(x, 6, 11, 4, 1, '#ffd060'); P(x, 7, 6, 1, 4, '#c8b8a8'); P(x, 8, 3, 1, 3, '#a89888'); P(x, 2, 22, 12, 1, '#0004') },
    fpost(x) { P(x, 7, 2, 2, 20, R('#8a3a2a', 2)); P(x, 7, 2, 1, 20, R('#8a3a2a', 4)); P(x, 6, 1, 4, 2, R('#d8b04a', 4)); P(x, 5, 22, 6, 1, '#0004') },
    wtown(x, r) { const hut = (X, Y, w, roof, wall) => { P(x, X, Y + 5, w, 7, R(wall, 3)); P(x, X, Y + 5, 1, 7, R(wall, 4)); P(x, X + w - 1, Y + 5, 1, 7, R(wall, 1)); poly(x, [[X - 1, Y + 6], [X + w / 2, Y - 1], [X + w + 1, Y + 6]], R(roof, 3)); poly(x, [[X + w / 2, Y - 1], [X + w + 1, Y + 6], [X + w / 2, Y + 6]], R(roof, 2)); P(x, X - 1, Y + 5, w + 2, 1, R(roof, 1)); P(x, X + 2, Y + 7, 2, 2, '#4a6ab8'); P(x, X + w - 4, Y + 8, 2, 4, R('#6a4422', 2)) };
      ell(x, 17, 25, 15, 3, '#0003'); P(x, 26, 4, 3, 13, R('#c8b898', 3)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; for (let k = 2; k < 8; k++) P(x, 27 + Math.round(Math.cos(a) * k), 6 + Math.round(Math.sin(a) * k), 1, 1, '#ece2cc') }
      hut(2, 8, 9, '#b5462f', '#e8d8b0'); hut(12, 3, 9, '#3a6ac8', '#e8d8b0'); hut(18, 12, 9, '#4a9a4a', '#e8d8b0'); hut(5, 15, 8, '#b5462f', '#e8d8b0'); P(x, 13, 22, 4, 4, R('#b89868', 3)) },
    ntown(x, r) { const hut = (X, Y, w) => { P(x, X, Y + 5, w, 7, R('#5c4028', 2)); P(x, X + 2, Y + 7, 2, 2, '#ffd890'); P(x, X + w - 4, Y + 7, 2, 2, '#ffd890'); poly(x, [[X - 1, Y + 6], [X + w / 2, Y - 1], [X + w + 1, Y + 6]], '#e8eef8'); poly(x, [[X + w / 2, Y - 1], [X + w + 1, Y + 6], [X + w / 2, Y + 6]], '#b8c8dc'); P(x, X - 1, Y + 5, w + 2, 1, '#8e9eb8'); P(x, X + 1, Y, 2, 3, R('#5c4028', 1)) };
      ell(x, 17, 25, 15, 3, '#0003'); P(x, 24, 2, 7, 16, R('#7a84a4', 2)); poly(x, [[23, 3], [27, -2], [32, 3]], '#e8eef8'); P(x, 26, 10, 3, 4, '#1a1424'); hut(2, 9, 9); hut(12, 5, 10); hut(16, 14, 9); hut(4, 16, 8); P(x, 13, 22, 4, 4, '#dce6f2') },
    wmonk(x, r) { const RT = '#2e5a52', red = '#b8322a'; ell(x, 15, 30, 14, 2, '#0003'); P(x, 3, 26, 24, 4, R('#8c8a96', 3)); P(x, 3, 26, 24, 1, R('#8c8a96', 5));
      P(x, 7, 18, 16, 8, R('#ecdcbc', 3)); for (const X of [7, 12, 17, 21]) P(x, X, 18, 2, 8, R(red, 3)); P(x, 13, 21, 4, 5, R('#5c3018', 2));
      poly(x, [[1, 19], [15, 11], [29, 19]], R(RT, 3)); poly(x, [[15, 11], [29, 19], [15, 19]], R(RT, 2)); P(x, 0, 18, 30, 2, R(RT, 1)); P(x, 0, 17, 2, 2, R(RT, 1)); P(x, 28, 17, 2, 2, R(RT, 1));
      P(x, 10, 7, 10, 5, R('#ecdcbc', 3)); P(x, 10, 7, 2, 5, R(red, 3)); P(x, 18, 7, 2, 5, R(red, 3)); poly(x, [[6, 9], [15, 2], [24, 9]], R(RT, 3)); poly(x, [[15, 2], [24, 9], [15, 9]], R(RT, 2)); P(x, 5, 8, 20, 2, R(RT, 1)); P(x, 14, 0, 2, 3, '#d8b04a'); P(x, 13, 19, 4, 1, '#d8b04a') },
    wruins(x, r) { const B = '#a9b8b0'; ell(x, 16, 21, 15, 3, '#0003'); P(x, 2, 17, 28, 4, R(B, 2)); P(x, 2, 17, 28, 1, R(B, 4)); for (let i = 0; i < 6; i++) P(x, 3 + i * 5, 18, 3, 1, R('#4a8a5a', 3));
      for (const [X, h, br] of [[3, 14, 1], [9, 9, 0], [15, 16, 0], [21, 7, 1], [26, 12, 0]]) { P(x, X, 17 - h, 4, h, R(B, 3)); P(x, X, 17 - h, 1, h, R(B, 5)); P(x, X + 3, 17 - h, 1, h, R(B, 1)); P(x, X - 1, 17 - h, 6, 2, R(B, 4)); if (br) P(x, X + 2, 17 - h, 3, 2, '#0000'); P(x, X, 14 - (h >> 1), 2, 2, R('#4a8a5a', 3)) }
      P(x, 9, 6, 14, 2, R(B, 3)); P(x, 9, 6, 14, 1, R(B, 5)); P(x, 14, 10, 3, 3, '#7af0e0') },
    wtower(x, r) { const B = '#4a4f5c'; ell(x, 10, 44, 9, 2, '#0004'); poly(x, [[4, 44], [7, 6], [13, 6], [16, 44]], R(B, 3)); poly(x, [[10, 6], [13, 6], [16, 44], [10, 44]], R(B, 2)); poly(x, [[4, 44], [7, 6], [8, 6], [6, 44]], R(B, 4));
      for (let y = 12; y < 42; y += 7) { P(x, 5, y, 10, 1, R(B, 1)); P(x, 9, y + 2, 2, 2, '#ff4a3a') } poly(x, [[6, 7], [10, 0], [14, 7]], R(B, 4)); P(x, 9, 0, 2, 2, '#ff6a4a'); P(x, 2, 38, 3, 6, R(B, 2)); P(x, 15, 38, 3, 6, R(B, 2)); P(x, 8, 38, 4, 6, '#1a1424') },
    rpillar(x, r, f, v) { const B = '#a9b8b0', h = v === 1 ? 10 : 15; P(x, 4, 21 - h, 8, h, R(B, 3)); P(x, 4, 21 - h, 2, h, R(B, 5)); P(x, 10, 21 - h, 2, h, R(B, 1)); P(x, 3, 19, 10, 3, R(B, 2)); P(x, 3, 19, 10, 1, R(B, 4));
      for (let i = 0; i < 4; i++) P(x, 4 + (i * 3) % 8, 21 - h + (i * 5) % h, 2, 1, R(B, 1)); P(x, 5, 21 - h, 3, 1, R(B, 1)); P(x, 9, 22 - h, 2, 1, R(B, 1));
      for (let i = 0; i < 6; i++) P(x, 4 + (i * 5 + v) % 8, 21 - h + (i * 3) % (h - 2), 1, 3, R('#4a8a5a', 2 + i % 2)); P(x, 2, 20, 3, 2, R('#a9b8b0', 2)); P(x, 1, 22, 14, 1, '#0004') },
    rstatue(x) { const B = '#98a8a0'; P(x, 3, 17, 10, 5, R(B, 2)); P(x, 3, 17, 10, 1, R(B, 4)); ell(x, 8, 5, 3, 3, R(B, 3)); P(x, 5, 8, 6, 9, R(B, 3)); P(x, 5, 8, 2, 9, R(B, 4)); P(x, 10, 8, 1, 9, R(B, 1)); P(x, 3, 9, 2, 5, R(B, 3)); P(x, 11, 9, 2, 3, R(B, 2));
      for (let i = 0; i < 7; i++) P(x, 4 + (i * 5) % 8, 6 + (i * 4) % 14, 1, 2, R('#4a8a5a', 2 + i % 2)); P(x, 6, 4, 4, 1, R(B, 1)); P(x, 2, 22, 12, 1, '#0004') },
    anvil(x) { const M = '#6a6f80'; P(x, 6, 16, 4, 5, R('#5c4028', 2)); P(x, 4, 20, 8, 2, R('#5c4028', 1)); P(x, 2, 12, 12, 4, R(M, 2)); P(x, 2, 12, 12, 1, R(M, 4)); P(x, 0, 12, 3, 2, R(M, 3)); P(x, 11, 14, 4, 1, R(M, 1)); P(x, 1, 22, 14, 1, '#0004') },
    rack(x) { const W = '#6a4422'; P(x, 1, 6, 14, 2, R(W, 3)); P(x, 1, 18, 14, 3, R(W, 2)); P(x, 1, 6, 1, 15, R(W, 1)); P(x, 14, 6, 1, 15, R(W, 1));
      for (const [X, c] of [[3, '#c8d0e0'], [6, '#a8b0c0'], [9, '#d8c070'], [12, '#c8d0e0']]) { P(x, X, 2, 1, 16, R(c, 3)); P(x, X, 2, 1, 1, R(c, 5)); P(x, X - 1, 13, 3, 1, R('#6a4422', 3)) } P(x, 1, 22, 14, 1, '#0004') },
    plant(x) { const L = '#3a8a3a'; P(x, 4, 15, 8, 7, R('#b0603a', 2)); P(x, 4, 15, 8, 2, R('#b0603a', 4)); ell(x, 8, 10, 6, 5, R(L, 1)); ell(x, 7, 9, 5, 4, R(L, 3)); ell(x, 6, 7, 2, 2, R(L, 4)); P(x, 4, 22, 8, 1, '#0004') },
    fence(x) { const B = '#a8743f'; P(x, 0, 10, 16, 2, R(B, 3)); P(x, 0, 14, 16, 2, R(B, 2)); for (const X of [2, 12]) { P(x, X, 7, 2, 11, R(B, 2)); P(x, X, 7, 1, 11, R(B, 4)) } },
    sign(x) { P(x, 7, 12, 2, 8, R('#6a4422', 2)); P(x, 2, 5, 12, 7, R('#a8743f', 3)); P(x, 2, 5, 12, 1, R('#a8743f', 5)); P(x, 4, 8, 8, 1, R('#a8743f', 0)) },
    stall(x, r) { const B = '#6a4422'; P(x, 1, 8, 14, 13, R(B, 2)); for (let i = 2; i < 14; i += 3) { P(x, i, 11, 2, 3, R(['#e8c84a', '#c23b3b', '#4aa84a', '#3a6ac8'][(i / 3 | 0) % 4], 3)); P(x, i, 16, 2, 3, R(['#a8743f', '#e8e8f0', '#ff9a3a'][(i / 3 | 0) % 3], 3)) }
      for (let i = 0; i < 16; i += 4) { P(x, i, 0, 4, 6, R(i % 8 ? '#f0f0f0' : '#c8384a', 3)); P(x, i, 5, 4, 2, R(i % 8 ? '#f0f0f0' : '#c8384a', 1)) } P(x, 0, 0, 16, 1, R('#c8384a', 4)); P(x, 0, 7, 16, 1, '#0004') },
    barrel(x) { const B = '#8a5428'; ell(x, 8, 15, 5, 6, R(B, 2)); P(x, 3, 10, 10, 11, R(B, 3)); P(x, 3, 10, 2, 11, R(B, 4)); P(x, 11, 10, 2, 11, R(B, 1)); P(x, 3, 12, 10, 1, R('#5a5f6a', 2)); P(x, 3, 18, 10, 1, R('#5a5f6a', 2)); ell(x, 8, 10, 5, 1, R(B, 1)); P(x, 3, 21, 10, 1, '#0004') },
    crate(x) { const B = '#b07a3a'; P(x, 2, 9, 12, 12, R(B, 3)); P(x, 2, 9, 12, 2, R(B, 5)); P(x, 2, 9, 2, 12, R(B, 4)); P(x, 12, 9, 2, 12, R(B, 1)); P(x, 4, 14, 8, 1, R(B, 1)); P(x, 7, 11, 1, 9, R(B, 1)); P(x, 2, 21, 12, 1, '#0004') },
    lamp(x) { P(x, 7, 6, 2, 16, R('#3a3f4c', 2)); P(x, 7, 6, 1, 16, R('#3a3f4c', 4)); P(x, 4, 1, 8, 6, R('#3a3f4c', 1)); P(x, 5, 2, 6, 4, '#ffe48a'); P(x, 6, 3, 2, 2, '#fff'); P(x, 5, 21, 6, 2, R('#3a3f4c', 2)); P(x, 4, 23, 8, 1, '#0004') },
    bush(x, r) { const L = '#3a8a3a'; ell(x, 8, 15, 7, 6, R(L, 1)); ell(x, 7, 14, 6, 5, R(L, 2)); ell(x, 6, 12, 4, 3, R(L, 3)); P(x, 5, 11, 2, 1, R(L, 4)); P(x, 4, 14, 1, 1, '#ff8ab0'); P(x, 10, 12, 1, 1, '#ffe27a') },
    door(x) { P(x, 2, 0, 12, 16, R('#7a4a22', 2)); P(x, 2, 0, 12, 1, R('#7a4a22', 4)); P(x, 3, 1, 1, 15, R('#7a4a22', 4)); P(x, 10, 8, 2, 2, '#ffd86b') },
    leverup(x) { P(x, 4, 14, 8, 5, R('#5a5f6a', 2)); P(x, 7, 4, 2, 11, R('#a8a8b4', 4)); ell(x, 8, 4, 2, 2, R('#c23b3b', 3)) },
    leverdn(x) { P(x, 4, 14, 8, 5, R('#5a5f6a', 2)); P(x, 8, 12, 7, 2, R('#a8a8b4', 4)); ell(x, 14, 12, 2, 2, R('#4aa84a', 3)) },
  };
  function mtn(x, r, v, B, cap) { // ranges: three silhouettes, rocky ramps, snow caps, foot shadow
    const shapes = [[[12, 1], [26, 27], [-2, 27]], [[8, 4], [18, 27], [-2, 27], [16, 9], [20, 2], [27, 27]], [[13, 6], [27, 27], [0, 27]]][v % 3];
    const peaks = v % 3 === 1 ? [[8, 4, 18, -2], [20, 2, 27, 13]] : [[shapes[0][0], shapes[0][1], shapes[1][0], shapes[2][0]]];
    for (const [px, py, rx, lx] of peaks) {
      poly(x, [[px, py], [rx, 27], [lx, 27]], R(B, 2)); poly(x, [[px, py], [lx, 27], [px - 2, 27]], R(B, 3)); poly(x, [[px, py], [lx + (px - lx) * .55, 18], [px - 1, 14]], R(B, 4)); poly(x, [[px, py], [rx, 27], [px + (rx - px) * .45, 27]], R(B, 1));
      for (let i = 0; i < 6; i++) { const t = r(), yy = py + 6 + t * (20 - py), xx = px + (r() - .5) * (yy - py) * .9; P(x, xx | 0, yy | 0, 2, 1, R(B, r() < .5 ? 0 : 4)) }
      const sc = 5 + (r() * 3 | 0); poly(x, [[px, py], [px + sc * .55, py + sc], [px + 1, py + sc - 2], [px - 1, py + sc + 1], [px - sc * .6, py + sc]], R(cap, 4)); poly(x, [[px, py], [px - sc * .6, py + sc], [px - 1, py + sc - 1]], R(cap, 5));
    }
    P(x, 1, 27, 24, 1, '#0004');
  }
  function building(w, h, roof, kind, doorCol) { // composite house: shingled roof over a timber facade
    const W = w * 16, H = h * 16 + 10, [c, x] = canvas(W, H), r = rng(w * 13 + h * 7 + doorCol), wallTop = H - 30, plaster = '#e8dcbc', beam = '#6a4422';
    // roof
    for (let y = 0; y < wallTop; y++) { const k = y / wallTop, tone = y % 4 === 3 ? 1 : k < .2 ? 4 : k < .55 ? 3 : 2; for (let X = 0; X < W; X++) P(x, X, y, 1, 1, R(roof, (X + (y >> 2) * 3) % 6 === 0 && y % 4 !== 3 ? Math.max(0, tone - 1) : tone)) }
    P(x, 0, 0, W, 2, R(roof, 5)); P(x, 0, 0, 2, wallTop, R(roof, 4)); P(x, W - 2, 0, 2, wallTop, R(roof, 0)); P(x, 0, wallTop - 2, W, 2, R(roof, 0));
    const cx = kind === 'elder' ? W - 22 : 10; P(x, cx, -2 + 2, 7, 10, R('#8a8478', 2)); P(x, cx, 0, 7, 2, R('#8a8478', 4)); P(x, cx + 1, 2, 1, 7, R('#8a8478', 4));
    // facade
    P(x, 0, wallTop, W, 30, R(plaster, 3)); P(x, 0, wallTop, W, 3, '#0005'); for (let X = 0; X < W; X += 16) P(x, X, wallTop, 2, 30, R(beam, 2)); P(x, W - 2, wallTop, 2, 30, R(beam, 1)); P(x, 0, H - 4, W, 4, R('#8a8478', 2)); P(x, 0, H - 4, W, 1, R('#8a8478', 4));
    for (let t = 0; t < w; t++) { const X = t * 16 + 4; if (t === doorCol) continue; P(x, X, wallTop + 7, 9, 9, R(beam, 1)); P(x, X + 1, wallTop + 8, 7, 7, R('#5aa8e8', 2)); P(x, X + 1, wallTop + 8, 3, 3, R('#5aa8e8', 5)); P(x, X + 4, wallTop + 8, 1, 7, R(beam, 2)); P(x, X + 1, wallTop + 11, 7, 1, R(beam, 2)); P(x, X - 1, wallTop + 17, 11, 3, R('#8a5428', 3)); P(x, X, wallTop + 16, 2, 2, '#ff8ab0'); P(x, X + 4, wallTop + 16, 2, 2, '#ffe27a'); P(x, X + 7, wallTop + 16, 2, 2, '#ff8ab0') }
    const dx = doorCol * 16 + 3; P(x, dx - 1, wallTop + 4, 12, 26, R(beam, 0)); P(x, dx, wallTop + 5, 10, 25, R('#8a5428', 2)); P(x, dx + 1, wallTop + 6, 3, 23, R('#8a5428', 3)); P(x, dx + 7, wallTop + 17, 2, 2, '#ffd86b'); P(x, dx - 2, H - 3, 14, 3, R('#8a8478', 3));
    if (kind) { const label = { inn: 'INN', items: 'ITEMS', gear: 'ARMS', elder: '' }[kind]; if (label) { const sw = label.length * 5 + 6, sx = dx + 5 - sw / 2; P(x, sx, wallTop - 9, sw, 9, R('#6a4422', 1)); P(x, sx + 1, wallTop - 8, sw - 2, 7, R('#d8a050', 3));
      x.fillStyle = R('#3a200e', 1); x.font = 'bold 7px monospace'; x.textBaseline = 'top'; x.fillText(label, sx + 3, wallTop - 8) } }
    outline(c, '#1a1424'); return c;
  }
  const bldCache = {};
  function handHouse(w, h, roof, kind, doorCol) { // assembled from hand-pixelled tiles (pixels.js)
    const TOP = 12, W = w * 16, H = h * 16 + TOP, [c, x] = canvas(W, H), sw = roof === 'blue' ? 'blue' : roof === 'green' ? 'green' : roof === 'slate' ? 'slate' : null, roofRows = h - 2;
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
      let n; if (ty < roofRows) n = ty === 0 ? 'ridge' : ty === roofRows - 1 ? 'eave' : 'roof'; else if (ty === h - 2) n = tx === doorCol && kind !== 'elder' ? 'wallup' : 'window'; else n = tx === doorCol ? 'door' : 'wall';
      x.drawImage(PIX.get(n, ty < roofRows ? sw : null), tx * 16, TOP + ty * 16);
      if (n === 'window' && kind !== 'gear' && (tx + ty) % 2 === 0) { const bx = tx * 16 + 3, by = TOP + ty * 16 + 12; x.fillStyle = '#6a3a1a'; x.fillRect(bx, by, 10, 3); x.fillStyle = '#8a5a2a'; x.fillRect(bx, by, 10, 1); const fc = ['#e84a6a', '#f0d040', '#ffffff', '#b060e0'][(tx * 3 + w) % 4]; for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#3a8a3a' : fc; x.fillRect(bx + 1 + i * 2, by - 2 + (i % 2), 2, 2) } }
    }
    x.fillStyle = '#120c18'; x.fillRect(0, TOP, 1, roofRows * 16); x.fillRect(W - 1, TOP, 1, roofRows * 16); x.fillStyle = '#0005'; x.fillRect(W - 3, TOP, 2, roofRows * 16); x.fillStyle = '#ffffff30'; x.fillRect(1, TOP, 2, roofRows * 16);
    const ch = PIX.get('chimney'), cx = kind === 'elder' ? W - 26 : 12; x.drawImage(ch, cx, 2); c.smoke = [[cx + 5, 2]];
    if (kind === 'inn' || kind === 'items' || kind === 'gear') { const sg = PIX.get('sign'), sx = doorCol * 16 + 2, sy = TOP + (h - 2) * 16 + 2; x.drawImage(sg, sx, sy); x.fillStyle = '#3a200e'; x.font = 'bold 6px monospace'; x.textBaseline = 'top'; x.fillText({ inn: 'INN', items: 'ITEM', gear: 'ARMS' }[kind], sx + 2, sy + 3) }
    return c;
  }
  function nightHouse(w, h, kind, doorCol) { // Narshe-like: snow-slate roof, plank facade, amber windows, chimney
    const TOP = 14, EX = 2, rowsT = h + EX, W = w * 16, H = rowsT * 16 + TOP, [c, x] = canvas(W, H), roofRows = h - 2 + EX;
    for (let ty = 0; ty < rowsT; ty++) for (let tx = 0; tx < w; tx++) {
      let n; if (ty < roofRows) n = ty === 0 ? 'nridge' : ty === roofRows - 1 ? 'neave' : 'nroof';
      else if (ty === rowsT - 2) n = kind === 'shop' || kind === 'inn' ? 'nband' : (tx % 2 ? 'nwin' : 'nwall'); else n = tx === doorCol ? 'ndoor' : (kind === 'shop' && tx % 2 ? 'nwin' : (tx + 1) % 3 ? 'nwall' : 'nwin');
      x.drawImage(PIX.get(n), tx * 16, TOP + ty * 16);
    }
    x.fillStyle = '#161a28'; x.fillRect(0, TOP, 1, roofRows * 16); x.fillRect(W - 1, TOP, 1, roofRows * 16); x.fillStyle = '#0006'; x.fillRect(W - 4, TOP, 3, roofRows * 16);
    { const ey = TOP + roofRows * 16, rr = rng(w * 13 + h * 7 + doorCol); for (let X = 2; X < W - 2; X += 2 + (rr() * 3 | 0)) { const L = 1 + (rr() * 5 | 0); x.fillStyle = '#dce6f2'; x.fillRect(X, ey, 1, L); x.fillStyle = '#9ab8e0'; x.fillRect(X + 1, ey, 1, Math.max(1, L - 2)) } }
    for (let rx = 40; rx < W - 8; rx += 40) { x.fillStyle = '#4e5c7c'; x.fillRect(rx, TOP + 3, 2, roofRows * 16 - 9); x.fillStyle = '#dce6f2'; for (let ry = TOP + 4; ry < TOP + roofRows * 16 - 8; ry += 4) x.fillRect(rx - 2, ry, 1, 2) }
    if (kind === 'house' && w >= 5) { // front gable with timber and a lit window
      const gx = doorCol * 16 + 8, gy = TOP + (roofRows - 1) * 16 + 10, gw = 26; poly(x, [[gx, gy - 22], [gx + gw / 2, gy], [gx - gw / 2, gy]], '#3e2a1a'); poly(x, [[gx, gy - 22], [gx + gw / 2, gy], [gx, gy]], '#24180f');
      x.fillStyle = '#5c4028'; x.fillRect(gx - 1, gy - 20, 2, 20); for (let i = 0; i < 3; i++) x.fillRect(gx - 10 + i * 2, gy - 6 - i * 4, 20 - i * 4, 1);
      x.fillStyle = '#2c2214'; x.fillRect(gx - 4, gy - 12, 8, 7); x.fillStyle = '#fae8b8'; x.fillRect(gx - 3, gy - 11, 6, 2); x.fillStyle = '#e4c488'; x.fillRect(gx - 3, gy - 9, 6, 3);
      x.fillStyle = '#dce6f2'; for (let i = 0; i < 14; i++) x.fillRect(gx - i, gy - 22 + Math.round(i * 22 / 13) - 1, 1, 2), x.fillRect(gx + i, gy - 22 + Math.round(i * 22 / 13) - 1, 1, 2);
    }
    const cxs = kind === 'shop' ? [W - 28] : [10, ...(w >= 7 ? [W - 26] : [])], ch = PIX.get('chimney'); c.smoke = [];
    for (const cx of cxs) { x.drawImage(ch, cx, 2); x.fillStyle = '#dce6f2'; x.fillRect(cx, 2, 10, 2); c.smoke.push([cx + 5, 2]) }
    if (kind === 'inn' || kind === 'shop') { const sg = PIX.get('sign'), sx = doorCol * 16 + 2, sy = TOP + (rowsT - 2) * 16 - 4; x.drawImage(sg, sx, sy); x.fillStyle = '#3a200e'; x.font = 'bold 6px monospace'; x.textBaseline = 'top'; x.fillText(kind === 'inn' ? 'INN' : 'ITEM', sx + 2, sy + 3) }
    return c;
  }
  function boiler() { const [c, x] = canvas(32, 32), B = '#a88438';
    x.fillStyle = R(B, 1); x.fillRect(0, 12, 14, 5); x.fillStyle = R(B, 4); x.fillRect(0, 12, 14, 1); x.fillStyle = R(B, 2); x.fillRect(0, 9, 4, 11);
    ell(x, 21, 18, 10, 13, R(B, 1)); ell(x, 20, 17, 9, 12, R(B, 2)); ell(x, 18, 15, 6, 9, R(B, 3)); ell(x, 16, 11, 3, 4, R(B, 5));
    for (let i = 0; i < 6; i++) { x.fillStyle = R(B, 0); x.fillRect(12 + i * 3, 8 + (i % 2) * 2, 1, 1); x.fillRect(12 + i * 3, 26, 1, 1) }
    x.fillStyle = R(B, 1); x.fillRect(17, 2, 8, 6); x.fillStyle = R(B, 4); x.fillRect(17, 2, 8, 1); ell(x, 21, 27, 6, 3, '#0c0a10'); x.fillStyle = '#ff9a3a'; x.fillRect(19, 26, 5, 2);
    outline(c, '#120c18'); return c }
  function mineMouth() { const [c, x] = canvas(32, 28); ell(x, 16, 18, 15, 12, '#2e3852'); ell(x, 15, 17, 13, 11, '#3c4866'); ell(x, 16, 20, 9, 9, '#0c0a10'); x.fillStyle = '#0c0a10'; x.fillRect(7, 20, 18, 8);
    x.fillStyle = '#5c4028'; x.fillRect(6, 10, 3, 18); x.fillRect(23, 10, 3, 18); x.fillRect(5, 9, 22, 3); x.fillStyle = '#80603c'; x.fillRect(6, 10, 1, 18); x.fillRect(5, 9, 22, 1);
    x.fillStyle = '#dce6f2'; x.fillRect(4, 7, 24, 2); outline(c, '#120c18'); return c }
  function waterTower() { const [c, x] = canvas(32, 48), wood = '#5c4028';
    for (const lx of [5, 25]) { x.fillStyle = R(wood, 1); x.fillRect(lx, 22, 3, 25); x.fillStyle = R(wood, 3); x.fillRect(lx, 22, 1, 25) }
    x.fillStyle = R(wood, 1); x.fillRect(8, 32, 17, 2); for (let i = 0; i < 4; i++) { x.fillRect(8 + i * 4, 34 - i * 3, 2, 2) }
    x.fillStyle = R(wood, 2); x.fillRect(2, 12, 28, 14); for (let X = 2; X < 30; X += 4) { x.fillStyle = R(wood, 3); x.fillRect(X, 12, 1, 14); x.fillStyle = R(wood, 1); x.fillRect(X + 3, 12, 1, 14) }
    x.fillStyle = R('#5a5a70', 3); x.fillRect(2, 15, 28, 1); x.fillRect(2, 22, 28, 1);
    poly(x, [[16, 0], [32, 12], [0, 12]], R('#8e9eb8', 2)); poly(x, [[16, 0], [0, 12], [12, 12]], R('#dce6f2', 4)); x.fillStyle = '#dce6f2'; x.fillRect(0, 11, 32, 2);
    x.fillStyle = R('#5a5a70', 2); x.fillRect(22, 26, 2, 10); outline(c, '#120c18'); return c }
  function gate() { const [c, x] = canvas(64, 40), wood = '#5c4028';
    for (const lx of [2, 56]) { x.fillStyle = R(wood, 1); x.fillRect(lx, 8, 6, 32); x.fillStyle = R(wood, 3); x.fillRect(lx, 8, 2, 32); x.fillStyle = '#dce6f2'; x.fillRect(lx - 1, 6, 8, 3) }
    x.fillStyle = R(wood, 2); x.fillRect(0, 10, 64, 6); x.fillStyle = R(wood, 4); x.fillRect(0, 10, 64, 1); x.fillStyle = '#dce6f2'; x.fillRect(0, 8, 64, 2);
    x.fillStyle = R(wood, 1); x.fillRect(20, 16, 24, 9); x.fillStyle = R('#c48a4a', 3); x.fillRect(21, 17, 22, 7);
    x.fillStyle = '#3a200e'; x.font = 'bold 6px monospace'; x.textBaseline = 'top'; x.fillText('FROST', 23, 18);
    x.fillStyle = '#ffd040'; x.fillRect(4, 20, 2, 3); x.fillRect(58, 20, 2, 3); outline(c, '#120c18'); return c }
  let _boiler, _mouth, _tower, _gate;
  function windmill() { const [c, x] = canvas(32, 60), st = '#c8b898';
    poly(x, [[9, 22], [23, 22], [27, 60], [5, 60]], R(st, 3)); poly(x, [[16, 22], [23, 22], [27, 60], [17, 60]], R(st, 2)); poly(x, [[9, 22], [12, 22], [9, 60], [5, 60]], R(st, 4));
    for (let y = 28; y < 60; y += 5) { x.fillStyle = R(st, 1); x.fillRect(6 + (60 - y) * 4 / 38 | 0, y, 20 - ((60 - y) * 8 / 38 | 0), 1) }
    x.fillStyle = R('#5c4028', 1); x.fillRect(13, 49, 6, 11); x.fillStyle = R('#5c4028', 3); x.fillRect(14, 50, 4, 10); x.fillStyle = '#ffd040'; x.fillRect(17, 55, 1, 1);
    x.fillStyle = '#2c2214'; x.fillRect(14, 34, 4, 5); x.fillStyle = '#e8c070'; x.fillRect(15, 35, 2, 3);
    poly(x, [[16, 10], [27, 24], [5, 24]], R('#8a3a2a', 3)); poly(x, [[16, 10], [27, 24], [16, 24]], R('#8a3a2a', 2)); x.fillStyle = R('#8a3a2a', 1); x.fillRect(5, 23, 22, 2);
    outline(c, '#1a1424'); return c }
  let _mill = null; const _sails = [];
  function windmillSails(f) { if (_sails[f]) return _sails[f]; const N = 44, [c, x] = canvas(N, N), a0 = f * Math.PI / 2 / 8, d = x.createImageData(N, N), h = N / 2;
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) { const dx = px - h + .5, dy = py - h + .5, r = Math.hypot(dx, dy); if (r > h - 1 || r < 2) continue;
      let ang = Math.atan2(dy, dx) - a0; ang = ((ang % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2); const off = r * Math.sin(ang), along = r * Math.cos(ang); let col = null;
      if (Math.abs(off) < 1) col = [92, 64, 40]; else if (off > 1 && off < 7 && r > 6) { const lat = ((r | 0) % 4 === 0) || off > 6; col = lat ? [120, 84, 52] : (off < 3 ? [236, 226, 204] : [208, 196, 170]) }
      if (col) { const i = (py * N + px) * 4; d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = 255 } }
    x.putImageData(d, 0, 0); x.fillStyle = '#3a2814'; x.fillRect(h - 2, h - 2, 4, 4); x.fillStyle = '#a07a40'; x.fillRect(h - 1, h - 1, 2, 2); outline(c, '#1a1424'); return _sails[f] = c }
  const _fount = [];
  function fountain(f) { if (_fount[f]) return _fount[f]; const [c, x] = canvas(32, 34), S = '#a8a8b8';
    ell(x, 16, 24, 15, 8, R(S, 1)); ell(x, 16, 23, 15, 8, R(S, 3)); ell(x, 16, 23, 13, 6, R(S, 4)); ell(x, 16, 23, 11, 5, '#3a7ad0'); ell(x, 16, 22, 10, 4, '#5aa0f0');
    x.fillStyle = R(S, 2); x.fillRect(1, 24, 30, 4); x.fillStyle = R(S, 3); x.fillRect(1, 24, 30, 1); x.fillStyle = R(S, 1); x.fillRect(1, 28, 30, 1);
    x.fillStyle = R(S, 2); x.fillRect(14, 10, 4, 13); x.fillStyle = R(S, 4); x.fillRect(14, 10, 1, 13); ell(x, 16, 11, 6, 2, R(S, 3)); ell(x, 16, 10, 5, 1, '#5aa0f0');
    const W = ['#dff2ff', '#9ad0ff']; for (let i = 0; i < 6; i++) { const ox = [-5, -3, -1, 1, 3, 5][i], ph = (i + f) % 2; x.fillStyle = W[ph]; x.fillRect(16 + ox, 5 + Math.abs(ox) + ph, 1, 2); x.fillRect(16 + ox * 1.6 | 0, 13 + Math.abs(ox) + ph, 1, 2) }
    x.fillStyle = '#ffffff'; x.fillRect(15, 3 + f, 2, 3); for (let i = 0; i < 5; i++) { x.fillStyle = '#c8e8ff'; x.fillRect(7 + i * 4 + f, 21 + (i + f) % 2, 2, 1) }
    outline(c, '#1a1424'); return _fount[f] = c }
  function bellTower() { const [c, x] = canvas(32, 52), wood = '#8a3a2a';
    x.fillStyle = R('#8c8a96', 2); x.fillRect(1, 44, 30, 8); x.fillStyle = R('#8c8a96', 4); x.fillRect(1, 44, 30, 1);
    for (const lx of [4, 25]) { x.fillStyle = R(wood, 2); x.fillRect(lx, 16, 3, 28); x.fillStyle = R(wood, 4); x.fillRect(lx, 16, 1, 28) }
    x.fillStyle = R(wood, 1); x.fillRect(4, 18, 24, 2); ell(x, 16, 30, 6, 2, R('#b8863a', 2)); poly(x, [[11, 21], [21, 21], [23, 32], [9, 32]], R('#b8863a', 3)); poly(x, [[11, 21], [14, 21], [12, 32], [9, 32]], R('#b8863a', 5)); x.fillStyle = R('#b8863a', 1); x.fillRect(9, 32, 14, 2); x.fillRect(15, 34, 2, 2);
    x.fillStyle = '#d8c8a0'; x.fillRect(15, 20, 2, 2);
    poly(x, [[16, 2], [31, 14], [1, 14]], R('#2e5a52', 2)); poly(x, [[16, 2], [1, 14], [10, 14]], R('#2e5a52', 4)); x.fillStyle = R('#2e5a52', 1); x.fillRect(0, 14, 32, 3); x.fillRect(0, 12, 2, 2); x.fillRect(30, 12, 2, 2); x.fillStyle = '#d8b04a'; x.fillRect(15, 0, 2, 3); x.fillRect(0, 14, 32, 1);
    outline(c, '#1a1424'); return c }
  function torii() { const [c, x] = canvas(64, 44), red = '#c8382a';
    for (const lx of [10, 50]) { x.fillStyle = R(red, 2); x.fillRect(lx, 8, 5, 36); x.fillStyle = R(red, 4); x.fillRect(lx, 8, 2, 36); x.fillStyle = '#2a2030'; x.fillRect(lx - 1, 40, 7, 4) }
    x.fillStyle = R(red, 2); x.fillRect(4, 14, 56, 4); x.fillStyle = R(red, 4); x.fillRect(4, 14, 56, 1);
    x.fillStyle = '#2a2030'; x.fillRect(0, 4, 64, 5); x.fillRect(0, 2, 4, 3); x.fillRect(60, 2, 4, 3); x.fillStyle = R(red, 3); x.fillRect(2, 8, 60, 3);
    x.fillStyle = R('#5c4028', 2); x.fillRect(27, 10, 10, 9); x.fillStyle = '#d8b04a'; x.fillRect(29, 12, 6, 5); outline(c, '#1a1424'); return c }
  let _bell = null, _torii = null;
  function special(name, f) { if (name === 'bell') return _bell || (_bell = bellTower()); if (name === 'torii') return _torii || (_torii = torii()); if (name === 'windmill') return _mill || (_mill = windmill()); if (name === 'fountain') return fountain(f || 0); if (name === 'watertower') return _tower || (_tower = waterTower()); if (name === 'gate') return _gate || (_gate = gate()); if (name === 'boiler') return _boiler || (_boiler = boiler()); if (name === 'minemouth') return _mouth || (_mouth = mineMouth()); return null }
  function templeHouse(w, h, kind, doorCol) { // dark-teal tiled roof, upturned eaves, red pillars, paper screens
    const TOP = 14, W = w * 16, H = h * 16 + TOP, [c, x] = canvas(W, H), roofRows = h - 2, RT = '#2e5a52', red = '#b8322a', ry = TOP + roofRows * 16;
    for (let y = TOP; y < ry; y++) { const t = (y - TOP) / (ry - TOP), inset = Math.round((1 - t) * 6); for (let X = inset; X < W - inset; X++) { const band = ((y - TOP) % 5), tile = ((X + ((y - TOP) / 5 | 0) * 3) % 6);
      x.fillStyle = R(RT, band === 0 ? 0 : band === 1 ? 4 : tile === 0 ? 1 : (X < W * .45 ? 3 : 2)); x.fillRect(X, y, 1, 1) } }
    x.fillStyle = R(RT, 1); x.fillRect(0, ry - 3, W, 3); x.fillStyle = '#d8b04a'; x.fillRect(0, ry - 3, W, 1); x.fillStyle = R(RT, 1); x.fillRect(0, ry - 7, 3, 4); x.fillRect(W - 3, ry - 7, 3, 4);
    x.fillStyle = R(RT, 1); x.fillRect(6, TOP - 3, W - 12, 4); x.fillStyle = '#d8b04a'; x.fillRect(6, TOP - 3, W - 12, 1); x.fillRect(4, TOP - 6, 3, 4); x.fillRect(W - 7, TOP - 6, 3, 4); x.fillRect(W / 2 - 2, TOP - 8, 4, 5);
    x.fillStyle = '#0006'; x.fillRect(0, ry, W, 3);
    for (let ty = roofRows; ty < h; ty++) for (let tx = 0; tx < w; tx++) { const X = tx * 16, Y = TOP + ty * 16; x.fillStyle = R('#ecdcbc', 3); x.fillRect(X, Y, 16, 16);
      if (tx === doorCol) { if (ty === h - 1) { x.fillStyle = R('#5c3018', 2); x.fillRect(X + 2, Y, 12, 16); x.fillStyle = R('#5c3018', 3); x.fillRect(X + 2, Y, 6, 16); x.fillStyle = '#d8b04a'; for (let i = 0; i < 3; i++) { x.fillRect(X + 4, Y + 3 + i * 5, 1, 1); x.fillRect(X + 11, Y + 3 + i * 5, 1, 1) } x.fillRect(X + 7, Y + 7, 2, 2) } else { x.fillStyle = R('#5c3018', 2); x.fillRect(X + 1, Y + 4, 14, 8); x.fillStyle = '#d8b04a'; x.fillRect(X + 2, Y + 5, 12, 6); x.fillStyle = '#3a200e'; x.fillRect(X + 4, Y + 7, 8, 2) } }
      else { x.fillStyle = '#5c3018'; x.fillRect(X + 2, Y + 2, 12, 12); x.fillStyle = (ty === h - 2) ? '#f4e8c8' : '#e8d8b0'; x.fillRect(X + 3, Y + 3, 10, 10); x.fillStyle = '#5c3018'; x.fillRect(X + 7, Y + 3, 2, 10); x.fillRect(X + 3, Y + 7, 10, 1); if (ty === h - 2) { x.fillStyle = '#ffd890'; x.fillRect(X + 4, Y + 4, 3, 3) } }
      if (tx % 2 === 0 || tx === w - 1) { const px = tx === w - 1 ? X + 12 : X; x.fillStyle = R(red, 2); x.fillRect(px, Y, 4, 16); x.fillStyle = R(red, 4); x.fillRect(px, Y, 1, 16) } }
    x.fillStyle = R('#8c8a96', 2); x.fillRect(0, H - 3, W, 3); x.fillStyle = R('#8c8a96', 4); x.fillRect(0, H - 3, W, 1);
    outline(c, '#1a1424'); return c }
  function house(w, h, roof, kind, doorCol) { if (roof === 'temple') { const k = ['T', w, h, kind, doorCol].join(); return bldCache[k] || (bldCache[k] = templeHouse(w, h, kind, doorCol)) } if (roof === 'night') { const k = ['N', w, h, kind, doorCol].join(); return bldCache[k] || (bldCache[k] = nightHouse(w, h, kind, doorCol)) } const k = [w, h, roof, kind, doorCol].join(); return bldCache[k] || (bldCache[k] = handHouse(w, h, roof, kind, doorCol)) }
  /* which tile names get which prop, and what ground they stand on */
  const PROPOF = { forest: ['forest', 'darkgrass'], pine: ['pine', 'snow'], mountain: ['mountain', 'grass'], snowmtn: ['snowmtn', 'snow'], hills: ['hill', 'grass'], rocks: ['rocks', 'sand'], barricade: ['barricade', 'road'],
    town: ['town', 'grass'], cave: ['cave', 'snow'], monastery: ['monastery', 'grass'], ruins: ['ruins', 'sand'], tower: ['tower', 'grass'], crystal: ['crystal', 'cavefloor'], pillar: ['pillar', 'stone'],
    statue: ['statue', 'stone'], shelf: ['shelf', 'wood'], machine: ['machine', 'metal'], altar: ['altar', 'stone'], well: ['well', 'grass'], counter: ['counter', 'wood'], table: ['table', 'wood'], bed: ['bed', 'wood'],
    fence: ['fence', 'grass'], sign: ['sign', 'grass'], stall: ['stall', 'cobble'], boiler: ['boiler', 'ncobble'], minemouth: ['minemouth', 'ncobble'], coal: ['coal', 'ncobble'], snowbarrel: ['snowbarrel', 'ncobble'], nlamp: ['lamp', 'ncobble'], windmill: ['windmill', 'grass'], rpillar: ['rpillar', 'ruinfloor'], rstatue: ['rstatue', 'ruinfloor'], wtown: ['wtown', 'grass'], ntown: ['ntown', 'snow'], wmonk: ['wmonk', 'hills'], wruins: ['wruins', 'sand'], wtower: ['wtower', 'grass'], maple: ['maple', 'grass'], aforest: ['forest', 'darkgrass'], censer: ['censer', 'stone'], slantern: ['slantern', 'stone'], glantern: ['slantern', 'grass'], flags: ['flags', 'stone'], fpost: ['fpost', 'stone'], bell: ['bell', 'stone'], torii: ['torii', 'stone'], zrock: ['rocks', 'zen'], ipillar_s: ['pillar', 'stone'], ialtar_s: ['altar', 'carpet'], istatue_s: ['statue', 'stone'], fountain: ['fountain', 'plaza'], fbed: ['flowerbed', 'grass'], post: ['sign', 'grass'], ianvil_s: ['anvil', 'stone'], irack_s: ['rack', 'stone'], ianvil_d: ['anvil', 'ifloor_d'], irack_d: ['rack', 'ifloor_d'], pstall: ['stall', 'plaza'], pcounter: ['counter', 'plaza'], pbarrel: ['barrel', 'plaza'], pcrate: ['crate', 'plaza'], plamp: ['lamp', 'plaza'], ncrate: ['ncrate', 'ncobble'], nfence: ['fence', 'ncobble'], ibed_n: ['bed', 'ifloor_n'], ibed_d: ['bed', 'ifloor_d'], itable_n: ['table', 'ifloor_n'], itable_d: ['table', 'ifloor_d'], ishelf_n: ['shelf', 'ifloor_n'], ishelf_d: ['shelf', 'ifloor_d'], icounter_n: ['counter', 'ifloor_n'], icounter_d: ['counter', 'ifloor_d'], ibarrel_n: ['barrel', 'ifloor_n'], ibarrel_d: ['barrel', 'ifloor_d'], icrate_n: ['crate', 'ifloor_n'], icrate_d: ['crate', 'ifloor_d'], iplant_n: ['plant', 'ifloor_n'], iplant_d: ['plant', 'ifloor_d'], ibed_s: ['bed', 'stone'], itable_s: ['table', 'stone'], ishelf_s: ['shelf', 'stone'], icounter_s: ['counter', 'stone'], ibarrel_s: ['barrel', 'stone'], icrate_s: ['crate', 'stone'], iplant_s: ['plant', 'stone'], cart: ['cart', 'nrail'], pipe: ['pipe', 'ncobble'], watertower: ['watertower', 'ncobble'], gate: ['gate', 'ncobble'], barrel: ['barrel', 'cobble'], crate: ['crate', 'cobble'], lamp: ['lamp', 'cobble'], bush: ['bush', 'grass'], towntree: ['tree', 'grass'], door: ['door', 'dirt'], lever: ['leverup', 'ruinfloor'], leverdown: ['leverdn', 'ruinfloor'] };
  const tileCache = {};
  function tile(name, variant, frame) {
    if (PROPOF[name]) name = PROPOF[name][1];
    if ((name === 'cliff' || name === 'stairs' || name[0] === 'n') && PIX.has(name)) return PIX.get(name);
    const k = name + variant + '|' + (frame || 0); if (tileCache[k]) return tileCache[k];
    const [c, x] = canvas(T, T); (TILE[name] || TILE.void)(x, rng(name.length * 977 + variant * 131 + 7), frame || 0, variant % 3);
    return tileCache[k] = c;
  }
  function prop(name, variant, frame) {
    const p = PROPOF[name]; if (!p) return null; const k = 'P' + name + variant + '|' + (frame || 0); if (tileCache[k]) return tileCache[k];
    if (MULTI.has(name)) return tileCache[k] = special(name, frame);
    const hand = { towntree: 'tree', bush: 'bush', barrel: 'barrel', crate: 'crate', lamp: 'lamp', stall: 'stall', counter: 'counter', well: 'well', fence: 'fence', coal: 'ncoal', snowbarrel: 'nbarrel', nlamp: 'lamp', ncrate: 'ncrate', cart: 'cart', pipe: 'pipe', nfence: 'fence', fbed: 'flowerbed', pstall: 'stall', pcounter: 'counter', pbarrel: 'barrel', pcrate: 'crate', plamp: 'lamp', icounter_n: 'counter', icounter_d: 'counter', icounter_s: 'counter', ibarrel_n: 'barrel', ibarrel_d: 'barrel', ibarrel_s: 'barrel', icrate_n: 'crate', icrate_d: 'crate', icrate_s: 'crate' }[name];
    if (hand && PIX.has(hand)) return tileCache[k] = PIX.get(hand);
    if (name === 'mountain' || name === 'snowmtn') return tileCache[k] = PIX.get(variant % 3 === 1 ? 'mountain2' : 'mountain', name === 'snowmtn' ? 'snow' : null);
    if (name === 'aforest') { const src = prop('forest', variant, frame), [c, x] = canvas(src.width, src.height); x.drawImage(src, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) { const r0 = a[i], g0 = a[i + 1], b0 = a[i + 2]; if (a[i + 3] && g0 > r0 + 8 && g0 > b0) { const k = (i / 4 + variant * 7) % 5 < 2; a[i] = Math.min(255, g0 * (k ? 1.15 : 1.0) + 30); a[i + 1] = g0 * (k ? .62 : .42) + r0 * .2; a[i + 2] = b0 * .45 } } x.putImageData(d, 0, 0); return tileCache[k] = c }
    if (name === 'forest') { const [c, x] = canvas(24, 24), st = PIX.get('smalltree'), r = rng(variant * 11 + 3); x.drawImage(st, 1 + (r() * 2 | 0), 2); x.drawImage(st, 11 + (r() * 2 | 0), 1 + (r() * 2 | 0)); x.drawImage(st, 6 + (r() * 3 | 0), 10); return tileCache[k] = c }
    const sz = { forest: [24, 26], mountain: [28, 28], snowmtn: [28, 28], wtown: [34, 28], ntown: [34, 28], wmonk: [30, 32], wruins: [32, 24], wtower: [20, 46] }[p[0]] || [T, 24];
    const [c, x] = canvas(sz[0], sz[1]); PROP[p[0]](x, rng(name.length * 7 + variant * 3), frame || 0, variant);
    if (!['hill'].includes(p[0])) outline(c, '#1a1424');
    return tileCache[k] = c;
  }
  const ANIM = new Set(['sea', 'water', 'murk', 'save', 'machine', 'fountain']);
  const MULTI = new Set(['boiler', 'minemouth', 'watertower', 'gate', 'windmill', 'fountain', 'bell', 'torii']);
  const isWall = n => !!WALL[n];

  /* ---------------- people & monsters (delegated) ---------------- */
  function person(spec, dir, frame) { return PEOPLE.sprite(spec, dir, frame) }
  function battler(spec, pose, frame) { return PEOPLE.sprite(spec, 2, frame, pose || 'idle') }
  function monster(tpl, pal, size) { return S3D.monster(tpl, pal, typeof size === 'number' ? size : size ? 96 : 64) }

  /* ---------------- battle backdrops: layered, dithered, 256 px wide ---------------- */
  const bcache = {}, HORIZON = .4;
  function grad(x, W, y0, y1, cols) { // dithered vertical gradient through a list of colours
    const n = cols.length - 1; for (let y = y0; y < y1; y++) { const t = (y - y0) / Math.max(1, y1 - y0 - 1) * n, i = Math.min(n - 1, Math.floor(t)), f = t - i;
      for (let X = 0; X < W; X++) P(x, X, y, 1, 1, f > BAY[(y & 3) * 4 + (X & 3)] / 16 ? cols[i + 1] : cols[i]) } }
  function ridge(x, W, base, amp, freq, seed, col, H) { for (let X = 0; X < W; X++) { const y = Math.round(base - Math.abs(Math.sin(X * freq + seed) * amp + Math.sin(X * freq * 2.7 + seed * 2) * amp * .35)); P(x, X, y, 1, H - y, col) } }
  function backdrop(kind, w, h) {
    if (!['cave', 'monastery', 'plains', 'ruins', 'snow', 'spire', 'summit', 'hills', 'lake'].includes(kind)) kind = 'plains';
    const k = kind + w + 'x' + h; if (bcache[k]) return bcache[k];
    const W = 256, H = Math.max(120, Math.round(256 * h / w)), [c, x] = canvas(W, H), r = rng(kind.length * 99), gy = Math.round(H * HORIZON);
    if (kind === 'cave') {
      grad(x, W, 0, gy, ['#06070f', '#0c0e20', '#151a34', '#1e2546']);
      for (let i = 0; i < 14; i++) { const X = r() * W | 0, L = 8 + r() * 26, wd = 4 + r() * 6; poly(x, [[X - wd, 0], [X + wd, 0], [X, L]], R('#3a3f5a', 2)); poly(x, [[X - wd, 0], [X, 0], [X, L]], R('#3a3f5a', 3)) }
      ridge(x, W, gy - 6, 14, .05, 2, R('#262b46', 2), H); ridge(x, W, gy + 4, 6, .09, 5, R('#2e3352', 2), H);
      for (let i = 0; i < 9; i++) { const X = r() * W | 0, Y = gy - 4 + r() * 16, s = 4 + r() * 6; poly(x, [[X, Y - s * 2], [X + s * .6, Y], [X - s * .6, Y]], R('#7fd8ff', 3)); poly(x, [[X, Y - s * 2], [X - s * .6, Y], [X - 1, Y]], R('#7fd8ff', 5)); ell(x, X, Y, s * 1.6, 2, '#7fd8ff22') }
      grad(x, W, gy + 10, H, ['#2e3352', '#363c5e', '#2a2f4a', '#1e2236']);
      for (let i = 0; i < 40; i++) P(x, r() * W, gy + 12 + r() * (H - gy), 3, 1, R('#4a5070', r() < .5 ? 4 : 1));
    } else if (kind === 'snow') {
      grad(x, W, 0, gy, ['#3a58b0', '#5a7ad0', '#8aa6e6', '#c4d4f6']);
      ridge(x, W, gy - 26, 22, .035, 1, R('#a8b8e0', 2), H); ridge(x, W, gy - 12, 14, .06, 4, R('#d0dcf6', 3), H);
      for (let i = 0; i < 10; i++) { const X = r() * W | 0, Y = gy - 4 - r() * 10; poly(x, [[X, Y - 14], [X + 6, Y + 2], [X - 6, Y + 2]], R('#2c6a5a', 2)); P(x, X - 4, Y - 2, 8, 1, '#ffffff') }
      grad(x, W, gy, H, ['#e8f0ff', '#d8e4fa', '#c8d6f5', '#b4c6ee']);
      for (let i = 0; i < 30; i++) P(x, r() * W, gy + r() * (H - gy), 4, 1, '#ffffff');
    } else if (kind === 'plains') {
      grad(x, W, 0, gy, ['#2a5ad0', '#4a7ae0', '#7aa6f0', '#b8d4ff']);
      for (let i = 0; i < 6; i++) { const X = r() * W, Y = 8 + r() * gy * .4; ell(x, X, Y, 18 + r() * 14, 4, '#ffffff'); ell(x, X - 6, Y - 3, 10, 4, '#ffffff'); ell(x, X + 4, Y + 2, 16, 2, '#d8e4ff') }
      ridge(x, W, gy - 22, 18, .03, 3, R('#6a7ab0', 3), H); ridge(x, W, gy - 8, 10, .05, 7, R('#3a8a3a', 2), H);
      grad(x, W, gy, H, ['#5ab04a', '#4aa040', '#3e9036', '#32782c']);
      for (let i = 0; i < 160; i++) { const X = r() * W, Y = gy + 4 + r() * (H - gy); P(x, X, Y, 1, 2, R('#4aa040', 1)); P(x, X + 1, Y - 1, 1, 1, R('#4aa040', 4)) }
      for (let i = 0; i < 14; i++) P(x, r() * W, gy + 6 + r() * (H - gy - 6), 2, 2, ['#ffe27a', '#ff9ec7', '#ffffff'][i % 3]);
    } else if (kind === 'hills') {
      grad(x, W, 0, gy, ['#3a6ad0', '#6a96e8', '#a8c4f0', '#f0d8a8']);
      for (let i = 0; i < 4; i++) { const X = r() * W, Y = 10 + r() * gy * .35; ell(x, X, Y, 20 + r() * 12, 4, '#fff4e0'); ell(x, X + 6, Y - 3, 10, 4, '#ffffff') }
      ridge(x, W, gy - 26, 16, .025, 5, R('#7a6a9a', 3), H); ridge(x, W, gy - 14, 12, .04, 9, R('#b8783a', 2), H); ridge(x, W, gy - 6, 8, .06, 2, R('#8a9a3a', 2), H);
      for (let i = 0; i < 9; i++) { const X = r() * W, Y = gy - 10 + r() * 8; ell(x, X, Y, 5, 4, R(['#d8582a', '#e8862a', '#c83a2a'][i % 3], 2)); ell(x, X - 1, Y - 1, 3, 2, R(['#d8582a', '#e8862a', '#c83a2a'][i % 3], 4)) }
      grad(x, W, gy, H, ['#8aa848', '#7a9a3e', '#6a8a36', '#5a7a2e']);
      for (let i = 0; i < 140; i++) { const X = r() * W, Y = gy + 4 + r() * (H - gy); P(x, X, Y, 1, 2, R('#7a9a3e', 1)); P(x, X + 1, Y - 1, 1, 1, R('#d8a040', 3)) }
      for (let i = 0; i < 26; i++) P(x, r() * W, gy + 4 + r() * (H - gy - 4), 2, 1, ['#e8742a', '#d84a2a', '#e8b030'][i % 3]);
    } else if (kind === 'lake') {
      grad(x, W, 0, gy, ['#4a86e0', '#7aaaf0', '#a8ccf8', '#d8ecff']);
      for (let i = 0; i < 5; i++) { const X = r() * W, Y = 8 + r() * gy * .4; ell(x, X, Y, 18 + r() * 14, 4, '#ffffff'); ell(x, X - 6, Y - 3, 10, 4, '#ffffff') }
      ridge(x, W, gy - 18, 10, .03, 4, R('#7a8ab8', 3), H);
      grad(x, W, gy - 8, gy + 10, ['#3a7ad0', '#4a8ae0', '#5a9af0']); for (let i = 0; i < 40; i++) P(x, r() * W, gy - 7 + r() * 16, 3 + r() * 6 | 0, 1, '#bfe0ff');
      grad(x, W, gy + 10, H, ['#e0c888', '#d8bc7a', '#ccb06e', '#bca060']);
      for (let i = 0; i < 120; i++) P(x, r() * W, gy + 12 + r() * (H - gy - 12), 1, 1, R('#ccb06e', r() < .5 ? 1 : 4));
      for (let i = 0; i < 8; i++) { const X = r() * W, Y = gy + 14 + r() * (H - gy - 18); ell(x, X, Y, 3, 2, R('#8a8a9a', 3)); P(x, X - 1, Y - 1, 1, 1, R('#8a8a9a', 5)) }
      for (let i = 0; i < 10; i++) { const X = r() * W; for (let k = 0; k < 3; k++) P(x, X + k * 2, gy + 9 - k, 1, 4 + k, R('#4a8a3a', 2 + k % 2)) }
    } else if (kind === 'monastery') {
      grad(x, W, 0, gy, ['#d86a3a', '#f08a4a', '#f8b06a', '#ffe0a0']);
      ridge(x, W, gy - 10, 8, .05, 2, R('#a86a4a', 2), H);
      const bx = 40, bw = 176; P(x, bx, gy - 54, bw, 54, R('#c8b8a0', 3)); poly(x, [[bx - 8, gy - 54], [128, gy - 84], [bx + bw + 8, gy - 54]], R('#8a3a2a', 3)); poly(x, [[128, gy - 84], [bx + bw + 8, gy - 54], [128, gy - 54]], R('#8a3a2a', 1));
      for (let i = 0; i < 7; i++) { P(x, bx + 10 + i * 24, gy - 44, 10, 18, R('#2a1a12', 1)); P(x, bx + 10 + i * 24, gy - 44, 10, 2, R('#d8a86a', 4)) }
      grad(x, W, gy, H, ['#d8c8a0', '#c8b890', '#b8a880', '#988860']);
      for (let y = gy + 6; y < H; y += 8) P(x, 0, y, W, 1, R('#b8a880', 1));
    } else if (kind === 'ruins') {
      grad(x, W, 0, gy, ['#061a20', '#0c2a32', '#123a42', '#1a4a52']);
      for (let i = 0; i < 7; i++) { const X = i * 38 + 6, top = gy - 64 + (i % 3) * 12; P(x, X, top, 14, gy - top + 10, R('#5a7a72', 2)); P(x, X, top, 3, gy - top + 10, R('#5a7a72', 4)); P(x, X + 12, top, 2, gy - top + 10, R('#5a7a72', 0)); P(x, X - 3, top, 20, 4, R('#5a7a72', 3)); for (let j = 0; j < 3; j++) P(x, X + r() * 12, top + 6 + r() * 30, 2, 4, R('#3a8a5a', 3)) }
      grad(x, W, gy, H, ['#2a6a7a', '#235a68', '#1d4a58', '#163a48']);
      for (let i = 0; i < 26; i++) { const X = r() * W, Y = gy + 4 + r() * (H - gy); P(x, X, Y, 8, 1, R('#4a9aaa', 4)); P(x, X + 2, Y + 1, 4, 1, R('#4a9aaa', 2)) }
      for (let i = 0; i < 18; i++) P(x, r() * W, r() * gy, 1, 1, '#7affd8');
    } else if (kind === 'spire') {
      grad(x, W, 0, gy, ['#1a0610', '#3a0c16', '#621818', '#8a2a1a']);
      for (let i = 0; i < 6; i++) { const X = i * 44 + 6, top = gy - 78 + (i & 1) * 16; P(x, X, top, 22, gy - top, R('#2a2e38', 2)); P(x, X, top, 3, gy - top, R('#2a2e38', 4)); for (let j = 0; j < 4; j++) P(x, X + 9, top + 8 + j * 14, 4, 3, R('#ff5a3a', 4)) }
      grad(x, W, gy, H, ['#4a505e', '#3e4452', '#323844', '#262a34']);
      for (let X = 0; X < W; X += 16) { P(x, X, gy, 1, H - gy, R('#4a505e', 5)); P(x, X + 1, gy, 1, H - gy, R('#4a505e', 0)) }
    } else if (kind === 'summit') {
      grad(x, W, 0, gy, ['#020108', '#0a0620', '#140c34', '#22164a']);
      for (let i = 0; i < 70; i++) P(x, r() * W, r() * gy, 1, 1, r() < .3 ? '#ffd86b' : '#ffffff');
      ell(x, W * .72, gy * .34, 18, 18, '#e8e0ff'); ell(x, W * .72 - 5, gy * .34 - 3, 16, 16, '#140c34');
      grad(x, W, gy, H, ['#2a2e38', '#22252e', '#1a1d24', '#121418']);
    }
    return bcache[k] = c;
  }
  const _tint = new WeakMap();
  function tinted(img, col) { let m = _tint.get(img); if (!m) _tint.set(img, m = {}); if (m[col]) return m[col]; const [c, x] = canvas(img.width, img.height); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return m[col] = c }
  function face(spec) { const [c, x] = canvas(16, 14); x.drawImage(person(spec, 0, 0), 0, -1); return c }
  function portrait(spec, size) { const [c, x] = canvas(size || 20, size || 30); x.drawImage(person(spec, 0, 0), 2, 2); return c }
  return { tinted, face, MULTI, windmillSails, HORIZON: .4, T, tile, prop, house, wallTile, isWall, ANIM, person, battler, monster, backdrop, portrait, canvas, rng, shade, hex, PROPOF };
})();
