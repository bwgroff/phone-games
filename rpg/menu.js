/* Skyshard menus: party, items, field magic, equipment, shards, Paths, formation, config, shops, save. */
const Menu = {
  layer: null,
  frame(title) { const f = UI.el('div', 'full', null); const w = title === undefined ? null : UI.el('div', 'win body scroll', title ? '<h3>' + esc(title) + '</h3>' : '', f); return [f, w] },
  async open() {
    Game.mode = 'menu'; Field.path = []; Field.pending = null; AUD.sfx('ok');
    for (;;) {
      const S = Game.s, [f, w] = this.frame(null);
      w.innerHTML = '<div class="row" style="justify-content:space-between"><span class="gold">' + S.gold + ' crowns</span><span class="dim small">' + fmtTime(S.time) + ' · ' + savedLabel() + '</span></div><div class="small" style="margin:4px 0 8px">Goal: ' + esc(objective()) + '</div>' +
        partyChars().map(c => this.charRow(c)).join('');
      const bench = Object.keys(S.roster).filter(id => !S.party.includes(id)); if (bench.length) w.innerHTML += '<div class="small dim">Bench: ' + bench.map(cname).join(', ') + ' (half XP)</div>';
      this.paint(w);
      const canSave = this.canSave();
      const items = [['Items', 'items'], ['Magic', 'magic'], ['Equip', 'equip'], ['Status', 'status'], ['Shards', 'shards'], ['Paths', 'paths'], ['Party', 'party', Object.keys(S.roster).length < 2 || !canSave], ['Config', 'config'], ['Save', 'save', !canSave], ['Close', 'close']];
      const v = await UI.choose(null, items.map(([l, k, dis]) => ({ label: l, value: k, disabled: dis, right: k === 'party' && dis && Object.keys(S.roster).length > 1 ? 'at save points' : k === 'save' ? (dis ? 'world map, towns, save points' : savedLabel()) : '' })), { parent: f, grid: true, back: false });
      f.remove();
      if (v === 'close' || v === null) break;
      await this[v]();
    }
    Game.mode = 'field';
  },
  canSave() { const M = Field.map, c = Field.cell(Field.px, Field.py); return M.canSave || (c && c.L.save) },
  charRow(c) {
    const s = stats(c), pend = c.pendingPath.length ? ' <span class="gold">· Path choice!</span>' : '';
    return '<div class="chr"><canvas data-spr="' + c.id + '" width="16" height="24"></canvas><div><div>' + cname(c.id) + ' <span class="dim small">' + DB.CHARS[c.id].role + ' · Lv ' + c.lv + '</span>' + pend + '</div>' +
      '<div class="small"><span class="hpc">' + c.hp + '/' + s.mhp + '</span> HP · <span class="mpc">' + c.mp + '/' + s.mmp + '</span> MP · ' + (c.shard ? '<span style="color:' + DB.SHARDS[c.shard].col + '">' + DB.SHARDS[c.shard].name + '</span>' : '<span class="dim">no shard</span>') + '</div>' +
      '<div class="bar mp"><i style="width:' + (c.xp / DB.xpNext(c.lv) * 100) + '%;background:#ffd86b"></i></div></div></div>';
  },
  paint(root) { root.querySelectorAll('canvas[data-spr]').forEach(cv => { const x = cv.getContext('2d'); if(typeof ValeArt!=='undefined'){cv.width=24;cv.height=36} x.imageSmoothingEnabled = false; x.drawImage(GFX.person(DB.CHARS[cv.dataset.spr].spr, 0, 0), 0, 0,cv.width,cv.height) }) },
  pickChar(title, all) { const ids = all ? Object.keys(Game.s.roster) : Game.s.party; return UI.choose(title, ids.map(id => { const c = Game.s.roster[id], s = stats(c); return { label: cname(id), right: 'Lv ' + c.lv, value: id, info: c.hp + ' / ' + s.mhp + ' HP · ' + c.mp + ' / ' + s.mmp + ' MP' + (c.hp <= 0 ? ' · KO' : '') } }), { style: { position: 'absolute', left: '8px', right: '8px', top: '12%' } }) },

  async items() {
    for (;;) {
      const S = Game.s, list = Object.entries(S.inv).map(([k, n]) => { const I = DB.ITEMS[k]; return { label: I.name, right: '×' + n, value: k, disabled: I.kind !== 'use' || !!I.el || !!I.flee, info: (I.desc || (I.kind !== 'use' ? 'Equipment: use Equip.' : '')) + (I.el || I.flee ? ' (battle only)' : '') } });
      if(this.fieldBrews)list.unshift(...this.fieldBrews())
      const hpLine = partyChars().map(c => cname(c.id) + ' ' + c.hp + '/' + stats(c).mhp + (c.ironTea?' ◆ Ward':'')).join(' · ');
      const [f] = this.frame(); const k = await UI.choose('Items', list.length ? list : [{ label: 'Nothing', disabled: true }], { parent: f, desc: hpLine }); f.remove(); if (!k) return;
      if(this.drink&&k.startsWith('brew-')){await this.drink(k.slice(5));continue}
      const I = DB.ITEMS[k];
      if (I.tent) { if (!this.canSave()) { UI.toast('Tents work on the world map or at save points.'); continue } useUp(k); healAll(); AUD.sfx('heal'); UI.toast('The party rests.'); continue }
      const id = await this.pickChar('Use ' + I.name + ' on…', true); if (!id) continue;
      const c = S.roster[id], s = stats(c);
      if (I.revive && c.hp > 0) { UI.toast(cname(id) + ' isn\'t knocked out.'); continue }
      if (!I.revive && c.hp <= 0) { UI.toast(cname(id) + ' is KO. Use a Phoenix Feather.'); continue }
      if (I.heal && !I.mp && c.hp >= s.mhp) { UI.toast(cname(id) + ' is already at full HP.'); continue }
      const h0 = c.hp, m0 = c.mp; useUp(k); if (I.revive) c.hp = Math.round(s.mhp * I.revive); if (I.heal) c.hp = Math.min(s.mhp, c.hp + I.heal); if (I.mp) c.mp = Math.min(s.mmp, c.mp + I.mp); if (I.cleanse) {} AUD.sfx('heal');
      UI.toast(cname(id) + (c.hp > h0 ? ' +' + (c.hp - h0) + ' HP' : '') + (c.mp > m0 ? ' +' + (c.mp - m0) + ' MP' : '') + ' → ' + c.hp + '/' + s.mhp + ' HP', 1800);
    }
  },
  async magic() {
    const id = await this.pickChar('Who casts?'); if (!id) return; const c = Game.s.roster[id];
    for (;;) {
      const list = spellList(c).filter(k => ['heal', 'revive', 'cleanse'].includes(DB.SPELLS[k].kind)).map(k => ({ label: DB.SPELLS[k].name, right: spellCost(c, k) + ' MP', disabled: spellCost(c, k) > c.mp, value: k }));
      const [f] = this.frame(); const sp = await UI.choose(cname(id) + ' · ' + c.mp + ' MP', list.length ? list : [{ label: 'No field magic', disabled: true }], { parent: f }); f.remove(); if (!sp) return;
      const S = DB.SPELLS[sp], targets = S.tgt === 'allies' ? partyChars() : [Game.s.roster[await this.pickChar('Cast on…', true)]]; if (!targets[0]) continue;
      c.mp -= spellCost(c, sp);
      for (const t of targets) { const s = stats(t); if (S.kind === 'heal' && t.hp > 0) t.hp = Math.min(s.mhp, t.hp + Math.round(S.pow * (stats(c).mag + 10) / 6 * (hasPath(c, 'wellspring') ? 1.4 : 1))); if (S.kind === 'revive' && t.hp <= 0) t.hp = Math.round(s.mhp * S.pow) }
      AUD.sfx('heal');
    }
  },
  async equip() {
    const id = await this.pickChar('Equip whom?', true); if (!id) return; const c = Game.s.roster[id];
    for (;;) {
      const s = stats(c), [f, w] = this.frame(cname(id) + ' · Equipment');
      w.innerHTML += '<div class="stat"><span>ATK ' + s.atk + '</span><span>MAG ' + s.mag + '</span><span>DEF ' + s.def + '</span><span>MDEF ' + s.mdef + '</span><span>SPD ' + s.spd + '</span><span>HP ' + s.mhp + '</span><span>MP ' + s.mmp + '</span></div>';
      const slot = await UI.choose(null, ['weapon', 'armor', 'relic'].map(k => ({ label: k[0].toUpperCase() + k.slice(1), right: c.equip[k] ? DB.ITEMS[c.equip[k]].name : '—', value: k })), { parent: f }); f.remove(); if (!slot) return;
      const ok = k => { const I = DB.ITEMS[k]; return I && I.kind === slot && (slot !== 'weapon' || DB.CHARS[id].wtype.includes(I.type)) };
      const opts = Object.keys(Game.s.inv).filter(ok).map(k => { const I = DB.ITEMS[k]; return { label: I.name, value: k, rightHtml: diffHtml(diff(c, slot, k)), info: I.desc || '' } });
      if (c.equip[slot] && slot !== 'weapon') opts.push({ label: '(Remove)', value: '__none' });
      const [f2] = this.frame(); const pickd = await UI.choose('Choose ' + slot, opts.length ? opts : [{ label: 'Nothing to equip', disabled: true }], { parent: f2, info: true }); f2.remove(); if (!pickd) continue;
      if (c.equip[slot]) addItem(c.equip[slot]); c.equip[slot] = pickd === '__none' ? null : pickd; if (pickd !== '__none') useUp(pickd);
      const ns = stats(c); c.hp = Math.min(c.hp, ns.mhp); c.mp = Math.min(c.mp, ns.mmp); AUD.sfx('ok');
    }
  },
  async status() {
    const ids = Object.keys(Game.s.roster); let i = Math.max(0, ids.indexOf(Game.s.party[0]));
    for (;;) {
      const id = ids[i], c = Game.s.roster[id], s = stats(c), D = DB.CHARS[id], [f, w] = this.frame(null), nx = DB.xpNext(c.lv);
      const eq = ['weapon', 'armor', 'relic'].map(k => '<div class="small"><span class="dim">' + k[0].toUpperCase() + k.slice(1) + '</span> ' + (c.equip[k] ? esc(DB.ITEMS[c.equip[k]].name) : '<span class="dim">—</span>') + '</div>').join('');
      const sh = c.shard ? DB.SHARDS[c.shard] : null, sp = spellList(c).map(k => DB.SPELLS[k].name);
      const paths = DB.PATHS[id].map((pair, j) => { const p = pair.find(x => x.id === c.paths[j]); return '<span class="tag">' + (p ? '★ ' + esc(p.name) : 'Lv ' + DB.PATH_LV[j] + ' —') + '</span>' }).join('');
      w.innerHTML = '<div class="stathead"><canvas data-big="' + id + '" width="16" height="24"></canvas><div><div style="font-size:20px;font-weight:700">' + esc(D.name) + '</div><div class="dim small">' + esc(D.role) + ' · Lv ' + c.lv + '</div>' +
        '<div class="small" style="margin-top:4px"><span class="hpc">' + c.hp + '/' + s.mhp + '</span> HP · <span class="mpc">' + c.mp + '/' + s.mmp + '</span> MP</div><div class="small dim">' + c.xp + ' / ' + nx + ' XP to next level</div><div class="bar"><i style="width:' + (c.xp / nx * 100) + '%;background:var(--gold)"></i></div></div></div>' +
        '<div class="stat" style="margin:10px 0">' + [['ATK', s.atk], ['MAG', s.mag], ['DEF', s.def], ['MDEF', s.mdef], ['SPD', s.spd], ['STR', s.str]].map(([a, b]) => '<span><span class="dim">' + a + '</span> ' + b + '</span>').join('') + '</div>' +
        '<h3>Equipment</h3>' + eq + '<h3 style="margin-top:8px">Starshard</h3><div class="small">' + (sh ? '<span style="color:' + sh.col + '">' + esc(sh.name) + '</span> · ' + Object.keys(sh.spells).map(k => esc(DB.SPELLS[k].name) + ' <span class="prog"><i style="width:' + Math.min(100, c.spells[k] || 0) + '%"></i></span>').join(' ') : '<span class="dim">none equipped</span>') + '</div>' +
        '<h3 style="margin-top:8px">Spells</h3><div class="small">' + (sp.length ? esc(sp.join(', ')) : '<span class="dim">none yet</span>') + '</div>' +
        '<h3 style="margin-top:8px">Paths</h3><div>' + paths + '</div>';
      w.querySelectorAll('canvas[data-big]').forEach(cv => { const x = cv.getContext('2d'); if(typeof ValeArt!=='undefined'){cv.width=24;cv.height=36} x.imageSmoothingEnabled = false; x.drawImage(GFX.person(D.spr, 0, 0), 0, 0,cv.width,cv.height) });
      const v = await UI.choose(null, [{ label: '◀ Prev', value: 'p', disabled: ids.length < 2 }, { label: 'Next ▶', value: 'n', disabled: ids.length < 2 }], { parent: f, grid: true }); f.remove();
      if (v === 'p') i = (i + ids.length - 1) % ids.length; else if (v === 'n') i = (i + 1) % ids.length; else return;
    }
  },
  async shards() {
    for (;;) {
      const S = Game.s, owned = Object.keys(S.shards);
      const [f, w] = this.frame('Starshards');
      w.innerHTML += '<div class="small dim">A shard teaches its spells as you win battles (AP), grants its bonus at every level-up, and lets its holder summon it once per battle.</div>';
      const id = await UI.choose(null, Object.keys(S.roster).map(cid => ({ label: cname(cid), right: S.roster[cid].shard ? DB.SHARDS[S.roster[cid].shard].name : '—', value: cid })), { parent: f }); f.remove(); if (!id) return;
      const c = S.roster[id];
      const list = owned.map(k => { const sh = DB.SHARDS[k], h = S.shards[k]; return { label: sh.name + (h && h !== id ? ' (' + cname(h) + ')' : ''), value: k, right: Object.entries(sh.bonus).map(([a, b]) => '+' + b + ' ' + a.toUpperCase()).join(' '),
        info: sh.desc + ' Teaches: ' + Object.keys(sh.spells).map(sp => DB.SPELLS[sp].name + ' ' + Math.floor(c.spells[sp] || 0) + '%').join(', ') + '. Summon: ' + sh.summon.name + '.' } });
      list.push({ label: '(Unequip)', value: '__none' });
      const [f2, w2] = this.frame(cname(id) + ' · Shard');
      if (c.shard) { const sh = DB.SHARDS[c.shard]; w2.innerHTML += '<div class="small">Learning: ' + Object.keys(sh.spells).map(sp => DB.SPELLS[sp].name + ' <span class="prog"><i style="width:' + Math.min(100, c.spells[sp] || 0) + '%"></i></span>').join(' &nbsp; ') + '</div>' }
      const k = await UI.choose(null, list, { parent: f2, info: true }); f2.remove(); if (!k) continue;
      if (c.shard) S.shards[c.shard] = null;
      if (k !== '__none') { const h = S.shards[k]; if (h) S.roster[h].shard = null; c.shard = k; S.shards[k] = id } else c.shard = null;
      AUD.sfx('ok');
    }
  },
  async paths() {
    const id = await this.pickChar('Whose Path?', true); if (!id) return; const c = Game.s.roster[id];
    if (c.pendingPath.length) { await Battle.pathChoices(); return }
    const [f, w] = this.frame(cname(id) + ' · Paths');
    w.innerHTML += DB.PATHS[id].map((pair, i) => '<div style="margin:8px 0"><div class="gold small">Lv ' + DB.PATH_LV[i] + '</div>' + pair.map(p => '<div class="small" style="opacity:' + (c.paths[i] === p.id ? 1 : c.paths[i] ? .35 : .7) + '">' + (c.paths[i] === p.id ? '★ ' : '· ') + '<b>' + esc(p.name) + '</b>: ' + esc(p.desc) + '</div>').join('') + '</div>').join('');
    await UI.choose(null, [], { parent: f }); f.remove();
  },
  async party() { await this.formation(false) },
  async formation(force) {
    const S = Game.s; if (Game.auto) { S.party = Object.keys(S.roster).slice(0, 3); return }
    for (;;) {
      const [f, w] = this.frame('Party · choose up to 3');
      w.innerHTML += '<div class="small dim">Tap to move between party and bench. Benched allies earn half XP.</div>';
      const ids = Object.keys(S.roster);
      const v = await UI.choose(null, ids.map(id => ({ label: (S.party.includes(id) ? '● ' : '○ ') + cname(id), right: DB.CHARS[id].role + ' · Lv ' + S.roster[id].lv, value: id })).concat([{ label: 'Done', value: '__done', disabled: S.party.length < 1 || (force && S.party.length < 3 && ids.length >= 3) }]), { parent: f, back: false }); f.remove();
      if (v === '__done') return;
      if (S.party.includes(v)) { if (S.party.length > 1) S.party = S.party.filter(x => x !== v) } else if (S.party.length < 3) S.party.push(v); else UI.toast('The party is full. Bench someone first.');
      AUD.sfx('cursor');
    }
  },
  async config() {
    for (;;) {
      const o = Game.opts, [f] = this.frame();
      const v = await UI.choose('Config', [
        { label: 'Assist mode', right: o.assist ? 'ON' : 'off', value: 'assist', info: 'Auto-perform timed hits, songs, gestures and tilt at a decent grade.' },
        { label: 'Text speed', right: o.textSpeed >= 2 ? 'Instant' : 'Normal', value: 'text' },
        { label: 'Text size', right: o.big ? 'Large' : 'Normal', value: 'big', info: 'Larger menus and dialogue.' },
        { label: 'Music', right: Math.round(AUD.vol.music * 100) + '%', value: 'music' },
        { label: 'Sound effects', right: Math.round(AUD.vol.sfx * 100) + '%', value: 'sfx' },
        { label: 'Motion sensors', right: SENS.motion() ? 'live' : 'tap to enable', value: 'sens' },
        ...(navigator.vibrate ? [{ label: 'Vibration', right: o.buzz !== false ? 'ON' : 'off', value: 'buzz', info: 'Short buzzes on encounters, critical hits and big moments.' }] : [])], { parent: f, info: true }); f.remove();
      if (!v) return;
      if (v === 'assist') o.assist = !o.assist;
      if (v === 'text') o.textSpeed = o.textSpeed >= 2 ? 1 : 2;
      if (v === 'big') { o.big = !o.big; applyTextSize() }
      if (v === 'music') AUD.setVol('music', AUD.vol.music >= .9 ? 0 : Math.round((AUD.vol.music + .25) * 100) / 100);
      if (v === 'sfx') AUD.setVol('sfx', AUD.vol.sfx >= .9 ? 0 : Math.round((AUD.vol.sfx + .25) * 100) / 100);
      if (v === 'sens') await SENS.enable();
      if (v === 'buzz') { o.buzz = o.buzz === false; buzz(40) }
      saveOpts();
    }
  },
  async save() { if (saveGame()) { AUD.sfx('chest'); UI.toast('✓ Journey saved · ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), 2200) } else UI.toast('Could not save. Is private browsing on?', 3000) },

  async shop(key) {
    const S = Game.s; if (Game.auto) return; Game.mode = 'menu';
    for (;;) {
      const [f] = this.frame(); const mode = await UI.choose('Shop · ' + S.gold + ' crowns', [{ label: 'Buy', value: 'buy' }, { label: 'Sell', value: 'sell' }], { parent: f }); f.remove(); if (!mode) break;
      for (;;) {
        let list;
        if (mode === 'buy') { const keys = DB.SHOPS[key].concat(key === 'thornGear' && S.flags.ruins_boss ? [] : []);
          const cmp = k => { const I = DB.ITEMS[k]; if (!['weapon', 'armor', 'relic'].includes(I.kind)) return ''; const who = Object.keys(S.roster).filter(id => I.kind !== 'weapon' || DB.CHARS[id].wtype.includes(I.type)); return who.map(id => cname(id) + ' ' + diff(S.roster[id], I.kind, k)).join(' · ') };
          list = keys.map(k => { const I = DB.ITEMS[k]; return { label: I.name, right: I.price + 'c · own ' + (S.inv[k] || 0), value: k, disabled: I.price > S.gold, info: (I.desc || '') + (I.kind === 'weapon' ? ' [' + whoCan(I) + ' · ATK ' + I.atk + ']' : I.kind === 'armor' ? ' [DEF ' + I.def + ' / MDEF ' + I.mdef + ']' : '') + (cmp(k) ? ' — ' + cmp(k) : '') } }) }
        else list = Object.entries(S.inv).filter(([k]) => DB.ITEMS[k].price > 0).map(([k, n]) => ({ label: DB.ITEMS[k].name, right: '×' + n + ' · ' + (DB.ITEMS[k].price >> 1) + 'c', value: k }));
        const [f2] = this.frame(); const k = await UI.choose((mode === 'buy' ? 'Buy' : 'Sell') + ' · ' + S.gold + ' crowns', list.length ? list : [{ label: 'Nothing', disabled: true }], { parent: f2, info: true }); f2.remove(); if (!k) break;
        const I = DB.ITEMS[k];
        if (mode === 'buy') { if (S.gold >= I.price) { S.gold -= I.price; addItem(k); AUD.sfx('chest') } }
        else { if (useUp(k)) { S.gold += I.price >> 1; AUD.sfx('ok') } }
      }
    }
    Game.mode = 'field';
  },
  async respec() {
    const S = Game.s;
    if (S.gold < DB.RESPEC_COST) { await UI.say('Shrine-keeper', 'Return when you carry ' + DB.RESPEC_COST + ' crowns.'); return }
    const id = await this.pickChar('Unwind whose Path?', true); if (!id) return; const c = S.roster[id];
    const tiers = c.paths.map((p, i) => p ? { label: 'Lv ' + DB.PATH_LV[i] + ': ' + DB.PATHS[id][i].find(x => x.id === p).name, value: i } : null).filter(Boolean);
    if (!tiers.length) { await UI.say('Shrine-keeper', cname(id) + ' has walked no Path yet.'); return }
    const i = await UI.choose('Unwind which choice?', tiers, {}); if (i === null) return;
    S.gold -= DB.RESPEC_COST; if (c.paths[i] === 'supernova') delete c.spells.starfall; c.paths[i] = null; c.pendingPath.push(i);
    await Battle.pathChoices();
  },
};
function fmtTime(s) { s = s | 0; return (s / 3600 | 0) + ':' + String((s / 60 | 0) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') }
function whoCan(I) { return Object.keys(DB.CHARS).filter(id => DB.CHARS[id].wtype.includes(I.type)).map(cname).join('/') }
function diffHtml(t) { return t.split(' ').map(p => /\+\d/.test(p) ? '<span class="hpc">' + esc(p) + '</span>' : /-\d/.test(p) ? '<span class="low">' + esc(p) + '</span>' : esc(p)).join(' ') }
function diff(c, slot, k) {
  const before = stats(c), old = c.equip[slot]; c.equip[slot] = k; const after = stats(c); c.equip[slot] = old;
  const parts = []; for (const [a, n] of [['atk', 'ATK'], ['mag', 'MAG'], ['def', 'DEF'], ['mdef', 'MDF'], ['spd', 'SPD'], ['mhp', 'HP']]) { const d = after[a] - before[a]; if (d) parts.push(n + (d > 0 ? '+' : '') + d) }
  return parts.join(' ') || '±0';
}

function applyTextSize() { const u = document.getElementById('ui'); if (u) u.style.zoom = Game.opts.big ? 1.15 : '' }

