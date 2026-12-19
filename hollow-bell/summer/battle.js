/* Skyshard battle system: CTB timeline, elemental marks & reactions, telegraphed charges,
   signature commands (Sing / Tech / Form / Gadget / Steal), summons, rewards. */
const ELS = ['fire', 'ice', 'bolt', 'water', 'wind', 'earth'];
const Battle = {
  B: null,

  /* ---------------- setup ---------------- */
  async start(form, opts) {
    opts = opts || {};
    const ids = Array.isArray(form) ? form : DB.FORMATIONS[form];
    const S = Game.s, B = this.B = { opts, units: [], foes: [], party: [], fx: [], spx: [], nums: [], banners: [], used: { summon: {}, gadget: {} }, result: null, fast: !!opts.sim, auto: !!opts.sim || Game.autoBattle || false, turns: 0, aegisEl: 'fire', aegisN: 0, runeward: false, oath: false, unbroken: {}, reactions: 0, t: 0 };
    B.snapshot = JSON.stringify(S); B.formIds = ids;
    for (const id of S.party) {
      const c = S.roster[id], st = stats(c);
      const u = { side: 'p', id, c, name: cname(id), hp: Math.max(0, Math.min(c.hp, st.mhp)), mhp: st.mhp, mp: Math.min(c.mp, st.mmp), mmp: st.mmp, str: st.str, mag: st.mag, def: st.def, mdef: st.mdef, spd: st.spd, atk: st.atk, tr: st, st: {}, ko: c.hp <= 0, chi: 0 };
      if (c.ironTea && !u.ko) { u.st.ward = 3; delete c.ironTea }
      if (st.startHaste) u.st.haste = 4; if (st.startWard) u.st.ward = 4;
      if (id === 'brann') u.chi = (hasPath(c, 'perfectform') ? 3 : 0) + (st.chiStart || 0);
      u.gUses = {}; for (const g in DB.GADGETS) u.gUses[g] = DB.GADGETS[g].uses + (hasPath(c, 'alchemist') && DB.GADGETS[g].uses < 99 ? 1 : 0);
      B.party.push(u); B.units.push(u);
    }
    const count = {};
    ids.forEach(id => count[id] = (count[id] || 0) + 1); const seen = {};
    ids.forEach((id, i) => {
      const E = opts.enemyProfile?.[id] || DB.ENEMIES[id]; seen[id] = (seen[id] || 0) + 1;
      const T = DB.TUNE, ehp = Math.round(E.hp * (E.boss ? T.bossHp : T.hp));
      const u = { side: 'e', eid: id, E, name: E.name + (count[id] > 1 ? ' ' + 'ABCD'[seen[id] - 1] : ''), hp: ehp, mhp: ehp, dmgMul: E.boss ? T.bossDmg : T.dmg, mp: 999, mmp: 999, str: E.str, mag: E.mag, def: E.def, mdef: E.mdef, spd: E.spd, atk: E.str * 3, st: {}, aura: null, charge: null, ko: false, slot: i, n: ids.length, alpha: 1 };
      B.foes.push(u); B.units.push(u);
      S.bestiary[id] = S.bestiary[id] || { seen: 1, weak: [] };
    });
    for (const u of B.units) u.next = rand(.15, 1) * this.wait(u);
    if (opts.preempt) for (const u of B.party) u.next *= .3;
    if (!B.fast) {
      const snap = Game.auto ? null : Main.snap();
      Game.mode = 'battle'; const mb = document.getElementById('menuBtn'); if (mb) mb.remove(); const dl = document.getElementById('dlg'); B.backdrop = opts.backdrop || DB.BACKDROP[Field.zoneAt ? Field.zoneAt() : 'plains'] || 'plains';
      if (opts.backdropKind) B.backdrop = opts.backdropKind;
      AUD.play(opts.music || (opts.boss ? 'boss' : ['ruins', 'lake', 'spire'].includes(B.backdrop) ? 'battle2' : 'battle')); AUD.ambient(null);
      this.layout(); if (snap) await Main.shatter(snap); this.buildUI(); this.layout();
      if (opts.boss && !Game.auto) { const boss = B.foes.find(f => f.E.boss) || B.foes[0], card = UI.el('div', null, '<div class="bk">— boss —</div><div class="bn">' + esc(boss.name) + '</div>'); card.id = 'bosscard'; B.shakeT = .5; AUD.sfx('big'); buzz([80, 60, 160]); await sleep(1500); card.remove() }
      else await this.say(ids.length > 1 ? 'Foes appear!' : B.foes[0].name + ' appears!', 700);
    }
    return this.loop();
  },
  wait(u, rank) { let m = 1; if (u.st.haste) m *= .6; if (u.st.slow) m *= 1.6; if (u.aura && u.aura.k === 'chilled') m *= 1.3; return 1000 / (u.spd + 12) * (rank || 1) * m },
  alive(side) { return this.B.units.filter(u => !u.ko && (!side || u.side === side)) },
  sleep(ms) { return this.B.fast ? null : sleep(Game.auto ? 1 : ms) },

  advance(u, rank) {
    const wait = this.wait(u, rank);
    // One-action shifts are repaid at the following recovery. Never
    // schedule into the past, even after a swap across a long gap.
    const interval = Math.max(.000001, wait + (u.correction || 0));
    const borrowed = interval * (u.borrow || 0);
    u.next += interval - borrowed;
    const following = borrowed + (u.futureCorrections?.[0] || 0);
    if (following) u.correction = following;
    else delete u.correction;
    if (u.futureCorrections?.length > 1) u.futureCorrections = u.futureCorrections.slice(1);
    else delete u.futureCorrections;
    delete u.borrow;
  },

  /* ---------------- main loop ---------------- */
  async loop() {
    const B = this.B;
    let previous = -Infinity;
    while (!B.result) {
      const order = this.alive().sort((a, b) => a.next - b.next), u = order[0];
      this.spaceTurns?.(order, previous);
      previous = u.next;
      B.actor = u; B.turns++; this.renderTL(); this.renderParty();
      const skip = await this.turnStart(u);
      if (this.checkEnd()) break;
      let rank = 1;
      if (!skip && !u.ko) rank = (u.side === 'p' ? await this.partyTurn(u) : await this.foeTurn(u)) || 1;
      if (B.result) break;
      if (this.checkEnd()) break;
      if (!u.ko) this.advance(u, rank);
      if (B.turns > 600) { B.result = 'lose'; break }
    }
    return this.finish();
  },
  checkEnd() { const B = this.B; if (B.result) return true; if (!this.alive('e').length) B.result = 'win'; else if (!this.alive('p').length) B.result = 'lose'; return !!B.result },

  async turnStart(u) {
    const B = this.B;
    delete u.st.riposte; delete u.st.cover; delete u.st.stunned;
    if (u.E && u.E.aegis) { B.aegisN++; if (B.aegisN % 3 === 1) { const prev = B.aegisEl; do { B.aegisEl = pick(['fire', 'ice', 'bolt', 'water', 'earth', 'wind']) } while (B.aegisEl === prev); await this.say('Shard Aegis shifts! Only ' + DB.EL[B.aegisEl].name + ' can pierce it.', 900) } }
    if (u.st.poison) { const d = Math.max(1, Math.round(u.mhp * (u.E && u.E.boss ? .02 : .07))); this.dmg(u, d, '#c87aff'); if (u.ko) return true }
    if (u.aura && u.aura.k === 'burning') { const d = Math.max(1, Math.round(u.mhp * (u.E && u.E.boss ? .015 : .06))); this.dmg(u, d, '#ff7a3a'); if (u.ko) return true }
    if (u.st.regen && !u.ko) this.heal(u, Math.round(u.mhp * .08));
    for (const k in u.st) if (typeof u.st[k] === 'number' && !['sleep', 'frozen'].includes(k)) { u.st[k]--; if (u.st[k] <= 0) delete u.st[k] }
    if (u.aura && --u.aura.t <= 0) u.aura = null;
    if (u.exposed && --u.exposed.t <= 0) u.exposed = null;
    if (u.st.frozen) { delete u.st.frozen; await this.say(u.name + ' is frozen solid!', 600); return true }
    if (u.st.sleep) { u.st.sleep--; if (u.st.sleep <= 0) delete u.st.sleep; await this.say(u.name + ' is asleep.', 500); return true }
    return false;
  },

  /* ---------------- damage core ---------------- */
  dmg(t, d, col) { if (d > 0) this.setPose(t, 'hurt', 450); t.hp = Math.max(0, t.hp - d); this.num(t, d, col || '#fff'); if (t.st.sleep && d > 0) delete t.st.sleep; if (t.hp <= 0) this.ko(t) },
  heal(t, d) { if (t.ko) return; t.hp = Math.min(t.mhp, t.hp + d); this.num(t, d, '#7dffa8') },
  ko(t) { delete t.futureCorrections; delete t.correction; delete t.borrow; t.ko = true; t.hp = 0; t.charge = null; t.aura = null; t.st = {}; if (!this.B.fast) AUD.sfx('ko') },
  partyHas(path) { return this.B.party.find(p => !p.ko && hasPath(p.c, path)) },

  /* o: {phys:mult} or {mag:pow}; el, pierce, crit, noReact, counter, fixedMag, label */
  async strike(src, tgt, o) {
    const B = this.B; if (!tgt || tgt.ko) return { dmg: 0 };
    // Aegis cover: Kael takes physical hits meant for allies
    let coverMult = 1;
    if (o.phys && tgt.side === 'p' && !o.counter) { const k = B.party.find(p => p.st.cover && !p.ko && p !== tgt); if (k) { tgt = k; coverMult = .5; this.pop(k, 'Cover', '#ffd86b') } }
    // Runeward: Kael absorbs the first enemy spell
    if (o.mag != null && src.side === 'e' && !B.runeward) { const k = this.partyHas('runeward'); if (k) { B.runeward = true; k.mp = Math.min(k.mmp, k.mp + 12); await this.say('Runeward absorbs the spell!', 700); return { dmg: 0 } } }
    if (o.phys && src.st.blind && Math.random() < .5) { this.pop(tgt, 'Miss', '#ccc'); if (!B.fast) AUD.sfx('miss'); return { dmg: 0 } }
    let el = o.el || null, base;
    if (o.phys) { const def = o.pierce ? 0 : tgt.def * (tgt.st.rend ? .5 : 1); base = src.atk * o.phys * 100 / (100 + (tgt.side === 'p' ? 2 : 2.5) * def) }
    else { const mag = o.fixedMag != null ? o.fixedMag : src.mag; base = o.mag * (mag + 10) / 10 * 100 / (100 + (tgt.side === 'p' ? 2 : 2.5) * (o.pierce ? 0 : tgt.mdef)) }
    let m = rand(.92, 1.08) * coverMult * (src.dmgMul || 1);
    if (src.st && src.st.valor) m *= 1.3;
    if (src.c && hasPath(src.c, 'laststand') && src.hp < src.mhp * .3) m *= 2;
    if (o.phys && src.c && hasPath(src.c, 'reaver')) m *= 1.15;
    if (o.phys && src.c && hasPath(src.c, 'ironfist') && o.basic) m *= 1.2;
    if (o.crit) m *= o.crit;
    if (tgt.st.ward && !(o.pierce)) m *= .6;
    if (o.phys && tgt.E && tgt.E.physRes) m *= tgt.E.physRes;
    let label = null, lcol = '#fff', react = null;
    if (o.phys && tgt.st.frozen) { m *= 2; delete tgt.st.frozen; label = 'BREAK!'; lcol = '#8fe0ff' }
    if (o.sunder && (tgt.st.stunned || tgt.st.frozen || tgt.charge)) { m *= hasPath(src.c, 'executioner') ? 4 : 3; label = 'SUNDER!' }
    let absorbed = false;
    if (el) {
      if (tgt.side === 'e') {
        const E = tgt.E, conduit = src.c && hasPath(src.c, 'conduit');
        if (E.aegis && el !== B.aegisEl) { m *= 0; label = 'Repelled' }
        else if (E.immune.includes(el)) { m = 0; label = 'Immune' }
        else if (E.absorb.includes(el)) absorbed = true;
        else if (tgt.exposed && tgt.exposed.el === el) { m *= 2.5; label = 'EXPOSED!'; lcol = '#ffd86b' }
        else if (E.weak.includes(el)) { m *= 2; label = 'Weak!'; this.learnWeak(tgt.eid, el) }
        else if (E.resist.includes(el) && !conduit) m *= .5;
      } else { if (tgt.tr.absorb === el) absorbed = true; else if (tgt.tr.weak === el) m *= 1.5 }
      // reactions (on foes)
      if (tgt.side === 'e' && !o.noReact && !absorbed && m > 0) {
        if (el === 'wind' && tgt.aura) {
          const a = tgt.aura.k; for (const f of this.alive('e')) if (!f.aura) f.aura = { k: a, t: 3 }; react = { name: 'SPREAD', col: DB.AURA[a].col }; B.reactions++;
        } else if (tgt.aura && DB.REACT[el + '>' + tgt.aura.k]) {
          const R = DB.REACT[el + '>' + tgt.aura.k], boost = 1 + ((src.tr && src.tr.reactPct) || 0) + (src.c && hasPath(src.c, 'emberheart') ? .3 : 0);
          m *= R.mult * boost; tgt.aura = null; react = { name: R.name, col: DB.EL[el].col }; B.reactions++;
          const victims = src.c && hasPath(src.c, 'chainreact') ? this.alive('e') : [tgt];
          for (const v of victims) {
            if (R.stun) { v.next += this.wait(v) * .9; v.st.stunned = 1; if (v.charge) { v.charge = null; this.pop(v, 'Interrupted!', '#ffd86b') } }
            if (R.freeze) { v.st.frozen = 1; v.st.stunned = 1; if (v.charge) { v.charge = null; this.pop(v, 'Interrupted!', '#ffd86b') } }
            if (R.interrupt && v.charge) { v.charge = null; this.pop(v, 'Interrupted!', '#ffd86b') }
            if (R.rend) v.st.rend = 3;
          }
          if (R.blindAll) for (const f of this.alive('e')) f.st.blind = 3;
        } else if (DB.EL[el].aura) tgt.aura = { k: DB.EL[el].aura, t: 3 + (src.c && hasPath(src.c, 'emberheart') ? 2 : 0) };
      }
    }
    if (tgt.E && tgt.E.shielded && tgt.E.shielded.some(id => B.foes.some(f => f.eid === id && !f.ko))) { m *= .25; label = 'Shielded' }
    let d = Math.round(base * m);
    if (m > 0) d = Math.max(1, d);
    if (absorbed) { this.heal(tgt, d); this.pop(tgt, 'Absorb', '#7dffa8'); await this.sleep(250); return { dmg: 0 } }
    // lethal saves for the party
    if (tgt.side === 'p' && d >= tgt.hp) {
      const oath = !B.oath && this.partyHas('oathkeeper');
      if (oath && oath !== tgt && oath.hp > d * .5) { B.oath = true; this.pop(oath, 'Oathkeeper', '#ffd86b'); this.dmg(oath, Math.round(d * .5)); await this.sleep(400); return { dmg: 0 } }
      if (hasPath(tgt.c, 'unbroken') && !B.unbroken[tgt.id] && tgt.hp > 1) { B.unbroken[tgt.id] = true; d = tgt.hp - 1; label = 'Unbroken' }
    }
    if (react && !B.fast) { this.bigText(react.name + '!', react.col); AUD.sfx('react'); B.shakeT = Math.max(B.shakeT || 0, .25) }
    if (label) this.pop(tgt, label, lcol);
    this.dmg(tgt, d, o.crit > 1.3 ? '#ffd86b' : '#fff'); if (o.crit > 1.3 && !B.fast) { B.shakeT = Math.max(B.shakeT || 0, .18); buzz(35); this.pop(tgt, 'Critical!', '#ffd86b') }
    this.hitFx(tgt, el, o.phys);
    if (o.drain && src.hp) this.heal(src, Math.round(d * o.drain));
    if (o.phys && src.tr && src.tr.drain) this.heal(src, Math.round(d * src.tr.drain));
    if (o.phys && src.c && hasPath(src.c, 'bloodedge')) this.heal(src, Math.round(d * .15));
    if (tgt.id === 'brann' && hasPath(tgt.c, 'flowing') && !tgt.ko) tgt.chi = Math.min(5, tgt.chi + 1);
    await this.sleep(react ? 520 : 300);
    // counters
    if (o.phys && !o.counter && !tgt.ko && !src.ko) {
      if (tgt.side === 'e' && tgt.E.counter && src.side === 'p') { await this.say(tgt.name + ' counters!', 400); await this.strike(tgt, src, { phys: 1, counter: true }) }
      else if (tgt.side === 'p' && src.side === 'e' && (tgt.st.riposte || (coverMult < 1 && hasPath(tgt.c, 'bulwark')))) { await this.say(tgt.name + ' ripostes!', 400); await this.strike(tgt, src, { phys: 1.2, counter: true, el: tgt.tr.imbue }) }
    }
    return { dmg: d, react };
  },
  learnWeak(eid, el) { const b = Game.s.bestiary[eid]; if (b && !b.weak.includes(el)) b.weak.push(el) },

  /* ---------------- party turn ---------------- */
  async partyTurn(u) {
    const B = this.B; this.renderParty();
    if (B.auto || B.fast) return this.autoAct(u);
    for (;;) {
      const cmd = await this.menu(u);
      if (cmd === 'auto') { B.auto = true; this.renderAuto(); return this.autoAct(u) }
      const r = await this.doCmd(u, cmd);
      if (r !== null && r !== undefined) { this.clearCmd(); return r }
    }
  },
  async doCmd(u, cmd) {
    const B = this.B, c = u.c;
    if (cmd === 'attack') { const t = await this.target('enemy'); if (!t) return null; return this.attack(u, t) }
    if (cmd === 'flee') { if (B.opts.noflee || B.opts.boss) { await this.say('No escape!', 600); return 1 } if (Math.random() < .55 + (avgSpd(B.party) - avgSpd(B.foes)) * .03) { await this.say('Escaped!', 600); B.result = 'flee'; return 1 } await this.say('Couldn\'t escape!', 600); return 1 }
    if (cmd === 'magic') {
      const list = spellList(c).map(k => ({ label: DB.SPELLS[k].name, right: spellCost(c, k) + ' MP', disabled: spellCost(c, k) > u.mp, value: k, info: spellInfo(k) }));
      if (c.shard && !B.used.summon[u.id]) { const sm = DB.SHARDS[c.shard].summon; list.push({ label: '★ ' + sm.name, right: sm.mp + ' MP', disabled: sm.mp > u.mp, value: 'summon', info: 'Summon ' + DB.SHARDS[c.shard].name + '. Once per battle.' }) }
      const sp = await this.sub('Magic', list); if (!sp) return null;
      if (sp === 'summon') return this.summon(u);
      const S = DB.SPELLS[sp]; const t = await this.target(S.tgt === 'ally' && S.kind === 'revive' ? 'allyAny' : S.tgt); if (!t) return null;
      return this.cast(u, sp, Array.isArray(t) ? t : [t]);
    }
    if (cmd === 'item') {
      const list = Object.entries(Game.s.inv).filter(([k]) => DB.ITEMS[k].kind === 'use' && !DB.ITEMS[k].tent).map(([k, n]) => ({ label: DB.ITEMS[k].name, right: '×' + n, value: k, info: DB.ITEMS[k].desc }));
      if (!list.length) { await this.say('You have no usable items.', 700); return null }
      if (!list.length) { await this.say('No items.', 500); return null }
      const it = await this.sub('Items', list); if (!it) return null;
      const I = DB.ITEMS[it]; const t = I.flee ? null : await this.target(I.el ? 'enemy' : I.revive ? 'allyAny' : 'ally'); if (!t && !I.flee) return null;
      const r = await this.useItem(u, it, t); return r;
    }
    if (cmd === 'tech') {
      const list = Object.entries(DB.TECHS).filter(([k, T]) => c.lv >= T.lv || (k === 'aegis' && hasPath(c, 'bulwark'))).map(([k, T]) => ({ label: T.name, right: T.mp ? T.mp + ' MP' : '', disabled: (T.mp || 0) > u.mp, value: k, info: T.desc }));
      const k = await this.sub('Tech', list); if (!k) return null; const T = DB.TECHS[k];
      if (T.stance || T.cover) return this.tech(u, k, null);
      const t = (T.mult && k === 'skybreaker' && hasPath(c, 'skyrend')) ? this.alive('e') : await this.target('enemy'); if (!t) return null;
      return this.tech(u, k, t);
    }
    if (cmd === 'form') {
      const list = Object.entries(DB.FORMS).filter(([k, F]) => c.lv >= F.lv).map(([k, F]) => ({ label: F.name, right: formCost(c, k) + ' Chi', disabled: formCost(c, k) > u.chi, value: k, info: F.desc }));
      const k = await this.sub('Forms · Chi ' + u.chi + '/5', list); if (!k) return null; const F = DB.FORMS[k];
      const t = F.all || F.heal ? null : await this.target('enemy'); if (!t && !F.all && !F.heal) return null;
      return this.form(u, k, t);
    }
    if (cmd === 'sing') {
      const list = Object.entries(DB.SONGS).filter(([k, s]) => (s.path ? hasPath(c, s.path) : c.lv >= s.lv)).map(([k, s]) => ({ label: s.name, right: s.mp + ' MP', disabled: s.mp > u.mp, value: k, info: s.desc }));
      const k = await this.sub('Sing', list); if (!k) return null;
      const t = DB.SONGS[k].ear ? await this.target('enemy') : null; if (DB.SONGS[k].ear && !t) return null;
      return this.sing(u, k, t);
    }
    if (cmd === 'gadget') {
      const list = Object.entries(DB.GADGETS).filter(([k, g]) => g.path ? hasPath(c, g.path) : c.lv >= g.lv).map(([k, g]) => ({ label: g.name, right: g.uses >= 99 ? '' : u.gUses[k] + ' left', disabled: u.gUses[k] <= 0, value: k, info: g.desc }));
      const k = await this.sub('Gadgets', list); if (!k) return null; const g = DB.GADGETS[k];
      const t = g.all || g.party ? null : await this.target('enemy'); if (!t && !g.all && !g.party) return null;
      return this.gadget(u, k, t);
    }
    if (cmd === 'steal') { const t = await this.target('enemy'); if (!t) return null; return this.steal(u, t) }
    return null;
  },

  /* ---------------- actions ---------------- */
  async attack(u, t) {
    await this.lunge(u);
    const g = u.side === 'p' ? await this.timed(u, t) : .6;
    const crit = g >= 1 ? 1.5 : g >= .65 ? 1.1 : .9;
    if (g >= 1) this.pop(t, 'Critical!', '#ffd86b');
    const hits = u.tr && u.tr.twin ? 2 : 1;
    for (let i = 0; i < hits; i++) {
      if (t.ko) t = pick(this.alive('e')); if (!t) break;
      await this.strike(u, t, { phys: hits > 1 ? .65 : 1, el: u.tr && u.tr.imbue, crit, basic: true });
      if (u.tr && u.tr.mpHit) u.mp = Math.min(u.mmp, u.mp + u.tr.mpHit);
      if (u.tr && u.tr.poison && !t.ko && Math.random() < u.tr.poison) { t.st.poison = 4; this.pop(t, 'Poison', '#c87aff') }
    }
    if (u.id === 'brann') u.chi = Math.min(5, u.chi + 1);
    if (u.tr && (u.tr.mug || hasPath(u.c, 'cutpurse')) && t && !t.ko) await this.trySteal(u, t, true);
    return u.tr && u.tr.heavy ? 1.3 : 1;
  },
  async timed(u, t) { if (this.B.fast || this.B.auto) return .6; const p = this.pos(t); const r = this.canvasRect(); return MINI.timedHit(r.left + p.x, r.top + p.y - p.h * .4, u.tr.rhythm) },

  async cast(u, sp, targets, free) {
    const B = this.B, S = DB.SPELLS[sp];
    if (!free) { const cost = u.side === 'p' ? spellCost(u.c, sp) : 0; if (u.mp < cost) { await this.say('Not enough MP.', 500); return 1 } u.mp -= cost }
    await this.say(S.name, 450); this.castFx(u, S.el);
    if (!B.fast) AUD.sfx(S.el ? (S.el === 'dark' ? 'shadow' : S.el) : (S.kind === 'heal' || S.kind === 'revive' || S.kind === 'buff' ? 'heal' : 'holy'));
    await this.sleep(250);
    for (const t of targets) {
      if (S.kind === 'dmg') await this.strike(u, t, { mag: S.pow, el: S.el });
      else if (S.kind === 'drain') { const r = await this.strike(u, t, { mag: S.pow, el: S.el }); if (r.dmg) this.heal(u, r.dmg) }
      else if (S.kind === 'heal') { if (t.ko) continue; let h = S.pow * (u.mag + 10) / 6 * rand(.95, 1.05); if (u.c && hasPath(u.c, 'wellspring')) h *= 1.4; this.heal(t, Math.round(h)); if (u.c && hasPath(u.c, 'sanctuary')) t.st.regen = 3; this.hitFx(t, 'heal') }
      else if (S.kind === 'revive') { if (!t.ko) { this.pop(t, 'No effect', '#ccc'); continue } t.ko = false; t.hp = Math.round(t.mhp * S.pow); this.num(t, t.hp, '#7dffa8'); this.hitFx(t, 'heal') }
      else if (S.kind === 'cleanse') { for (const k of ['poison', 'sleep', 'blind', 'slow']) delete t.st[k]; this.pop(t, 'Cleansed', '#7dffa8') }
      else if (S.kind === 'buff') { t.st[S.st] = 4; this.pop(t, DB.SPELLS[sp].name, '#8fd3ff') }
      else if (S.kind === 'status') { const boss = t.E && t.E.boss; let ch = S.hit * (boss ? (S.st === 'sleep' ? 0 : .5) : 1); if (Math.random() < ch) { t.st[S.st] = S.st === 'sleep' ? 3 : 4; this.pop(t, S.name, '#c87aff') } else this.pop(t, 'Miss', '#ccc') }
      await this.sleep(120);
    }
    if (!free && u.tr && u.tr.echo && Math.random() < u.tr.echo && S.kind === 'dmg') { await this.say('Echo!', 350); const tt = targets.filter(t => !t.ko); if (tt.length) await this.cast(u, sp, tt.length ? tt : this.alive('e').slice(0, 1), true) }
    return 1;
  },
  async summon(u) {
    const B = this.B, sh = DB.SHARDS[u.c.shard], sm = sh.summon; u.mp -= sm.mp; B.used.summon[u.id] = true;
    await this.say(sh.name + ': ' + sm.name + '!', 700);
    if (!B.fast && !Game.auto) await this.summonScene(u.c.shard);
    this.bigText(sh.name.toUpperCase(), sh.col); if (!B.fast) { AUD.sfx('big'); B.shakeT = .45; buzz(120) } await this.sleep(400);
    const fixedMag = u.mag * 1.2 + 10;
    if (sm.pow) for (const t of this.alive('e')) await this.strike(u, t, { mag: sm.pow, el: sm.el, fixedMag });
    if (sm.revive) for (const p of B.party) if (p.ko) { p.ko = false; p.hp = Math.round(p.mhp * sm.revive); this.num(p, p.hp, '#7dffa8') }
    if (sm.wardAll) for (const p of this.alive('p')) p.st.ward = 4;
    if (sm.heal) for (const p of this.alive('p')) this.heal(p, Math.round(sm.heal * (u.mag + 10) / 6));
    if (sm.soakAll) for (const t of this.alive('e')) await this.strike(u, t, { mag: 4, el: 'water', fixedMag: 0 });
    if (sm.sleepAll) for (const t of this.alive('e')) { t.st.blind = 4; if (!t.E.boss && Math.random() < .85) { t.st.sleep = 3; this.pop(t, 'Sleep', '#c87aff') } }
    return 1;
  },
  async useItem(u, it, t) {
    const I = DB.ITEMS[it]; if (!useUp(it)) return 1; await this.say(I.name, 400);
    const boost = hasPath(u.c, 'alchemist') ? 1.5 : 1;
    if (I.flee) { if (this.B.opts.noflee || this.B.opts.boss) { await this.say('Can\'t escape this one!', 600); return 1 } this.B.result = 'flee'; return 1 }
    if (I.el) { await this.strike(u, t, { mag: I.pow, el: I.el, fixedMag: 10 + avgLv() * 2.2 }); return .8 }
    if (I.revive) { if (!t.ko) { addItem(it); this.pop(t, 'No effect', '#ccc'); return 1 } t.ko = false; t.hp = Math.round(t.mhp * I.revive * boost); this.num(t, t.hp, '#7dffa8'); return .8 }
    if (t.ko) { addItem(it); this.pop(t, 'Needs a Feather', '#ccc'); await this.say(t.name + ' is knocked out. Potions can\'t revive; use a Phoenix Feather.', 1400); return null }
    if (I.heal) this.heal(t, Math.round(Math.min(9999, I.heal * boost)));
    if (I.mp) { t.mp = Math.min(t.mmp, t.mp + I.mp); this.num(t, I.mp, '#8fd3ff') }
    if (I.cleanse) for (const k of ['poison', 'sleep', 'blind', 'slow']) delete t.st[k];
    this.hitFx(t, 'heal'); if (!this.B.fast) AUD.sfx('heal');
    return .8;
  },
  async tech(u, k, t) {
    const T = DB.TECHS[k], c = u.c;
    if (T.mp) u.mp -= T.mp;
    await this.say(T.name, 450);
    if (T.stance) { u.st.riposte = 99; this.pop(u, 'Riposte', '#ffd86b'); return .8 }
    if (T.cover) { u.st.cover = 99; this.pop(u, 'Aegis', '#ffd86b'); return .8 }
    const targets = Array.isArray(t) ? t : [t];
    await this.lunge(u);
    const g = targets.length === 1 ? await this.timed(u, targets[0]) : .6;
    const crit = g >= 1 ? 1.5 : g >= .65 ? 1.1 : .9; if (g >= 1) this.pop(targets[0], 'Critical!', '#ffd86b');
    for (const tt of targets) {
      await this.strike(u, tt, { phys: T.mult, el: T.el || u.tr.imbue, crit, sunder: T.sunder });
      if (T.rend && !tt.ko) { tt.st.rend = 3; this.pop(tt, 'Rend', '#ffd86b'); if (hasPath(c, 'reaver')) tt.st.poison = 3 }
    }
    return 1;
  },
  async form(u, k, t) {
    const F = DB.FORMS[k], c = u.c; u.chi -= formCost(c, k);
    await this.say(F.name, 400);
    const g = this.B.fast || this.B.auto ? .65 : await MINI.gesture(F.gesture, F.name);
    if (!this.B.fast) this.pop(u, MINI.grade(g), '#ffd86b');
    const q = .55 + .65 * g;
    if (k === 'mantra') { for (const p of this.alive('p')) { this.heal(p, Math.round(p.mhp * F.heal * q)); if (hasPath(c, 'mountain')) p.st.ward = 3 } for (const s of ['poison', 'sleep', 'blind', 'slow']) delete u.st[s]; if (!this.B.fast) AUD.sfx('heal'); return 1 }
    await this.lunge(u);
    if (k === 'whirl') { for (const f of this.alive('e')) await this.strike(u, f, { phys: F.mult * q }); return 1 }
    if (k === 'palm') {
      const el = hasPath(c, 'glacialpalm') ? 'ice' : hasPath(c, 'stormpalm') ? 'bolt' : null;
      await this.strike(u, t, { phys: F.mult * q, el });
      if (!t.ko) { t.next += this.wait(t) * F.knock * (hasPath(c, 'ironfist') ? 2 : 1) * (.5 + g); t.st.stunned = 1; if (t.charge && g >= .4) { t.charge = null; this.pop(t, 'Interrupted!', '#ffd86b') } else this.pop(t, 'Knockback', '#ffd86b') }
      return 1;
    }
    if (k === 'fang') { await this.strike(u, t, { phys: F.mult * q, pierce: true }); return 1 }
    if (k === 'fists') { const n = Math.max(2, Math.round((hasPath(c, 'tempest') ? 8 : F.hits) * (.5 + .5 * g))); for (let i = 0; i < n; i++) { const f = t && !t.ko ? t : pick(this.alive('e')); if (!f) break; await this.strike(u, f, { phys: F.mult }); if (!f.ko) f.next += this.wait(f) * .08 } return 1.1 }
    return 1;
  },
  async sing(u, k, t) {
    const S = DB.SONGS[k], c = u.c; u.mp -= S.mp;
    if (S.ear) {
      await this.say('Resonate...', 300);
      const ok = this.B.fast || this.B.auto ? Math.random() < .75 : await MINI.interval(c.lv >= 8);
      if (!ok) { await this.say('The tones slip away.', 600); return .8 }
      const E = t.E, cands = E.weak.length ? E.weak.filter(e => ELS.includes(e) || e === 'holy') : ELS.filter(e => !E.absorb.includes(e) && !E.immune.includes(e));
      const el = pick(cands.length ? cands : ELS); t.exposed = { el, t: 3 }; this.learnWeak(t.eid, el);
      this.bigText('EXPOSED: ' + DB.EL[el].name.toUpperCase(), DB.EL[el].col); if (!this.B.fast) AUD.sfx('react'); await this.sleep(500);
      if (hasPath(c, 'harmonist')) await this.strike(u, t, { mag: 30, el });
      return .9;
    }
    await this.say(S.name, 300);
    const widen = (u.tr.rhythm || 1) * (hasPath(c, 'virtuoso') ? 1.5 : 1);
    let g = this.B.fast || this.B.auto ? .7 : await MINI.rhythm(S.name, S.beats, widen);
    g = clamp(g * (u.tr.songs || 1), 0, 1.3);
    if (!this.B.fast) { this.pop(u, MINI.grade(g), '#ffd86b'); AUD.sfx('heal') }
    const reps = g >= .95 && hasPath(c, 'virtuoso') ? 2 : 1;
    for (let r = 0; r < reps; r++) {
      if (k === 'mending' || k === 'valor') for (const p of this.alive('p')) { p.st[S.st] = Math.max(p.st[S.st] || 0, 2 + Math.round(4 * g)); this.pop(p, k === 'valor' ? 'Valor' : 'Regen', '#8fd3ff') }
      if (S.foes) for (const f of this.alive('e')) { const ch = (S.st === 'sleep' ? .25 + .6 * g : .35 + .65 * g) * (f.E.boss ? (S.st === 'sleep' ? 0 : .5) : 1); if (Math.random() < ch) { f.st[S.st] = S.st === 'sleep' ? 3 : 4; this.pop(f, S.st === 'sleep' ? 'Sleep' : 'Slow', '#c87aff') } else this.pop(f, 'Resisted', '#ccc') }
      if (k === 'requiem') for (const p of this.B.party) { if (p.ko) { p.ko = false; p.hp = 1 } this.heal(p, Math.round(p.mhp * (.3 + .5 * g))) }
      if (reps > 1 && r === 0) await this.say('Echo!', 350);
    }
    return 1;
  },
  async gadget(u, k, t) {
    const G = DB.GADGETS[k], c = u.c; if (G.uses < 99) u.gUses[k]--;
    await this.say(G.name, 400);
    const fast = hasPath(c, 'overclock') ? .6 : .9;
    if (k === 'scan') { const b = Game.s.bestiary[t.eid]; b.scanned = 1; for (const w of t.E.weak) this.learnWeak(t.eid, w); await this.say(t.name + ': ' + t.hp + '/' + t.mhp + ' HP · Weak: ' + (t.E.weak.map(w => DB.EL[w].name).join(', ') || 'none') + (t.E.absorb.length ? ' · Absorbs: ' + t.E.absorb.map(w => DB.EL[w].name).join(', ') : ''), 1600); return fast }
    if (G.aura) { const el = G.aura === 'soaked' ? 'water' : 'ice'; for (const f of this.alive('e')) await this.strike(u, f, { mag: 5, el, fixedMag: 0 }); return fast }
    if (G.el) { await this.strike(u, t, { mag: G.pow, el: G.el, fixedMag: 10 + c.lv * 2.2 }); return fast }
    if (k === 'flash') { for (const f of this.alive('e')) { f.st.blind = 3; if (hasPath(c, 'saboteur')) f.st.rend = 3; this.pop(f, 'Blind', '#c8c8c8') } if (!this.B.fast) AUD.sfx('holy'); return fast }
    if (k === 'bio') { for (const f of this.alive('e')) { f.st.poison = 4; if (hasPath(c, 'saboteur')) f.st.slow = 3; this.pop(f, 'Poison', '#c87aff') } return fast }
    if (k === 'chrono') { for (const p of this.alive('p')) { p.st.haste = 4; this.pop(p, 'Haste', '#8fd3ff') } return fast }
    if (k === 'drill') { const g = this.B.fast || this.B.auto ? .65 : await MINI.tilt('Gyro Drill'); if (!this.B.fast) this.pop(u, MINI.grade(g), '#ffd86b'); await this.lunge(u); await this.strike(u, t, { phys: G.mult * (.5 + .7 * g), pierce: true }); return fast }
    return 1;
  },
  async steal(u, t) { await this.lunge(u); await this.trySteal(u, t, false); return .9 },
  async trySteal(u, t, quiet) {
    const E = t.E; if (!E.steal || t.stolen) { if (!quiet) await this.say('Nothing to steal.', 500); return }
    let ch = .45 + (u.spd - t.spd) * .025 + (u.tr.stealPct || 0) - (E.boss ? .2 : 0);
    if (hasPath(u.c, 'cutpurse') && (t.st.blind || t.st.sleep)) ch = 1;
    if (Math.random() < ch) { t.stolen = true; addItem(E.steal); if (!this.B.fast) AUD.sfx('steal'); await this.say('Stole ' + DB.ITEMS[E.steal].name + '!', 700); if (hasPath(u.c, 'grandheist')) for (const p of this.alive('p')) p.st.haste = 3 }
    else if (!quiet) await this.say('Couldn\'t steal.', 500);
  },

  /* ---------------- enemies ---------------- */
  async foeTurn(u) {
    const B = this.B, E = u.E;
    if (!B.fast && !Game.auto) { u.blink = .32; await sleep(240) }
    if (u.charge) {
      u.charge.t--;
      if (u.charge.t > 0) { await this.say(u.name + ' ' + DB.ESKILL[u.charge.sk].tell, 700); return 1 }
      const sk = u.charge.sk; u.charge = null; return this.foeSkill(u, sk);
    }
    const tot = E.skills.reduce((a, s) => a + s[1], 0); let r = Math.random() * tot, sk = E.skills[0][0];
    for (const s of E.skills) { r -= s[1]; if (r <= 0) { sk = s[0]; break } }
    const K = DB.ESKILL[sk];
    if (K && K.charge) { u.charge = { sk, t: K.charge }; await this.say(u.name + ' ' + K.tell, 800); return 1 }
    return this.foeSkill(u, sk);
  },
  async foeSkill(u, sk) {
    const B = this.B, P = this.alive('p'); if (!P.length) return 1;
    const tg = () => { const p = this.alive('p'); return p[Math.random() * p.length | 0] };
    if (sk.startsWith('spell:')) { const sp = sk.slice(6), S = DB.SPELLS[sp]; return this.cast(u, sp, S.tgt === 'enemies' ? this.alive('p') : [tg()], true) }
    const K = DB.ESKILL[sk];
    await this.say(K.name, 450);
    if (K.self) { u.st[K.self] = 4; this.pop(u, K.self === 'haste' ? 'Haste' : 'Ward', '#ff8a8a'); return 1 }
    if (K.mpDrain) { const t = tg(); const d = Math.min(t.mp, K.mpDrain); t.mp -= d; this.num(t, d, '#8fd3ff'); this.heal(u, d * 10); return 1 }
    if (K.st && !K.mag) { const t = tg(); if (Math.random() < K.stc) { t.st[K.st] = 3; this.pop(t, 'Sleep', '#c87aff') } else this.pop(t, 'Resisted', '#ccc'); return 1 }
    const targets = K.all ? this.alive('p') : [tg()];
    if (K.phys) { await this.lunge(u); for (const t of targets) { await this.strike(u, t, { phys: K.phys }); if (K.st && !t.ko && Math.random() < K.stc) { t.st[K.st] = 4; this.pop(t, 'Poison', '#c87aff') } } }
    else if (K.mag != null) { this.castFx(u, K.el); if (!B.fast) AUD.sfx(K.el || 'big'); await this.sleep(250); for (const t of targets) await this.strike(u, t, { mag: K.mag, el: K.el }) }
    return 1;
  },

  /* ---------------- auto battle AI ---------------- */
  async autoAct(u) {
    const B = this.B, c = u.c, foes = this.alive('e'), allies = this.alive('p'), down = B.party.filter(p => p.ko);
    const low = allies.filter(p => p.hp < p.mhp * .4).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0];
    const has = sp => knows(c, sp) && u.mp >= spellCost(c, sp);
    if (down.length && has('revive')) return this.cast(u, 'revive', [down[0]]);
    if (down.length && Game.s.inv.feather && u.id !== 'sera') return this.useItem(u, 'feather', down[0]);
    if (low && has('renew') && allies.filter(p => p.hp < p.mhp * .5).length >= 2) return this.cast(u, 'renew', allies);
    if (low && has('mend')) return this.cast(u, 'mend', [low]);
    if (low && u.id === 'brann' && u.chi >= 2 && c.lv >= 5) return this.form(u, 'mantra', null);
    if (low && low.hp < low.mhp * .25 && Game.s.inv.hipotion) return this.useItem(u, 'hipotion', low);
    if (low && low.hp < low.mhp * .25 && Game.s.inv.potion) return this.useItem(u, 'potion', low);
    const charging = foes.find(f => f.charge);
    let t = charging || foes.slice().sort((a, b) => a.hp - b.hp)[0];
    if (u.id === 'brann' && charging && u.chi >= 1) return this.form(u, 'palm', charging);
    if (u.id === 'brann' && u.chi >= 5 && c.lv >= 13) return this.form(u, 'fists', t);
    if (u.id === 'brann' && u.chi >= 3 && c.lv >= 9) return this.form(u, 'fang', t);
    if (u.id === 'brann' && u.chi >= 2 && foes.length >= 3) return this.form(u, 'whirl', null);
    // reaction-seeking magic
    const dmgSpells = spellList(c).filter(k => DB.SPELLS[k].kind === 'dmg' && u.mp >= spellCost(c, k));
    let best = null, bv = 0;
    for (const sp of dmgSpells) {
      const S = DB.SPELLS[sp], tg = S.tgt === 'enemies' ? foes : [t]; let v = 0;
      for (const f of tg) { let m = S.pow; if (S.el && f.E.weak.includes(S.el)) m *= 2; if (S.el && (f.E.absorb.includes(S.el) || f.E.immune.includes(S.el))) m = -m; if (S.el && f.E.resist.includes(S.el)) m *= .5; if (f.aura && DB.REACT[S.el + '>' + f.aura.k]) m *= 2.2; if (f.E.aegis && S.el !== B.aegisEl) m = 0; v += m }
      v /= Math.sqrt(spellCost(c, sp) + 4);
      if (v > bv) { bv = v; best = sp }
    }
    const physVal = u.atk / (100 + 2.5 * t.def) * 100 * (t.E.physRes || 1), magVal = best ? bv * Math.sqrt(spellCost(c, best) + 4) * (u.mag + 10) / 10 * 100 / (100 + 2.5 * t.mdef) / (DB.SPELLS[best].tgt === 'enemies' ? 1 : 1) : 0;
    if (best && magVal > physVal * 1.1 && u.mp > u.mmp * .15) return this.cast(u, best, DB.SPELLS[best].tgt === 'enemies' ? foes : [t]);
    if (u.id === 'kael' && (t.charge || t.st.stunned || t.st.frozen) && c.lv >= 6) return this.tech(u, 'sunder', t);
    if (u.id === 'kael' && !t.st.rend && t.E.boss) return this.tech(u, 'rend', t);
    if (u.id === 'mira' && u.gUses.rain > 0 && foes.some(f => f.E.weak.includes('bolt')) && !foes.some(f => f.aura)) return this.gadget(u, 'rain', null);
    if (u.id === 'mira' && u.gUses.coil > 0 && foes.some(f => f.aura && f.aura.k === 'soaked')) return this.gadget(u, 'coil', foes.find(f => f.aura && f.aura.k === 'soaked'));
    if (u.id === 'sera' && t.E.boss && !t.exposed && u.mp >= 3 && c.lv >= 2 && Math.random() < .5) return this.sing(u, 'resonate', t);
    return this.attack(u, t);
  },

  /* ---------------- finish ---------------- */
  async finish() {
    const B = this.B, S = Game.s;
    for (const u of B.party) { u.c.hp = u.ko ? 0 : u.hp; u.c.mp = u.mp }
    if (B.result === 'lose') { if (B.fast) return 'lose'; return this.gameOver() }
    if (B.result === 'flee') { for (const u of B.party) if (u.ko) u.c.hp = 1; this.teardown(); return 'flee' }
    S.battles++;
    const xp = B.foes.reduce((a, f) => a + f.E.xp, 0), ap = B.foes.reduce((a, f) => a + f.E.ap, 0);
    let goldMul = 1 + Math.max(0, ...B.party.map(p => p.tr.goldPct || 0)) + (this.partyHas('fortune') ? 1 : 0);
    const gold = Math.round(B.foes.reduce((a, f) => a + f.E.gold, 0) * goldMul * DB.TUNE.gold);
    S.gold += gold;
    const msgs = [];
    if (xp) msgs.push('+' + xp + ' XP   +' + ap + ' AP   +' + gold + ' crowns');
    for (const f of B.foes) if (f.E.drop && Math.random() < f.E.drop[1] * (this.partyHas('fortune') ? 2 : 1)) { addItem(f.E.drop[0]); msgs.push('Found ' + DB.ITEMS[f.E.drop[0]].name + '!') }
    for (const id of Object.keys(S.roster)) {
      const c = S.roster[id], u = B.party.find(p => p.id === id);
      if (u && u.ko) c.hp = 1;
      const lv0 = c.lv; msgs.push(...gainXP(c, u && !u.ko ? xp : Math.round(xp / 2))); if (u && c.lv > lv0 && !B.fast) { this.pop(u, 'LEVEL UP!', '#ffd86b'); B.spx.push({ k: 'heal', x: this.pos(u).x, y: this.pos(u).y, h: this.pos(u).h, t: 0, d: 1.2, seed: 3 }) }
      if (u) msgs.push(...gainAP(c, ap));
    }
    if (B.fast) return 'win';
    AUD.play('victory'); B.victory = true; ['tl', 'autoBtn', 'bmsg'].forEach(id => { const e = document.getElementById(id); if (e) e.remove() });
    await this.results(msgs);
    await this.pathChoices();
    this.teardown();
    return 'win';
  },
  async pathChoices() {
    for (const c of Object.values(Game.s.roster)) {
      while (c.pendingPath && c.pendingPath.length) {
        const i = c.pendingPath.shift(); if (c.paths[i]) continue;
        const [a, b] = DB.PATHS[c.id][i];
        let v = null;
        const [pf] = Menu.frame(); pf.style.justifyContent = 'center'; while (!v) v = await UI.choose('✦ ' + cname(c.id) + ' · Path (Lv ' + DB.PATH_LV[i] + ')', [{ label: a.name, value: a.id, info: a.desc }, { label: b.name, value: b.id, info: b.desc }], { back: false, info: true, parent: pf, desc: 'Choose one. This is permanent (a costly rite at the monastery can undo it).' }); pf.remove();
        c.paths[i] = v; if (v === 'supernova') c.spells.starfall = 100; AUD.sfx('level');
      }
    }
  },
  results(msgs) {
    return new Promise(res => {
      this.clearCmd(); const fmt = m => /level|learned|Path/i.test(m) ? '<div class="vline up">' + esc(m) + '</div>' : '<div class="vline">' + esc(m) + '</div>';
      const rows = partyChars().map(c => '<div class="vrow"><img src="' + this.faceURL(c.id) + '"><span>' + esc(cname(c.id)) + ' <span class="dim small">Lv ' + c.lv + '</span></span><div class="bar"><i style="width:' + Math.min(100, c.xp / DB.xpNext(c.lv) * 100) + '%;background:var(--gold)"></i></div></div>').join('');
      const w = UI.el('div', 'win', '<h3 class="vic">Victory!</h3>' + msgs.map(fmt).join('') + '<div class="vparty">' + rows + '</div><div class="small dim" style="text-align:right;margin-top:6px">Tap to continue ▸</div>'); w.id = 'victory';
      if (msgs.some(m => m.includes('level'))) { AUD.sfx('level'); buzz([20, 40, 20]) }
      const go = () => { w.remove(); res() }; w.onclick = go; if (Game.auto) setTimeout(go, 5);
    });
  },
  async gameOver() {
    this.clearCmd(); AUD.play('prelude'); this.B.defeat = true; ['tl', 'autoBtn', 'bmsg'].forEach(id => { const e = document.getElementById(id); if (e) e.remove() });
    const v = await UI.choose('Defeat', [{ label: 'Retry this battle', value: 'retry' }, { label: 'Load last save', value: 'load', disabled: !hasSave() }, { label: 'Title screen', value: 'title' }], { back: false, style: { position: 'absolute', left: '12%', right: '12%', top: '30%' }, desc: 'The party has fallen.' });
    this.teardown();
    if (v === 'retry') { Game.s = JSON.parse(this.B.snapshot); healAll(); return this.start(this.B.retryForm || this.B.formIds, this.B.opts) }
    if (v === 'load') { loadGame(); Field.enter(Game.s.map, Game.s.x, Game.s.y, Game.s.dir, true); return 'lose' }
    location.reload(); return 'lose';
  },
  teardown() { const B = this.B; if (!B || B.fast) return; ['bpanel', 'tl', 'bmsg', 'autoBtn'].forEach(id => { const e = document.getElementById(id); if (e) e.remove() }); Game.mode = 'field' },

  /* ---------------- UI ---------------- */
  buildUI() {
    const p = UI.el('div', null, null); p.id = 'bpanel';
    const pw = UI.el('div', 'win', null, p); pw.id = 'bparty';
    const cw = UI.el('div', 'win scroll', null, p); cw.id = 'bcmd';
    const tl = UI.el('div', null, null); tl.id = 'tl';
    const a = UI.el('button', 'win', 'Auto'); a.id = 'autoBtn'; a.onclick = () => { this.B.auto = !this.B.auto; Game.autoBattle = this.B.auto; this.renderAuto(); if (this.B.auto && this.B.cmdResolve) this.B.cmdResolve('auto') };
    this.renderAuto(); this.renderParty(); this.clearCmd();
  },
  renderAuto() { const a = document.getElementById('autoBtn'); if (a) { a.classList.toggle('on', !!this.B.auto); a.textContent = this.B.auto ? 'Auto: ON' : 'Auto' } },
  renderParty() {
    const B = this.B; if (B.fast) return; const w = document.getElementById('bparty'); if (!w) return;
    w.innerHTML = B.party.map(u => {
      const pc = u.hp / u.mhp, tags = Object.keys(u.st).filter(k => !['stunned'].includes(k)).map(k => '<span class="tag">' + k + '</span>').join('');
      return '<div class="prow' + (B.actor === u ? ' act' : '') + (u.ko ? ' ko' : '') + '"><div class="n">' + esc(u.name) + (u.id === 'brann' ? ' <span class="gold small">' + '●'.repeat(u.chi) + '</span>' : '') + '</div>' +
        '<div><span class="' + (pc < .25 ? 'low' : 'hpc') + '">' + u.hp + '</span><span class="dim small">/' + u.mhp + '</span><div class="bar"><i style="width:' + (pc * 100) + '%"></i></div></div>' +
        '<div class="small"><span class="mpc">' + u.mp + '</span><span class="dim"> MP</span> ' + tags + '</div></div>';
    }).join('');
  },
  renderTL() {
    const B = this.B; if (B.fast) return; const el = document.getElementById('tl'); if (!el) return;
    const sim = this.alive().map(u => ({ u, n: u.next })), out = [];
    for (let i = 0; i < 8 && sim.length; i++) { sim.sort((a, b) => a.n - b.n); const s = sim[0]; out.push(s.u); s.n += this.wait(s.u) }
    const short = u => { const n = u.name.replace(/^(Imperial|Magitek|General|Plains|Frost|Ruin|Sunken|Iron|Mine|Cave|Hill|Snow) /, ''); const m = n.match(/^(.*?)( [A-D])?$/); return (m[1].length > 6 ? m[1].slice(0, 5) + '.' : m[1]) + (m[2] || '') };
    el.innerHTML = out.map(u => '<div class="t ' + (u.side === 'p' ? 'p' : 'e') + (u.charge ? ' c' : '') + '">' + (u.side === 'p' ? '<img src="' + this.faceURL(u.id) + '" alt="' + esc(u.name) + '">' : esc(short(u))) + (u.charge ? '<b>!' + u.charge.t + '</b>' : '') + '</div>').join('');
  },
  faceURL(id) { this._faces = this._faces || {}; return this._faces[id] || (this._faces[id] = GFX.face(DB.CHARS[id].spr).toDataURL()) },
  clearCmd() { const w = document.getElementById('bcmd'); if (w) w.innerHTML = '<div class="dim small" style="padding:6px">' + (this.B && this.B.auto ? 'Auto-battle is on.' : '&nbsp;') + '</div>' },
  menu(u) {
    return new Promise(res => {
      const B = this.B, w = document.getElementById('bcmd'); B.cmdResolve = res;
      const names = { attack: 'Attack', magic: 'Magic', item: 'Item', tech: 'Tech', form: 'Form', sing: 'Sing', gadget: 'Gadget', steal: 'Steal' };
      const hints = { attack: 'Hit one foe · tap ring to crit', magic: 'Shard spells & summon', item: 'Potions, feathers, gems', tech: 'Sword arts', form: 'Chi ' + (u.chi || 0) + '/5 · motion strikes', sing: 'Songs & Resonate', gadget: 'Marks, bombs, scan', steal: 'Take an item', flee: 'Run away' };
      const cmds = DB.CHARS[u.id].cmds.slice(); if (!B.opts.noflee && !B.opts.boss) cmds.push('flee');
      w.innerHTML = '<h3>' + esc(u.name) + '</h3>';
      const g = UI.el('div', 'grid2', null, w);
      for (const k of cmds) { const b = UI.el('button', 'opt', (names[k] || 'Flee') + '<span class="desc">' + esc(hints[k] || '') + '</span>', g); b.onclick = () => { AUD.sfx('ok'); B.cmdResolve = null; res(k) } }
      if (Game.auto) setTimeout(() => res('attack'), 5);
    });
  },
  async sub(title, list) {
    const w = document.getElementById('bcmd'); w.innerHTML = '';
    const v = await UI.choose(title, list, { parent: w, info: true, style: { border: 0, boxShadow: 'none', background: 'none', padding: 0 } });
    return v;
  },
  target(kind) {
    const B = this.B;
    return new Promise(res => {
      const w = document.getElementById('bcmd'); w.innerHTML = '';
      const done = v => { B.picking = null; this.clearCmd(); res(v) };
      if (kind === 'enemies' || kind === 'allies') {
        UI.el('h3', null, kind === 'enemies' ? 'Target: all foes' : 'Target: whole party', w);
        const b = UI.el('button', 'opt', 'Confirm', w); b.onclick = () => done(this.alive(kind === 'enemies' ? 'e' : 'p'));
        const bk = UI.el('button', 'opt', '<span class="dim">Back</span>', w); bk.onclick = () => done(null);
        B.picking = { kind, cb: u => done(this.alive(kind === 'enemies' ? 'e' : 'p')) };
        if (Game.auto) setTimeout(() => done(this.alive(kind === 'enemies' ? 'e' : 'p')), 5);
        return;
      }
      const list = kind === 'enemy' ? this.alive('e') : kind === 'allyAny' ? B.party : B.party;
      UI.el('h3', null, 'Choose a target (or tap one)', w);
      const g = UI.el('div', 'grid2', null, w);
      for (const u of list) {
        const koBlock = u.ko && kind !== 'allyAny' && kind !== 'enemy';
        const hp = '<span class="desc">' + u.hp + ' / ' + u.mhp + ' HP' + (u.ko ? ' · KO' + (koBlock ? ' — needs a Phoenix Feather or Revive' : '') : '') + (u.aura ? ' · ' + DB.AURA[u.aura.k].name : '') + (u.exposed ? ' · weak to ' + DB.EL[u.exposed.el].name : '') + '</span>';
        const b = UI.el('button', 'opt', esc(u.name) + hp, g); if (koBlock) b.disabled = true; b.onclick = () => done(u) }
      B.picking && null;
      const bk = UI.el('button', 'opt', '<span class="dim">Back</span>', g); bk.onclick = () => done(null);
      B.picking = { kind, list: list.filter(u => !(u.ko && kind !== 'allyAny' && kind !== 'enemy')), cb: u => done(u) };
      if (Game.auto) setTimeout(() => done(list[0]), 5);
    });
  },
  async say(text, ms) {
    const B = this.B; if (B.fast) return;
    let m = document.getElementById('bmsg'); if (!m) { m = UI.el('div', 'win', ''); m.id = 'bmsg' }
    m.textContent = text; m.style.display = '';
    this.renderParty(); this.renderTL();
    await sleep(Game.auto ? 1 : (ms || 600) * (Game.opts.textSpeed >= 2 ? .6 : 1));
    m.style.display = 'none';
  },

  /* ---------------- canvas presentation ---------------- */
  canvasRect() { return $('#cv').getBoundingClientRect() },
  layout() {
    const B = this.B, r = this.canvasRect(), panel = document.getElementById('bpanel');
    const ph = panel ? panel.getBoundingClientRect().height : 260;
    B.W = r.width; B.H = Math.max(160, r.height - ph - 8);
    B.S = clamp(Math.round(Math.min(B.W / 190, B.H / 150)), 2, 4);
    const gy = GFX.HORIZON * (B.H + 40), ground = y => gy + (B.H - 4 - gy) * y; B.gy = gy;
    const n = B.foes.length, slots = { 1: [[.32, .62]], 2: [[.22, .4], [.42, .82]], 3: [[.17, .3], [.42, .58], [.17, .92]], 4: [[.16, .32], [.42, .32], [.16, .9], [.42, .9]] }[Math.min(4, n)];
    B.foes.forEach((f, i) => { const s = slots[i] || slots[0]; f.px = s[0] * B.W; f.py = ground(s[1]) });
    if (B.foes.some(f => f.eid === 'hcore')) { const ps = [[.18, .3], [.42, .6], [.18, .94]]; B.foes.forEach((f, i) => { f.px = ps[i][0] * B.W; f.py = ground(ps[i][1]) }) }
    B.party.forEach((p, i) => { p.px = B.W * (.8 + i * .05); p.py = ground(.28 + i * .32) });
  },
  pos(u) { const B = this.B, sc = (u.side === 'e' ? foeArt(u) * B.S : 24 * (B.S + 1)); return { x: u.px + (u.dx || 0), y: u.py, h: sc } },
  num(t, v, col) { if (this.B.fast) return; const st = this.B.nums.filter(n => n.t === t && !n.small && n.life > .35).length; this.B.nums.push({ t, v: String(v), col, life: 1.25, y: 0, age: 0, off: -st * 22 }); this.renderParty() },
  pop(t, text, col) { if (this.B.fast) return; this.B.nums.push({ t, v: text, col, life: 1.2, y: -18, small: true }) },
  bigText(text, col) { if (this.B.fast) return; this.B.banners.push({ text, col, life: 1.3 }) },
  hitFx(t, el, phys) { const B = this.B; if (B.fast) return; t.flash = .25; t.shake = .25; const p = this.pos(t), col = el === 'heal' ? '#7dffa8' : el ? DB.EL[el].col : '#ffffff';
    const n = el === 'heal' ? 14 : 18; for (let i = 0; i < n; i++) B.fx.push({ x: p.x, y: p.y - p.h * .45, vx: rand(-90, 90), vy: el === 'heal' ? rand(-120, -40) : el === 'earth' ? rand(-40, 120) : rand(-140, 60), life: rand(.35, .7), col, s: rand(2, 5), kind: el });
    if (phys) { B.fx.push({ x: p.x, y: p.y - p.h * .45, life: .25, slash: true, col: '#fff', r: p.h * .4 }); B.spx.push({ k: 'star', x: p.x + rand(-8, 8), y: p.y - p.h * .5 + rand(-8, 8), t: 0, d: .22 }) }
    if (el && el !== 'heal') B.spx.push({ k: el, x: p.x, y: p.y, h: p.h, t: 0, d: { fire: .75, ice: .7, bolt: .35, water: .65, earth: .7, wind: .7, holy: .8, dark: .75 }[el] || .6, seed: Math.random() * 99 });
    if (el === 'heal') B.spx.push({ k: 'heal', x: p.x, y: p.y, h: p.h, t: 0, d: .9, seed: Math.random() * 99 });
    if (el === 'bolt') B.whiteT = .09;
    if (el === 'bolt') B.fx.push({ x: p.x, y: p.y - p.h * .45, life: .3, bolt: true, col }); if (!el && phys && !B.fast) AUD.sfx('hit') },
  castFx(u, el) { const B = this.B; if (B.fast) return; this.setPose(u, 'cast', 800); const p = this.pos(u), col = el ? DB.EL[el].col : '#fff6c8'; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; B.fx.push({ x: p.x + Math.cos(a) * 30, y: p.y - p.h * .5 + Math.sin(a) * 30, vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 60, life: .45, col, s: 3 }) } },
  setPose(u, p, ms) { const B = this.B; if (B.fast || u.side !== 'p') return; B.poses = B.poses || {}; B.poses[u.id] = p; clearTimeout(u.poseT); u.poseT = setTimeout(() => { if (B.poses[u.id] === p) delete B.poses[u.id] }, ms || 600) },
  async lunge(u) { if (this.B.fast || Game.auto) return; this.setPose(u, 'attack', 700); const d = u.side === 'p' ? -1 : 1; for (let i = 0; i <= 8; i++) { u.dx = d * Math.sin(i / 8 * Math.PI) * 30; await sleep(16) } u.dx = 0 },

  summonScene(key) { // the spirit swoops in over a darkened field before the summon lands
    const B = this.B, sh = DB.SHARDS[key], tpl = { emberwing: 'bat', rimefang: 'beast', gaius: 'golem', mareth: 'hydrahead', nyx: 'wisp', thundris: 'eel' }[key] || 'wisp';
    const c = sh.col, img = GFX.monster(tpl, { a: c, b: GFX.shade(c, -.45), c: GFX.shade(c, .55), e: '#ffffff' }, 96);
    AUD.sfx('holy'); return new Promise(r => { let fin = false; const done = () => { if (!fin) { fin = true; B.scene = null; r() } }; B.scene = { img, col: c, t: 0, d: 1.6, done }; setTimeout(done, 2600) }) },
  drawScene(ctx, W, H, dt) {
    const B = this.B, S = B.scene; S.t += dt; const k = S.t / S.d, H2 = B.H, dark = k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 : 1;
    ctx.fillStyle = 'rgba(4,2,16,' + .74 * dark + ')'; ctx.fillRect(0, 0, W, H2);
    for (let i = 0; i < 26; i++) { const a = i * 2.39 + S.t * .6, rr = (i * 37 % 100) / 100, x = W / 2 + Math.cos(a) * W * .45 * rr, y = H2 * .45 + Math.sin(a) * H2 * .4 * rr; ctx.globalAlpha = dark * (.4 + .6 * Math.abs(Math.sin(S.t * 4 + i))); ctx.fillStyle = S.col; ctx.fillRect(Math.round(x), Math.round(y), 3, 3) }
    const sc = Math.max(2, B.S) * 1.6, w = S.img.width * sc, ph = k < .35 ? 1 - Math.pow(1 - k / .35, 3) : k < .7 ? 1 : 1 + (k - .7) / .3 * 1.4;
    const x = W * 1.1 - (W * .6 + w / 2) * Math.min(1, ph) - (ph > 1 ? (ph - 1) * W * .7 : 0), y = H2 * .5 - w * .55 + Math.sin(S.t * 5) * 6;
    ctx.globalAlpha = dark; ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x + w / 2, y + w / 2, 0, x + w / 2, y + w / 2, w * .8); g.addColorStop(0, S.col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = .45 * dark; ctx.fillStyle = g; ctx.fillRect(x - w * .3, y - w * .3, w * 1.6, w * 1.6);
    for (let i = 1; i <= 3; i++) { ctx.globalAlpha = .18 * dark / i; ctx.drawImage(GFX.tinted(S.img, S.col), x + i * 18 * (ph > 1 ? 2 : 1), y, w, w) }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = dark * .6; ctx.drawImage(S.img, x, y, w, w); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = dark * (.35 + .1 * Math.sin(S.t * 12)); ctx.drawImage(GFX.tinted(S.img, S.col), x, y, w, w); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (k >= 1) { const d = S.done; B.scene = null; d() }
  },
  drawSpx(ctx, dt) {
    const B = this.B, q = Math.max(2, B.S), sq = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x / q) * q, Math.round(y / q) * q, Math.max(q, Math.round(w / q) * q), Math.max(q, Math.round(h / q) * q)) };
    for (const e of B.spx) {
      e.t += dt; const k = e.t / e.d; if (k >= 1) continue; const cx = e.x, by = e.y, top = e.y - e.h, mid = e.y - e.h * .5, r0 = Math.max(e.h * .55, 15 * B.S, 26);
      ctx.save();
      if (e.k === 'star') { const a = 1 - k, R = 4 + k * 22; ctx.globalAlpha = a; sq(cx - R, e.y - q / 2, R * 2, q, '#ffffff'); sq(cx - q / 2, e.y - R, q, R * 2, '#ffffff'); sq(cx - R * .5, e.y - R * .5, q, q, '#fff6c8'); sq(cx + R * .5, e.y + R * .5, q, q, '#fff6c8') }
      else if (e.k === 'fire') { ctx.globalAlpha = k < .8 ? 1 : (1 - k) * 5; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= .35; ctx.fillStyle = '#ff5a10'; ctx.beginPath(); ctx.arc(cx, by - r0 * .5, r0 * 1.1, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k < .8 ? 1 : (1 - k) * 5;
        for (let i = 0; i < 6; i++) { const fx = cx + (i - 2.5) * r0 * .32 + Math.sin(e.seed + i) * 3, h = r0 * (1.1 + .9 * Math.abs(Math.sin(e.seed * 3 + i * 1.7))) * Math.sin(Math.min(1, k * 1.5) * Math.PI) * (1 + .18 * Math.sin(e.t * 28 + i * 2)), w = r0 * .42;
          for (let y = 0; y < h; y += q) { const f = y / h, ww = w * Math.pow(1 - f, .7), sway = Math.sin(e.t * 18 + i + f * 4) * f * 4; sq(fx - ww / 2 + sway, by - y - q, ww, q, f > .72 ? '#c8281a' : '#ff6a1a'); if (f < .62) sq(fx - ww * .25 + sway, by - y - q, ww * .5, q, f < .3 ? '#fff4a0' : '#ffc030') } } }
      else if (e.k === 'ice') { const conv = Math.min(1, k / .4), form = k > .4 && k < .75, br = k >= .75; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + e.seed, R = r0 * 1.8 * (1 - conv) + (br ? (k - .75) * r0 * 6 : 0), x = cx + Math.cos(a) * R, y = mid + Math.sin(a) * R * .8, s2 = r0 * .22;
          ctx.globalAlpha = br ? 1 - (k - .75) * 4 : 1; sq(x - s2 / 2, y - s2, s2, s2 * 2, '#bff0ff'); sq(x - s2 / 4, y - s2, s2 / 2, s2 * 2, '#ffffff') }
        if (form) { const s3 = r0 * 1.5; ctx.globalAlpha = .9; for (let j = 0; j < s3; j += q) { const w = (1 - Math.abs(j - s3 / 2) / (s3 / 2)) * s3 * .55; sq(cx - w / 2, mid - s3 / 2 + j, w, q, j < s3 / 2 ? '#dff8ff' : '#8fd8f8') } } }
      else if (e.k === 'bolt') { ctx.globalAlpha = 1 - k; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff4a0'; ctx.beginPath(); ctx.arc(cx, mid, r0 * (1 + k * 1.5), 0, 7); ctx.globalAlpha = .18 * (1 - k); ctx.fill() }
      else if (e.k === 'water') { const R = r0 * (.4 + k * 1.6); ctx.globalAlpha = 1 - k * .8; const col = Math.min(1, k * 3) * (1 - k); sq(cx - r0 * .3, by - r0 * 2.2 * col, r0 * .6, r0 * 2.2 * col, '#4a8aff'); sq(cx - r0 * .15, by - r0 * 2.2 * col, r0 * .3, r0 * 2.2 * col, '#cfe4ff'); for (let a = 0; a < 6.28; a += .3) sq(cx + Math.cos(a) * R, by - 4 + Math.sin(a) * R * .35, q * 3, q * 2, '#8fc0ff');
        for (let i = 0; i < 8; i++) { const a = -Math.PI * (.15 + .7 * (i / 7)), v = r0 * 3, t = k * 1.2; sq(cx + Math.cos(a) * v * t, by - r0 * .4 + Math.sin(a) * v * t + 300 * t * t * .5, q * 3, q * 3, i % 2 ? '#4a8aff' : '#cfe4ff') } }
      else if (e.k === 'earth') { for (let i = 0; i < 5; i++) { const t0 = i * .08, kk = clamp((k - t0) / .45, 0, 1); if (kk <= 0) continue; const x = cx + (i - 2) * r0 * .38, y = by - r0 * 2.6 + r0 * 2.4 * Math.min(1, kk * kk), s2 = r0 * (.38 + (i % 2) * .14), bounce = kk >= 1 ? -Math.sin(clamp((k - t0 - .45) / .2, 0, 1) * Math.PI) * 8 : 0;
          ctx.globalAlpha = k > .85 ? (1 - k) * 6 : 1; sq(x - s2 / 2, y + bounce - s2, s2, s2, '#8a6a3a'); sq(x - s2 / 2, y + bounce - s2, s2 * .6, s2 * .4, '#c89a5a'); sq(x, y + bounce - s2 * .4, s2 * .4, s2 * .4, '#5a4020') } }
      else if (e.k === 'wind') { ctx.globalAlpha = Math.sin(k * Math.PI); for (let i = 0; i < 3; i++) { const a0 = e.t * 9 + i * 2.1; for (let j = 0; j < 9; j++) { const a = a0 + j * .14, R = r0 * (.75 + i * .35); sq(cx + Math.cos(a) * R, mid + Math.sin(a) * R * .45 - i * r0 * .3, q * 4, q * 3, j > 5 ? '#ffffff' : j > 2 ? '#9dffcf' : '#4ad89a') } } }
      else if (e.k === 'holy') { const a = Math.sin(k * Math.PI), w = r0 * (.5 + .3 * Math.sin(e.t * 20)); ctx.globalAlpha = a * .8; sq(cx - w / 2, 0, w, by, '#fff6c8'); sq(cx - w / 5, 0, w / 2.5, by, '#ffffff'); for (let i = 0; i < 8; i++) sq(cx + Math.sin(e.seed + i * 2.3) * r0, by - ((e.t * 160 + i * 30) % e.h), q, q * 2, '#ffe890') }
      else if (e.k === 'dark') { const R = r0 * 1.6 * (1 - k); ctx.globalAlpha = Math.sin(k * Math.PI); ctx.globalAlpha *= .5; ctx.fillStyle = '#1a0830'; ctx.beginPath(); ctx.arc(cx, mid, r0 * 1.2 * Math.sin(k * Math.PI), 0, 7); ctx.fill(); ctx.globalAlpha = Math.sin(k * Math.PI); for (let a = 0; a < 6.28; a += .25) sq(cx + Math.cos(a + e.t * 3) * R, mid + Math.sin(a + e.t * 3) * R * .7, q * 3, q * 3, a % .5 < .25 ? '#6a2aa8' : '#b06aff'); for (let i = 0; i < 8; i++) sq(cx + Math.sin(e.seed + i) * r0 * .7, mid + r0 * .6 - k * r0 * 1.8 - i * 7, q * 2, q * 4, '#d8a8ff') }
      else if (e.k === 'heal') { ctx.globalAlpha = Math.sin(k * Math.PI); for (let i = 0; i < 10; i++) { const x = cx + Math.sin(e.seed + i * 1.9) * r0 * .8, y = by - ((k * e.h * 1.3 + i * e.h * .13) % (e.h * 1.2)); sq(x - q * 2, y, q * 5, q, '#d8ffe0'); sq(x, y - q * 2, q, q * 5, '#d8ffe0'); sq(x - q, y, q * 3, q, '#7dffa8'); sq(x, y - q, q, q * 3, '#7dffa8'); sq(x, y, q, q, '#ffffff') } ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .25 * Math.sin(k * Math.PI); ctx.fillStyle = '#7dffa8'; ctx.beginPath(); ctx.arc(cx, mid, r0, 0, 7); ctx.fill() }
      ctx.restore();
    }
    B.spx = B.spx.filter(e => e.t < e.d);
    if (B.whiteT > 0) { B.whiteT -= dt; ctx.fillStyle = 'rgba(255,255,240,' + Math.max(0, B.whiteT / .09) * .55 + ')'; ctx.fillRect(0, 0, B.W || 999, B.H || 999) }
  },
  draw(ctx, W, H, dt) {
    const B = this.B; if (!B) return;
    if (!B.W || Math.abs(B.W - W) > 2) this.layout();
    B.t += dt; if (B.shakeT > 0) { B.shakeT -= dt; const m = Math.round(B.shakeT * 12); ctx.translate((Math.random() - .5) * m, (Math.random() - .5) * m) }
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const bg = GFX.backdrop(B.backdrop, W, B.H); ctx.drawImage(bg, 0, 0, W, B.H + 40);
    if (['plains', 'hills', 'lake', 'snow'].includes(B.backdrop)) { const q = Math.max(2, B.S), sky = B.H * GFX.HORIZON; for (let i = 0; i < 4; i++) { const w = (40 + i * 13) * q / 2, x = ((B.t * (6 + i * 3) + i * 157) % (W + w * 2)) - w, y = sky * (.12 + i * .17); ctx.globalAlpha = .55; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x / q) * q, Math.round(y / q) * q, Math.round(w / q) * q, q * 3); ctx.fillRect(Math.round((x + w * .2) / q) * q, Math.round((y - q * 2) / q) * q, Math.round(w * .45 / q) * q, q * 2); ctx.fillStyle = '#dce8ff'; ctx.fillRect(Math.round((x + w * .1) / q) * q, Math.round((y + q * 3) / q) * q, Math.round(w * .8 / q) * q, q) } ctx.globalAlpha = 1 }
    if (B.backdrop === 'snow') { const q = Math.max(2, B.S); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) { const x = (i * 97 + B.t * (12 + i % 5 * 4)) % W, y = (i * 53 + B.t * (30 + i % 7 * 6)) % B.H; ctx.fillRect(Math.round(x), Math.round(y), q, q) } }
    if (B.backdrop === 'cave') { ctx.fillStyle = 'rgba(160,210,255,.5)'; for (let i = 0; i < 14; i++) { const x = (i * 131) % W, y = ((i * 67 + B.t * 18 * (1 + i % 3)) % (B.H * .5)), a = Math.abs(Math.sin(B.t * 1.5 + i)); ctx.globalAlpha = a * .7; ctx.fillRect(Math.round(x), Math.round(y), 2, 2) } ctx.globalAlpha = 1 }
    ctx.fillStyle = '#000a'; ctx.fillRect(0, B.H + 40, W, H);
    // units
    const all = [...B.foes, ...B.party].sort((a, b) => a.py - b.py);
    for (const u of all) {
      if (u.side === 'e') { if (u.ko) { u.alpha = Math.max(0, (u.alpha == null ? 1 : u.alpha) - dt * 1.25); if (u.alpha <= 0) continue } else u.alpha = 1 }
      const p = this.pos(u); let x = p.x, y = p.y;
      if (u.shake > 0) { u.shake -= dt; x += rand(-4, 4) }
      if (u.flash > 0) u.flash -= dt;
      ctx.globalAlpha = u.side === 'e' ? u.alpha : 1;
      ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(x, y, p.h * .32, p.h * .08, 0, 0, 7); ctx.fill();
      if (u.side === 'e') {
        const img = GFX.monster(u.E.tpl, u.E.pal, foeArt(u)), s = img.width * B.S;
        const bob = u.E.tpl === 'bat' || u.E.tpl === 'wisp' || u.E.tpl === 'dragon' || u.E.tpl === 'core' ? Math.round(Math.sin(B.t * 3 + u.slot) * 3) * B.S / 2 : (u.ko ? 0 : Math.round(Math.sin(B.t * 2.2 + u.slot * 1.7)) * B.S / 2);
        if (u.blink > 0) u.blink -= dt; const fl = (u.flash > 0 && (u.flash * 20 | 0) % 2) || (u.blink > 0 && (u.blink * 12 | 0) % 2 === 1), X0 = Math.round(x - s / 2), Y0 = Math.round(y - s + bob);
        if (u.ko) { // FF-style dissolve: tint, then melt away from the top with sparks at the edge
          const k = 1 - u.alpha, cut = Y0 + Math.round(s * k * 1.05), q = B.S; ctx.globalAlpha = 1; ctx.save(); ctx.beginPath(); ctx.rect(X0 - 4, cut, s + 8, s); ctx.clip();
          ctx.drawImage(img, X0, Y0, s, s); ctx.globalAlpha = Math.min(1, k * 3) * .8; ctx.drawImage(GFX.tinted(img, '#b03a8a'), X0, Y0, s, s); ctx.restore(); ctx.globalAlpha = 1;
          for (let i = 0; i < 10; i++) { const sx = X0 + ((i * 37 + (B.t * 60 | 0) * 7) % s), sy = cut - ((i * 13 + (B.t * 90 | 0)) % (s * .25)); ctx.fillStyle = i % 2 ? '#ffd0f0' : '#c86ad8'; ctx.fillRect(sx, sy, q, q) } ctx.globalAlpha = u.alpha * u.alpha
        } else ctx.drawImage(fl ? GFX.tinted(img, '#ffffff') : img, X0, Y0, s, s);
        if (u.aura && !u.ko && Math.random() < dt * 10) { const ak = u.aura.k, col = DB.AURA[ak].col; B.fx.push({ x: X0 + Math.random() * s, y: Y0 + s * (.3 + Math.random() * .6), vx: rand(-8, 8), vy: ak === 'soaked' ? rand(30, 60) : ak === 'charged' ? rand(-30, 30) : rand(-50, -25), life: rand(.4, .8), col: Math.random() < .3 ? '#ffffff' : col, s: Math.max(2, B.S), kind: ak === 'burning' ? 'fire' : '' }) }
        if (u.charge && !u.charge.zone) { const tx = '! ' + DB.ESKILL[u.charge.sk].name + ' in ' + u.charge.t; ctx.font = 'bold 13px system-ui,sans-serif'; const tw = ctx.measureText(tx).width + 10; ctx.fillStyle = '#5a1010ee'; ctx.fillRect(x - tw / 2, y - s - 6 + bob, tw, 18); ctx.fillStyle = '#ffd86b'; ctx.textAlign = 'center'; ctx.fillText(tx, x, y - s + 7 + bob) }
        let bx = x - s / 2 + 4;
        if (u.aura) { this.badge(ctx, bx, y - s + 26, DB.AURA[u.aura.k].name, DB.AURA[u.aura.k].col); bx += 70 }
        if (u.exposed) this.badge(ctx, bx, y - s + 26, 'Exposed: ' + DB.EL[u.exposed.el].name, '#ffd86b');
        const stt = Object.keys(u.st).filter(k => k !== 'stunned').join(' ');
        ctx.font = '600 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
        const label = u.name + (stt ? ' · ' + stt : ''); ctx.strokeText(label, x, y + 14); ctx.fillStyle = '#fff'; ctx.fillText(label, x, y + 14);
        const bw = Math.max(56, Math.min(110, s * .7)); ctx.fillStyle = '#000a'; ctx.fillRect(x - bw / 2, y + 19, bw, 6); ctx.fillStyle = u.hp / u.mhp < .3 ? '#ff6b6b' : '#ff9a5a'; ctx.fillRect(x - bw / 2 + 1, y + 20, (bw - 2) * u.hp / u.mhp, 4);
        ctx.font = '11px system-ui,sans-serif'; ctx.strokeText(u.hp + ' / ' + u.mhp, x, y + 37); ctx.fillStyle = '#ffe0c8'; ctx.fillText(u.hp + ' / ' + u.mhp, x, y + 37);
        if (u.E.aegis) this.badge(ctx, x - 50, y + 52, 'Aegis: only ' + DB.EL[B.aegisEl].name, DB.EL[B.aegisEl].col);
      } else {
        const pose = u.ko ? 'idle' : B.victory ? ((B.t * 2 + B.party.indexOf(u) * .6) % 2 < 1 ? 'cast' : 'idle') : (B.poses && B.poses[u.id]) || (u.hp < u.mhp * .25 ? 'hurt' : 'idle');
        const PS = B.S + 1, spec = DB.CHARS[u.id].spr, img = GFX.battler(spec, pose, pose === 'idle' && B.actor === u ? (B.t * 3 | 0) % 2 : 0), sw = (img.width===48?32:img.width) * PS, sh = (img.width===48?26:img.height) * PS;
        ctx.save(); ctx.translate(Math.round(x), Math.round(y - (B.victory && !u.ko ? Math.abs(Math.sin(B.t * 5 + B.party.indexOf(u))) * 5 * B.S : 0)));
        if (u.ko) { ctx.rotate(-Math.PI / 2); ctx.globalAlpha = .75; ctx.drawImage(img, -sh + 4 * PS, -sw / 2, sw, sh) }
        else { const fl = u.flash > 0 && (u.flash * 20 | 0) % 2; if (pose === 'cast') { ctx.fillStyle = '#ffffff22'; ctx.beginPath(); ctx.arc(0, -12 * PS, 16 * PS, 0, 7); ctx.fill() } ctx.drawImage(fl ? GFX.tinted(img, '#ffffff') : img, -16 * PS, -25 * PS, sw, sh) }
        ctx.restore();
        if (B.actor === u && !u.ko) { const t = y - 27 * (B.S + 1); ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.moveTo(x, t); ctx.lineTo(x - 6, t - 8); ctx.lineTo(x + 6, t - 8); ctx.fill() }
      }
      ctx.globalAlpha = 1;
    }
    if (B.picking) { const cands = B.picking.list || this.alive(B.picking.kind === 'enemies' ? 'e' : 'p'), q = Math.max(3, B.S + 1), bob = Math.round(Math.sin(B.t * 8) * 2) * q / 2;
      for (const u of cands) { const p = this.pos(u), L = u.side === 'e', hx = Math.round(L ? p.x + p.h * .42 + 2 * q - bob : p.x - 24 * q + bob), hy = Math.round(p.y - p.h * .5), R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(L ? hx + (10 - a - w) * q : hx + a * q, hy + b * q, w * q, h * q) };
        R(-1, -1, 12, 7, '#1a1424'); R(0, 0, 6, 5, '#ffffff'); R(6, 1, 4, 2, '#ffffff'); R(0, 3, 6, 2, '#c8d0e0'); R(2, 2, 3, 1, '#1a1424') } }
    // element spell effects (chunky pixel art drawn procedurally)
    this.drawSpx(ctx, dt);
    if (B.scene) this.drawScene(ctx, W, H, dt);
    if (B.defeat) { B.defT = Math.min(1, (B.defT || 0) + dt); ctx.fillStyle = 'rgba(30,0,10,' + .55 * B.defT + ')'; ctx.fillRect(0, 0, W, H) }
    // effects
    for (const f of B.fx) {
      f.life -= dt; if (f.life <= 0) continue;
      if (f.slash) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, -2.4 + (1 - f.life * 4) * 1.5, -1 + (1 - f.life * 4) * 1.5); ctx.stroke(); continue }
      if (f.bolt) { ctx.strokeStyle = f.col; ctx.lineWidth = 3; ctx.beginPath(); let yy = 0, xx = f.x; ctx.moveTo(xx, 0); while (yy < f.y) { yy += 18; xx = f.x + rand(-14, 14); ctx.lineTo(xx, Math.min(yy, f.y)) } ctx.stroke(); continue }
      f.x += f.vx * dt; f.y += f.vy * dt; if (f.kind === 'fire') f.vy -= 200 * dt;
      ctx.globalAlpha = Math.min(1, f.life * 3); ctx.fillStyle = f.col; ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
    }
    ctx.globalAlpha = 1; B.fx = B.fx.filter(f => f.life > 0);
    // numbers
    ctx.textAlign = 'center';
    for (const n of B.nums) {
      n.life -= dt; n.age = (n.age || 0) + dt; if (n.small) n.y -= dt * 40; else { const a = n.age; n.y = (a < .18 ? -a / .18 * 26 : a < .36 ? -26 + (a - .18) / .18 * 26 : a < .48 ? -Math.sin((a - .36) / .12 * Math.PI) * 7 : 0) + (n.off || 0) } const p = this.pos(n.t);
      ctx.globalAlpha = clamp(n.life * 2, 0, 1); ctx.font = (n.small ? '15px' : 'bold 22px') + ' "Pixelify Sans",monospace';
      ctx.lineWidth = 4; ctx.strokeStyle = '#000'; const yy = p.y - p.h * .55 + n.y;
      ctx.strokeText(n.v, p.x, yy); ctx.fillStyle = n.col; ctx.fillText(n.v, p.x, yy);
    }
    ctx.globalAlpha = 1; B.nums = B.nums.filter(n => n.life > 0);
    for (const b of B.banners) { b.life -= dt; const k = 1 + Math.max(0, b.life - 1) * 2; ctx.globalAlpha = clamp(b.life * 2, 0, 1); ctx.font = 'bold ' + Math.round(30 * k) + 'px "Pixelify Sans",monospace'; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(b.text, W / 2, B.H * .3); ctx.fillStyle = b.col; ctx.fillText(b.text, W / 2, B.H * .3) }
    ctx.globalAlpha = 1; B.banners = B.banners.filter(b => b.life > 0);
  },
  badge(ctx, x, y, text, col) { ctx.font = '11px "Pixelify Sans",monospace'; const w = ctx.measureText(text).width + 8; ctx.fillStyle = '#000b'; ctx.fillRect(x, y - 12, w, 14); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.fillText(text, x + 4, y - 1); ctx.textAlign = 'center' },
  tap(x, y) {
    const B = this.B; if (!B || !B.picking) return;
    const cands = B.picking.list || this.alive(B.picking.kind === 'enemies' ? 'e' : 'p');
    let best = null, bd = 1e9; for (const u of cands) { const p = this.pos(u), d = Math.hypot(x - p.x, y - (p.y - p.h / 2)); if (d < Math.max(50, p.h * .7) && d < bd) { bd = d; best = u } }
    if (best) { AUD.sfx('ok'); B.picking.cb(best) }
  },
};
function bigFoe(u) { return !!(u.E && u.E.boss && (u.E.scale || 1) >= 1.5) }
function foeArt(u) { const n = Battle.B ? Battle.B.foes.length : 1; let s = u.E.boss ? ((u.E.scale || 1) >= 1.5 ? (n > 1 ? 72 : 88) : 64) : 56; if (n >= 3) s = Math.round(s * .82 / 8) * 8; return s }
function avgSpd(us) { return us.reduce((a, u) => a + u.spd, 0) / us.length }
function formCost(c, k) { const F = DB.FORMS[k]; if (k === 'whirl' && hasPath(c, 'flowing')) return 1; if (k === 'fists' && hasPath(c, 'tempest')) return 4; return F.chi }
function spellInfo(k) {
  const S = DB.SPELLS[k], who = { enemy: 'one foe', enemies: 'all foes', ally: 'one ally', allies: 'the party' }[S.tgt], el = S.el ? DB.EL[S.el] : null;
  if (S.kind === 'dmg') return (el ? el.name + ' damage to ' : 'Damage to ') + who + '.' + (el && el.aura ? ' Marks them ' + DB.AURA[el.aura].name + '.' : '') + (S.desc ? ' ' + S.desc : '');
  if (S.kind === 'drain') return 'Steal HP from ' + who + '.';
  if (S.kind === 'heal') return 'Restore HP to ' + who + '.';
  if (S.kind === 'revive') return 'Revive a fallen ally.';
  if (S.kind === 'cleanse') return 'Cure poison, sleep, blind and slow.';
  if (S.kind === 'buff') return ({ ward: 'Ward: damage taken -40% for a while.', haste: 'Haste: act much more often.', regen: 'Regen: heal a little every turn.' })[S.st] || '';
  if (S.kind === 'status') return ({ poison: 'Poison one foe.', sleep: 'Put one foe to sleep.', slow: 'Slow one foe on the timeline.' })[S.st] || '';
  return '';
}
