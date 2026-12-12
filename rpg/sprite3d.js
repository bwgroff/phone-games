/* Skyshard monster renderer: tiny 3D primitives (ellipsoids, tapered capsules, bevelled boxes,
   flat membranes) are z-buffered, lit from the upper left, then quantized to 5-step colour ramps
   with ordered dithering and coloured outlines — a 16-bit "painted sprite" look, fully in code. */
const S3D = (() => {
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const LX = -.55, LY = -.7, LZ = .75, LL = Math.hypot(LX, LY, LZ), L = [LX / LL, LY / LL, LZ / LL];
  const H = [L[0], L[1], L[2] + 1], HL = Math.hypot(...H); H[0] /= HL; H[1] /= HL; H[2] /= HL;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rampCache = {};
  /* 6-step ramp with hue shifting: shadows go cool and saturated, lights go warm */
  function ramp(h) {
    if (rampCache[h]) return rampCache[h];
    const [r, g, b] = hex(h), out = [];
    for (const k of [-.62, -.42, -.2, 0, .22, .45]) {
      let R, G, B;
      if (k < 0) { const t = -k; R = r * (1 - t) + 30 * t * .6; G = g * (1 - t) + 20 * t * .5; B = b * (1 - t * .75) + 70 * t * .6 }
      else { const t = k; R = r + (255 - r) * t; G = g + (250 - g) * t * .92; B = b + (225 - b) * t * .8 }
      out.push([R, G, B].map(v => Math.max(0, Math.min(255, Math.round(v)))));
    }
    return rampCache[h] = out;
  }
  function render(size, prims) {
    const W = size, N = W * W, Z = new Float32Array(N).fill(-1e9), NX = new Float32Array(N), NY = new Float32Array(N), NZ = new Float32Array(N), M = new Int16Array(N).fill(-1);
    const put = (i, z, nx, ny, nz, pi) => { if (z > Z[i]) { Z[i] = z; const l = Math.hypot(nx, ny, nz) || 1; NX[i] = nx / l; NY[i] = ny / l; NZ[i] = nz / l; M[i] = pi } };
    prims.forEach((p, pi) => {
      if (p.t === 'E') { // ellipsoid
        const x0 = Math.max(0, Math.floor(p.x - p.rx)), x1 = Math.min(W - 1, Math.ceil(p.x + p.rx)), y0 = Math.max(0, Math.floor(p.y - p.ry)), y1 = Math.min(W - 1, Math.ceil(p.y + p.ry));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = (x + .5 - p.x) / p.rx, dy = (y + .5 - p.y) / p.ry, d = dx * dx + dy * dy; if (d > 1) continue; const dz = Math.sqrt(1 - d); put(y * W + x, p.z + dz * p.rz, dx / p.rx, dy / p.ry, dz / p.rz, pi) }
      } else if (p.t === 'C') { // tapered capsule
        const ax = p.x1, ay = p.y1, bx = p.x2, by = p.y2, vx = bx - ax, vy = by - ay, vv = vx * vx + vy * vy || 1, R = Math.max(p.r1, p.r2);
        const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - R)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + R)), y0 = Math.max(0, Math.floor(Math.min(ay, by) - R)), y1 = Math.min(W - 1, Math.ceil(Math.max(ay, by) + R));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + .5, py = y + .5; let t = ((px - ax) * vx + (py - ay) * vy) / vv; t = Math.max(0, Math.min(1, t));
          const cx = ax + vx * t, cy = ay + vy * t, r = p.r1 + (p.r2 - p.r1) * t, dx = px - cx, dy = py - cy, d2 = dx * dx + dy * dy; if (d2 > r * r) continue;
          const dz = Math.sqrt(r * r - d2); put(y * W + x, p.z1 + (p.z2 - p.z1) * t + dz, dx, dy, dz, pi);
        }
      } else if (p.t === 'B') { // bevelled box, front face toward viewer
        const x0 = Math.max(0, Math.floor(p.x)), x1 = Math.min(W - 1, Math.ceil(p.x + p.w) - 1), y0 = Math.max(0, Math.floor(p.y)), y1 = Math.min(W - 1, Math.ceil(p.y + p.h) - 1), bv = p.bev || 2;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const l = x - p.x, r = p.x + p.w - 1 - x, t = y - p.y, b = p.y + p.h - 1 - y; let nx = 0, ny = 0; if (l < bv) nx -= (bv - l) / bv; if (r < bv) nx += (bv - r) / bv; if (t < bv) ny -= (bv - t) / bv; if (b < bv) ny += (bv - b) / bv; put(y * W + x, p.z - Math.max(0, Math.hypot(nx, ny)) * bv, nx, ny, 1.2, pi) }
      } else if (p.t === 'P') { // flat polygon membrane with a tilted normal
        const pts = p.pts; let ya = 1e9, yb = -1e9; for (const q of pts) { ya = Math.min(ya, q[1]); yb = Math.max(yb, q[1]) }
        for (let y = Math.max(0, Math.floor(ya)); y <= Math.min(W - 1, Math.ceil(yb)); y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + .5 && b[1] > y + .5) || (b[1] <= y + .5 && a[1] > y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) } xs.sort((m, n) => m - n);
          for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(W, Math.round(xs[k + 1])); x++) { const fold = p.fold ? Math.sin((x + y) * p.fold) * .35 : 0; put(y * W + x, p.z, (p.n || [0, 0, 1])[0] + fold, (p.n || [0, 0, 1])[1], (p.n || [0, 0, 1])[2], pi) } }
      }
    });
    const [c, x] = GFX.canvas(W, W), img = x.createImageData(W, W), d = img.data;
    for (let y = 0; y < W; y++) for (let xx = 0; xx < W; xx++) {
      const i = y * W + xx; if (M[i] < 0) continue; const p = prims[M[i]], m = p.m, rp = ramp(m.c), k = i * 4;
      let v;
      if (m.glow) v = 4.2 + NZ[i] * 1.3; // self-lit
      else { const nd = NX[i] * L[0] + NY[i] * L[1] + NZ[i] * L[2], sp = Math.pow(Math.max(0, NX[i] * H[0] + NY[i] * H[1] + NZ[i] * H[2]), 18) * (m.spec || .25);
        v = .6 + 3.6 * Math.max(0, nd) + 2.6 * sp - (NZ[i] < .25 ? .5 : 0) }
      const th = BAYER[(y & 3) * 4 + (xx & 3)] - .5, lvl = Math.max(0, Math.min(5, Math.floor(v + th * .9)));
      const col = rp[lvl]; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    // inner contour lines where a nearer part overlaps a farther one
    const out = new Uint8ClampedArray(d);
    for (let y = 1; y < W - 1; y++) for (let xx = 1; xx < W - 1; xx++) {
      const i = y * W + xx; if (M[i] < 0) continue;
      for (const j of [i - 1, i + 1, i - W, i + W]) if (M[j] >= 0 && M[j] !== M[i] && Z[j] - Z[i] > 2.5 && !prims[M[i]].m.glow) { const rp = ramp(prims[M[i]].m.c)[0]; const k = i * 4; out[k] = rp[0]; out[k + 1] = rp[1]; out[k + 2] = rp[2]; break }
    }
    // coloured outer outline: darkest shade of the neighbouring material
    for (let y = 0; y < W; y++) for (let xx = 0; xx < W; xx++) {
      const i = y * W + xx; if (M[i] >= 0) continue; let nb = -1;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = xx + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < W && M[Y * W + X] >= 0) { nb = M[Y * W + X]; break } }
      if (nb < 0) continue; const rp = ramp(prims[nb].m.c)[0], k = i * 4; out[k] = rp[0] * .55; out[k + 1] = rp[1] * .5; out[k + 2] = rp[2] * .6 + 10; out[k + 3] = 255;
    }
    img.data.set(out); x.putImageData(img, 0, 0); return c;
  }

  /* ---------- model helpers (64-unit space, creature faces right toward the party... which stands on the right) ---------- */
  const mat = (c, o) => Object.assign({ c }, o || {});
  const E = (x, y, z, rx, ry, rz, m) => ({ t: 'E', x, y, z, rx, ry, rz, m });
  const C = (x1, y1, z1, x2, y2, z2, r1, r2, m) => ({ t: 'C', x1, y1, z1, x2, y2, z2, r1, r2, m });
  const B = (x, y, z, w, h, bev, m) => ({ t: 'B', x, y, z, w, h, bev, m });
  const Pm = (pts, z, n, m, fold) => ({ t: 'P', pts, z, n, m, fold });
  const eye = (x, y, z, r, col) => [E(x, y, z, r, r, r * .6, mat('#ffffff', { glow: 1 })), E(x + r * .35, y, z + r * .5, r * .5, r * .6, r * .4, mat(col || '#201018', { glow: 1 }))];
  const glowEye = (x, y, z, r, col) => [E(x, y, z, r, r * .8, r * .6, mat(col, { glow: 1 }))];

  const MODELS = {
    rat(p) { const a = mat(p.a), b = mat(p.b), c = mat(p.c, { spec: .5 }); return [
      C(12, 44, 4, 2, 30, 2, 2.2, .8, c), C(22, 50, 6, 20, 58, 6, 3, 2.5, b), C(40, 50, 8, 42, 58, 8, 3, 2.5, b),
      E(28, 42, 12, 17, 11, 12, a), E(25, 37, 18, 11, 5, 6, mat(GFX.shade(p.a, .25))),
      E(46, 34, 16, 10, 9, 9, a), C(50, 36, 20, 60, 39, 16, 5, 2, a), E(60, 39, 19, 2.2, 2, 2, mat('#ff8aa8', { spec: .8 })),
      E(42, 24, 12, 5, 6, 2, c), E(50, 25, 10, 4, 5, 2, c), ...glowEye(52, 32, 24, 2, p.e), C(54, 44, 22, 56, 47, 20, .6, .6, mat('#ffffff', { glow: 1 })),
      C(28, 50, 18, 26, 58, 18, 3, 2.4, b), C(46, 48, 18, 48, 57, 18, 3, 2.4, b)] },
    bat(p) { const a = mat(p.a), b = mat(p.b), m = mat(GFX.shade(p.b, .15), { spec: .1 }); return [
      Pm([[30, 30], [4, 12], [8, 26], [2, 34], [12, 36], [10, 46], [28, 40]], 4, [-.3, -.2, 1], m, .6), Pm([[36, 30], [62, 12], [58, 26], [63, 34], [54, 36], [56, 46], [38, 40]], 4, [.3, -.2, 1], m, .6),
      C(30, 30, 6, 6, 13, 6, 1.4, 1, b), C(36, 30, 6, 60, 13, 6, 1.4, 1, b), C(28, 33, 6, 3, 34, 6, 1, .8, b), C(38, 33, 6, 63, 34, 6, 1, .8, b),
      E(33, 34, 14, 9, 10, 9, a), E(33, 24, 16, 7, 6, 6, a), C(29, 20, 14, 26, 10, 12, 3, .6, a), C(37, 20, 14, 40, 10, 12, 3, .6, a),
      ...glowEye(30, 23, 21, 1.6, p.e), ...glowEye(36, 23, 21, 1.6, p.e), C(31, 28, 21, 31, 31, 21, .6, .3, mat('#ffffff', { glow: 1 })), C(35, 28, 21, 35, 31, 21, .6, .3, mat('#ffffff', { glow: 1 }))] },
    beast(p) { const a = mat(p.a), b = mat(p.b), c = mat(p.c || GFX.shade(p.a, .3)); return [
      C(10, 34, 4, 2, 22, 2, 3.5, 1.5, a), C(16, 44, 4, 14, 60, 4, 3.6, 2.6, b), C(38, 44, 4, 40, 60, 4, 3.6, 2.6, b),
      E(28, 38, 12, 18, 10, 12, a), E(42, 34, 16, 10, 11, 11, a), E(28, 34, 20, 12, 4, 4, c),
      E(50, 24, 18, 8, 8, 8, a), E(58, 28, 18, 6, 4, 5, mat(GFX.shade(p.a, .15))), E(62, 27, 19, 1.8, 1.6, 1.5, mat('#201018', { spec: .9 })),
      C(46, 18, 14, 44, 8, 12, 3, .6, a), C(52, 17, 16, 54, 7, 14, 3, .6, a), ...glowEye(53, 22, 24, 1.8, p.e), C(56, 31, 21, 61, 31, 20, .5, .5, mat('#ffffff', { glow: 1 })),
      C(22, 44, 18, 20, 60, 18, 3.8, 2.6, b), C(44, 44, 20, 46, 60, 20, 3.8, 2.6, b)] },
    plant(p) { const a = mat(p.a, { spec: .4 }), b = mat(p.b), c = mat(p.c, { glow: 1 }); return [
      C(32, 62, 4, 30, 36, 6, 3.5, 2.5, b), E(18, 50, 8, 12, 4, 3, b), E(46, 46, 8, 12, 4, 3, b), E(14, 58, 10, 9, 3, 3, b), E(50, 58, 10, 9, 3, 3, b),
      ...[0, 1, 2, 3, 4, 5, 6].map(i => { const t = i / 7 * Math.PI * 2; return E(31 + Math.cos(t) * 13, 24 + Math.sin(t) * 12, 6, 7, 6, 4, mat(GFX.shade(p.a, -.15))) }),
      E(31, 24, 12, 12, 11, 10, a), E(33, 28, 18, 7, 5, 3, mat('#2a0814')),
      ...[0, 1, 2, 3, 4].map(i => C(28 + i * 2.2, 24, 20, 28 + i * 2.2, 26, 20, .9, .2, mat('#ffffff', { spec: .8 }))),
      E(26, 18, 20, 2, 2, 2, c), E(37, 18, 20, 2, 2, 2, c)] },
    slime(p) { const a = mat(p.a, { spec: .9 }); return [E(32, 46, 10, 24, 15, 14, a), E(32, 34, 12, 15, 13, 12, a), E(26, 26, 22, 4, 3, 2, mat('#ffffff', { glow: 1 })), ...eye(26, 40, 22, 3, p.e), ...eye(38, 40, 22, 3, p.e), C(28, 49, 22, 36, 49, 22, .8, .8, mat('#2a0814'))] },
    soldier(p) { const arm = mat(p.a, { spec: .6 }), dk = mat(p.b), hl = mat(p.c, { spec: .9 }), sk = mat('#e8b890'), cl = mat(p.d || p.c); return [
      C(56, 2, 2, 56, 62, 2, 1.2, 1.2, mat('#c8c8d0', { spec: .9 })), C(56, 2, 3, 56, 8, 3, 2.5, .2, mat('#e8e8f0', { spec: 1 })),
      E(14, 36, 6, 9, 13, 3, cl), E(14, 36, 8, 4, 4, 3, hl),
      C(26, 46, 6, 24, 62, 6, 4, 3.4, dk), C(36, 46, 8, 38, 62, 8, 4, 3.4, dk), E(30, 38, 10, 11, 12, 9, arm), E(30, 32, 16, 9, 3, 3, mat(GFX.shade(p.a, .3), { spec: .8 })),
      E(31, 18, 14, 9, 9, 9, sk), E(31, 14, 16, 10, 8, 10, hl), C(23, 14, 18, 40, 14, 18, 2, 2, hl), E(33, 19, 22, 6, 1.3, 1, mat('#140c1c')), ...glowEye(35, 19, 23, 1, p.e || '#ff5a3a'),
      C(40, 34, 16, 52, 40, 16, 3.2, 2.8, arm), E(54, 40, 16, 3, 3, 3, sk), C(22, 34, 12, 16, 44, 12, 3.2, 2.8, arm)] },
    general(p) { const arm = mat(p.a, { spec: .7 }), dk = mat(p.b), gold = mat(p.c, { spec: 1 }), cape = mat(p.d || '#6a1a2a'), sk = mat('#e8b890'); return [
      Pm([[18, 22], [42, 22], [48, 62], [10, 62]], 2, [-.2, 0, 1], cape, .35),
      C(26, 46, 8, 24, 63, 8, 5, 4, dk), C(38, 46, 10, 40, 63, 10, 5, 4, dk), E(32, 36, 12, 13, 14, 10, arm), E(32, 30, 18, 11, 4, 4, gold),
      E(20, 26, 14, 7, 5, 6, arm), E(44, 26, 16, 7, 5, 6, arm),
      E(32, 15, 14, 8, 8, 8, sk), E(32, 11, 17, 9, 7, 9, arm), C(32, 4, 18, 32, 10, 18, 1.5, 3, gold), E(34, 16, 22, 5, 1.2, 1, mat('#140c1c')), ...glowEye(36, 16, 23, 1, p.e),
      C(46, 34, 18, 52, 22, 18, 3.4, 3, arm), C(53, 26, 22, 60, 0, 22, 2.2, 1.4, mat('#e8e8f0', { spec: 1 })), B(48, 24, 24, 10, 3, 1, gold), C(20, 34, 16, 18, 46, 16, 3.4, 3, arm)] },
    machine(p) { const a = mat(p.a, { spec: .7 }), b = mat(p.b, { spec: .5 }), c = mat(p.c, { spec: .9 }); return [
      C(16, 42, 4, 10, 62, 4, 3.5, 3, b), C(44, 42, 4, 50, 62, 4, 3.5, 3, b), B(4, 58, 6, 14, 5, 2, b), B(44, 58, 6, 14, 5, 2, b),
      B(8, 26, 12, 40, 20, 4, a), B(12, 30, 16, 14, 8, 2, mat(GFX.shade(p.a, -.25))), E(19, 34, 20, 3, 3, 2, mat(p.e, { glow: 1 })),
      B(36, 12, 16, 22, 16, 3, b), B(48, 17, 20, 8, 4, 1, mat(p.e, { glow: 1 })), C(46, 30, 18, 62, 30, 18, 2.5, 2, c), C(56, 30, 19, 63, 30, 19, 1.4, 1.4, mat('#ffffff', { glow: 1 })),
      C(22, 46, 14, 20, 62, 14, 4, 3, b), C(42, 46, 14, 44, 62, 14, 4, 3, b), B(14, 58, 18, 14, 5, 2, b), B(36, 58, 18, 14, 5, 2, b), C(8, 30, 14, 2, 22, 14, 2, 2, c)] },
    crab(p) { const a = mat(p.a, { spec: .7 }), b = mat(p.b), c = mat(p.c); return [
      ...[0, 1, 2].map(i => C(18 - i * 4, 44, 4, 6 - i * 3, 60, 4, 1.8, 1.2, b)), ...[0, 1, 2].map(i => C(44 + i * 4, 44, 4, 56 + i * 3, 60, 4, 1.8, 1.2, b)),
      E(32, 42, 10, 22, 12, 12, a), E(32, 36, 16, 16, 5, 6, mat(GFX.shade(p.a, .25), { spec: .9 })),
      C(28, 32, 16, 26, 22, 16, 1.2, 1.2, b), C(36, 32, 16, 38, 22, 16, 1.2, 1.2, b), ...glowEye(26, 21, 18, 2, p.e), ...glowEye(38, 21, 18, 2, p.e),
      C(12, 40, 18, 8, 30, 20, 2.5, 2.5, a), E(8, 24, 22, 7, 6, 6, a), E(10, 20, 24, 5, 2, 3, c), C(52, 40, 18, 56, 30, 20, 2.5, 2.5, a), E(56, 24, 22, 7, 6, 6, a), E(54, 20, 24, 5, 2, 3, c)] },
    knight(p) { const a = mat(p.a, { spec: .4 }), b = mat(p.b), c = mat(p.c, { spec: .6 }); return [
      E(14, 38, 6, 10, 14, 3, c), E(14, 38, 9, 5, 7, 2, mat(GFX.shade(p.c, .3))),
      C(26, 46, 6, 24, 63, 6, 4.5, 3.6, b), C(36, 46, 8, 38, 63, 8, 4.5, 3.6, b), E(31, 36, 10, 12, 13, 9, a), E(31, 30, 16, 10, 3, 3, mat(GFX.shade(p.a, .25))),
      E(31, 16, 14, 9, 9, 9, a), B(24, 14, 20, 15, 3, 1, mat('#0a0a10')), ...glowEye(28, 15, 22, 1.4, p.e), ...glowEye(35, 15, 22, 1.4, p.e), C(31, 7, 16, 31, 2, 14, 2, .5, mat(p.d || p.e, { glow: 1 })),
      C(42, 32, 16, 50, 40, 16, 3.4, 3, a), C(50, 44, 20, 56, 4, 20, 2, 1.2, mat('#b8c8c8', { spec: .7 })), B(46, 40, 22, 10, 3, 1, c)] },
    wisp(p) { const a = mat(p.a, { glow: 1 }), b = mat(p.b, { glow: 1 }); return [
      ...[0, 1, 2, 3, 4].map(i => E(32 + Math.sin(i * 1.7) * 4, 50 - i * 9, 4, 16 - i * 2.6, 12 - i, 8, b)), C(32, 30, 8, 32, 2, 8, 9, .5, b),
      E(32, 40, 12, 10, 11, 8, a), C(32, 34, 12, 32, 12, 12, 7, .5, a), E(32, 42, 18, 5, 5, 4, mat('#ffffff', { glow: 1 })), E(28, 38, 20, 1.6, 2, 1, mat(p.e, { glow: 1 })), E(36, 38, 20, 1.6, 2, 1, mat(p.e, { glow: 1 }))] },
    eel(p) { const a = mat(p.a, { spec: .7 }), c = mat(p.c, { glow: 0 }); const out = [];
      for (let i = 0; i < 12; i++) { const x = 6 + i * 4, y = 44 + Math.sin(i * .7) * 9 - i * 1.2; out.push(E(x, y, 6 + i, 6 - i * .15, 6 - i * .15, 6, i % 2 ? a : mat(GFX.shade(p.a, -.1), { spec: .7 }))); if (i % 3 === 1) out.push(C(x, y - 5, 4 + i, x - 3, y - 12, 4 + i, 2, .3, c)) }
      out.push(E(54, 24, 20, 8, 6, 7, a), E(60, 28, 20, 5, 2.5, 4, mat(GFX.shade(p.a, .2))), ...glowEye(54, 21, 26, 1.8, p.e), C(58, 30, 24, 63, 30, 22, .5, .5, mat('#ffffff', { glow: 1 }))); return out },
    drake(p) { const a = mat(p.a, { spec: .5 }), b = mat(p.b), c = mat(p.c, { spec: .9 }); return [
      Pm([[22, 26], [2, 2], [12, 18], [4, 22], [16, 30], [30, 34]], 3, [-.2, -.3, 1], b, .5), C(20, 26, 4, 2, 2, 4, 1.2, .8, c),
      C(14, 44, 6, 2, 56, 4, 4, 1, a), C(20, 46, 6, 18, 62, 6, 3.4, 2.4, b), E(28, 42, 12, 14, 9, 10, a), E(28, 46, 18, 9, 4, 4, mat(GFX.shade(p.a, .35))),
      C(36, 38, 14, 48, 20, 16, 5, 3.5, a), E(52, 16, 18, 8, 6, 7, a), E(59, 19, 18, 5, 3, 4, mat(GFX.shade(p.a, .2))), C(48, 11, 16, 44, 2, 14, 2, .5, c), ...glowEye(53, 13, 24, 1.6, p.e),
      Pm([[34, 30], [56, 4], [52, 20], [62, 22], [46, 38]], 20, [.2, -.3, 1], mat(GFX.shade(p.b, .2)), .5), C(36, 46, 16, 38, 62, 16, 3.4, 2.4, b)] },
    hydrahead(p) { const a = mat(p.a, { spec: .6 }), b = mat(p.b), c = mat(p.c, { spec: .9 }); const out = [];
      for (let i = 0; i < 9; i++) out.push(E(10 + i * 3.4, 60 - i * 5, 4 + i, 7 - i * .25, 7 - i * .25, 6, i % 2 ? b : mat(GFX.shade(p.b, -.1))));
      out.push(E(44, 16, 14, 13, 10, 10, a), C(48, 22, 14, 63, 24, 14, 6, 3, a), C(48, 28, 16, 62, 30, 16, 4, 2.5, b), ...[0, 1, 2, 3].map(i => C(50 + i * 3, 25, 20, 50 + i * 3, 28, 20, .8, .2, mat('#ffffff', { spec: 1 }))),
        C(38, 8, 14, 26, 0, 12, 3, .5, c), C(44, 6, 16, 40, -2, 14, 2.5, .5, c), ...glowEye(48, 12, 24, 2.4, p.e)); return out },
    core(p) { const a = mat(p.a, { spec: 1 }), b = mat(p.b, { spec: .6 }), c = mat(p.c, { spec: .9 }); const out = [E(32, 32, 8, 28, 28, 20, b)];
      for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; out.push(E(32 + Math.cos(t) * 25, 32 + Math.sin(t) * 25, 20, 3.5, 3.5, 3, c)) }
      out.push(E(32, 32, 14, 20, 20, 16, a), E(32, 32, 26, 10, 10, 6, mat(p.e, { glow: 1 })), E(30, 30, 31, 4, 4, 2, mat('#ffffff', { glow: 1 }))); return out },
    dragon(p) { const a = mat(p.a, { spec: .5 }), b = mat(p.b), c = mat(p.c, { spec: 1 }), e = p.e; return [
      Pm([[26, 20], [0, 0], [6, 14], [0, 26], [10, 30], [4, 44], [26, 34]], 2, [-.3, -.2, 1], mat(GFX.shade(p.b, .1)), .4), Pm([[38, 20], [64, 0], [58, 14], [64, 26], [54, 30], [60, 44], [38, 34]], 2, [.3, -.2, 1], mat(GFX.shade(p.b, .1)), .4),
      C(28, 50, 6, 24, 64, 6, 5, 4, b), C(36, 50, 8, 40, 64, 8, 5, 4, b), E(32, 38, 12, 13, 15, 10, a), E(32, 40, 20, 7, 10, 4, mat(e, { glow: 1 })), E(32, 40, 24, 3, 5, 2, mat('#ffffff', { glow: 1 })),
      E(20, 26, 14, 7, 5, 6, a), E(44, 26, 14, 7, 5, 6, a), E(32, 14, 14, 8, 8, 8, a), C(26, 10, 14, 18, 0, 12, 2.5, .5, c), C(38, 10, 14, 46, 0, 12, 2.5, .5, c), ...glowEye(29, 14, 21, 1.5, e), ...glowEye(35, 14, 21, 1.5, e),
      C(46, 34, 18, 56, 44, 18, 3.4, 2.8, a), C(18, 34, 18, 8, 44, 18, 3.4, 2.8, a), C(57, 46, 20, 60, 8, 20, 2, 1.2, mat('#e8e0ff', { spec: 1 }))] },
    mimic(p) { const a = mat(p.a, { spec: .3 }), b = mat(p.b), c = mat(p.c, { spec: 1 }); return [
      B(6, 30, 8, 52, 30, 3, a), B(6, 44, 12, 52, 4, 1, c), B(28, 42, 14, 8, 8, 2, c), B(8, 6, 4, 48, 16, 3, mat(GFX.shade(p.a, -.15))), B(6, 20, 6, 52, 6, 2, c),
      B(10, 24, 10, 44, 8, 1, mat('#2a0814')), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => C(12 + i * 5.5, 24, 14, 12 + i * 5.5, 28, 14, 1.5, .3, mat('#ffffff', { spec: .8 }))),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => C(14 + i * 5.5, 32, 14, 14 + i * 5.5, 29, 14, 1.5, .3, mat('#ffffff', { spec: .8 }))), C(30, 30, 16, 44, 40, 18, 3, 2, mat('#d84a6a', { spec: .8 })),
      ...glowEye(20, 14, 12, 2, p.e), ...glowEye(42, 14, 12, 2, p.e)] },
    golem(p) { const a = mat(p.a), b = mat(p.b), c = mat(p.c, { glow: 1 }); return [B(14, 22, 10, 36, 26, 4, a), B(20, 6, 14, 24, 16, 3, a), B(24, 12, 18, 16, 3, 1, c), B(2, 24, 12, 12, 24, 3, b), B(50, 24, 12, 12, 24, 3, b), B(16, 48, 10, 12, 16, 3, b), B(36, 48, 10, 12, 16, 3, b), E(32, 34, 16, 6, 6, 4, c)] },
  };
  const cache = {};
  function monster(tpl, pal, size) {
    const k = tpl + JSON.stringify(pal) + size; if (cache[k]) return cache[k];
    const prims = (MODELS[tpl] || MODELS.slime)(pal), s = size / 64;
    if (s !== 1) for (const p of prims) { for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz', 'x1', 'y1', 'z1', 'x2', 'y2', 'z2', 'r1', 'r2', 'w', 'h', 'bev']) if (p[key] != null) p[key] *= s; if (p.pts) p.pts = p.pts.map(q => [q[0] * s, q[1] * s]) }
    return cache[k] = render(size, prims);
  }
  return { monster, ramp, render };
})();
