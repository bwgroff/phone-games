/* Skyshard core: game state, characters, stats, saving, UI window helpers. */
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const Game = { s: null, mode: 'title', opts: { assist: false, textSpeed: 1, buzz: true } };
function buzz(p) { try { if (Game.opts.buzz !== false && navigator.vibrate && !Game.auto) navigator.vibrate(p) } catch (e) {} }
try { Object.assign(Game.opts, JSON.parse(localStorage.getItem('skyshard-opts') || '{}')) } catch (e) {}
function saveOpts() { try { localStorage.setItem('skyshard-opts', JSON.stringify(Game.opts)) } catch (e) {} }

/* ---------- characters ---------- */
function makeChar(id, lv) {
  const D = DB.CHARS[id], c = { id, lv: 1, xp: 0, bonus: { hp: 0, mp: 0, str: 0, mag: 0, def: 0, mdef: 0, spd: 0 }, equip: { weapon: null, armor: 'vest', relic: null }, shard: null, spells: {}, paths: [null, null, null, null], pendingPath: [] };
  c.equip.weapon = { sera: 'oakrod', kael: 'ironsword', brann: 'wraps', mira: 'bodkin' }[id];
  while (c.lv < lv) levelUp(c, true);
  const st = stats(c); c.hp = st.mhp; c.mp = st.mmp;
  return c;
}
function hasPath(c, p) { return c && c.paths && c.paths.includes(p) }
function stats(c) {
  const D = DB.CHARS[c.id], L = c.lv - 1, s = {};
  for (const k of ['hp', 'mp', 'str', 'mag', 'def', 'mdef', 'spd']) s[k] = D.base[k] + D.grow[k] * L + (c.bonus[k] || 0);
  const eq = ['weapon', 'armor', 'relic'].map(k => c.equip[k] && DB.ITEMS[c.equip[k]]).filter(Boolean);
  let atk = 0, hpPct = 0, magPct = 0;
  const tr = { imbue: null, twin: false, heavy: false, mpHit: 0, drain: 0, mug: false, poison: 0, startHaste: false, startWard: false, echo: 0, reactPct: 0, goldPct: 0, stealPct: 0, rhythm: 1, songs: 1, chiStart: 0, absorb: null, weak: null };
  for (const e of eq) {
    atk += e.atk || 0; s.mag += e.mag || 0; s.def += e.def || 0; s.mdef += e.mdef || 0; s.spd += e.spd || 0; hpPct += e.hpPct || 0; magPct += e.magPct || 0;
    for (const k in tr) if (e[k] != null && k !== 'rhythm' && k !== 'songs') tr[k] = typeof tr[k] === 'number' ? tr[k] + e[k] : e[k];
    if (e.rhythm) tr.rhythm *= e.rhythm; if (e.songs) tr.songs *= e.songs; if (e.twin) tr.twin = true;
  }
  if (c.equip.relic === 'chibead' && c.id !== 'brann') atk += Math.round((s.str * 3 + atk) * .1);
  if (hasPath(c, 'bulwark')) s.def *= 1.15;
  const r = Math.round;
  return Object.assign(tr, { mhp: r(s.hp * (1 + hpPct)), mmp: r(s.mp), str: r(s.str), mag: r(s.mag * (1 + magPct)), def: r(s.def), mdef: r(s.mdef), spd: r(s.spd), atk: r(s.str * 3 + atk) });
}
function levelUp(c, quiet) {
  c.lv++;
  const msgs = [];
  if (c.shard) { const b = DB.SHARDS[c.shard].bonus; for (const k in b) c.bonus[k] = (c.bonus[k] || 0) + b[k]; if (!quiet) msgs.push(DB.SHARDS[c.shard].name + ' bonus: ' + Object.entries(b).map(([k, v]) => '+' + v + ' ' + k.toUpperCase()).join(', ')) }
  const i = DB.PATH_LV.indexOf(c.lv); if (i >= 0 && !c.paths[i]) c.pendingPath.push(i);
  return msgs;
}
function gainXP(c, xp) {
  const msgs = []; c.xp += xp; const before = stats(c);
  while (c.xp >= DB.xpNext(c.lv)) { c.xp -= DB.xpNext(c.lv); msgs.push(...levelUp(c)); msgs.unshift(DB.CHARS[c.id].name + ' reached level ' + c.lv + '!') }
  if (msgs.length) { const a = stats(c); c.hp += a.mhp - before.mhp; c.mp += a.mmp - before.mmp }
  return msgs;
}
function gainAP(c, ap) {
  const msgs = []; if (!c.shard) return msgs;
  const sh = DB.SHARDS[c.shard];
  for (const [sp, rate] of Object.entries(sh.spells)) { if ((c.spells[sp] || 0) >= 100) continue; c.spells[sp] = Math.min(100, (c.spells[sp] || 0) + ap * rate); if (c.spells[sp] >= 100) msgs.push(DB.CHARS[c.id].name + ' learned ' + DB.SPELLS[sp].name + '!') }
  return msgs;
}
function knows(c, sp) { return (c.spells[sp] || 0) >= 100 || (sp === 'starfall' && hasPath(c, 'supernova')) }
function spellList(c) { const out = Object.keys(DB.SPELLS).filter(k => knows(c, k)); return out }
function spellCost(c, sp) { let m = DB.SPELLS[sp].mp; if (hasPath(c, 'wellspring') && DB.WHITE.has(sp)) m = Math.ceil(m * .75); return m }
function cname(id) { return DB.CHARS[id].name }

