/* Skyshard graphics: every sprite, tile and backdrop is generated in code as true pixels
   (integer rects on small canvases, then scaled with smoothing off). */
const GFX = (() => {
  const T = 16;
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x] }
  const P = (x, X, Y, W, H, col) => { x.fillStyle = col; x.fillRect(X, Y, W, H) };
  function ell(x, cx, cy, rx, ry, col) { x.fillStyle = col; for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / ((ry + .5) * (ry + .5))))); x.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2 + 1, 1) } }
  function poly(x, pts, col) { // pixel scanline fill
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }
    x.fillStyle = col;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + .5 && b[1] > y + .5) || (b[1] <= y + .5 && a[1] > y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) }
      xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) x.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1) }
  }
  function outline(c, col) { // 1px dark outline around opaque pixels
    const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data, W = c.width, H = c.height, o = new Uint8ClampedArray(a);
    const rgb = hex(col);
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const k = (y * W + i) * 4; if (a[k + 3]) continue;
      const n = (i > 0 && a[k - 4 + 3]) || (i < W - 1 && a[k + 4 + 3]) || (y > 0 && a[k - W * 4 + 3]) || (y < H - 1 && a[k + W * 4 + 3]);
      if (n) { o[k] = rgb[0]; o[k + 1] = rgb[1]; o[k + 2] = rgb[2]; o[k + 3] = 255 } }
    d.data.set(o); x.putImageData(d, 0, 0); return c;
  }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function shade(h, f) { const c = hex(h).map(v => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('') }

  /* ---------------- tiles ---------------- */
  const tileCache = {};
  const TILE = {
    grass(x, r) { P(x, 0, 0, 16, 16, '#3f9a3a'); for (let i = 0; i < 14; i++) P(x, r() * 16 | 0, r() * 16 | 0, 1, 2, r() < .5 ? '#55b548' : '#2f7f2e') },
    plains(x, r) { TILE.grass(x, r); for (let i = 0; i < 3; i++) { const X = r() * 14 | 0, Y = r() * 14 | 0; P(x, X, Y, 2, 2, ['#ffe27a', '#ff9ec7', '#fff'][i % 3]) } },
    forest(x, r) { P(x, 0, 0, 16, 16, '#2f7f2e'); for (const [cx, cy] of [[4, 5], [11, 4], [8, 11]]) { ell(x, cx, cy, 4, 4, '#1d5a25'); ell(x, cx - 1, cy - 1, 2, 2, '#3a9a3f'); P(x, cx, cy + 3, 1, 2, '#5a3a1c') } },
    pine(x, r) { P(x, 0, 0, 16, 16, '#e8f0ff'); for (const [cx, cy] of [[5, 3], [11, 8]]) { poly(x, [[cx, cy], [cx + 4, cy + 7], [cx - 4, cy + 7]], '#2c5e4a'); P(x, cx - 2, cy + 3, 4, 1, '#fff'); P(x, cx, cy + 7, 1, 2, '#5a3a1c') } },
    snow(x, r) { P(x, 0, 0, 16, 16, '#e8f0ff'); for (let i = 0; i < 8; i++) P(x, r() * 16 | 0, r() * 16 | 0, 2, 1, '#c8d6f5') },
    mountain(x, r) { P(x, 0, 0, 16, 16, '#3f9a3a'); poly(x, [[8, 1], [16, 15], [0, 15]], '#7a6a5a'); poly(x, [[8, 1], [16, 15], [9, 15]], '#5c4f43'); poly(x, [[8, 1], [11, 6], [5, 6]], '#f4f6ff') },
    snowmtn(x, r) { P(x, 0, 0, 16, 16, '#e8f0ff'); poly(x, [[8, 1], [16, 15], [0, 15]], '#8c97b5'); poly(x, [[8, 1], [16, 15], [9, 15]], '#6a7594'); poly(x, [[8, 1], [12, 8], [4, 8]], '#fff') },
    hills(x, r) { P(x, 0, 0, 16, 16, '#4f9a3a'); ell(x, 5, 9, 5, 3, '#6cb04a'); ell(x, 12, 12, 4, 3, '#6cb04a'); P(x, 2, 8, 5, 1, '#8ccf5e') },
    sea(x, r, f) { P(x, 0, 0, 16, 16, '#2a5bd7'); for (let i = 0; i < 4; i++) { const X = (r() * 12 + f * 3) % 14 | 0, Y = r() * 15 | 0; P(x, X, Y, 3, 1, '#7aa6ff') } },
    road(x, r) { TILE.grass(x, r); P(x, 3, 0, 10, 16, '#c9a86a'); for (let i = 0; i < 6; i++) P(x, 4 + r() * 8 | 0, r() * 16 | 0, 1, 1, '#a88a50') },
    sand(x, r) { P(x, 0, 0, 16, 16, '#e9d39a'); for (let i = 0; i < 8; i++) P(x, r() * 16 | 0, r() * 16 | 0, 1, 1, '#c9b07a') },
    bridge(x) { P(x, 0, 0, 16, 16, '#2a5bd7'); P(x, 0, 2, 16, 12, '#9a6a3a'); for (let i = 0; i < 16; i += 4) P(x, i, 2, 1, 12, '#6a4422'); P(x, 0, 2, 16, 1, '#c99a5a'); P(x, 0, 13, 16, 1, '#5a3a1c') },
    vbridge(x) { P(x, 0, 0, 16, 16, '#2a5bd7'); P(x, 2, 0, 12, 16, '#9a6a3a'); for (let i = 0; i < 16; i += 4) P(x, 2, i, 12, 1, '#6a4422'); P(x, 2, 0, 1, 16, '#c99a5a'); P(x, 13, 0, 1, 16, '#5a3a1c') },
    rocks(x, r) { TILE.grass(x, r); ell(x, 5, 9, 4, 4, '#857a6a'); ell(x, 11, 10, 4, 3, '#6e6456'); ell(x, 4, 8, 2, 1, '#a89c88') },
    barricade(x) { P(x, 0, 0, 16, 16, '#c9a86a'); P(x, 1, 5, 14, 7, '#6a6f7a'); for (let i = 1; i < 15; i += 4) P(x, i, 5, 2, 7, '#c23b3b'); P(x, 0, 12, 16, 2, '#3a3f4a') },
    town(x, r) { TILE.grass(x, r); P(x, 2, 7, 6, 6, '#e8d8b0'); poly(x, [[1, 7], [5, 3], [9, 7]], '#b5462f'); P(x, 9, 9, 6, 5, '#e8d8b0'); poly(x, [[8, 9], [12, 5], [16, 9]], '#3a5fa8'); P(x, 4, 10, 2, 3, '#5a3a1c'); P(x, 11, 11, 2, 3, '#5a3a1c') },
    cave(x, r) { TILE.snow(x, r); ell(x, 8, 9, 7, 6, '#6a7594'); ell(x, 8, 11, 4, 4, '#111522'); P(x, 4, 14, 8, 2, '#111522') },
    monastery(x, r) { TILE.hills(x, r); P(x, 3, 6, 10, 8, '#d8cfb8'); poly(x, [[2, 6], [8, 1], [14, 6]], '#8a3a2a'); P(x, 7, 9, 2, 5, '#4a2a1a'); P(x, 4, 8, 2, 2, '#ffd86b'); P(x, 10, 8, 2, 2, '#ffd86b') },
    ruins(x, r) { TILE.sand(x, r); for (const X of [2, 7, 12]) { P(x, X, 4 + (X % 3), 3, 10 - (X % 3), '#a9b8b0'); P(x, X, 4 + (X % 3), 3, 1, '#d8e6de') } P(x, 0, 14, 16, 2, '#7d8c84') },
    tower(x, r) { TILE.grass(x, r); P(x, 5, 1, 6, 14, '#4a4f5c'); P(x, 4, 0, 8, 2, '#2a2e38'); P(x, 7, 4, 2, 2, '#ff5a3a'); P(x, 7, 8, 2, 2, '#ff5a3a'); P(x, 6, 12, 4, 3, '#1a1d24') },
    /* interiors */
    cavefloor(x, r) { P(x, 0, 0, 16, 16, '#3a3f58'); for (let i = 0; i < 10; i++) P(x, r() * 16 | 0, r() * 16 | 0, 2, 1, r() < .5 ? '#4a5070' : '#2c3048') },
    cavewall(x, r) { P(x, 0, 0, 16, 16, '#1c2033'); P(x, 0, 11, 16, 5, '#2a2f48'); for (let i = 0; i < 6; i++) P(x, r() * 15 | 0, r() * 10 | 0, 2, 2, '#262b42'); P(x, 0, 11, 16, 1, '#4a5070') },
    ice(x, r) { P(x, 0, 0, 16, 16, '#9fd0ff'); P(x, 2, 3, 6, 1, '#e8f6ff'); P(x, 9, 10, 5, 1, '#e8f6ff') },
    crystal(x, r) { TILE.cavefloor(x, r); poly(x, [[8, 0], [12, 7], [10, 15], [6, 15], [4, 7]], '#7fd8ff'); poly(x, [[8, 0], [12, 7], [10, 15], [8, 15]], '#4aa8e8'); P(x, 6, 4, 1, 5, '#e8fbff') },
    stone(x, r) { P(x, 0, 0, 16, 16, '#8a8a92'); P(x, 0, 0, 16, 1, '#a4a4ac'); P(x, 0, 8, 16, 1, '#6e6e78'); P(x, 8, 0, 1, 8, '#6e6e78'); P(x, 3, 8, 1, 8, '#6e6e78') },
    wall(x, r) { P(x, 0, 0, 16, 16, '#4a4a5a'); for (let y = 0; y < 16; y += 4) { P(x, 0, y, 16, 1, '#35354a'); P(x, (y % 8) ? 4 : 10, y, 1, 4, '#35354a') } P(x, 0, 12, 16, 4, '#2a2a3a') },
    wood(x, r) { P(x, 0, 0, 16, 16, '#a8743f'); for (let y = 0; y < 16; y += 4) P(x, 0, y, 16, 1, '#8a5a2c'); P(x, r() * 12 | 0, 2, 3, 1, '#c08a50') },
    woodwall(x) { P(x, 0, 0, 16, 16, '#d8c8a0'); P(x, 0, 12, 16, 4, '#8a5a2c'); P(x, 0, 0, 16, 2, '#b8a880') },
    carpet(x) { P(x, 0, 0, 16, 16, '#a8323a'); P(x, 1, 1, 14, 14, '#c2414a'); P(x, 3, 3, 10, 10, '#a8323a') },
    door(x) { P(x, 0, 0, 16, 16, '#3a2a1a'); P(x, 2, 1, 12, 15, '#7a4a22'); P(x, 10, 8, 2, 2, '#ffd86b') },
    exit(x, r) { TILE.cavefloor(x, r); for (let i = 0; i < 4; i++) P(x, 2 + i * 2, 12 - i * 3, 12 - i * 4, 2, '#8fa0d8') },
    counter(x) { P(x, 0, 0, 16, 16, '#a8743f'); P(x, 0, 3, 16, 10, '#6a4422'); P(x, 0, 3, 16, 2, '#c08a50') },
    table(x) { P(x, 0, 0, 16, 16, '#a8743f'); ell(x, 8, 8, 6, 5, '#7a4a22'); ell(x, 8, 7, 5, 4, '#9a6232') },
    bed(x) { P(x, 0, 0, 16, 16, '#a8743f'); P(x, 2, 1, 12, 14, '#e8e8f0'); P(x, 2, 6, 12, 9, '#3a6ac8'); P(x, 4, 2, 8, 3, '#fff') },
    shelf(x) { P(x, 0, 0, 16, 16, '#6a4422'); for (let y = 2; y < 16; y += 5) { P(x, 1, y, 14, 4, '#3a2a1a'); for (let i = 2; i < 14; i += 3) P(x, i, y + 1, 2, 3, ['#c23b3b', '#3a6ac8', '#e8c84a', '#4aa84a'][(i + y) % 4]) } },
    pillar(x) { P(x, 0, 0, 16, 16, '#8a8a92'); P(x, 4, 0, 8, 16, '#d8d8e0'); P(x, 4, 0, 2, 16, '#f0f0f8'); P(x, 10, 0, 2, 16, '#a8a8b4') },
    statue(x) { TILE.stone(x); ell(x, 8, 4, 3, 3, '#c8c0a8'); P(x, 5, 7, 6, 7, '#c8c0a8'); P(x, 4, 13, 8, 3, '#8a8474') },
    altar(x) { TILE.stone(x); P(x, 2, 6, 12, 8, '#d8cfb8'); P(x, 2, 6, 12, 2, '#fff2c8'); P(x, 7, 3, 2, 3, '#ffd86b') },
    water(x, r, f) { P(x, 0, 0, 16, 16, '#1e4aa8'); for (let i = 0; i < 3; i++) P(x, (r() * 12 + f * 4) % 14 | 0, r() * 15 | 0, 3, 1, '#5a86e8') },
    murk(x, r, f) { P(x, 0, 0, 16, 16, '#1d5a5a'); for (let i = 0; i < 3; i++) P(x, (r() * 12 + f * 3) % 14 | 0, r() * 15 | 0, 3, 1, '#3a8a8a') },
    ruinfloor(x, r) { P(x, 0, 0, 16, 16, '#6a8a82'); P(x, 0, 0, 16, 1, '#8aaaa0'); P(x, 0, 0, 1, 16, '#8aaaa0'); for (let i = 0; i < 4; i++) P(x, r() * 15 | 0, r() * 15 | 0, 1, 1, '#4a7a6a') },
    ruinwall(x, r) { P(x, 0, 0, 16, 16, '#3a5550'); for (let y = 0; y < 12; y += 4) { P(x, 0, y, 16, 1, '#2a403c'); P(x, (y % 8) ? 3 : 9, y, 1, 4, '#2a403c') } P(x, 0, 12, 16, 4, '#24363a'); P(x, r() * 12 | 0, 2, 2, 3, '#3a8a5a') },
    lever(x, r) { TILE.ruinfloor(x, r); P(x, 5, 10, 6, 4, '#5a5f6a'); P(x, 7, 3, 2, 8, '#a8a8b4'); ell(x, 8, 3, 2, 2, '#c23b3b') },
    leverdown(x, r) { TILE.ruinfloor(x, r); P(x, 5, 10, 6, 4, '#5a5f6a'); P(x, 8, 8, 6, 2, '#a8a8b4'); ell(x, 13, 9, 2, 2, '#4aa84a') },
    metal(x, r) { P(x, 0, 0, 16, 16, '#4a505c'); P(x, 0, 0, 16, 1, '#6a707c'); P(x, 0, 0, 1, 16, '#6a707c'); P(x, 3, 3, 1, 1, '#2a2e38'); P(x, 12, 12, 1, 1, '#2a2e38') },
    metalwall(x) { P(x, 0, 0, 16, 16, '#2a2e38'); P(x, 0, 0, 16, 3, '#3a3f4c'); for (let i = 1; i < 16; i += 5) P(x, i, 4, 3, 7, '#1a1d24'); P(x, 0, 12, 16, 4, '#1a1d24'); P(x, 6, 6, 4, 2, '#ff5a3a') },
    grate(x) { P(x, 0, 0, 16, 16, '#1a1d24'); for (let i = 0; i < 16; i += 3) P(x, i, 0, 1, 16, '#4a505c') },
    machine(x, r, f) { TILE.metal(x, r); P(x, 2, 2, 12, 12, '#3a3f4c'); P(x, 4, 4, 8, 6, f ? '#3ad8ff' : '#2a98c8'); P(x, 4, 11, 2, 2, '#ff5a3a'); P(x, 10, 11, 2, 2, '#ffd86b') },
    redcarpet(x) { P(x, 0, 0, 16, 16, '#5a0f1a'); P(x, 2, 0, 12, 16, '#8a1a2a'); P(x, 2, 0, 1, 16, '#d8a84a'); P(x, 13, 0, 1, 16, '#d8a84a') },
    dirt(x, r) { P(x, 0, 0, 16, 16, '#8a6a42'); for (let i = 0; i < 8; i++) P(x, r() * 16 | 0, r() * 16 | 0, 1, 1, '#6a4a2a') },
    flowers(x, r) { TILE.grass(x, r); for (let i = 0; i < 5; i++) P(x, r() * 14 | 0, r() * 14 | 0, 2, 2, ['#ff9ec7', '#ffe27a', '#b8a0ff'][i % 3]) },
    hedge(x, r) { P(x, 0, 0, 16, 16, '#2a6a2a'); for (let i = 0; i < 10; i++) ell(x, r() * 16 | 0, r() * 16 | 0, 2, 2, '#3a8a3a') },
    fence(x, r) { TILE.grass(x, r); P(x, 0, 6, 16, 2, '#a8743f'); P(x, 0, 10, 16, 2, '#a8743f'); P(x, 2, 4, 2, 10, '#8a5a2c'); P(x, 12, 4, 2, 10, '#8a5a2c') },
    well(x, r) { TILE.grass(x, r); ell(x, 8, 9, 6, 5, '#8a8a92'); ell(x, 8, 9, 4, 3, '#1e4aa8'); P(x, 2, 2, 2, 7, '#6a4422'); P(x, 12, 2, 2, 7, '#6a4422'); P(x, 1, 1, 14, 2, '#8a3a2a') },
    sign(x, r) { TILE.grass(x, r); P(x, 7, 8, 2, 7, '#6a4422'); P(x, 3, 3, 10, 6, '#a8743f'); P(x, 4, 5, 8, 1, '#5a3a1c') },
    save(x, r, f) { P(x, 0, 0, 16, 16, '#22264a'); ell(x, 8, 8, 6, 6, f ? '#ffd86b' : '#ffb84a'); ell(x, 8, 8, 4, 4, '#fff6c8'); poly(x, [[8, 1], [10, 8], [8, 15], [6, 8]], '#ffffff') },
    void(x) { P(x, 0, 0, 16, 16, '#000') },
  };
  function tile(name, variant, frame) {
    const k = name + variant + '|' + (frame || 0); if (tileCache[k]) return tileCache[k];
    const [c, x] = canvas(T, T); (TILE[name] || TILE.void)(x, rng(name.length * 977 + variant * 131 + 7), frame || 0);
    return tileCache[k] = c;
  }
  const ANIM = new Set(['sea', 'water', 'murk', 'save', 'machine']);

  /* ---------------- people (16x16, 4 dirs x 2 frames) ---------------- */
  const pcache = {};
  function person(spec, dir, frame) {
    const k = JSON.stringify(spec) + dir + frame; if (pcache[k]) return pcache[k];
    const [c, x] = canvas(16, 16), s = spec, skin = s.skin || '#f2c9a0', hair = s.hair || '#4a2a1a', cl = s.cloth || '#3a6ac8', pants = s.pants || '#3a3048', boot = s.boot || '#2a1a10';
    const side = dir >= 2, back = dir === 1, step = frame ? 1 : 0;
    // legs
    if (side) { P(x, 6 + step, 12, 2, 3, pants); P(x, 8 - step, 12, 2, 3, shade(pants, -.25)); P(x, 6 + step, 15, 3, 1, boot); P(x, 8 - step, 15, 3, 1, boot) }
    else { P(x, 5, 12, 2, 3 - step, pants); P(x, 9, 12, 2, 2 + step, pants); P(x, 5, 15 - step, 2, 1, boot); P(x, 9, 14 + step, 2, 1, boot) }
    // cape
    if (s.cape && !(!side && !back)) P(x, side ? (dir === 2 ? 8 : 4) : 4, 7, side ? 4 : 8, 7, s.cape);
    // torso
    P(x, 5, 7, 6, 5, cl); P(x, 5, 11, 6, 1, s.belt || shade(cl, -.4));
    if (s.robe) P(x, 5, 11, 6, 3, cl);
    if (!side) { P(x, 4, 7, 1, 4, cl); P(x, 11, 7, 1, 4, cl); P(x, 4, 11 - step, 1, 1, skin); P(x, 11, 10 + step, 1, 1, skin) }
    else { const ax = dir === 2 ? 7 : 8; P(x, ax, 8, 1, 3, shade(cl, -.2)); P(x, ax, 11, 1, 1, skin) }
    if (s.cape && !side && !back) { P(x, 4, 7, 1, 6, s.cape); P(x, 11, 7, 1, 6, s.cape) }
    // head
    P(x, 5, 2, 6, 5, skin);
    if (s.helm) { P(x, 4, 1, 8, 3, s.helm); P(x, 4, 4, 1, 3, s.helm); P(x, 11, 4, 1, 3, s.helm); if (!back && !side) P(x, 5, 4, 6, 1, shade(s.helm, -.4)) }
    else if (s.hood) { P(x, 4, 1, 8, 3, s.hood); P(x, 4, 3, 1, 5, s.hood); P(x, 11, 3, 1, 5, s.hood) }
    else {
      P(x, 5, 1, 6, 2, hair);
      if (s.hairStyle === 'spiky') { P(x, 4, 0, 2, 2, hair); P(x, 7, 0, 2, 1, hair); P(x, 10, 0, 2, 2, hair) }
      if (s.hairStyle === 'long') { P(x, 4, 2, 1, 6, hair); P(x, 11, 2, 1, 6, hair) }
      if (s.hairStyle === 'pony' && (back || side)) P(x, dir === 2 ? 11 : dir === 3 ? 3 : 7, 3, 2, 5, hair);
      if (s.hairStyle === 'bald') P(x, 5, 1, 6, 1, skin);
      if (side) P(x, dir === 2 ? 9 : 5, 2, 2, 3, hair); else P(x, 4, 2, 1, 2, hair), P(x, 11, 2, 1, 2, hair);
    }
    if (back) P(x, 5, 2, 6, s.helm || s.hood ? 4 : 4, s.helm || s.hood || hair);
    else if (side) P(x, dir === 2 ? 6 : 9, 4, 1, 1, '#1a1020');
    else { P(x, 6, 4, 1, 1, '#1a1020'); P(x, 9, 4, 1, 1, '#1a1020') }
    if (s.beard && !back) P(x, side ? (dir === 2 ? 5 : 7) : 5, 6, side ? 4 : 6, 1, s.beard);
    outline(c, '#120a14');
    return pcache[k] = c;
  }

  /* ---------------- monsters (procedural templates) ---------------- */
  const mcache = {};
  const TPL = {
    rat(x, p) { ell(x, 15, 20, 9, 6, p.a); ell(x, 24, 15, 5, 4, p.a); P(x, 26, 11, 2, 3, p.c); P(x, 26, 15, 1, 1, p.e); P(x, 29, 16, 2, 1, p.c); for (const X of [9, 20]) P(x, X, 25, 2, 4, p.b); poly(x, [[6, 19], [1, 14], [2, 13], [7, 18]], p.c); ell(x, 14, 18, 5, 2, shade(p.a, .2)) },
    bat(x, p, s) { ell(x, 16, 16, 5, 5, p.a); poly(x, [[12, 14], [1, 8], [4, 15], [1, 20], [12, 18]], p.b); poly(x, [[20, 14], [31, 8], [28, 15], [31, 20], [20, 18]], p.b); P(x, 13, 9, 2, 3, p.a); P(x, 18, 9, 2, 3, p.a); P(x, 14, 15, 1, 1, p.e); P(x, 18, 15, 1, 1, p.e); P(x, 15, 19, 1, 2, '#fff'); P(x, 17, 19, 1, 2, '#fff') },
    beast(x, p) { ell(x, 14, 18, 10, 6, p.a); ell(x, 25, 13, 5, 5, p.a); poly(x, [[23, 7], [25, 4], [26, 9]], p.a); poly(x, [[27, 8], [29, 5], [29, 10]], p.a); P(x, 28, 15, 4, 3, shade(p.a, .15)); P(x, 26, 12, 2, 1, p.e); P(x, 30, 17, 2, 1, '#fff');
      for (const X of [6, 11, 18, 22]) P(x, X, 22, 3, 7, p.b); poly(x, [[4, 16], [0, 10], [2, 9], [6, 14]], p.a); ell(x, 14, 15, 7, 2, shade(p.a, .25)); if (p.c) P(x, 10, 13, 10, 2, p.c) },
    plant(x, p) { P(x, 15, 16, 3, 14, p.b); poly(x, [[16, 22], [6, 18], [9, 25]], p.b); poly(x, [[17, 24], [27, 20], [25, 27]], p.b); ell(x, 16, 11, 8, 7, p.a); ell(x, 16, 12, 5, 4, '#2a0a12'); for (let i = 0; i < 5; i++) P(x, 12 + i * 2, 9, 1, 2, '#fff'); P(x, 12, 6, 2, 2, p.c); P(x, 19, 6, 2, 2, p.c) },
    slime(x, p) { ell(x, 16, 21, 11, 8, p.a); ell(x, 16, 14, 7, 6, p.a); ell(x, 12, 13, 2, 2, shade(p.a, .5)); P(x, 13, 18, 2, 3, p.e); P(x, 19, 18, 2, 3, p.e) },
    golem(x, p) { P(x, 8, 10, 16, 13, p.a); P(x, 10, 4, 12, 7, p.a); P(x, 12, 6, 8, 2, p.e); P(x, 3, 11, 5, 11, p.b); P(x, 24, 11, 5, 11, p.b); P(x, 9, 23, 5, 8, p.b); P(x, 18, 23, 5, 8, p.b); P(x, 8, 10, 16, 2, shade(p.a, .25)); P(x, 13, 14, 6, 5, p.c) },
    machine(x, p) { P(x, 6, 12, 22, 10, p.a); P(x, 6, 12, 22, 2, shade(p.a, .3)); P(x, 20, 6, 9, 7, p.b); P(x, 25, 8, 3, 2, p.e); P(x, 1, 15, 6, 3, p.c); P(x, 0, 16, 2, 1, '#fff');
      for (const X of [8, 21]) { P(x, X, 22, 4, 6, p.b); P(x, X - 2, 28, 8, 3, shade(p.b, -.3)) } P(x, 10, 15, 8, 4, shade(p.a, -.25)); P(x, 11, 16, 2, 2, p.e) },
    crab(x, p) { ell(x, 16, 20, 11, 6, p.a); ell(x, 16, 18, 8, 3, shade(p.a, .3)); ell(x, 4, 13, 4, 4, p.a); ell(x, 28, 13, 4, 4, p.a); P(x, 3, 10, 2, 3, '#0004'); P(x, 13, 12, 2, 4, p.b); P(x, 18, 12, 2, 4, p.b); P(x, 13, 11, 2, 2, p.e); P(x, 18, 11, 2, 2, p.e); for (let i = 0; i < 3; i++) { P(x, 6 + i * 3, 25, 2, 5, p.b); P(x, 21 + i * 3, 25, 2, 5, p.b) } },
    knight(x, p) { P(x, 11, 12, 10, 10, p.a); P(x, 12, 4, 8, 8, p.a); P(x, 13, 7, 6, 2, p.e); P(x, 11, 22, 4, 8, p.b); P(x, 17, 22, 4, 8, p.b); P(x, 7, 13, 4, 8, p.b); P(x, 21, 12, 4, 8, p.b); P(x, 25, 3, 2, 20, '#d8d8e0'); P(x, 23, 18, 6, 2, p.c); P(x, 4, 12, 6, 10, p.c); P(x, 5, 13, 4, 8, shade(p.c, .3)); P(x, 12, 4, 8, 2, shade(p.a, .3)); if (p.d) P(x, 14, 1, 4, 3, p.d) },
    wisp(x, p) { ell(x, 16, 17, 9, 9, p.b); poly(x, [[8, 17], [16, 0], [24, 17]], p.b); ell(x, 16, 18, 6, 6, p.a); poly(x, [[11, 18], [16, 6], [21, 18]], p.a); ell(x, 16, 19, 3, 3, '#fff'); P(x, 13, 16, 2, 2, p.e); P(x, 18, 16, 2, 2, p.e) },
    eel(x, p) { for (let i = 0; i < 9; i++) ell(x, 4 + i * 3, 18 + Math.round(Math.sin(i * .8) * 5), 4, 4, i % 2 ? p.a : shade(p.a, -.15)); ell(x, 29, 13, 4, 4, p.a); P(x, 29, 11, 2, 2, p.e); P(x, 30, 15, 2, 1, '#fff'); poly(x, [[10, 12], [14, 6], [16, 13]], p.c) },
    drake(x, p) { ell(x, 14, 20, 9, 6, p.a); P(x, 20, 9, 4, 10, p.a); ell(x, 25, 8, 5, 4, p.a); P(x, 28, 9, 4, 2, shade(p.a, .2)); P(x, 26, 6, 1, 1, p.e); poly(x, [[23, 4], [25, 0], [26, 5]], p.c);
      poly(x, [[10, 15], [2, 2], [14, 8], [18, 15]], p.b); poly(x, [[6, 20], [0, 26], [2, 22]], p.a); for (const X of [9, 17]) P(x, X, 25, 3, 5, p.b); ell(x, 14, 22, 6, 2, shade(p.a, .3)) },
    soldier(x, p) { const c = person({ cloth: p.a, pants: p.b, helm: p.c, skin: '#e8b890' }, 3, 0); x.drawImage(c, 4, 4, 24, 24); P(x, 25, 2, 2, 26, '#c8c8d0'); poly(x, [[26, 0], [28, 4], [24, 4]], '#e8e8f0'); P(x, 4, 14, 5, 8, p.d || p.c) },
    hydrahead(x, p) { for (let i = 0; i < 6; i++) ell(x, 6 + i * 2, 28 - i * 3, 4, 4, p.b); ell(x, 21, 9, 8, 6, p.a); P(x, 25, 12, 7, 3, p.a); P(x, 25, 15, 6, 1, '#fff'); P(x, 22, 6, 3, 2, p.e); poly(x, [[14, 5], [12, 0], [18, 4]], p.c); P(x, 15, 9, 6, 2, shade(p.a, .3)) },
    core(x, p) { ell(x, 16, 16, 14, 14, p.b); ell(x, 16, 16, 11, 11, p.a); ell(x, 16, 16, 6, 6, p.e); ell(x, 15, 15, 2, 2, '#fff'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P(x, 16 + Math.round(Math.cos(a) * 13), 16 + Math.round(Math.sin(a) * 13), 2, 2, p.c) } },
    general(x, p) { const c = person({ cloth: p.a, pants: p.b, helm: p.c, cape: p.d, skin: '#e8b890' }, 3, 0); x.drawImage(c, 2, 2, 28, 28); P(x, 24, 0, 3, 28, '#e8e8f0'); P(x, 21, 20, 9, 2, '#ffd86b') },
    dragon(x, p) { poly(x, [[14, 6], [0, 0], [4, 12], [0, 20], [16, 16]], p.b); poly(x, [[18, 6], [32, 0], [28, 12], [32, 20], [16, 16]], p.b); ell(x, 16, 19, 8, 10, p.a); ell(x, 16, 8, 6, 5, p.a); P(x, 13, 6, 2, 2, p.e); P(x, 18, 6, 2, 2, p.e); poly(x, [[11, 4], [9, 0], [13, 3]], p.c); poly(x, [[21, 4], [23, 0], [19, 3]], p.c); ell(x, 16, 20, 4, 6, p.c); ell(x, 16, 20, 2, 3, '#fff') },
    mimic(x, p) { P(x, 4, 12, 24, 16, p.a); P(x, 4, 12, 24, 3, shade(p.a, .3)); poly(x, [[4, 12], [28, 12], [26, 2], [6, 2]], shade(p.a, -.2)); for (let i = 0; i < 7; i++) P(x, 6 + i * 3, 11, 2, 3, '#fff'); P(x, 4, 20, 24, 2, p.c); P(x, 14, 19, 4, 4, p.c); P(x, 10, 6, 3, 2, p.e); P(x, 19, 6, 3, 2, p.e) },
  };
  function monster(tpl, pal, big) {
    const k = tpl + JSON.stringify(pal) + big; if (mcache[k]) return mcache[k];
    const S = 32, [c, x] = canvas(S, S); (TPL[tpl] || TPL.slime)(x, pal); outline(c, '#0a0610');
    return mcache[k] = c;
  }

  /* ---------------- battle backdrops (low-res then scaled) ---------------- */
  const bcache = {};
  function backdrop(kind, w, h) {
    const k = kind + w + 'x' + h; if (bcache[k]) return bcache[k];
    const W = 160, H = Math.round(160 * h / w), [c, x] = canvas(W, H), r = rng(kind.length * 99);
    const bands = (cols, y0, y1) => { const n = cols.length; for (let i = 0; i < n; i++) P(x, 0, Math.round(y0 + (y1 - y0) * i / n), W, Math.ceil((y1 - y0) / n) + 1, cols[i]) };
    const gy = Math.round(H * .58);
    if (kind === 'cave') { bands(['#0a0c1a', '#11152a', '#181d38', '#1f2546'], 0, gy); for (let i = 0; i < 9; i++) { const X = r() * W | 0; poly(x, [[X, 0], [X + 6, 0], [X + 3, 10 + r() * 20]], '#2a3050') } for (let i = 0; i < 5; i++) { const X = r() * W | 0, Y = gy - 4 - r() * 20; poly(x, [[X, Y], [X + 3, Y + 12], [X - 3, Y + 12]], '#5ac8ff') } bands(['#2a2f48', '#343a58', '#2a2f48', '#22263c'], gy, H) }
    else if (kind === 'snow') { bands(['#5a78c8', '#7a96d8', '#9ab4e8', '#bcd0f4'], 0, gy); for (let i = 0; i < 6; i++) { const X = i * 30 + r() * 10; poly(x, [[X, gy], [X + 20, gy - 24 - r() * 10], [X + 40, gy]], '#e8f0ff') } bands(['#e8f0ff', '#d8e4fa', '#c8d6f5', '#b8c8ee'], gy, H) }
    else if (kind === 'plains') { bands(['#3a6ad8', '#5a8ae8', '#7aaaf4', '#a8cbff'], 0, gy); for (let i = 0; i < 4; i++) ell(x, r() * W, 10 + r() * 30, 12 + r() * 8, 3, '#f4f8ff'); for (let i = 0; i < 5; i++) ell(x, i * 40 + r() * 10, gy, 30, 10, '#4a8a3a'); bands(['#5aa848', '#4f9a3a', '#448a32', '#3a7a2a'], gy, H) }
    else if (kind === 'monastery') { bands(['#e88a4a', '#f0a860', '#f8c87a', '#ffe0a0'], 0, gy); P(x, 30, gy - 40, 100, 40, '#8a6a52'); poly(x, [[24, gy - 40], [80, gy - 62], [136, gy - 40]], '#5a2a20'); for (let i = 0; i < 6; i++) P(x, 38 + i * 16, gy - 30, 6, 12, '#2a1a12'); bands(['#c8b890', '#b8a880', '#a89870', '#988860'], gy, H) }
    else if (kind === 'ruins') { bands(['#0a2a30', '#12383e', '#1a464c', '#22545a'], 0, gy); for (let i = 0; i < 6; i++) { const X = i * 28 + 6; P(x, X, gy - 50 + (i % 2) * 14, 10, 60, '#3a5a54'); P(x, X, gy - 50 + (i % 2) * 14, 10, 3, '#5a7a72') } bands(['#2a6a7a', '#235a68', '#1d4a58', '#163a48'], gy, H); for (let i = 0; i < 12; i++) P(x, r() * W, gy + r() * (H - gy), 6, 1, '#4a8a9a') }
    else if (kind === 'spire') { bands(['#2a0a12', '#4a1018', '#6a1a1a', '#8a2a1a'], 0, gy); for (let i = 0; i < 5; i++) { const X = i * 36 + 4; P(x, X, gy - 60, 14, 60, '#1a1d24'); P(x, X + 5, gy - 50, 3, 3, '#ff5a3a') } bands(['#3a3f4c', '#2f3440', '#262a34', '#1d2028'], gy, H); for (let i = 0; i < W; i += 10) P(x, i, gy, 1, H - gy, '#4a505c') }
    else if (kind === 'summit') { bands(['#05030f', '#0d0820', '#160e34', '#22164a'], 0, gy); for (let i = 0; i < 40; i++) P(x, r() * W, r() * gy, 1, 1, r() < .3 ? '#ffd86b' : '#fff'); ell(x, W * .7, gy * .35, 14, 14, '#e8e0ff'); ell(x, W * .7 - 4, gy * .35 - 3, 12, 12, '#160e34'); bands(['#2a2e38', '#22252e', '#1a1d24', '#121418'], gy, H) }
    return bcache[k] = c;
  }

  /* portrait helper for menus: draws a person into a small canvas element */
  function portrait(spec, size) { const [c, x] = canvas(size || 20, size || 20); x.drawImage(person(spec, 0, 0), 2, 2); return c }

  return { T, tile, ANIM, person, monster, backdrop, portrait, canvas, rng, shade, hex };
})();
