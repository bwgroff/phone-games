/* Skyshard boot: canvas loop, input routing, title, opening crawl, ending. */
const Main = {
  cv: null, ctx: null, W: 0, H: 0, last: 0, stars: [],
  boot() {
    UI.root = $('#ui'); this.cv = $('#cv'); this.ctx = this.cv.getContext('2d');
    const ro = new ResizeObserver(() => this.size()); ro.observe(this.cv); this.size();
    this.cv.addEventListener('pointerdown', e => { AUD.unlock(); const r = this.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (Game.mode === 'field') Field.tap(x, y); else if (Game.mode === 'battle') Battle.tap(x, y) });
    for (let i = 0; i < 140; i++) this.stars.push({ x: Math.random(), y: Math.random() * .7, s: Math.random() < .15 ? 2 : 1, p: Math.random() * 6 });
    requestAnimationFrame(t => this.frame(t));
    setInterval(() => { if (Game.s && ['field', 'menu', 'battle'].includes(Game.mode)) Game.s.time++ }, 1000);
    if (/autotest/.test(location.search)) { Game.auto = true; return }
    this.title();
  },
  size() { const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); this.W = r.width; this.H = r.height; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); this.dpr = d; if (Battle.B && !Battle.B.fast) Battle.layout() },
  frame(t) {
    const dt = Math.min(.05, (t - this.last) / 1000 || 0); this.last = t;
    const c = this.ctx; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.imageSmoothingEnabled = false;
    try {
      if (Game.mode === 'field' || Game.mode === 'menu') Field.draw(c, this.W, this.H, Game.mode === 'menu' ? 0 : dt);
      else if (Game.mode === 'battle') Battle.draw(c, this.W, this.H, dt);
      else this.drawSky(c, dt);
    } catch (e) { console.error(e) }
    requestAnimationFrame(t2 => this.frame(t2));
  },
  drawSky(c, dt) {
    const W = this.W, H = this.H; this.t = (this.t || 0) + dt;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#03021a'); g.addColorStop(.6, '#141048'); g.addColorStop(1, '#2a1a5a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const s of this.stars) { c.globalAlpha = .4 + .6 * Math.abs(Math.sin(this.t * .8 + s.p)); c.fillStyle = s.s > 1 ? '#ffe9a8' : '#fff'; c.fillRect(Math.round(s.x * W), Math.round(s.y * H), s.s * 2, s.s * 2) }
    c.globalAlpha = 1;
    const fall = (this.t * .12) % 1.6; if (fall < 1) { const x = W * (.2 + fall * .6), y = H * (.05 + fall * .45); const gr = c.createLinearGradient(x - 80, y - 50, x, y); gr.addColorStop(0, '#8fd3ff00'); gr.addColorStop(1, '#bfe6ff'); c.strokeStyle = gr; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 80, y - 50); c.lineTo(x, y); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 2, y - 2, 5, 5) }
    const px = Math.max(3, Math.round(W / 160));
    for (const [h, col, seed] of [[.62, '#1d1546', 3], [.7, '#120d30', 7], [.8, '#0a0720', 11]]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + px; x += px) { const k = x / W; const y = H * h - Math.abs(Math.sin(k * (5 + seed) + seed) * 60 + Math.sin(k * 17 + seed) * 18) * (H / 700); c.lineTo(x, Math.round(y / px) * px) }
      c.lineTo(W, H); c.fill();
    }
  },

  title() {
    Game.mode = 'title'; UI.clear(); AUD.play('prelude');
    const t = UI.el('div', null, '<h1>SKYSHARD</h1><div class="sub">A TALE OF FALLEN STARS</div>'); t.id = 'title';
    const box = UI.el('div', 'win', null, t);
    const opt = (label, fn, dis) => { const b = UI.el('button', 'opt', label, box); if (dis) b.disabled = true; b.onclick = async () => { AUD.unlock(); AUD.sfx('ok'); await SENS.enable(); fn() } };
    opt('New Game', () => this.newGame());
    opt('Continue', () => { if (loadGame()) { UI.clear(); Field.enter(Game.s.map, Game.s.x, Game.s.y, Game.s.dir) } }, !hasSave());
    opt('Assist: ' + (Game.opts.assist ? 'ON' : 'off'), () => { Game.opts.assist = !Game.opts.assist; saveOpts(); this.title() });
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
    const ps = partyChars();
    c.innerHTML = '<p><b style="font-size:28px;color:#fff">SKYSHARD</b><br>The End<br><br><span style="font-size:15px">Time ' + fmtTime(S.time) + ' · ' + S.battles + ' battles<br>' + ps.map(p => cname(p.id) + ' Lv ' + p.lv).join(' · ') + '<br><br>Thank you for playing.</span></p>';
    const b = UI.el('button', 'win skip', 'Title ›'); b.style.color = '#fff'; b.onclick = () => location.reload();
    AUD.play('victory');
  },
};
addEventListener('load', () => Main.boot());