/* ---------- party & inventory ---------- */
function newGame() {
  const sera = makeChar('sera', 1); sera.shard = 'emberwing'; sera.spells.flame = 100;
  Game.s = { v: 1, party: ['sera'], roster: { sera }, inv: { potion: 4, feather: 1 }, gold: 150, flags: {}, map: 'mine', x: 14, y: 18, dir: 0, time: 0, shards: { emberwing: 'sera' }, encSteps: 14, bestiary: {}, battles: 0 };
}
function joinChar(id) {
  const S = Game.s; if (S.roster[id]) return;
  const lv = Math.max(1, ...Object.values(S.roster).map(c => c.lv)) + (id === 'mira' ? 0 : 0);
  const c = makeChar(id, lv); S.roster[id] = c;
  if (id === 'kael' && S.shards.rimefang === null) { c.shard = 'rimefang'; S.shards.rimefang = 'kael' }
  if (S.party.length < 3) S.party.push(id);
  // newcomers who arrive above a Path level get to make those choices right away
  c.pendingPath = []; DB.PATH_LV.forEach((L, i) => { if (c.lv >= L && !c.paths[i]) c.pendingPath.push(i) });
}
function obtainShard(id) {
  const S = Game.s; if (id in S.shards) return;
  S.shards[id] = null;
  const free = S.party.map(p => S.roster[p]).find(c => !c.shard);
  if (free) { free.shard = id; S.shards[id] = free.id }
}
function addItem(id, n) { const S = Game.s; S.inv[id] = (S.inv[id] || 0) + (n || 1) }
function useUp(id) { const S = Game.s; if (!S.inv[id]) return false; S.inv[id]--; if (!S.inv[id]) delete S.inv[id]; return true }
function partyChars() { return Game.s.party.map(id => Game.s.roster[id]) }
function avgLv() { const p = partyChars(); return p.reduce((a, c) => a + c.lv, 0) / p.length }
function healAll() { for (const c of Object.values(Game.s.roster)) { const s = stats(c); c.hp = s.mhp; c.mp = s.mmp } }

/* ---------- objective ---------- */
function objective() {
  const f = Game.s.flags;
  if (!f.intro) return 'Wake up.';
  if (!f.mine_boss) return 'Escape the Frosthollow Mines (north exit).';
  if (!f.thornwick) return f.frost_seen ? 'Leave Frosthollow by the south gate and follow the road to Thornwick.' : 'Head south along the road to Thornwick.';
  if (!f.monastery_done) return 'Go east into the hills: the Monastery of Dawn.';
  if (!f.ruins_boss) return 'Cross the causeway south of Thornwick to the Sunken Ruins.';
  if (!f.vorn_done) return f.thundris ? 'Climb Ironspire and face General Vorn.' : 'Cross the western bridge and storm Ironspire.';
  return 'The sky is quiet.';
}

/* ---------- save / load ---------- */
const SAVE_KEY = 'skyshard-save';
function saveGame() { try { Game.s.savedAt = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(Game.s)); return localStorage.getItem(SAVE_KEY) !== null } catch (e) { return false } }
function savedLabel() { const t = Game.s && Game.s.savedAt; if (!t) return 'Not saved yet'; const d = new Date(t); return 'Saved ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + (Date.now() - t > 864e5 ? ' ' + d.toLocaleDateString() : '') }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY) } catch (e) { return false } }
function loadGame() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.roster) { for (const k in s.inv || {}) if (!DB.ITEMS[k]) delete s.inv[k]; Game.s = s; return true } } catch (e) {} return false }

