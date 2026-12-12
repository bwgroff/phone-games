/* Skyshard people: 16x24 chibi sprites (SNES-style proportions) with 3-tone shading, coloured outlines,
   four facings x two walk frames, and battle poses (idle / attack / cast / hurt) with weapons. */
const PEOPLE = (() => {
  const cache = {};
  const TONE = { d: 1, s: 2, b: 3, l: 4, h: 5 };
  function sprite(spec, dir, frame, pose) {
    const key = JSON.stringify(spec) + '|' + dir + frame + (pose || ''); if (cache[key]) return cache[key];
    const battle = !!pose, OX = battle ? 8 : 0, OY = battle ? 2 : 0, W = battle ? 30 : 16, H = battle ? 27 : 24;
    const grid = new Array(W * H).fill(null);
    const mirror = dir === 3, d = mirror ? 2 : dir;
    const set = (x, y, part, tone) => { x += OX; y += OY; if (x < 0 || y < 0 || x >= W || y >= H) return; grid[y * W + x] = [part, tone || 'b'] };
    const row = (x0, x1, y, part, tf) => { for (let x = x0; x <= x1; x++) set(x, y, part, typeof tf === 'function' ? tf(x) : tf) };
    const col = (x, y0, y1, part, tf) => { for (let y = y0; y <= y1; y++) set(x, y, part, typeof tf === 'function' ? tf(y) : tf) };
    const s = spec, hs = s.hairStyle || 'short', f = frame ? 1 : 0, hurt = pose === 'hurt', lean = hurt ? 1 : 0;
    const shade = (x, l, r) => x <= l ? 'l' : x >= r ? 's' : 'b';

    if (d === 0 || d === 1) { /* ---------- front & back ---------- */
      const back = d === 1;
      // cape behind
      if (s.cape) { if (back) { for (let y = 11; y <= 21; y++) row(y > 17 ? 2 : 3, y > 17 ? 13 : 12, y, 'cape', x => shade(x, 4, 11)) } else { col(2, 12, 20, 'cape', 's'); col(13, 12, 20, 'cape', 'd') } }
      // legs & boots (walking frame lifts one foot)
      const L = f ? -1 : 0, R = f ? 0 : -1;
      if (!s.robe) { for (let y = 18; y <= 20 + L; y++) row(5, 7, y, 'pants', x => x === 5 ? 'l' : x === 7 ? 's' : 'b'); for (let y = 18; y <= 20 + R; y++) row(8, 10, y, 'pants', x => x === 10 ? 's' : 'b') }
      for (let y = 21 + L; y <= 23 + L; y++) row(5, 7, y, 'boot', x => x === 5 ? 'l' : 'b'); for (let y = 21 + R; y <= 23 + R; y++) row(8, 10, y, 'boot', x => x === 10 ? 's' : 'b');
      // torso / robe
      for (let y = 11; y <= 17; y++) row(4, 11, y, 'cloth', x => x === 4 ? 'l' : x === 11 ? 'd' : x === 10 ? 's' : 'b');
      if (s.robe) for (let y = 18; y <= 21; y++) { const w = (y - 17) >> 1; row(4 - w, 11 + w, y, 'cloth', x => x <= 4 - w ? 'l' : x >= 10 + w ? 's' : 'b') }
      row(6, 9, 11, 'cloth', 'l'); row(4, 11, 17, s.belt ? 'accent' : 'cloth', 'd');
      if (s.sash) { row(4, 11, 16, 'accent', 'b'); set(10, 17, 'accent', 's') }
      if (s.armor && !back) { row(5, 10, 12, 'metal', 'l'); row(5, 10, 13, 'metal', 'b'); set(4, 12, 'metal', 'h'); set(11, 12, 'metal', 's') }
      // arms swing
      const al = f ? -1 : 0, ar = f ? 0 : -1;
      col(3, 12 + al, 16 + al, 'cloth', y => y === 12 + al ? 'l' : 'b'); set(3, 17 + al, 'skin', 'b');
      col(12, 12 + ar, 16 + ar, 'cloth', 's'); set(12, 17 + ar, 'skin', 's');
      // head
      for (let y = 3; y <= 10; y++) row(y === 10 ? 5 : 4, y === 10 ? 10 : 11, y, back ? 'hair' : 'skin', x => x <= 4 ? 'l' : x >= 11 ? 's' : y === 10 ? 's' : 'b');
      set(7, 11, 'skin', 's'); set(8, 11, 'skin', 's');
      if (!back) {
        set(6, 6, 'eye', 'b'); set(6, 7, 'eye', 'b'); set(9, 6, 'eye', 'b'); set(9, 7, 'eye', 'b');
        if (hurt) { set(6, 6, 'skin', 'b'); set(9, 6, 'skin', 'b') }
        set(5, 8, 'blush', 'b'); set(10, 8, 'blush', 'b'); set(7, 9, 'skin', 's'); set(8, 9, 'skin', 's');
      }
      // hair
      if (hs !== 'bald' && !s.helm && !s.hood) {
        row(5, 10, 0, 'hair', 'l'); row(4, 11, 1, 'hair', x => x <= 6 ? 'h' : x >= 10 ? 's' : 'l'); row(3, 12, 2, 'hair', x => x <= 4 ? 'l' : x >= 11 ? 's' : 'b'); row(3, 12, 3, 'hair', x => x >= 11 ? 's' : 'b');
        if (!back) { row(3, 12, 4, 'hair', x => x >= 11 ? 'd' : 'b'); set(6, 4, 'skin', 'b'); set(9, 4, 'skin', 'l'); row(5, 6, 5, 'hair', 's'); row(9, 10, 5, 'hair', 's') }
        else { for (let y = 4; y <= 10; y++) row(4, 11, y, 'hair', x => x <= 5 ? 'l' : x >= 10 ? 's' : 'b') }
        const sideTo = hs === 'long' ? 14 : hs === 'pony' ? 8 : 7;
        col(3, 4, sideTo, 'hair', 'b'); col(12, 4, sideTo, 'hair', 's');
        if (hs === 'spiky') { set(4, 0, 'hair', 'l'); set(2, 1, 'hair', 'l'); set(13, 1, 'hair', 's'); set(7, -1, 'hair', 'h'); set(10, 0, 'hair', 'b'); set(2, 3, 'hair', 'b'); set(13, 3, 'hair', 's') }
        if (hs === 'pony' && back) { col(7, 10, 16, 'hair', 'b'); col(8, 10, 15, 'hair', 's'); set(7, 10, 'accent', 'b'); set(8, 10, 'accent', 's') }
        if (hs === 'pony' && !back) { set(13, 5, 'hair', 's'); set(13, 6, 'hair', 'd') }
      }
      if (hs === 'bald' && !s.helm && !s.hood) { row(5, 10, 1, 'skin', 'l'); row(4, 11, 2, 'skin', x => x <= 5 ? 'h' : 'b'); if (back) for (let y = 3; y <= 10; y++) row(4, 11, y, 'skin', x => x <= 5 ? 'l' : x >= 10 ? 's' : 'b'); row(4, 11, 3, 'accent', 'b') }
      if (s.helm) { row(5, 10, 0, 'helm', 'l'); for (let y = 1; y <= 4; y++) row(3, 12, y, 'helm', x => x <= 5 ? 'h' : x >= 11 ? 's' : 'b'); col(3, 5, 8, 'helm', 'b'); col(12, 5, 8, 'helm', 's'); if (!back) row(4, 11, 5, 'helm', 'd'); if (s.crest) col(7, -2, 0, 'accent', 'l') }
      if (s.hood) { row(5, 10, 0, 'hood', 'l'); for (let y = 1; y <= 3; y++) row(3, 12, y, 'hood', x => x <= 4 ? 'l' : x >= 11 ? 's' : 'b'); col(3, 4, 11, 'hood', 'b'); col(12, 4, 11, 'hood', 's'); if (back) for (let y = 4; y <= 11; y++) row(4, 11, y, 'hood', 'b') }
      if (s.band && !back) { row(3, 12, 3, 'accent', 'b'); set(5, 3, 'lens', 'b'); set(6, 3, 'lens', 'l'); set(9, 3, 'lens', 'b'); set(10, 3, 'lens', 'l') }
      if (s.beard && !back) { row(4, 11, 9, 'beard', 'b'); row(5, 10, 10, 'beard', 's'); row(6, 9, 11, 'beard', 's'); set(7, 9, 'skin', 's'); set(8, 9, 'skin', 's') }
    } else { /* ---------- side (facing left; mirrored for right) ---------- */
      const atk = pose === 'attack', cast = pose === 'cast';
      if (s.cape) for (let y = 11; y <= 21; y++) row(9 + lean, (y > 16 ? 12 : 11) + lean, y, 'cape', x => x >= 11 + lean ? 'd' : 's');
      // legs
      if (!s.robe) {
        if (f || atk) { for (let y = 18; y <= 20; y++) { set(5 - (y - 18 >> 1), y, 'pants', 'l'); set(6 - (y - 18 >> 1), y, 'pants', 'b') } row(3, 5, 21, 'boot', 'b'); row(3, 5, 22, 'boot', 'b'); row(2, 5, 23, 'boot', 'l');
          for (let y = 18; y <= 20; y++) row(8 + (y - 18 >> 1), 9 + (y - 18 >> 1), y, 'pants', 's'); row(9, 11, 21, 'boot', 's'); row(9, 11, 22, 'boot', 's'); row(9, 12, 23, 'boot', 's') }
        else { for (let y = 18; y <= 20; y++) row(6, 9, y, 'pants', x => x === 6 ? 'l' : x === 9 ? 's' : 'b'); row(5, 9, 21, 'boot', 'b'); row(5, 9, 22, 'boot', 'b'); row(4, 9, 23, 'boot', x => x <= 5 ? 'l' : 'b') }
      } else { for (let y = 18; y <= 21; y++) { const w = (y - 17) >> 1; row(5 - w, 10 + w, y, 'cloth', x => x <= 5 - w ? 'l' : x >= 9 + w ? 's' : 'b') } row(5, 8, 22, 'boot', 'b'); row(4, 8, 23, 'boot', 'l') }
      // torso
      for (let y = 11; y <= 17; y++) row(5 + lean, 10 + lean, y, 'cloth', x => x === 5 + lean ? 'l' : x >= 10 + lean ? 's' : 'b');
      row(5 + lean, 10 + lean, 17, s.belt ? 'accent' : 'cloth', 'd'); if (s.sash) row(5 + lean, 10 + lean, 16, 'accent', 'b');
      if (s.armor) { row(5 + lean, 9 + lean, 12, 'metal', 'l'); set(4 + lean, 12, 'metal', 'h') }
      // head
      for (let y = 3; y <= 10; y++) row(y === 10 ? 5 : 4, y === 10 ? 9 : 10, y + 0, 'skin', x => x <= 4 ? 'l' : x >= 9 ? 's' : 'b');
      for (let y = 3; y <= 10; y++) { set(4 + lean - lean, y, 'skin', 'l') }
      if (lean) for (let y = 3; y <= 10; y++) { /* tilt back: shift handled by eye/hair only */ }
      set(3, 7, 'skin', 'l'); set(3, 8, 'skin', 'b'); // nose
      if (!hurt) { set(5, 6, 'eye', 'b'); set(5, 7, 'eye', 'b') } else { set(5, 7, 'eye', 'b'); set(6, 7, 'eye', 'b') }
      set(6, 8, 'blush', 'b'); set(4, 9, 'skin', 's');
      if (hs !== 'bald' && !s.helm && !s.hood) {
        row(5, 10, 0, 'hair', 'l'); row(4, 11, 1, 'hair', x => x <= 6 ? 'h' : x >= 10 ? 's' : 'l'); row(3, 11, 2, 'hair', x => x <= 4 ? 'l' : x >= 10 ? 's' : 'b'); row(3, 11, 3, 'hair', 'b'); row(4, 6, 4, 'hair', 's');
        for (let y = 4; y <= (hs === 'long' ? 13 : 9); y++) row(7, 11, y, 'hair', x => x >= 10 ? 's' : x === 7 ? 'l' : 'b');
        set(7, 6, 'skin', 's'); set(7, 7, 'skin', 's'); // ear
        if (hs === 'spiky') { set(3, 1, 'hair', 'l'); set(12, 2, 'hair', 's'); set(12, 4, 'hair', 's'); set(6, -1, 'hair', 'h'); set(9, 0, 'hair', 'b'); set(2, 3, 'hair', 'b') }
        if (hs === 'pony') { col(12, 4, 12, 'hair', 'b'); col(13, 6, 11, 'hair', 's'); set(11, 5, 'accent', 'b') }
      }
      if (hs === 'bald' && !s.helm && !s.hood) { row(5, 9, 1, 'skin', 'l'); row(4, 10, 2, 'skin', x => x <= 5 ? 'h' : 'b'); row(4, 10, 3, 'accent', 'b'); set(7, 6, 'skin', 's') }
      if (s.helm) { row(5, 10, 0, 'helm', 'l'); for (let y = 1; y <= 4; y++) row(3, 11, y, 'helm', x => x <= 5 ? 'h' : x >= 10 ? 's' : 'b'); for (let y = 5; y <= 8; y++) row(8, 11, y, 'helm', 's'); if (s.crest) col(7, -2, 0, 'accent', 'l') }
      if (s.hood) { row(5, 10, 0, 'hood', 'l'); for (let y = 1; y <= 3; y++) row(3, 11, y, 'hood', 'b'); for (let y = 4; y <= 11; y++) row(7, 11, y, 'hood', x => x >= 10 ? 's' : 'b') }
      if (s.band) { row(3, 11, 3, 'accent', 'b'); set(4, 3, 'lens', 'l'); set(5, 3, 'lens', 'b') }
      if (s.beard) { row(3, 7, 9, 'beard', 'b'); row(4, 7, 10, 'beard', 's'); row(5, 7, 11, 'beard', 's') }
      // arm + weapon
      const W_ = s.weapon;
      if (atk) {
        row(2, 7, 13, 'cloth', x => x <= 3 ? 'l' : 'b'); row(3, 7, 12, 'cloth', 'l'); set(1, 13, 'skin', 'b'); set(1, 12, 'skin', 'l');
        if (W_ === 'sword') { row(-7, 0, 12, 'metal', 'h'); row(-6, 0, 13, 'metal', 's'); col(0, 10, 15, 'accent', 'b') }
        if (W_ === 'rod') { row(-5, 0, 12, 'wood', 'b'); set(-6, 11, 'gem', 'h'); set(-6, 12, 'gem', 'b'); set(-7, 12, 'gem', 'l') }
        if (W_ === 'dagger') { row(-3, 0, 12, 'metal', 'h'); col(0, 11, 14, 'accent', 'b') }
        if (W_ === 'fist') { set(0, 12, 'skin', 'l'); set(0, 13, 'skin', 'b'); set(-1, 12, 'accent', 'h') }
      } else if (cast) {
        col(6, 6, 11, 'cloth', 'l'); col(7, 7, 11, 'cloth', 'b'); set(6, 5, 'skin', 'l'); set(7, 5, 'skin', 'b');
        if (W_ === 'rod') { col(5, 0, 7, 'wood', 'b'); set(5, -1, 'gem', 'h'); set(4, -1, 'gem', 'l'); set(5, -2, 'gem', 'b') }
      } else {
        const sw = f ? -1 : 0; col(7 + sw + lean, 12, 16, 'cloth', y => y === 12 ? 'l' : 's'); set(7 + sw + lean, 17, 'skin', 'b');
        if (battle && W_ === 'sword') { col(6 + sw, 18, 24, 'metal', y => y === 18 ? 'h' : 'l'); row(5 + sw, 8 + sw, 17, 'accent', 'b') }
        if (battle && W_ === 'rod') { col(6 + sw, 8, 23, 'wood', 'b'); set(6 + sw, 7, 'gem', 'h'); set(5 + sw, 7, 'gem', 'l'); set(6 + sw, 6, 'gem', 'b') }
        if (battle && W_ === 'dagger') { col(6 + sw, 18, 20, 'metal', 'h') }
      }
    }
    // paint with ramps + coloured outline
    const pal = { skin: s.skin || '#f2c9a0', hair: s.hair || '#4a2a1a', cloth: s.cloth || '#3a6ac8', pants: s.pants || '#3a3048', cape: s.cape || '#7a2a3a', boot: s.boot || '#5a3a2a', accent: s.accent || '#d8b04a', helm: s.helm || '#8a8f9a', hood: s.hood || '#4a3a6a', beard: s.beard || '#4a2a1a', eye: '#1a1024', blush: '#f0a0a0', metal: '#c8d0e0', wood: '#8a5a2a', gem: s.gem || '#7fd8ff', lens: '#7fd8ff' };
    const [c, x] = GFX.canvas(W, H), img = x.createImageData(W, H), dd = img.data;
    const pix = (i) => grid[mirror ? Math.floor(i / W) * W + (W - 1 - i % W) : i];
    for (let i = 0; i < W * H; i++) { const g = pix(i); if (!g) continue; let col_; if (g[0] === 'eye' || g[0] === 'blush') col_ = S3D.ramp(pal[g[0]])[3]; else col_ = S3D.ramp(pal[g[0]])[TONE[g[1]]]; dd[i * 4] = col_[0]; dd[i * 4 + 1] = col_[1]; dd[i * 4 + 2] = col_[2]; dd[i * 4 + 3] = 255 }
    const out = new Uint8ClampedArray(dd);
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx; if (pix(i)) continue; let nb = null;
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const X = xx + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && pix(Y * W + X)) { nb = pix(Y * W + X); break } }
      if (!nb) continue; const r = S3D.ramp(pal[nb[0]])[0]; out[i * 4] = r[0] * .55; out[i * 4 + 1] = r[1] * .5; out[i * 4 + 2] = r[2] * .6 + 8; out[i * 4 + 3] = 255 }
    img.data.set(out); x.putImageData(img, 0, 0);
    return cache[key] = c;
  }
  return { sprite };
})();
