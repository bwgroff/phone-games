/* Skyshard boot: canvas loop, input routing, title, opening crawl, ending. */
const Main = {
  cv: null, ctx: null, W: 0, H: 0, last: 0, stars: [],
  boot() {
    UI.root = $('#ui'); this.cv = $('#cv'); try { applyTextSize() } catch (e) {} this.ctx = this.cv.getContext('2d');
    // size the game to the visible area so browser toolbars never cover the bottom of the screen
    const fit = () => { const vv = window.visualViewport, h = Math.round(Math.min(window.innerHeight, vv ? vv.height : 1e9)); document.documentElement.style.setProperty('--appH', h + 'px') };
    fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300)); if (window.visualViewport) visualViewport.addEventListener('resize', fit);
    const ro = new ResizeObserver(() => this.size()); ro.observe(this.cv); this.size();
    this.cv.addEventListener('pointerdown', e => { AUD.unlock(); const r = this.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (Game.mode === 'field') { Field.tap(x, y); this.held = { t: performance.now() } } else if (Game.mode === 'battle') Battle.tap(x, y) });
    this.cv.addEventListener('pointermove', e => { const h = this.held; if (!h || Game.mode !== 'field' || performance.now() - h.t < 140) return; h.t = performance.now(); const r = this.cv.getBoundingClientRect(); Field.steer(e.clientX - r.left, e.clientY - r.top) });
    const up = () => { this.held = null }; this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up); this.cv.addEventListener('pointerleave', up);
    for (let i = 0; i < 140; i++) this.stars.push({ x: Math.random(), y: Math.random() * .7, s: Math.random() < .15 ? 2 : 1, p: Math.random() * 6 });
    requestAnimationFrame(t => this.frame(t));
    setInterval(() => { if (Game.s && ['field', 'menu', 'battle'].includes(Game.mode)) Game.s.time++ }, 1000);
    if (/autotest/.test(location.search)) { Game.auto = true; return }
    this.title();
  },
  size() { const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); this.W = r.width; this.H = r.height; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); this.dpr = d; if (Battle.B && !Battle.B.fast) Battle.layout() },
  frame(t) {
    const dt = Math.min(.05, (t - this.last) / 1000 || 0); this.last = t;
    if (dt > 0) { this.avg = (this.avg || .016) * .97 + dt * .03; if (!Game.lowfx && this.avg > .028 && t > 5000 && !document.hidden) { Game.lowfx = true; console.log('Skyshard: lighter effects for smoother play') } }
    const c = this.ctx; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.imageSmoothingEnabled = false;
    try {
      if (Game.mode === 'field' || Game.mode === 'menu') Field.draw(c, this.W, this.H, Game.mode === 'menu' ? 0 : dt);
      else if (Game.mode === 'battle') Battle.draw(c, this.W, this.H, dt);
      else this.drawSky(c, dt);
      if (this.trans) this.drawTrans(c, dt);
    } catch (e) { console.error(e); if (this.trans) { const d = this.trans.done; this.trans = null; d() } }
    requestAnimationFrame(t2 => this.frame(t2));
  },
  snap() { const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; c.getContext('2d').drawImage(this.cv, 0, 0); return c },
  shatter(img) { if (Game.auto) return Promise.resolve(); return new Promise(r => { const N = 6, M = 10, pcs = []; for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const cx = (i + .5) / N - .5, cy = (j + .5) / M - .5; pcs.push({ i, j, vx: cx * (1.4 + Math.random()), vy: cy * (1.4 + Math.random()) - .2, rot: (Math.random() - .5) * 6, d: Math.random() * .12 }) } this.trans = { img, t: 0, pcs, N, M, done: r } }) },
  drawTrans(c, dt) { const T = this.trans; T.t += dt; const W = this.W, H = this.H, k = T.t / .7, pw = W / T.N, ph = H / T.M, sw = T.img.width / T.N, sh = T.img.height / T.M;
    if (T.t < .1) { c.drawImage(T.img, 0, 0, W, H); c.fillStyle = 'rgba(255,255,255,' + (T.t / .1) * .85 + ')'; c.fillRect(0, 0, W, H) }
    else { for (const p of T.pcs) { const q = Math.max(0, k - p.d), e = q * q; if (e > 1.4) continue; c.save(); c.globalAlpha = Math.max(0, 1 - e); c.translate((p.i + .5) * pw + p.vx * e * W, (p.j + .5) * ph + p.vy * e * H + e * e * H * .3); c.rotate(p.rot * e); const sc = 1 - e * .4; c.drawImage(T.img, p.i * sw, p.j * sh, sw, sh, -pw / 2 * sc, -ph / 2 * sc, pw * sc, ph * sc); c.restore() }
      if (T.t < .25) { c.fillStyle = 'rgba(255,255,255,' + (1 - (T.t - .1) / .15) * .85 + ')'; c.fillRect(0, 0, W, H) } }
    if (T.t > 1.0) { this.trans = null; T.done() } },
  drawSky(c, dt) {
    const W = this.W, H = this.H; this.t = (this.t || 0) + dt;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#03021a'); g.addColorStop(.6, '#141048'); g.addColorStop(1, '#2a1a5a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const s of this.stars) { c.globalAlpha = .4 + .6 * Math.abs(Math.sin(this.t * .8 + s.p)); c.fillStyle = s.s > 1 ? '#ffe9a8' : '#fff'; c.fillRect(Math.round(s.x * W), Math.round(s.y * H), s.s * 2, s.s * 2) }
    c.globalAlpha = 1;
    const fall = (this.t * .12) % 1.6; if (fall < 1) { const x = W * (.2 + fall * .6), y = H * (.05 + fall * .45); const gr = c.createLinearGradient(x - 80, y - 50, x, y); gr.addColorStop(0, '#8fd3ff00'); gr.addColorStop(1, '#bfe6ff'); c.strokeStyle = gr; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 80, y - 50); c.lineTo(x, y); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 2, y - 2, 5, 5) }
    if (Game.mode === 'title') { // floating starshard emblem
      const cx = W / 2, cy = H * .12 + Math.sin(this.t * 1.4) * 4, r = Math.min(W, H) * .055, q = Math.max(2, Math.round(r / 9));
      const g2 = c.createRadialGradient(cx, cy, 0, cx, cy, r * 3.2); g2.addColorStop(0, 'rgba(143,211,255,.45)'); g2.addColorStop(1, 'rgba(143,211,255,0)'); c.fillStyle = g2; c.fillRect(cx - r * 4, cy - r * 4, r * 8, r * 8);
      const pts = [[0, -1.6], [.7, -.2], [0, 1.6], [-.7, -.2]], sq = Math.abs(Math.cos(this.t * .9));
      for (let yy = -r * 1.6; yy <= r * 1.6; yy += q) for (let xx = -r * .7; xx <= r * .7; xx += q) { const nx = xx / (r * .7 * Math.max(.25, sq)), ny = yy / (r * 1.6); if (Math.abs(nx) + Math.abs(ny) > 1) continue; const lit = nx < 0; c.fillStyle = Math.abs(nx) + Math.abs(ny) > .82 ? '#e9f6ff' : lit ? '#8fd3ff' : '#4a7ad8'; c.fillRect(Math.round((cx + xx * Math.max(.25, sq)) / q) * q, Math.round((cy + yy) / q) * q, q, q) }
      const tw = (this.t * 1.7) % 3; if (tw < 1) { const a = Math.sin(tw * Math.PI), sx = cx + r * .3, sy = cy - r * .8; c.fillStyle = 'rgba(255,255,255,' + a + ')'; c.fillRect(sx - q * 3 * a, sy - q / 2, q * 6 * a, q); c.fillRect(sx - q / 2, sy - q * 3 * a, q, q * 6 * a) } }
    const px = Math.max(3, Math.round(W / 160));
    for (const [h, col, seed] of [[.62, '#1d1546', 3], [.7, '#120d30', 7], [.8, '#0a0720', 11]]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + px; x += px) { const k = x / W; const y = H * h - Math.abs(Math.sin(k * (5 + seed) + seed) * 60 + Math.sin(k * 17 + seed) * 18) * (H / 700); c.lineTo(x, Math.round(y / px) * px) }
      c.lineTo(W, H); c.fill();
    }
    if (this.endParty && Game.s) { const ps = Game.s.party.slice(0, 4), sc = Math.max(3, Math.round(W / 130)); ps.forEach((id, i) => { const img = GFX.person(DB.CHARS[id].spr, 3, (this.t * 4 | 0) % 2); const x = W / 2 - (ps.length * 20 * sc) / 2 + i * 20 * sc, y = H * .86 - 24 * sc + (i % 2 ? 2 : 0); c.imageSmoothingEnabled = false; c.drawImage(img, Math.round(x), Math.round(y), 16 * sc, 24 * sc) }) }
  },

  title() {
    Game.mode = 'title'; UI.clear(); AUD.play('prelude');
    const t = UI.el('div', null, '<h1>SKYSHARD</h1><div class="sub">A TALE OF FALLEN STARS</div>'); t.id = 'title';
    const box = UI.el('div', 'win', null, t);
    const opt = (label, fn, dis) => { const b = UI.el('button', 'opt', label, box); if (dis) b.disabled = true; b.onclick = async () => { AUD.unlock(); AUD.sfx('ok'); await SENS.enable(); fn() } };
    opt('New Game', () => this.newGame());
    opt('Continue', () => { if (loadGame()) { UI.clear(); Field.enter(Game.s.map, Game.s.x, Game.s.y, Game.s.dir) } }, !hasSave());
    try { const sv = hasSave() && JSON.parse(localStorage.getItem(SAVE_KEY)); if (sv && sv.roster) { const b = box.lastChild, M = MAPS[sv.map], lv = Math.max(...sv.party.map(id => sv.roster[id].lv)); b.insertAdjacentHTML('beforeend', '<span class="desc">' + esc((M ? M.name : '') + ' · Lv ' + lv + ' · ' + fmtTime(sv.time || 0)) + '</span>') } } catch (e) {}
    opt('Assist: ' + (Game.opts.assist ? 'ON' : 'off'), () => { Game.opts.assist = !Game.opts.assist; saveOpts(); this.title() });
    const ver = UI.el('div', 'skip', 'v' + ((document.querySelector('meta[name="skyshard:version"]') || {}).content || '1.9')); ver.style.pointerEvents = 'none'; ver.style.opacity = .6;
    const back = UI.el('a', 'skip', '‹ Arcade'); back.href = '../index.html'; back.style.left = '12px'; back.style.right = 'auto';
  },
  async crawl(lines, music) {
    UI.clear(); Game.mode = 'crawl'; AUD.play(music || 'prelude');
    const c = UI.el('div', null, null); c.id = 'crawl';
    let skip = false; const s = UI.el('button', 'skip', 'Skip ›'); s.onclick = () => { skip = true; next && next() };
    let next = null;
    for (const line of lines) {
      if (skip) break;
      c.innerHTML = '<p>' + esc(line) + '</p>';
      await new Promise(r => { next = r; const tm = setTimeout(r, Game.auto ? 1 : 4200); c.onclick = () => { clearTimeout(tm); r() } });
    }
    UI.clear();
  },
  async newGame() {
    newGame();
    await this.crawl(['A thousand years ago, the sky fell.', 'Its great spirits shattered into Starshards, and sank into ice, stone and sea.', 'Now the Empire digs them up, and burns them to make its machines walk.', 'In the frozen mines of Frosthollow, a girl who can hear the shards sing is about to wake something old.']);
    Field.busy = true; Field.enter('mine', 14, 18, 0, true); Field.busy = false;
    await Field.run(EVENTS.intro);
  },
  async ending() {
    const S = Game.s; S.flags.cleared = 1; saveGame();
    await this.crawl(['Vorn fell, and the sky-spirits rose from Ironspire like sparks from a dying fire.', 'Valdris circled once over the Shardlands, and the clouds remembered how to sing.', 'Some spirits stayed. Most went home, to wherever the sky keeps its dead.', 'Sera still hears them. On quiet nights, she sings back.'], 'prelude');
    Game.mode = 'crawl';
    const c = UI.el('div', null, null); c.id = 'crawl';
    const ps = partyChars(); this.endParty = true;
    c.innerHTML = '<p><b style="font-size:28px;color:#fff">SKYSHARD</b><br>The End<br><br><span style="font-size:15px">Time ' + fmtTime(S.time) + ' · ' + S.battles + ' battles<br>' + ps.map(p => cname(p.id) + ' Lv ' + p.lv).join(' · ') + '<br><br>Thank you for playing.</span></p>';
    const b = UI.el('button', 'win skip', 'Title ›'); b.style.color = '#fff'; b.onclick = () => location.reload();
    AUD.play('victory');
  },
};
addEventListener('load', () => Main.boot());