/* ---------- UI helpers ---------- */
const UI = {
  root: null,
  el(tag, cls, html, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; (parent || UI.root).appendChild(e); return e },
  clear() { UI.root.innerHTML = '' },
  /* tap-to-advance dialogue with a typewriter */
  say(name, text, tip) {
    return new Promise(res => {
      const w = UI.el('div', 'win', null); w.id = 'dlg';
      if (tip) w.style.borderColor = '#ffd86b';
      w.innerHTML = (name ? '<div class="nm">' + esc(name) + '</div>' : '') + '<div class="tx"></div><div class="more">▼</div>';
      const who = name && Object.keys(DB.CHARS).find(k => DB.CHARS[k].name === name); if (who && UI.pfURL) { w.classList.add('pt'); const im = document.createElement('img'); im.className = 'pf'; im.src = UI.pfURL(who); w.prepend(im) }
      const tx = w.querySelector('.tx'), more = w.querySelector('.more'); more.style.visibility = 'hidden';
      let i = 0, done = false; const full = text;
      const speed = Game.opts.textSpeed >= 2 ? 0 : 16;
      const tick = () => { if (done) return; i += 2; tx.textContent = full.slice(0, i); if (i >= full.length) { done = true; more.style.visibility = 'visible' } else setTimeout(tick, speed) };
      if (speed === 0) { tx.textContent = full; done = true; more.style.visibility = 'visible' } else tick();
      const go = e => { e && e.preventDefault(); AUD.unlock(); if (!done) { done = true; tx.textContent = full; more.style.visibility = 'visible'; return } AUD.sfx('cursor'); w.remove(); document.removeEventListener('keydown', key); res() };
      const key = e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'z') go(e) };
      w.addEventListener('pointerup', go); document.addEventListener('keydown', key);
      if (Game.auto) setTimeout(() => { done = true; go() }, 5);
    });
  },
  /* list chooser: items [{label, right, disabled, value}] -> value or null (back) */
  choose(title, items, opts) {
    opts = opts || {};
    return new Promise(res => {
      const w = UI.el('div', 'win scroll', null, opts.parent); if (opts.cls) w.className += ' ' + opts.cls;
      if (opts.style) Object.assign(w.style, opts.style);
      if (title) UI.el('h3', null, esc(title), w);
      if (opts.desc) { const d = UI.el('div', 'small dim', esc(opts.desc), w); d.style.marginBottom = '6px' }
      const box = UI.el('div', opts.grid ? 'grid2' : '', null, w);
      const info = null;
      items.forEach(it => {
        const b = UI.el('button', 'opt', esc(it.label) + (it.rightHtml != null ? '<span class="r">' + it.rightHtml + '</span>' : it.right != null ? '<span class="r">' + esc(it.right) + '</span>' : '') + (it.info && !opts.noDesc ? '<span class="desc">' + esc(it.info) + '</span>' : ''), box);
        if (it.disabled) b.disabled = true;
        b.onclick = () => { AUD.unlock(); AUD.sfx('ok'); w.remove(); res(it.value !== undefined ? it.value : it.label) };
        if (info) { b.onpointerenter = () => info.textContent = it.info || ''; b.onfocus = () => info.textContent = it.info || '' }
      });
      if (opts.back !== false) { const b = UI.el('button', 'opt', '<span class="dim">Back</span>', box); b.onclick = () => { AUD.sfx('back'); w.remove(); res(null) } }
      if (Game.auto && items.length) setTimeout(() => { const f = items.find(i => !i.disabled); w.remove(); res(f ? (f.value !== undefined ? f.value : f.label) : null) }, 5);
    });
  },
  pfURL(id) { UI._pf = UI._pf || {}; if (UI._pf[id]) return UI._pf[id]; const [c, x] = GFX.canvas(16, 18); x.drawImage(GFX.person(DB.CHARS[id].spr, 0, 0), 0, 1); return UI._pf[id] = c.toDataURL() },
  toast(text, ms) { const old = document.getElementById('toast'); if (old) old.remove(); const t = UI.el('div', 'win', esc(text)); t.id = 'toast'; setTimeout(() => t.remove(), ms || 1800) },
  banner(text) { const b = UI.el('div', 'win', esc(text)); b.id = 'areaName'; setTimeout(() => b.remove(), 2700) },
};
