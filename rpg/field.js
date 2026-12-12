/* Skyshard field: tile maps, tap-to-move, people, chests, encounters, and the event script runner. */
const Field = {
  map: null, px: 0, py: 0, dir: 0, path: [], moveT: 0, from: null, busy: false, frame: 0, t: 0, S: 2,

  enter(id, x, y, dir, quiet) {
    const S = Game.s, M = MAPS[id];
    this.map = M; S.map = id; this.px = S.x = x; this.py = S.y = y; this.trail = []; this.dir = S.dir = dir || 0; this.path = []; this.from = null;
    { const [bx, by] = [[0, -1], [0, 1], [1, 0], [-1, 0]][this.dir] || [0, 1]; this.trail = []; let cx = x, cy = y; for (let i = 0; i < 2; i++) { const c = this.cell(cx + bx, cy + by); if (c && c.walk && !c.L.exit && !c.L.door && !c.L.enter) { cx += bx; cy += by } this.trail.push([cx, cy, this.dir]) } }
    Game.mode = 'field'; UI.clear(); this.hud(); this.fade = Game.auto ? 0 : 1; this.fadeDir = -1;
    AUD.play(M.music); AUD.ambient(M.amb || null);
    if (!quiet) UI.banner(M.name);
    if (M.canSave && !Game.auto && S.flags.intro && (!S.savedAt || Date.now() - S.savedAt > 90e3)) { if (saveGame()) { const a = UI.el('div', 'small', '✓ Autosaved'); a.id = 'autosave'; setTimeout(() => a.remove(), 1600) } }
    if (M.onEnter && !this.busy) this.run(EVENTS[M.onEnter]);
  },
  fadeOut() { if (Game.auto) return Promise.resolve(); this.busyFade = true; this.fadeDir = 1; this.fade = Math.max(0, this.fade || 0); return new Promise(r => { const t0 = performance.now(), tick = () => { if (this.fade >= 1 || performance.now() - t0 > 400) { this.busyFade = false; r() } else requestAnimationFrame(tick) }; tick() }) },
  hud() { const b = UI.el('button', 'win fbtn', 'Menu'); b.id = 'menuBtn'; b.onclick = () => { if (!this.busy && Game.mode === 'field') Menu.open() } },
  zoneAt() {
    const M = this.map; if (!M || !M.zones) return M ? M.zone : 'plains';
    for (const [x0, y0, x1, y1, z] of M.zones) if (this.px >= x0 && this.px <= x1 && this.py >= y0 && this.py <= y1) return z;
    return M.zone;
  },
  cell(x, y) {
    const M = this.map, row = M.rows[y]; if (!row || x < 0 || x >= row.length) return null;
    const ch = row[x], L = M.leg[ch] || { tile: 'void', walk: false };
    let tile = L.tile, walk = L.walk;
    if (L.flag && Game.s.flags[L.flag]) { tile = L.alt; walk = true }
    if (L.flagTile && Game.s.flags[L.flagTile]) tile = L.alt;
    if (L.door) walk = !!(M.links && M.links[x + ',' + y]);
    return { ch, tile, walk, L };
  },
  npcs() { return (this.map.npcs || []).filter(n => (!n.if || Game.s.flags[n.if]) && (!n.unless || !Game.s.flags[n.unless])) },
  chestAt(x, y) { const c = this.map.chests && this.map.chests[x + ',' + y]; return c ? Object.assign({ key: this.map.id + ':' + x + ',' + y }, c) : null },
  blocked(x, y) {
    const c = this.cell(x, y); if (!c || !c.walk) return true;
    if (this.npcs().some(n => n.x === x && n.y === y)) return true;
    if (this.chestAt(x, y)) return true;
    return false;
  },
  /* BFS path */
  findPath(tx, ty, adjacent) {
    const W = 64, start = [this.px, this.py], key = (x, y) => y * 256 + x, prev = new Map([[key(...start), null]]), q = [start];
    const goal = (x, y) => adjacent ? Math.abs(x - tx) + Math.abs(y - ty) === 1 : x === tx && y === ty;
    if (goal(...start)) return [];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny); if (prev.has(k) || this.blocked(nx, ny)) continue;
        prev.set(k, [x, y]);
        if (goal(nx, ny)) { const out = [[nx, ny]]; let p = [x, y]; while (p && !(p[0] === start[0] && p[1] === start[1])) { out.unshift(p); p = prev.get(key(...p)) } return out }
        if (prev.size < 6000) q.push([nx, ny]);
      }
    }
    return null;
  },
  tap(sx, sy) {
    if (this.busy || this.busyFade || Game.mode !== 'field') return;
    AUD.unlock();
    const T = 16 * this.S, cam = this.cam(), tx = Math.floor((sx + cam.x) / T), ty = Math.floor((sy + cam.y) / T);
    const npc = this.npcs().find(n => n.x === tx && n.y === ty), chest = this.chestAt(tx, ty); let obj = (this.map.objs || []).find(o => o.x === tx && o.y === ty);
    if (!npc && !chest && !obj) { const tc = this.cell(tx, ty), lore = tc && this.tileLore(tc.tile, tx, ty); if (lore) obj = { x: tx, y: ty, steps: lore } }
    const across = (npc && this.isCounterBetween(tx, ty)) ? this.acrossSpot(tx, ty) : null;
    if (npc || chest || obj) {
      let p = across ? this.findPath(across[0], across[1]) : this.findPath(tx, ty, true);
      if (p) this.path = p, this.pending = { npc, chest, obj, x: tx, y: ty };
      return;
    }
    const c = this.cell(tx, ty); if (!c) return;
    const p = this.findPath(tx, ty, !c.walk); if (p) { this.path = p; this.pending = null } else this.badTap = { x: tx, y: ty, t: .45 }
  },
  steer(sx, sy) { // drag to keep walking toward the finger
    if (this.busy || this.busyFade || Game.mode !== 'field' || this.pending) return;
    const T = 16 * this.S, cam = this.cam(), tx = Math.floor((sx + cam.x) / T), ty = Math.floor((sy + cam.y) / T), c = this.cell(tx, ty); if (!c) return;
    const p = this.findPath(tx, ty, !c.walk); if (p) this.path = p;
  },
  tileLore(tile, x, y) { // flavour for tapping scenery
    const h = (x * 7 + y * 13) % 5, B = ['"Songs of the Sky-Spirits", vol. II. Most pages are about weather.', '"Proper Care of Mining Lamps." Someone has underlined "never".', 'A ledger of debts. Every line ends in "the Empire".', '"A Child\'s Book of Starshards." The pictures are lovely.', 'A cookbook. One page, "Sunplum Tart", is stained and well loved.'];
    if (/^ishelf/.test(tile)) return [['say', '', B[h]]];
    if (tile === 'bell') return [['sfx', 'bell'], ['say', '', 'BONNNG. The note rolls down the hillside and keeps going.']];
    if (tile === 'well') return [['say', '', 'You hear water far below. Someone dropped a coin; it glints back up at you.']];
    if (tile === 'fountain') return [['sfx', 'water'], ['say', '', 'The fountain is full of wishes. Most of them are copper.']];
    if (tile === 'post') return [['say', '', this.map.id === 'town' ? (y < 8 ? 'BREKK MILL · Fresh flour daily · No shard-hum refunds' : 'NORTH: Market · EAST: hills & Monastery · SOUTH: the lake road') : 'A weathered sign.']];
    if (tile === 'windmill') return [['say', '', 'The sails creak round. The whole frame hums, very faintly.']];
    if (tile === 'crops' ) return [['say', '', 'Rows of wheat, nearly ready. A scarecrow would help.']];
    if (tile === 'boiler') return [['say', '', 'An Imperial steam boiler. It is warm, and it is the only warm thing here.']];
    if (tile === 'watertower') return [['say', '', 'Frozen solid. Someone has carved "VORN STINKS" in the ice.']];
    if (tile === 'censer') return [['say', '', 'Incense: cedar and something sweet. Your shoulders drop an inch.']];
    if (tile === 'torii') return null;
    if (/statue/.test(tile)) return [['say', '', 'A weathered figure holding a star. Its face has worn smooth.']];
    if (tile === 'ialtar_s') return [['say', '', 'The altar where Gaius slept. It is still warm.']];
    if (tile === 'forge') return [['say', '', 'The forge roars. Better not touch.']];
    if (tile === 'fireplace') return [['say', '', 'A crackling fire. You warm your hands for a moment.']];
    return null;
  },
  isCounterBetween(x, y) { const c = this.cell(x, y + 1); return c && /counter$/.test(c.tile) },
  acrossSpot(x, y) { return [x, y + 2] },
  cam() { const T = 16 * this.S, W = this.vw, H = this.vh, M = this.map; let px = this.rx * T + T / 2 - W / 2, py = this.ry * T + T / 2 - H / 2;
    const mw = M.rows[0].length * T, mh = M.rows.length * T; px = mw < W ? (mw - W) / 2 : clamp(px, 0, mw - W); py = mh < H ? (mh - H) / 2 : clamp(py, 0, mh - H + Math.round(T * .75)); return { x: Math.round(px), y: Math.round(py) } },

  npcLife(dt) { // idle turns and short wanders make towns feel inhabited
    for (const n of this.npcs()) {
      if (n.from) { n.mt += dt / .35; if (n.mt >= 1) n.from = null; continue }
      n._t = (n._t == null ? 2 + Math.random() * 4 : n._t) - dt; if (n._t > 0) continue; n._t = 2.5 + Math.random() * 4;
      if (this.isCounterBetween(n.x, n.y)) continue;
      if (n.hx == null) { n.hx = n.x; n.hy = n.y; n.d0 = n.dir || 0 }
      if (n.wander && Math.random() < .65) { const [dx, dy] = [[0, 1], [0, -1], [1, 0], [-1, 0]][Math.random() * 4 | 0], nx = n.x + dx, ny = n.y + dy, c = this.cell(nx, ny);
        const busyCell = (nx === this.px && ny === this.py) || this.path.some(p => p[0] === nx && p[1] === ny) || (this.from && nx === this.from[0] && ny === this.from[1]);
        if (Math.abs(nx - n.hx) + Math.abs(ny - n.hy) <= n.wander && c && c.walk && !c.L.door && !c.L.exit && !c.L.enter && !c.L.save && !busyCell && !this.blocked(nx, ny)) { n.from = [n.x, n.y]; n.mt = 0; n.x = nx; n.y = ny; n.dir = dy > 0 ? 0 : dy < 0 ? 1 : dx < 0 ? 2 : 3; continue } }
      if (!n.still) n.dir = Math.random() < .5 ? n.d0 : [0, 2, 3, 1][Math.random() * 4 | 0];
      if (!n.still && Math.random() < .12) n.emote = { ch: ['♪', '…', '♥', '?'][Math.random() * 4 | 0], t: 1.8 };
    }
  },
  update(dt) {
    this.t += dt;
    if (this.busy || Game.mode !== 'field') return;
    this.npcLife(dt);
    if (this.from) {
      this.moveT += dt / .15;
      if (this.moveT >= 1) { this.from = null; this.arrive() } return;
    }
    const k = this.keys; let step = null;
    if (k) { if (k.ArrowUp) step = [0, -1]; else if (k.ArrowDown) step = [0, 1]; else if (k.ArrowLeft) step = [-1, 0]; else if (k.ArrowRight) step = [1, 0]; if (step) this.path = [] }
    if (!step && this.path.length) { const [nx, ny] = this.path[0]; step = [nx - this.px, ny - this.py]; }
    if (step) {
      const [dx, dy] = step; this.dir = dy > 0 ? 0 : dy < 0 ? 1 : dx < 0 ? 2 : 3;
      const nx = this.px + dx, ny = this.py + dy;
      if (this.blocked(nx, ny)) { this.path = []; return }
      if (this.path.length) this.path.shift();
      this.trail = this.trail || []; this.trail.unshift([this.px, this.py, this.dir]); this.trail.length = Math.min(this.trail.length, 6);
      { const dc = this.cell(nx, ny); if (dc && /snow/.test(dc.tile)) { this.prints = (this.prints || []).filter(p => p.map === this.map.id).slice(-40); this.prints.push({ map: this.map.id, x: nx, y: ny, dir: this.dir, t: 8, f: this.frame }) } }
      { const dc = this.cell(nx, ny); if (dc && /snow/.test(dc.tile)) AUD.sfx('steps'); else if (this.map.inside && /ifloor|irug/.test(dc && dc.tile || '')) AUD.sfx('stepw') }
      this.from = [this.px, this.py]; this.px = nx; this.py = ny; this.moveT = 0; this.frame ^= 1;
    } else if (this.pending) { const p = this.pending; this.pending = null; this.interact(p) }
  },
  get rx() { return this.from ? this.from[0] + (this.px - this.from[0]) * this.moveT : this.px },
  get ry() { return this.from ? this.from[1] + (this.py - this.from[1]) * this.moveT : this.py },

  async arrive() {
    const S = Game.s, M = this.map, c = this.cell(this.px, this.py); S.x = this.px; S.y = this.py; S.dir = this.dir;
    if (c.L.enter) { const d = MAPS.world.doors[c.L.enter]; this.path = []; AUD.sfx('door'); await this.fadeOut(); return this.enter(c.L.enter, d[0], d[1], d[2]) }
    if (c.L.door && M.links) { const l = M.links[this.px + ',' + this.py]; if (l) { this.path = []; AUD.sfx('door'); await this.fadeOut(); return this.enter(l[0], l[1], l[2], l[3], true) } }
    if (c.L.exit) { const e = M.exitTo; this.path = []; AUD.sfx('door'); await this.fadeOut(); return this.enter(e[0], e[1], e[2], e[3], e[4]) }
    const trg = (M.triggers || []).find(t => t.x === this.px && t.y === this.py && !(t.once && S.flags[t.once]));
    if (trg) { this.path = []; await this.run(typeof trg.steps === 'string' ? EVENTS[trg.steps] : trg.steps); return }
    if (c.L.save && !this.path.length && !Game.auto) { this.busy = true; const v = await UI.choose('Save point', [{ label: 'Save your journey', value: 'save', right: savedLabel() }, { label: 'Party / formation', value: 'party', disabled: Object.keys(S.roster).length < 2 }], { style: { position: 'absolute', left: '10%', right: '10%', top: '30%' } }); this.busy = false; if (v === 'save') await Menu.save(); if (v === 'party') { Game.mode = 'menu'; await Menu.party(); Game.mode = 'field' } }
    // encounters
    if (c.L.enc && (M.zone || M.zones) && S.flags.intro) {
      S.encSteps -= c.L.enc;
      if (S.encSteps <= 0) { const r = M.rate || [12, 22]; S.encSteps = rand(r[0], r[1]); this.path = []; await this.encounter() }
    }
  },
  async encounter() {
    const z = this.zoneAt(), list = DB.FORMATIONS[z]; if (!list) return;
    this.busy = true; AUD.sfx('encounter'); buzz([30, 40, 60]);
    const r = await Battle.start(pick(list), { backdropKind: DB.BACKDROP[z] });
    this.busy = false;
    if (r === 'win' || r === 'flee') this.enter(this.map.id, this.px, this.py, this.dir, true);
  },
  flashScreen() { if (Game.auto) return Promise.resolve(); return new Promise(res => { const f = UI.el('div', null, null); Object.assign(f.style, { position: 'absolute', inset: 0, background: '#fff', opacity: 0, transition: 'opacity .12s' }); requestAnimationFrame(() => f.style.opacity = .9); setTimeout(() => { f.style.opacity = 0 }, 150); setTimeout(() => { f.remove(); res() }, 380) }) },

  async interact(p) {
    const S = Game.s;
    if (p.npc) { const n = p.npc; n.dir = this.px < n.x ? 2 : this.px > n.x ? 3 : this.py < n.y ? 1 : 0; this.dir = n.x > this.px ? 3 : n.x < this.px ? 2 : n.y > this.py ? 0 : 1; if (n.talk) await this.run(typeof n.talk === 'string' ? EVENTS[n.talk] : n.talk) }
    else if (p.chest) await this.openChest(p.chest);
    else if (p.obj) await this.run(typeof p.obj.steps === 'string' ? EVENTS[p.obj.steps] : p.obj.steps);
  },
  async openChest(c) {
    const S = Game.s; if (S.flags['chest:' + c.key]) { await this.run([['say', '', 'Empty.']]); return }
    S.flags['chest:' + c.key] = 1; AUD.sfx('chest'); { const [kx, ky] = c.key.split(':')[1].split(',').map(Number); this.burst = { x: kx, y: ky, t: .7 } }
    if (c.mimic) { await this.run([['say', '', 'The chest has teeth!'], ['battle', 'mimic', {}]]); return }
    const steps = [];
    if (c.item) { addItem(c.item, c.n); steps.push(['say', '', 'Found ' + DB.ITEMS[c.item].name + (c.n > 1 ? ' ×' + c.n : '') + '!']) }
    if (c.gold) { S.gold += c.gold; steps.push(['say', '', 'Found ' + c.gold + ' crowns!']) }
    if (c.shard) steps.push(['shard', c.shard]);
    await this.run(steps);
  },

  /* ---------------- event runner ---------------- */
  async run(steps) {
    if (!steps) return; const was = this.busy; this.busy = true;
    try {
      for (const st of steps) {
        const [op, a, b, c, d] = st, S = Game.s;
        if (op === 'say') await UI.say(a, b);
        else if (op === 'tip') await UI.say('Tip', a, true);
        else if (op === 'banner') UI.banner(a);
        else if (op === 'music') AUD.play(a);
        else if (op === 'sfx') AUD.sfx(a);
        else if (op === 'flash') await this.flashScreen();
        else if (op === 'shake') { this.shakeT = .6; await sleep(Game.auto ? 1 : 500) }
        else if (op === 'wait') await sleep(a);
        else if (op === 'flag') S.flags[a] = 1;
        else if (op === 'unflag') delete S.flags[a];
        else if (op === 'if') await this.run(S.flags[a] ? b : c);
        else if (op === 'join') { joinChar(a); AUD.sfx('level'); await UI.say('', cname(a) + ' joined the party!') }
        else if (op === 'shard') { obtainShard(a); AUD.sfx('chest'); const h = S.shards[a]; await UI.say('', 'Obtained the Starshard ' + DB.SHARDS[a].name + '!' + (h ? ' ' + cname(h) + ' attunes to it.' : ' Equip it from Menu › Shards.')) }
        else if (op === 'give') { addItem(a, b); await UI.say('', 'Received ' + DB.ITEMS[a].name + '!') }
        else if (op === 'gold') S.gold += a;
        else if (op === 'heal') { healAll(); AUD.sfx('heal') }
        else if (op === 'battle') {
          const r = await Battle.start(a, Object.assign({ backdropKind: DB.BACKDROP[this.map.zone] || (this.map.id === 'monastery' ? 'monastery' : this.map.id === 'spire' ? 'spire' : 'plains') }, b || {}));
          if (r === 'lose') return;
    Game.mode = 'field'; UI.clear(); this.hud(); this.fade = Game.auto ? 0 : 1; this.fadeDir = -1; AUD.play(b && b.music ? b.music : this.map.music);
        }
        else if (op === 'warp') { this.busy = false; this.enter(a, b, c, d, false); this.busy = true }
        else if (op === 'shop') await Menu.shop(a);
        else if (op === 'inn') { const v = await UI.choose('Inn · ' + a + ' crowns', [{ label: 'Stay the night', value: 1, disabled: S.gold < a }], {}); if (v) { S.gold -= a; healAll(); AUD.play('prelude'); this.busyFade = false; await this.fadeOut(); await sleep(Game.auto ? 1 : 1400); this.fadeDir = -1; AUD.play(this.map.music); await UI.say('', 'The party rests. HP and MP restored.'); if (await UI.choose('Save your journey?', [{ label: 'Save', value: 1 }], {})) { saveGame(); UI.toast('Saved.') } } }
        else if (op === 'respec') await Menu.respec();
        else if (op === 'party') await Menu.formation(true);
        else if (op === 'objective') UI.toast('Goal: ' + objective(), 2600);
        else if (op === 'ending') { await Main.ending(); return }
      }
    } finally { this.busy = was }
  },

  /* ---------------- render ---------------- */
  draw(ctx, W, H, dt) {
    const M = this.map; if (!M) return;
    this.vw = W; this.vh = H; this.S = this.forceS || (M.inside ? Math.max(2, Math.min(3, Math.floor(W / (M.rows[0].length * 16)))) : 0) || Math.max(2, Math.round(W / (16 * 11.5)), Math.min(4, Math.ceil(H / (M.rows.length * 16))));
    this.update(dt);
    const T = 16 * this.S, cam = this.cam(); let ox = cam.x, oy = cam.y;
    if (this.shakeT > 0) { this.shakeT -= dt; ox += rand(-6, 6); oy += rand(-6, 6) }
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const x0 = Math.floor(ox / T), y0 = Math.floor(oy / T) - 1, x1 = Math.ceil((ox + W) / T), y1 = Math.ceil((oy + H) / T) + 1, fr = (this.t * 2 | 0) % 2;
    const WATER = new Set(['sea', 'water', 'murk']), wet = (x, y) => { const c = this.cell(x, y); return !c || WATER.has(c.tile) || c.tile === 'bridge' || c.tile === 'vbridge' || c.tile === 'planks' };
    const tall = [];
    const GRASSY = new Set(['grass', 'plains', 'hills', 'forest', 'mountain', 'town', 'monastery', 'tower', 'well', 'fence', 'sign', 'bush', 'towntree', 'wtown', 'wtower', 'maple', 'aforest']);
    const LANDEDGE = new Set(['grass', 'plains', 'hills', 'forest', 'road', 'mountain', 'snow', 'pine', 'town', 'monastery', 'tower', 'cave', 'wtown', 'wtower', 'snowmtn']);
    const houses = this.houses(), lamps = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = this.cell(x, y); if (!c) continue; const sx = x * T - ox, sy = y * T - oy;
      const nz = (Math.sin(x * .37 + y * .21) + Math.sin(x * .13 - y * .29 + 1.7) + Math.sin((x + y) * .19 + .4)) / 3, v = GRASSY.has(c.tile) ? (nz < -.25 ? 0 : nz > .3 ? 2 : 1) : (x * 7 + y * 13) % 3;
      if (houses.cells.has(x + ',' + y)) { ctx.drawImage(GFX.tile(M.night ? 'ncobble' : 'grass', 1), sx, sy, T, T); continue }
      if (GFX.isWall(c.tile)) { const below = this.cell(x, y + 1); ctx.drawImage(GFX.wallTile(c.tile, !below || GFX.isWall(below.tile), v), sx, sy, T, T); continue }
      ctx.drawImage(GFX.tile(c.tile, v, GFX.ANIM.has(c.tile) ? fr : 0), sx, sy, T, T);
      const dn = this.cell(x, y + 1); if (dn && dn.tile === 'cliff' && c.tile !== 'cliff' && c.tile !== 'stairs') { const S1 = this.S; ctx.fillStyle = '#120c18'; ctx.fillRect(sx, sy + T - S1, T, S1); ctx.fillStyle = '#285a24'; for (let i = 0; i < 16; i += 3) ctx.fillRect(sx + i * S1, sy + T - S1 * 2, S1 * 2, S1); ctx.fillStyle = '#7cc254'; for (let i = 1; i < 16; i += 5) ctx.fillRect(sx + i * S1, sy + T - S1 * 3, S1, S1) }
      if (c.tile === 'cliff' || c.tile === 'stairs') { const up2 = this.cell(x, y - 1); if (c.tile === 'stairs' && up2 && up2.tile !== 'stairs') {} }
      if (M.night && c.walk && c.tile !== 'nsnow') { const q = this.S, wall = (a, b) => { const n = this.cell(a, b); return n && (!n.walk && n.tile !== 'nface') }, snowN = (a, b) => { const n = this.cell(a, b); return n && n.tile === 'nsnow' };
        ctx.fillStyle = '#dce6f2'; const drift = (on, fx, fy, fw, fh) => { if (!on) return; for (let i = 0; i < 16; i += 2) { const h = 2 + ((x * 7 + y * 3 + i) % 3); ctx.fillRect(fx(i, h), fy(i, h), fw(h), fh(h)) } };
        if (wall(x - 1, y) || snowN(x - 1, y)) drift(true, (i, h) => sx, (i, h) => sy + i * q, h => h * q, h => q * 2);
        if (wall(x + 1, y) || snowN(x + 1, y)) drift(true, (i, h) => sx + T - h * q, (i, h) => sy + i * q, h => h * q, h => q * 2);
        if (snowN(x, y + 1)) drift(true, (i, h) => sx + i * q, (i, h) => sy + T - h * q, h => q * 2, h => h * q);
        ctx.fillStyle = '#b4c4d8'; if (wall(x - 1, y)) ctx.fillRect(sx + q * 2, sy, q, T) }
      if (c.tile === 'nface') { const up3 = this.cell(x, y - 1); if (up3 && up3.tile !== 'nface') { const q = this.S; ctx.fillStyle = '#dce6f2'; ctx.fillRect(sx, sy, T, q * 2); for (let i = 0; i < 16; i += 3) ctx.fillRect(sx + i * q, sy + q * 2, q, q * (1 + (x + i) % 3)) } }
      if (M.night) { const u4 = this.cell(x, y - 1); if (u4 && u4.tile === 'nface' && c.tile !== 'nface') { ctx.fillStyle = '#0008'; ctx.fillRect(sx, sy, T, this.S * 3); ctx.fillStyle = '#0004'; ctx.fillRect(sx, sy + this.S * 3, T, this.S * 3) } }
      const upc = this.cell(x, y - 1); if (upc && upc.tile === 'cliff' && c.tile !== 'cliff') { ctx.fillStyle = '#0006'; ctx.fillRect(sx, sy, T, this.S * 3); ctx.fillStyle = '#0003'; ctx.fillRect(sx, sy + this.S * 3, T, this.S * 3) }
      const up = this.cell(x, y - 1); if (up && GFX.isWall(up.tile)) { ctx.fillStyle = '#0005'; ctx.fillRect(sx, sy, T, this.S * 3); ctx.fillStyle = '#0003'; ctx.fillRect(sx, sy + this.S * 3, T, this.S * 2) }
      if (c.tile === 'water' && M.id === 'world') { const S1 = this.S, edge = (a, b) => { const n = this.cell(a, b); return n && !WATER.has(n.tile) && !['bridge', 'planks'].includes(n.tile) }; ctx.fillStyle = '#1a3a7a';
        if (edge(x - 1, y)) ctx.fillRect(sx, sy, S1, T); if (edge(x + 1, y)) ctx.fillRect(sx + T - S1, sy, S1, T); if (edge(x, y - 1)) ctx.fillRect(sx, sy, T, S1); ctx.fillStyle = '#ffffff40'; const k = ((this.t * 3 + y * 2) | 0) % 6; ctx.fillRect(sx + T * .3, sy + k * T / 6, S1, S1 * 2) }
      else if (WATER.has(c.tile)) { const S1 = this.S, band = S1 * 5, sh = c.tile === 'sea' ? '#5aa8f0' : '#4a8ae0';
        const edges = [[!wet(x, y - 1), sx, sy, T, band], [!wet(x, y + 1), sx, sy + T - band, T, band], [!wet(x - 1, y), sx, sy, band, T], [!wet(x + 1, y), sx + T - band, sy, band, T]];
        for (const [on, a, b, w, h] of edges) if (on) { ctx.fillStyle = sh + '88'; ctx.fillRect(a, b, w, h) }
        ctx.fillStyle = '#ffffffcc'; if (edges[0][0]) ctx.fillRect(sx, sy, T, S1); if (edges[1][0]) ctx.fillRect(sx, sy + T - S1, T, S1); if (edges[2][0]) ctx.fillRect(sx, sy, S1, T); if (edges[3][0]) ctx.fillRect(sx + T - S1, sy, S1, T);
        if (((this.t * 1.5 + x * .7 + y * 1.3) | 0) % 4 === 0) { ctx.fillStyle = '#ffffff55'; if (edges[0][0]) ctx.fillRect(sx + S1 * 3, sy + S1 * 2, T - S1 * 6, S1) } }
      else if (M.id === 'world' && LANDEDGE.has(c.tile)) { const S1 = this.S, bw = S1 * 3, sand = '#e0c888', w4 = [[wet(x, y - 1) && this.cell(x, y - 1), sx, sy, T, bw], [wet(x, y + 1) && this.cell(x, y + 1), sx, sy + T - bw, T, bw], [wet(x - 1, y) && this.cell(x - 1, y), sx, sy, bw, T], [wet(x + 1, y) && this.cell(x + 1, y), sx + T - bw, sy, bw, T]];
        for (const [on, a, b, w, h] of w4) if (on && !['bridge', 'vbridge', 'planks'].includes(on.tile)) { if (on.tile === 'water') { ctx.fillStyle = '#2f6a2a'; ctx.fillRect(w > h ? a : (a === sx ? a + bw - S1 : a), h > w ? b : (b === sy ? b + bw - S1 : b), w > h ? w : S1, h > w ? h : S1); continue } ctx.fillStyle = sand; ctx.fillRect(a, b, w, h); ctx.fillStyle = '#c8a86a'; ctx.fillRect(a + (w > h ? 0 : (a === sx ? bw - S1 : 0)), b + (w > h ? (b === sy ? bw - S1 : 0) : 0), w > h ? w : S1, w > h ? S1 : h) } }
      if (c.tile === 'water' && M.id !== 'world') { const S1 = this.S, h = (x * 73 + y * 151) % 17, up = this.cell(x, y - 1);
        if (up && !WATER.has(up.tile) && up.tile !== 'planks') { ctx.fillStyle = '#1a3a6a'; ctx.fillRect(sx, sy, T, S1 * 3); ctx.fillStyle = '#6a4a2a'; ctx.fillRect(sx, sy, T, S1 * 2); ctx.fillStyle = '#3a8a34'; for (let i = 0; i < 16; i += 3) ctx.fillRect(sx + i * S1, sy + S1 * 2, S1 * 2, S1) }
        if (h === 3 || h === 11) { ctx.fillStyle = '#2f8a3a'; ctx.beginPath(); ctx.ellipse(sx + T * .4, sy + T * .6, S1 * 3, S1 * 2, 0, .4, 6); ctx.lineTo(sx + T * .4, sy + T * .6); ctx.fill(); ctx.fillStyle = '#58b850'; ctx.fillRect(sx + T * .4 - S1 * 2, sy + T * .6 - S1, S1 * 2, S1); if (h === 3) { ctx.fillStyle = '#ffb0d0'; ctx.fillRect(sx + T * .4 + S1, sy + T * .6 - S1, S1 * 2, S1 * 2) } }
        if (M.dusk && (h === 5 || h === 13)) { const a = this.t * .9 + h, kx = sx + T * (.5 + Math.cos(a) * .3), ky = sy + T * (.5 + Math.sin(a) * .3), dx = -Math.sin(a), dy = Math.cos(a); ctx.fillStyle = h === 5 ? '#ff8a2a' : '#f4f0e8'; for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(kx - dx * i * S1), Math.round(ky - dy * i * S1), S1 * (i < 2 ? 2 : 1), S1 * (i < 2 ? 2 : 1)); if (h === 13) { ctx.fillStyle = '#e83a2a'; ctx.fillRect(Math.round(kx), Math.round(ky), S1, S1) } }
        if (h === 7) { ctx.fillStyle = '#3a8a34'; for (const k of [2, 5, 8]) { ctx.fillRect(sx + k * S1, sy + T - S1 * 7, S1, S1 * 6) } ctx.fillStyle = '#6a4a2a'; ctx.fillRect(sx + 5 * S1, sy + T - S1 * 8, S1, S1 * 2) } }
      if (c.tile === 'planks') { const S1 = this.S, side = (a) => { const n = this.cell(a, y); return n && n.tile === 'planks' }; ctx.fillStyle = '#5c3a1a';
        if (!side(x - 1)) { ctx.fillRect(sx, sy, S1 * 2, T); ctx.fillStyle = '#c89050'; ctx.fillRect(sx, sy, S1, T); ctx.fillStyle = '#5c3a1a'; ctx.fillRect(sx, sy + T - S1 * 3, S1 * 3, S1 * 3) }
        if (!side(x + 1)) { ctx.fillStyle = '#5c3a1a'; ctx.fillRect(sx + T - S1 * 2, sy, S1 * 2, T); ctx.fillStyle = '#0005'; ctx.fillRect(sx + T, sy, S1 * 2, T); ctx.fillStyle = '#5c3a1a'; ctx.fillRect(sx + T - S1 * 3, sy + T - S1 * 3, S1 * 3, S1 * 3) } }
      if (c.tile === 'road') { const S2 = this.S * 2, ok = (xx, yy) => { const n = this.cell(xx, yy); return !n || ['road', 'bridge', 'vbridge', 'planks', 'town', 'cave', 'monastery', 'ruins', 'tower', 'barricade', 'wtown', 'ntown', 'wmonk', 'wruins', 'wtower'].includes(n.tile) || (n.L && n.L.enter) };
        ctx.fillStyle = '#4aa040'; if (!ok(x, y - 1)) ctx.fillRect(sx, sy, T, S2); if (!ok(x, y + 1)) ctx.fillRect(sx, sy + T - S2, T, S2); if (!ok(x - 1, y)) ctx.fillRect(sx, sy, S2, T); if (!ok(x + 1, y)) ctx.fillRect(sx + T - S2, sy, S2, T);
        ctx.fillStyle = '#8a6a3a66'; if (!ok(x, y - 1)) ctx.fillRect(sx, sy + S2, T, this.S); if (!ok(x, y + 1)) ctx.fillRect(sx, sy + T - S2 - this.S, T, this.S) }
      const multi = GFX.MULTI.has(c.tile); let skip = false, cx2 = x, cy2 = y;
      if (multi) { const same = (a, b) => { const n = this.cell(a, b); return n && n.tile === c.tile }; if (same(x - 1, y) || same(x, y + 1)) skip = true; let w = 1; while (same(x + w, y)) w++; if (c.tile === 'gate') { w = 6; cx2 = x + 2.5 } else if (c.tile === 'torii') { cx2 = x + 1.5 } else cx2 = x + (w - 1) / 2 }
      const pr = skip ? null : GFX.prop(c.tile, v, GFX.ANIM.has(c.tile) ? fr : 0); if (pr) tall.push({ y: cy2, x: cx2, img: pr, prop: 1 });
      if (pr && c.tile === 'windmill') tall.push({ y: cy2 + .01, x: cx2, img: GFX.windmillSails((this.t * 5 | 0) % 8), sails: 1 });
      if ((M.night && c.tile === 'nlamp') || (M.dusk && /lantern$/.test(c.tile)) || (M.glow && (c.tile === 'crystal' || c.tile === 'machine' || c.tile === 'save'))) lamps.push([x, y, c.tile]);
      if (this.chestAt(x, y)) tall.push({ y, x, isChest: 1, open: !!Game.s.flags['chest:' + M.id + ':' + x + ',' + y] });
    }
    if (this.prints) for (const p of this.prints) { if (p.map !== M.id) continue; p.t -= dt || .016; if (p.t <= 0) continue; const q = this.S, sx = p.x * T - ox, sy = p.y * T - oy, v = p.dir < 2; ctx.fillStyle = 'rgba(90,110,150,' + Math.min(.5, p.t / 8) + ')';
      if (v) { ctx.fillRect(sx + T * (p.f ? .3 : .55), sy + T * .25, q * 2, q * 3); ctx.fillRect(sx + T * (p.f ? .55 : .3), sy + T * .65, q * 2, q * 3) } else { ctx.fillRect(sx + T * .25, sy + T * (p.f ? .4 : .62), q * 3, q * 2); ctx.fillRect(sx + T * .62, sy + T * (p.f ? .62 : .4), q * 3, q * 2) } }
    for (const h of houses.list) if (h.y1 >= y0 && h.y0 <= y1 + 2) tall.push({ y: h.y1, x: h.x0, img: GFX.house(h.w, h.h, h.roof, h.kind, h.door), house: 1 });
    for (const ba of (M.bossArt || [])) { if (Game.s.flags[ba.unless] || !DB.ENEMIES[ba.id]) continue; const E = DB.ENEMIES[ba.id]; tall.push({ y: ba.y, x: ba.x, boss: ba, img: GFX.monster(E.tpl, E.pal, 64) }) }
    for (const n of this.npcs()) { const k = n.from ? Math.min(1, n.mt) : 1, nx = n.from ? n.from[0] + (n.x - n.from[0]) * k : n.x, ny = n.from ? n.from[1] + (n.y - n.from[1]) * k : n.y; tall.push({ npc: n, y: ny, x: nx, img: GFX.person(typeof n.spr === 'string' ? DB.CHARS[n.spr].spr : n.spr, n.dir || 0, n.from ? (k < .5 ? 1 : 0) : ((this.t * 1.2 | 0) % 2 && n.idle ? 1 : 0)), person: 1 }) }
    const lead = Game.s.party[0] || 'sera';
    if (M.id !== 'world') for (let i = 1; i < Math.min(3, Game.s.party.length); i++) { // party followers trail the leader
      const tr = this.trail || [], to = tr[i - 1], fr = tr[i] || to; if (!to) continue; const mv = !!this.from, k = mv ? this.moveT : 1, fx = mv ? fr[0] + (to[0] - fr[0]) * k : to[0], fy = mv ? fr[1] + (to[1] - fr[1]) * k : to[1];
      const dx = to[0] - fr[0], dy = to[1] - fr[1], dir = dy > 0 ? 0 : dy < 0 ? 1 : dx < 0 ? 2 : dx > 0 ? 3 : to[2], id = Game.s.party[i]; if (!DB.CHARS[id]) continue;
      tall.push({ y: fy - .01 * i, x: fx, img: GFX.person(DB.CHARS[id].spr, dir, mv ? (k < .5 ? this.frame ^ (i & 1) : 0) : 0), person: 1 }) }
    tall.push({ y: this.ry, x: this.rx, img: GFX.person(DB.CHARS[lead].spr, this.dir, this.from ? (this.moveT < .5 ? this.frame : 0) : 0), person: 1, me: 1 });
    tall.sort((a, b) => a.y - b.y || (a.person ? 1 : 0) - (b.person ? 1 : 0));
    for (const o of tall) {
      const sx = Math.round(o.x * T - ox), sy = Math.round(o.y * T - oy);
      try {
      if (o.boss) { const w = o.boss.w * T, bob = Math.round(Math.sin(this.t * 2 + o.x) * this.S * 1.5); ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(sx + T / 2, sy + T * .9, w * .35, T * .18, 0, 0, 7); ctx.fill(); ctx.drawImage(o.img, Math.round(sx + T / 2 - w / 2), Math.round(sy + T - w + bob), w, w); continue }
      if (o.isChest) { this.drawChest(ctx, sx, sy, T, o.open); if (!o.open) { const ph = (this.t * 1.3 + o.x * .7) % 2.4; if (ph < .6) { const a = Math.sin(ph / .6 * Math.PI), q = this.S, cx = sx + T * .72, cy = sy + T * .2; ctx.fillStyle = 'rgba(255,248,200,' + a + ')'; ctx.fillRect(cx - q * 2 * a, cy, q * 4 * a + q, q); ctx.fillRect(cx, cy - q * 2 * a, q, q * 4 * a + q) } } continue }
      if (!o.img) continue;
      if (o.person) { const gc = o.me && this.cell(this.px, this.py), deep = gc && (gc.tile === 'forest' || gc.tile === 'pine' || gc.tile === 'aforest');
        if (!deep) { ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(sx + T / 2, sy + T - this.S * 1.5, T * .34, this.S * 2, 0, 0, 7); ctx.fill() } ctx.drawImage(o.img, sx, sy - T / 2 - this.S, T, T * 1.5);
        if (o.npc && o.npc.emote && o.npc.emote.t > 0) { const e = o.npc.emote; e.t -= dt || .016; const q = this.S, bx = sx + T * .55, by = sy - T * .95 - Math.max(0, (e.t - 1.6)) * T * 2; ctx.globalAlpha = Math.min(1, e.t * 3); ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, q * 9, q * 8); ctx.fillRect(bx + q, by + q * 8, q * 2, q * 2); ctx.strokeStyle = '#1a1424'; ctx.lineWidth = q; ctx.strokeRect(bx, by, q * 9, q * 8); ctx.fillStyle = e.ch === '♥' ? '#e83a5a' : '#1a1424'; ctx.font = 'bold ' + (q * 7) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(e.ch, bx + q * 4.5, by + q * 6.6); ctx.textAlign = 'left'; ctx.globalAlpha = 1 }
        if (deep && !this.from) { const pr = GFX.prop(gc.tile, (this.px * 7 + this.py * 13) % 3, 0); if (pr) { const pw = pr.width / 16 * T, ph = pr.height / 16 * T, cut = ph * .42; ctx.drawImage(pr, 0, pr.height * (1 - .42), pr.width, pr.height * .42, Math.round(this.px * T - ox - (pw - T) / 2), Math.round(this.py * T - oy + T - cut), pw, cut) } }
        continue }
      if (o.sails) { const pw = o.img.width / 16 * T; ctx.drawImage(o.img, Math.round(sx + T / 2 - pw / 2), Math.round(sy + T - 44 / 16 * T - pw / 2), pw, pw); continue }
      if (o.house) { const hh = o.img.height / 16 * T; ctx.drawImage(o.img, sx, sy + T - hh, o.img.width / 16 * T, hh); continue }
      const pw = o.img.width / 16 * T, ph = o.img.height / 16 * T; ctx.drawImage(o.img, Math.round(sx - (pw - T) / 2), Math.round(sy + T - ph), pw, ph);
      } catch (e) { console.error(e) } // one bad sprite must never hide the rest of the scene
    }
    if (M.night) this.nightFx(ctx, W, H, T, ox, oy, houses, lamps, dt);
    if (M.id === 'world') { const fl = this.flock = this.flock || { t: 0, on: false }; fl.t -= dt || .016; if (fl.t <= 0) { fl.on = !fl.on; fl.t = fl.on ? 9 : 14 + Math.random() * 10; fl.y = Math.random() * .7 + .1; fl.dir = Math.random() < .5 ? 1 : -1; fl.k = 0 }
      if (fl.on) { fl.k += (dt || .016) / 9; const q = this.S, bx = fl.dir > 0 ? -60 + fl.k * (W + 120) : W + 60 - fl.k * (W + 120), by = fl.y * H - fl.k * H * .15;
        for (let i = 0; i < 5; i++) { const ox2 = bx - fl.dir * ([0, 14, 14, 28, 28][i]) * q / 2, oy2 = by + [0, -9, 9, -18, 18][i] * q / 2, flap = Math.sin(this.t * 10 + i) > 0; ctx.fillStyle = '#1a1424'; ctx.fillRect(ox2, oy2, q, q); ctx.fillRect(ox2 - q * 2, oy2 - (flap ? q : -q * 0), q * 2, q); ctx.fillRect(ox2 + q, oy2 - (flap ? q : 0), q * 2, q);
          ctx.fillStyle = 'rgba(0,0,30,.18)'; ctx.fillRect(ox2 + T * 1.5, oy2 + T * 2.2, q * 4, q) } } }
    if (M.id === 'world' && !Game.lowfx) { ctx.save(); const cw = M.rows[0].length * T, ch = M.rows.length * T; for (let i = 0; i < 5; i++) { const cx = ((i * 0.37 + this.t * 0.012) % 1.2 - .1) * cw - ox, cy = ((i * 0.53 + .1) % 1) * ch - oy + Math.sin(this.t * .05 + i) * T, rx = T * (3.5 + i % 3), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
        g.addColorStop(0, 'rgba(10,20,50,.16)'); g.addColorStop(.7, 'rgba(10,20,50,.08)'); g.addColorStop(1, 'rgba(10,20,50,0)'); ctx.fillStyle = g; ctx.setTransform(1, 0, 0, .55, 0, cy * .45); ctx.fillRect(cx - rx, cy - rx, rx * 2, rx * 2); ctx.setTransform(1, 0, 0, 1, 0, 0) } ctx.restore() }
    if (M.dusk) { M._censers = M._censers || (() => { const o = []; M.rows.forEach((r, y) => [...r].forEach((ch, x) => { const c = this.cell(x, y); if (c.tile === 'censer') o.push([x, y]) })); return o })();
      this.inc = (this.inc && this.inc.map === M.id) ? this.inc : { map: M.id, list: [] }; if (Math.random() < .25) for (const [cx, cy] of M._censers) this.inc.list.push({ x: cx + .5 + rand(-.05, .05), y: cy + .1, life: 2.2, ph: Math.random() * 6 });
      const q = this.S; for (const p of this.inc.list) { p.life -= dt || .016; p.y -= (dt || .016) * .45; p.ph += (dt || .016) * 3; const sx = (p.x + Math.sin(p.ph) * .12) * T - ox, sy = p.y * T - oy; ctx.fillStyle = 'rgba(230,220,240,' + Math.min(.5, p.life / 2.2 * .6) + ')'; ctx.fillRect(Math.round(sx / q) * q, Math.round(sy / q) * q, q, q * 2) } this.inc.list = this.inc.list.filter(p => p.life > 0) }
    if (M.dusk) { ctx.fillStyle = 'rgba(40,12,60,.16)'; ctx.fillRect(0, 0, W, H); ctx.save(); if (!Game.lowfx) { ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,150,70,.9)'); g.addColorStop(1, 'rgba(150,70,170,.8)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) } else { ctx.fillStyle = 'rgba(255,140,60,.08)'; ctx.fillRect(0, 0, W, H) }
      ctx.globalCompositeOperation = 'lighter'; const gi = this.glow('255,175,85', T * 1.9, .34); for (const [lx, ly] of lamps) { const cx = lx * T - ox + T / 2, cy = ly * T - oy + T * .45; if (cx > -T * 2 && cy > -T * 2 && cx < W + T * 2 && cy < H + T * 2) ctx.drawImage(gi, cx - gi.width / 2, cy - gi.height / 2) } ctx.restore() }
    if (M.warm) this.smokeFx(ctx, T, ox, oy, houses, dt, '236,236,240');
    if (M.warm && !Game.lowfx) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; const g = ctx.createLinearGradient(0, 0, W * .6, H); g.addColorStop(0, 'rgba(255,214,140,.9)'); g.addColorStop(1, 'rgba(255,130,60,.6)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore() }
    if (M.ambient) this.ambientFx(ctx, W, H, T, ox, oy, dt);
    if (M.ducks) for (let i = 0; i < M.ducks.length; i++) { const [y0, x0, x1] = M.ducks[i], span = x1 - x0, ph = (this.t * .25 + i * .37) % 2, k = ph < 1 ? ph : 2 - ph, dx = x0 + span * k, q = this.S, sx = Math.round(dx * T - ox), sy = Math.round(y0 * T - oy + T * .45 + Math.sin(this.t * 2 + i) * q), left = ph >= 1;
      for (let d = 0; d < (i % 2 ? 1 : 3); d++) { const bx = sx + (left ? 1 : -1) * d * 7 * q, sz = d ? .7 : 1, R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(bx + (left ? -a - w : a) * q * sz, sy + b * q * sz, w * q * sz, h * q * sz) };
        R(-3, 0, 7, 3, '#f4f0e8'); R(-3, 2, 7, 1, '#c8c0b0'); R(2, -3, 3, 3, i % 2 ? '#f4f0e8' : '#2a7a4a'); R(5, -2, 2, 1, '#f0a020'); R(3, -2, 1, 1, '#1a1424'); ctx.fillStyle = '#ffffff40'; ctx.fillRect(bx - 4 * q, sy + 3 * q, 9 * q * sz, q) } }
    if (M.glow) this.dungeonFx(ctx, W, H, T, ox, oy, lamps);
    if (M.inside) this.insideFx(ctx, W, H, ox, oy);
    if (M.id === 'world') { const NAMES = { F: 'Frosthollow', W: 'Thornwick', M: 'Monastery', R: 'Sunken Ruins', I: 'Ironspire' }; ctx.font = '600 12px system-ui,sans-serif'; ctx.textAlign = 'center';
      for (let yy = Math.max(0, this.py - 4); yy <= this.py + 4; yy++) for (let xx = this.px - 4; xx <= this.px + 4; xx++) { const ch = (M.rows[yy] || '')[xx]; if (!NAMES[ch]) continue; const d = Math.abs(xx - this.rx) + Math.abs(yy - this.ry), a = Math.max(0, Math.min(1, (4.5 - d) / 1.5)); if (a <= 0) continue;
        const tx = xx * T - ox + T / 2, ty = yy * T - oy - T * .95, tw = ctx.measureText(NAMES[ch]).width + 12; ctx.globalAlpha = a; ctx.fillStyle = '#0d1452e0'; ctx.fillRect(tx - tw / 2, ty - 10, tw, 17); ctx.strokeStyle = '#e9ecff'; ctx.lineWidth = 1; ctx.strokeRect(tx - tw / 2 + .5, ty - 9.5, tw - 1, 16); ctx.fillStyle = '#fff'; ctx.fillText(NAMES[ch], tx, ty + 3); ctx.globalAlpha = 1 } ctx.textAlign = 'left' }
    if (this.burst && this.burst.t > 0) { const b = this.burst; b.t -= dt || .016; const k = 1 - b.t / .7, q = this.S, cx = b.x * T - ox + T / 2, cy = b.y * T - oy + T * .3; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, r = k * T * 1.1; ctx.globalAlpha = 1 - k; ctx.fillStyle = i % 2 ? '#fff6c8' : '#ffd86b'; ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * .7 - k * T * .4), q * 2, q * 2) } ctx.globalAlpha = 1 }
    if (this.badTap && this.badTap.t > 0) { this.badTap.t -= dt || .016; const b = this.badTap, q = this.S, cx = b.x * T - ox + T / 2, cy = b.y * T - oy + T / 2; ctx.globalAlpha = Math.min(1, b.t * 4); ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = q * 1.5; ctx.beginPath(); ctx.moveTo(cx - T * .22, cy - T * .22); ctx.lineTo(cx + T * .22, cy + T * .22); ctx.moveTo(cx + T * .22, cy - T * .22); ctx.lineTo(cx - T * .22, cy + T * .22); ctx.stroke(); ctx.globalAlpha = 1 }
    if (this.path.length) { const [gx, gy] = this.path[this.path.length - 1]; ctx.strokeStyle = '#ffd86bcc'; ctx.lineWidth = 2; ctx.strokeRect(gx * T - ox + 3, gy * T - oy + 3, T - 6, T - 6) }
    if (M.id !== 'town' && !M.night) { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .78); g.addColorStop(0, '#0000'); g.addColorStop(1, M.id === 'world' ? '#0002' : '#0008'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
    if (this.fade > 0 || this.fadeDir > 0) { this.fade = Math.max(0, Math.min(1, (this.fade || 0) + (this.fadeDir || -1) * (dt || .016) * (this.fadeDir > 0 ? 6 : 3.2))); if (this.fade > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.fade + ')'; ctx.fillRect(0, 0, W, H) } }
  },
  smokeFx(ctx, T, ox, oy, houses, dt, col) {
    if (this.smokeMap !== this.map.id) { this.smoke = []; this.smokeMap = this.map.id }
    // chimney smoke
    this.smoke = this.smoke || []; this.smokeT = (this.smokeT || 0) + dt;
    if (this.smokeT > .12) { this.smokeT = 0; for (const h of houses.list) { if (this.map.warm && (h.x0 * 3 + h.y0) % 2) continue; const img = GFX.house(h.w, h.h, h.roof, h.kind, h.door); for (const [px, py] of (img.smoke || [])) { const wx = h.x0 + px / 16, wy = h.y1 + 1 - (img.height - py) / 16; this.smoke.push({ x: wx, y: wy, vx: rand(.35, .6), vy: rand(-.55, -.35), life: rand(2.4, 3.2), r: rand(.18, .3) }) } } }
    for (const p of this.smoke) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= .985; p.r += dt * .14; const a = Math.min(1, p.life / 1.2) * .75, sx = p.x * T - ox, sy = p.y * T - oy, rr = p.r * T, q = this.S;
      ctx.fillStyle = 'rgba(' + col + ',' + a + ')'; for (const [dx, dy, k] of [[0, 0, 1], [-.6, .2, .7], [.6, .25, .75], [0, -.45, .65]]) { const s2 = Math.round(rr * k / q) * q; ctx.fillRect(Math.round((sx + dx * rr - s2 / 2) / q) * q, Math.round((sy + dy * rr - s2 / 2) / q) * q, s2, s2) }
      ctx.fillStyle = 'rgba(255,255,255,' + a * .6 + ')'; ctx.fillRect(Math.round((sx - rr * .3) / q) * q, Math.round((sy - rr * .5) / q) * q, q * 2, q) }
    this.smoke = this.smoke.filter(p => p.life > 0);
  },
  nightFx(ctx, W, H, T, ox, oy, houses, lamps, dt) {
    ctx.fillStyle = 'rgba(8,14,44,0.30)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    { const gi = this.glow('255,200,120', T * 2.4, .38); for (const [lx, ly] of lamps) { const cx = lx * T - ox + T / 2, cy = ly * T - oy - T * .35; ctx.globalAlpha = .82 + .12 * Math.sin(this.t * 9 + lx * 3.1) + .06 * Math.sin(this.t * 23 + ly); ctx.drawImage(gi, cx - gi.width / 2, cy - gi.height / 2) } ctx.globalAlpha = 1 }
    for (const h of houses.list) { const img = GFX.house(h.w, h.h, h.roof, h.kind, h.door), cx = (h.x0 + h.w / 2) * T - ox, cy = (h.y1 + .3) * T - oy, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, h.w * T * .55); g.addColorStop(0, 'rgba(255,190,110,.16)'); g.addColorStop(1, 'rgba(255,190,110,0)'); ctx.fillStyle = g; ctx.fillRect(cx - h.w * T, cy - h.w * T, h.w * T * 2, h.w * T * 2) }
    ctx.globalCompositeOperation = 'source-over';
    this.smokeFx(ctx, T, ox, oy, houses, dt, '214,228,244');
    // light snowfall
    this.snow = this.snow || Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), v: rand(.04, .09), w: rand(-.02, .02) }));
    ctx.fillStyle = 'rgba(240,246,255,.85)'; for (const f of this.snow) { f.y += f.v * dt; f.x += f.w * dt + Math.sin(this.t + f.y * 9) * .0006; if (f.y > 1) { f.y = 0; f.x = Math.random() } ctx.fillRect(Math.round(f.x * W), Math.round(f.y * H), this.S, this.S) }
  },
  glow(rgb, r, a) { // cached radial glow sprite (cheaper than building a gradient per light per frame)
    const k = rgb + '|' + Math.round(r) + '|' + a; this._glow = this._glow || {}; if (this._glow[k]) return this._glow[k];
    const c = document.createElement('canvas'), R = Math.max(2, Math.round(r)); c.width = c.height = R * 2; const x = c.getContext('2d'), g = x.createRadialGradient(R, R, 0, R, R, R); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(0, 0, R * 2, R * 2); return this._glow[k] = c },
  dungeonFx(ctx, W, H, T, ox, oy, lamps) {
    const M = this.map, px = this.rx * T - ox + T / 2, py = this.ry * T - oy + T / 2;
    if (M.glow === 'cave') { const g = ctx.createRadialGradient(px, py, T * 1.6, px, py, T * 5.5); g.addColorStop(0, 'rgba(4,4,16,0)'); g.addColorStop(1, 'rgba(4,4,16,.62)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
    if (M.glow === 'ruins') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const cx = (Math.sin(this.t * .13 + i * 1.7) * .5 + .5) * W, cy = (Math.cos(this.t * .11 + i * 2.3) * .5 + .5) * H, r = T * (2.5 + i % 3), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(90,220,200,.07)'); g.addColorStop(1, 'rgba(90,220,200,0)'); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2) } ctx.restore() }
    if (M.glow === 'spire') { this.steam = this.steam || []; this.steamT = (this.steamT || 0) + .016; if (this.steamT > .35) { this.steamT = 0; const gx = Math.floor((ox + Math.random() * W) / T), gy = Math.floor((oy + Math.random() * H) / T), c = this.cell(gx, gy); if (c && c.tile === 'grate') this.steam.push({ x: gx + .5, y: gy + .6, life: 1.4, r: .15 }) }
      ctx.save(); for (const p of this.steam) { p.life -= .016; p.y -= .016 * .9; p.r += .016 * .35; const a = Math.max(0, p.life / 1.4) * .45, q = this.S, sx = p.x * T - ox, sy = p.y * T - oy, rr = Math.round(p.r * T / q) * q; ctx.fillStyle = 'rgba(220,226,236,' + a + ')'; ctx.fillRect(Math.round((sx - rr / 2) / q) * q, Math.round((sy - rr / 2) / q) * q, rr, rr) } ctx.restore(); this.steam = this.steam.filter(p => p.life > 0) }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly, tl] of lamps) { const cx = lx * T - ox + T / 2, cy = ly * T - oy + T * (tl === 'save' ? .5 : .1), r = T * (tl === 'crystal' ? 2.2 : 1.5); if (cx < -r || cy < -r || cx > W + r || cy > H + r) continue; const pul = .75 + .25 * Math.sin(this.t * 2.2 + lx * 1.3 + ly), col = tl === 'crystal' ? '120,200,255' : tl === 'save' ? '255,220,120' : (lx + ly) % 2 ? '255,80,60' : '90,170,255';
      ctx.globalAlpha = pul; ctx.drawImage(this.glow(col, r, tl === 'crystal' ? .2 : .3), cx - r, cy - r); ctx.globalAlpha = 1 }
    ctx.restore();
  },
  ambientFx(ctx, W, H, T, ox, oy, dt) { // butterflies / falling leaves / pollen, in world tile coords
    const M = this.map, kind = M.ambient, P = this.amb && this.amb.map === M.id ? this.amb : (this.amb = { map: M.id, list: [] }), cols = M.rows[0].length, rows = M.rows.length, S = this.S;
    const want = kind === 'butterfly' ? 9 : 22;
    while (P.list.length < want) P.list.push({ x: Math.random() * cols, y: kind === 'leaf' ? -Math.random() * rows : Math.random() * rows, ph: Math.random() * 7, c: kind === 'leaf' ? ['#e8742a', '#d84a2a', '#e8b030', '#b8582a'][Math.random() * 4 | 0] : ['#ffffff', '#ffe060', '#ff90c0', '#a0d0ff'][Math.random() * 4 | 0], vx: (Math.random() - .5) * .6, vy: 0 });
    for (const p of P.list) { p.ph += dt * (kind === 'butterfly' ? 14 : 3);
      if (kind === 'butterfly') { p.vx += (Math.random() - .5) * dt * 3; p.vy += (Math.random() - .5) * dt * 3; p.vx *= .98; p.vy *= .98; p.x += p.vx * dt; p.y += p.vy * dt; if (p.x < 1 || p.x > cols - 1) p.vx *= -1; if (p.y < 1 || p.y > rows - 1) p.vy *= -1 }
      else { p.x += (Math.sin(p.ph) * .9 + .5) * dt; p.y += .9 * dt; if (p.y > rows + 1 || p.x > cols + 1) { p.y = -1; p.x = Math.random() * cols } }
      const sx = Math.round(p.x * T - ox), sy = Math.round(p.y * T - oy - (kind === 'butterfly' ? T * .6 : 0)); if (sx < -8 || sy < -8 || sx > W + 8 || sy > H + 8) continue;
      ctx.fillStyle = p.c;
      if (kind === 'butterfly') { const open = Math.sin(p.ph) > 0; ctx.fillRect(sx - (open ? 2 : 1) * S, sy, (open ? 2 : 1) * S, S * (open ? 2 : 1)); ctx.fillRect(sx + S, sy, (open ? 2 : 1) * S, S * (open ? 2 : 1)); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(sx, sy, S, S * 2) }
      else { const w = Math.abs(Math.sin(p.ph)) > .5 ? 2 : 1; ctx.fillRect(sx, sy, w * S, (3 - w) * S) } }
  },
  insideFx(ctx, W, H, ox, oy) {
    const M = this.map, T = 16 * this.S; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let y = 0; y < M.rows.length; y++) for (let x = 0; x < M.rows[y].length; x++) { const c = this.cell(x, y); if (/^itable/.test(c.tile)) { const gi = this.glow('255,210,120', T * 1.1, .3); ctx.globalAlpha = .8 + .2 * Math.sin(this.t * 11 + x); ctx.drawImage(gi, x * T - ox + T * .42 - gi.width / 2, y * T - oy + T * .1 - gi.height / 2); ctx.globalAlpha = 1; continue } if (c.tile !== 'fireplace' && c.tile !== 'forge' && c.tile !== 'ialtar_s') continue;
      const cx = x * T - ox + T / 2, cy = y * T - oy + T, R0 = T * (3.2 + Math.sin(this.t * 7) * .12 + Math.sin(this.t * 13.3) * .08), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R0);
      g.addColorStop(0, 'rgba(255,150,60,.30)'); g.addColorStop(.5, 'rgba(255,120,40,.10)'); g.addColorStop(1, 'rgba(255,100,30,0)'); ctx.fillStyle = g; ctx.fillRect(cx - R0, cy - R0, R0 * 2, R0 * 2) }
    ctx.restore(); const w = M.rows[0].length * T, h = M.rows.length * T, cx = w / 2 - ox, cy = h / 2 - oy, g = ctx.createRadialGradient(cx, cy, Math.min(w, h) * .35, cx, cy, Math.max(w, h) * .75);
    g.addColorStop(0, 'rgba(20,8,0,0)'); g.addColorStop(1, 'rgba(20,8,0,.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
  houses() { // group woodwall+door cells into composite buildings (cached per map)
    const M = this.map; if (M._houses) return M._houses; const cells = new Set(), list = [];
    if (M.houses) { const seen = new Set();
      for (let y = 0; y < M.rows.length; y++) for (let x = 0; x < M.rows[y].length; x++) { const ch = M.rows[y][x]; if ((ch === 'W' || ch === 'D') && !seen.has(x + ',' + y)) {
        const q = [[x, y]], pts = []; seen.add(x + ',' + y);
        while (q.length) { const [a, b] = q.pop(); pts.push([a, b]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (a + dx) + ',' + (b + dy), c2 = (M.rows[b + dy] || '')[a + dx]; if ((c2 === 'W' || c2 === 'D') && !seen.has(k)) { seen.add(k); q.push([a + dx, b + dy]) } } }
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys), d = pts.find(p => M.rows[p[1]][p[0]] === 'D') || [x0, y1];
        const cfg = M.houses[x0 + ',' + y0] || { roof: '#8a3a2a' }; list.push({ x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, door: d[0] - x0, roof: cfg.roof, kind: cfg.kind }); pts.forEach(p => cells.add(p[0] + ',' + p[1])) } } }
    return M._houses = { cells, list };
  },
  drawChest(ctx, x, y, T, open) { const s = T / 16; ctx.fillStyle = '#0004'; ctx.fillRect(x + 2 * s, y + 14 * s, 13 * s, 2 * s); ctx.fillStyle = '#3a200e'; ctx.fillRect(x + 1 * s, y + 3 * s, 14 * s, 12 * s); ctx.fillStyle = '#8a5428'; ctx.fillRect(x + 2 * s, y + 8 * s, 12 * s, 6 * s); ctx.fillStyle = open ? '#1a0e06' : '#b07038'; ctx.fillRect(x + 2 * s, y + 4 * s, 12 * s, 4 * s); ctx.fillStyle = '#d8a050'; ctx.fillRect(x + 2 * s, y + 4 * s, 12 * s, 1 * s); ctx.fillStyle = '#d8b04a'; ctx.fillRect(x + 2 * s, y + 8 * s, 12 * s, 1 * s); ctx.fillStyle = '#ffe48a'; ctx.fillRect(x + 7 * s, y + 7 * s, 2 * s, 3 * s) },
};
addEventListener('keydown', e => { Field.keys = Field.keys || {}; Field.keys[e.key] = true });
addEventListener('keyup', e => { Field.keys = Field.keys || {}; Field.keys[e.key] = false });
