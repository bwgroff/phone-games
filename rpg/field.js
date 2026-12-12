/* Skyshard field: tile maps, tap-to-move, people, chests, encounters, and the event script runner. */
const Field = {
  map: null, px: 0, py: 0, dir: 0, path: [], moveT: 0, from: null, busy: false, frame: 0, t: 0, S: 2,

  enter(id, x, y, dir, quiet) {
    const S = Game.s, M = MAPS[id];
    this.map = M; S.map = id; this.px = S.x = x; this.py = S.y = y; this.dir = S.dir = dir || 0; this.path = []; this.from = null;
    Game.mode = 'field'; UI.clear(); this.hud();
    AUD.play(M.music);
    if (!quiet) UI.banner(M.name);
    if (M.onEnter && !this.busy) this.run(EVENTS[M.onEnter]);
  },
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
    if (this.busy || Game.mode !== 'field') return;
    AUD.unlock();
    const T = 16 * this.S, cam = this.cam(), tx = Math.floor((sx + cam.x) / T), ty = Math.floor((sy + cam.y) / T);
    const npc = this.npcs().find(n => n.x === tx && n.y === ty), chest = this.chestAt(tx, ty), obj = (this.map.objs || []).find(o => o.x === tx && o.y === ty);
    const across = (npc && this.isCounterBetween(tx, ty)) ? this.acrossSpot(tx, ty) : null;
    if (npc || chest || obj) {
      let p = across ? this.findPath(across[0], across[1]) : this.findPath(tx, ty, true);
      if (p) this.path = p, this.pending = { npc, chest, obj, x: tx, y: ty };
      return;
    }
    const c = this.cell(tx, ty); if (!c) return;
    const p = this.findPath(tx, ty, !c.walk); if (p) { this.path = p; this.pending = null }
  },
  isCounterBetween(x, y) { const c = this.cell(x, y + 1); return c && (c.tile === 'counter') },
  acrossSpot(x, y) { return [x, y + 2] },
  cam() { const T = 16 * this.S, W = this.vw, H = this.vh, M = this.map; let px = this.rx * T + T / 2 - W / 2, py = this.ry * T + T / 2 - H / 2;
    const mw = M.rows[0].length * T, mh = M.rows.length * T; px = mw < W ? (mw - W) / 2 : clamp(px, 0, mw - W); py = mh < H ? (mh - H) / 2 : clamp(py, 0, mh - H); return { x: Math.round(px), y: Math.round(py) } },

  update(dt) {
    this.t += dt;
    if (this.busy || Game.mode !== 'field') return;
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
      this.from = [this.px, this.py]; this.px = nx; this.py = ny; this.moveT = 0; this.frame ^= 1;
    } else if (this.pending) { const p = this.pending; this.pending = null; this.interact(p) }
  },
  get rx() { return this.from ? this.from[0] + (this.px - this.from[0]) * this.moveT : this.px },
  get ry() { return this.from ? this.from[1] + (this.py - this.from[1]) * this.moveT : this.py },

  async arrive() {
    const S = Game.s, M = this.map, c = this.cell(this.px, this.py); S.x = this.px; S.y = this.py; S.dir = this.dir;
    if (c.L.enter) { const d = MAPS.world.doors[c.L.enter]; this.path = []; AUD.sfx('door'); return this.enter(c.L.enter, d[0], d[1], d[2]) }
    if (c.L.exit) { const e = M.exitTo; this.path = []; AUD.sfx('door'); return this.enter(e[0], e[1], e[2], e[3]) }
    const trg = (M.triggers || []).find(t => t.x === this.px && t.y === this.py && !(t.once && S.flags[t.once]));
    if (trg) { this.path = []; await this.run(typeof trg.steps === 'string' ? EVENTS[trg.steps] : trg.steps); return }
    if (c.L.save && !this.path.length) UI.toast('A save point. Open Menu to save.');
    // encounters
    if (c.L.enc && (M.zone || M.zones) && S.flags.intro) {
      S.encSteps -= c.L.enc;
      if (S.encSteps <= 0) { const r = M.rate || [12, 22]; S.encSteps = rand(r[0], r[1]); this.path = []; await this.encounter() }
    }
  },
  async encounter() {
    const z = this.zoneAt(), list = DB.FORMATIONS[z]; if (!list) return;
    this.busy = true; AUD.sfx('encounter'); await this.flashScreen();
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
    S.flags['chest:' + c.key] = 1; AUD.sfx('chest');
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
          Game.mode = 'field'; UI.clear(); this.hud(); AUD.play(b && b.music ? b.music : this.map.music);
        }
        else if (op === 'warp') { this.busy = false; this.enter(a, b, c, d, false); this.busy = true }
        else if (op === 'shop') await Menu.shop(a);
        else if (op === 'inn') { const v = await UI.choose('Inn · ' + a + ' crowns', [{ label: 'Stay the night', value: 1, disabled: S.gold < a }], {}); if (v) { S.gold -= a; healAll(); AUD.play('prelude'); await sleep(1200); AUD.play(this.map.music); await UI.say('', 'The party rests. HP and MP restored.'); if (await UI.choose('Save your journey?', [{ label: 'Save', value: 1 }], {})) { saveGame(); UI.toast('Saved.') } } }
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
    this.vw = W; this.vh = H; this.S = Math.max(2, Math.round(W / (16 * 11.5)));
    this.update(dt);
    const T = 16 * this.S, cam = this.cam(); let ox = cam.x, oy = cam.y;
    if (this.shakeT > 0) { this.shakeT -= dt; ox += rand(-6, 6); oy += rand(-6, 6) }
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const x0 = Math.floor(ox / T), y0 = Math.floor(oy / T) - 1, x1 = Math.ceil((ox + W) / T), y1 = Math.ceil((oy + H) / T) + 1, fr = (this.t * 2 | 0) % 2;
    const WATER = new Set(['sea', 'water', 'murk']), wet = (x, y) => { const c = this.cell(x, y); return !c || WATER.has(c.tile) || c.tile === 'bridge' || c.tile === 'vbridge' };
    const tall = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = this.cell(x, y); if (!c) continue; const sx = x * T - ox, sy = y * T - oy, v = (x * 7 + y * 13) % 3;
      if (GFX.isWall(c.tile)) { const below = this.cell(x, y + 1); ctx.drawImage(GFX.wallTile(c.tile, !below || GFX.isWall(below.tile), v), sx, sy, T, T); continue }
      ctx.drawImage(GFX.tile(c.tile, v, GFX.ANIM.has(c.tile) ? fr : 0), sx, sy, T, T);
      const up = this.cell(x, y - 1); if (up && GFX.isWall(up.tile)) { ctx.fillStyle = '#0005'; ctx.fillRect(sx, sy, T, this.S * 3); ctx.fillStyle = '#0003'; ctx.fillRect(sx, sy + this.S * 3, T, this.S * 2) }
      if (WATER.has(c.tile)) { const f = '#ffffffb0', s2 = this.S; if (!wet(x, y - 1)) { ctx.fillStyle = f; ctx.fillRect(sx, sy, T, s2); ctx.fillStyle = '#0004'; ctx.fillRect(sx, sy + s2, T, s2) } if (!wet(x, y + 1)) { ctx.fillStyle = f; ctx.fillRect(sx, sy + T - s2, T, s2) } if (!wet(x - 1, y)) { ctx.fillStyle = f; ctx.fillRect(sx, sy, s2, T) } if (!wet(x + 1, y)) { ctx.fillStyle = f; ctx.fillRect(sx + T - s2, sy, s2, T) } }
      if (c.tile === 'road') { const S2 = this.S * 2, ok = (xx, yy) => { const n = this.cell(xx, yy); return !n || ['road', 'bridge', 'vbridge', 'town', 'cave', 'monastery', 'ruins', 'tower', 'barricade'].includes(n.tile) || (n.L && n.L.enter) };
        ctx.fillStyle = '#4aa040'; if (!ok(x, y - 1)) ctx.fillRect(sx, sy, T, S2); if (!ok(x, y + 1)) ctx.fillRect(sx, sy + T - S2, T, S2); if (!ok(x - 1, y)) ctx.fillRect(sx, sy, S2, T); if (!ok(x + 1, y)) ctx.fillRect(sx + T - S2, sy, S2, T);
        ctx.fillStyle = '#8a6a3a66'; if (!ok(x, y - 1)) ctx.fillRect(sx, sy + S2, T, this.S); if (!ok(x, y + 1)) ctx.fillRect(sx, sy + T - S2 - this.S, T, this.S) }
      const pr = GFX.prop(c.tile, v, GFX.ANIM.has(c.tile) ? fr : 0); if (pr) tall.push({ y, x, img: pr, prop: 1 });
      if (this.chestAt(x, y)) tall.push({ y, x, isChest: 1, open: !!Game.s.flags['chest:' + M.id + ':' + x + ',' + y] });
    }
    for (const n of this.npcs()) tall.push({ y: n.y, x: n.x, img: GFX.person(typeof n.spr === 'string' ? DB.CHARS[n.spr].spr : n.spr, n.dir || 0, (this.t * 1.2 | 0) % 2 && n.idle ? 1 : 0), person: 1 });
    const lead = Game.s.party[0] || 'sera';
    tall.push({ y: this.ry, x: this.rx, img: GFX.person(DB.CHARS[lead].spr, this.dir, this.from ? (this.moveT < .5 ? this.frame : 0) : 0), person: 1, me: 1 });
    tall.sort((a, b) => a.y - b.y || (a.person ? 1 : 0) - (b.person ? 1 : 0));
    for (const o of tall) {
      const sx = Math.round(o.x * T - ox), sy = Math.round(o.y * T - oy);
      try {
      if (o.isChest) { this.drawChest(ctx, sx, sy, T, o.open); continue }
      if (!o.img) continue;
      if (o.person) { ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(sx + T / 2, sy + T - this.S * 1.5, T * .34, this.S * 2, 0, 0, 7); ctx.fill(); ctx.drawImage(o.img, sx, sy - T / 2 - this.S, T, T * 1.5); continue }
      ctx.drawImage(o.img, sx, sy - T / 2, T, T * 1.5);
      } catch (e) { console.error(e) } // one bad sprite must never hide the rest of the scene
    }
    if (this.path.length) { const [gx, gy] = this.path[this.path.length - 1]; ctx.strokeStyle = '#ffd86bcc'; ctx.lineWidth = 2; ctx.strokeRect(gx * T - ox + 3, gy * T - oy + 3, T - 6, T - 6) }
    if (M.id !== 'town') { const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .78); g.addColorStop(0, '#0000'); g.addColorStop(1, M.id === 'world' ? '#0002' : '#0008'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
  },
  drawChest(ctx, x, y, T, open) { const s = T / 16; ctx.fillStyle = '#0004'; ctx.fillRect(x + 2 * s, y + 14 * s, 13 * s, 2 * s); ctx.fillStyle = '#3a200e'; ctx.fillRect(x + 1 * s, y + 3 * s, 14 * s, 12 * s); ctx.fillStyle = '#8a5428'; ctx.fillRect(x + 2 * s, y + 8 * s, 12 * s, 6 * s); ctx.fillStyle = open ? '#1a0e06' : '#b07038'; ctx.fillRect(x + 2 * s, y + 4 * s, 12 * s, 4 * s); ctx.fillStyle = '#d8a050'; ctx.fillRect(x + 2 * s, y + 4 * s, 12 * s, 1 * s); ctx.fillStyle = '#d8b04a'; ctx.fillRect(x + 2 * s, y + 8 * s, 12 * s, 1 * s); ctx.fillStyle = '#ffe48a'; ctx.fillRect(x + 7 * s, y + 7 * s, 2 * s, 3 * s) },
};
addEventListener('keydown', e => { Field.keys = Field.keys || {}; Field.keys[e.key] = true });
addEventListener('keyup', e => { Field.keys = Field.keys || {}; Field.keys[e.key] = false });
