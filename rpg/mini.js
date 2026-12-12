/* Skyshard minigames. Each returns a Promise of a grade from 0 to 1.
   Device sensors drive gestures and tilt; every one has a touch fallback. Assist mode auto-grades. */
const SENS = {
  acc: { x: 0, y: 0, z: 0 }, rot: { a: 0, b: 0, g: 0 }, ori: { b: 0, g: 0 }, lastMot: 0, lastOri: 0, on: false,
  async enable() {
    try {
      if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') await DeviceMotionEvent.requestPermission();
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') await DeviceOrientationEvent.requestPermission();
    } catch (e) {}
    if (SENS.on) return; SENS.on = true;
    addEventListener('devicemotion', e => { const a = e.acceleration; if (a && a.x != null) { SENS.acc = { x: a.x, y: a.y, z: a.z }; SENS.lastMot = performance.now() } const r = e.rotationRate; if (r && r.alpha != null) SENS.rot = { a: r.alpha, b: r.beta, g: r.gamma } });
    addEventListener('deviceorientation', e => { if (e.beta != null) { SENS.ori = { b: e.beta, g: e.gamma }; SENS.lastOri = performance.now() } });
  },
  motion() { return performance.now() - SENS.lastMot < 1500 },
  tilt() { return performance.now() - SENS.lastOri < 1500 },
};

const MINI = {
  assist() { return Game.opts.assist || Game.auto || (typeof Battle !== 'undefined' && Battle.B && Battle.B.auto) },
  overlay(title, sub) {
    const o = UI.el('div', null, null); Object.assign(o.style, { position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0008', zIndex: 5 });
    const w = UI.el('div', 'win', '<h3>' + esc(title) + '</h3>' + (sub ? '<div class="small dim">' + esc(sub) + '</div>' : ''), o);
    Object.assign(w.style, { width: 'min(92vw,380px)', textAlign: 'center' });
    return [o, w];
  },
  grade(g) { return g >= .95 ? 'PERFECT' : g >= .7 ? 'GREAT' : g >= .4 ? 'GOOD' : 'MISS' },

  /* --- timed hit: tap as the ring closes on the target --- */
  timedHit(x, y, widen) {
    if (MINI.assist()) return Promise.resolve(.6);
    return new Promise(res => {
      const o = UI.el('div', null, null); Object.assign(o.style, { position: 'absolute', inset: 0, zIndex: 5 });
      const mk = (r, col, w) => { const d = UI.el('div', null, null, o); Object.assign(d.style, { position: 'absolute', left: x + 'px', top: y + 'px', width: 2 * r + 'px', height: 2 * r + 'px', marginLeft: -r + 'px', marginTop: -r + 'px', border: w + 'px solid ' + col, borderRadius: '50%', pointerEvents: 'none' }); return d };
      mk(26, '#ffd86b', 3); const ring = mk(26, '#fff', 3);
      const dur = 700, t0 = performance.now(), win = 55 * (widen || 1);
      let done = false;
      const end = g => { if (done) return; done = true; o.remove(); res(g) };
      const anim = () => { if (done) return; const t = performance.now() - t0, k = 1 - t / dur, r = 26 + Math.max(-26, k * 90);
        Object.assign(ring.style, { width: 2 * r + 'px', height: 2 * r + 'px', marginLeft: -r + 'px', marginTop: -r + 'px', opacity: t > dur + win * 2 ? 0 : 1 });
        if (t > dur + 260) end(.3); else requestAnimationFrame(anim) };
      anim();
      o.addEventListener('pointerdown', () => { const d = Math.abs(performance.now() - t0 - dur); end(d < win ? 1 : d < win * 2.6 ? .65 : .3) });
    });
  },

  /* --- rhythm: tap when the notes cross the line --- */
  rhythm(title, beats, widen) {
    if (MINI.assist()) return Promise.resolve(.7);
    return new Promise(res => {
      const [o, w] = MINI.overlay(title, 'Tap anywhere as each note crosses the line');
      const lane = UI.el('div', null, null, w); Object.assign(lane.style, { position: 'relative', height: '64px', margin: '10px 0 4px', background: '#0006', borderRadius: '6px', overflow: 'hidden' });
      const line = UI.el('div', null, null, lane); Object.assign(line.style, { position: 'absolute', left: '22%', top: 0, bottom: 0, width: '3px', background: '#ffd86b' });
      const fb = UI.el('div', 'gold', '&nbsp;', w);
      const step = 300, lead = 1100, notes = beats.map(b => ({ t: lead + b * step, hit: 0, el: null }));
      const laneW = Math.min(innerWidth * .92, 380) - 28;
      notes.forEach(n => { n.el = UI.el('div', null, null, lane); Object.assign(n.el.style, { position: 'absolute', top: '18px', width: '22px', height: '28px', marginLeft: '-11px', borderRadius: '6px', background: '#8fd3ff', boxShadow: '0 0 10px #8fd3ff' }) });
      const t0 = performance.now(), total = lead + 8 * step + 400, win = 70 * (widen || 1);
      const scale = [0, 2, 4, 7, 9, 12, 14, 16];
      let extra = 0, done = false;
      const tickSfx = () => { };
      const anim = () => {
        if (done) return; const t = performance.now() - t0;
        for (const n of notes) { const dx = (n.t - t) / 1000 * 260; n.el.style.left = 'calc(22% + ' + dx + 'px)'; if (!n.hit && t - n.t > win * 2.5) { n.hit = -1; n.el.style.background = '#ff6b6b'; n.el.style.boxShadow = 'none' } }
        if (t > total) { done = true; const g = notes.reduce((a, n) => a + Math.max(0, n.hit), 0) / notes.length - extra * .05; o.remove(); res(clamp(g, 0, 1)) } else requestAnimationFrame(anim);
      };
      anim();
      o.addEventListener('pointerdown', e => {
        e.preventDefault(); const t = performance.now() - t0;
        let best = null, bd = 1e9; for (const n of notes) { if (n.hit) continue; const d = Math.abs(t - n.t); if (d < bd) { bd = d; best = n } }
        if (best && bd < win * 2.5) { best.hit = bd < win ? 1 : .55; best.el.style.background = best.hit === 1 ? '#7dffa8' : '#ffd86b'; fb.textContent = best.hit === 1 ? 'Perfect!' : 'Good';
          const i = notes.indexOf(best); try { AUD.note && AUD.note(scale[i % 8]) } catch (er) {} AUD.sfx('cursor') }
        else { extra++; fb.textContent = 'Off beat' }
      });
    });
  },

  /* --- interval ear test: higher/lower/same, or name the interval --- */
  interval(hard) {
    if (MINI.assist()) return Promise.resolve(Math.random() < .7 ? 1 : 0);
    return new Promise(async res => {
      const [o, w] = MINI.overlay('Resonate', hard ? 'Name the interval between the two tones' : 'Is the second tone higher, lower, or the same?');
      const base = 57 + (Math.random() * 10 | 0);
      const opts = hard ? [['Third', 4], ['Fifth', 7], ['Octave', 12]] : [['Lower', -5], ['Same', 0], ['Higher', 5]];
      let ans = pick(opts); if (!hard) ans = [ans[0], ans[1] === 0 ? 0 : ans[1] < 0 ? -(3 + (Math.random() * 6 | 0)) : 3 + (Math.random() * 6 | 0)];
      const play = () => { AUD.tone && AUD.tone(base, .45, 0); AUD.tone && AUD.tone(base + ans[1], .45, .55) };
      const rp = UI.el('button', 'opt', '♪ Play again', w); rp.style.justifyContent = 'center'; rp.onclick = play;
      const row = UI.el('div', 'grid2', null, w); row.style.gridTemplateColumns = 'repeat(3,minmax(0,1fr))';
      opts.forEach(op => { const b = UI.el('button', 'opt', esc(op[0]), row); b.style.padding = '4px'; b.style.justifyContent = 'center'; b.onclick = () => { const ok = op[0] === ans[0]; AUD.sfx(ok ? 'ok' : 'back'); o.remove(); res(ok ? 1 : 0) } });
      await sleep(250); play();
    });
  },

  /* --- motion gesture: thrust, twist, shake, still --- */
  gesture(kind, title) {
    if (MINI.assist()) return Promise.resolve(.7);
    const useMotion = SENS.motion();
    const hint = { thrust: useMotion ? 'Jab the phone forward!' : 'Swipe up hard!', twist: useMotion ? 'Twist the phone like a kick!' : 'Draw a fast circle!', shake: useMotion ? 'Shake it! As fast as you can!' : 'Tap as fast as you can!', still: useMotion ? 'Hold the phone perfectly still...' : 'Press and hold perfectly still...' }[kind];
    return new Promise(res => {
      const [o, w] = MINI.overlay(title, hint);
      const meter = UI.el('div', 'bar', '<i style="width:0%;background:#ffd86b"></i>', w); meter.style.height = '12px'; meter.style.margin = '12px 0 6px';
      const fill = meter.firstChild, dur = kind === 'shake' ? 2200 : 1700, t0 = performance.now();
      let peak = 0, count = 0, lastMag = 0, angle = 0, lastA = null, stillErr = 0, stillN = 0, holding = false, holdStart = 0, lastPt = null, done = false;
      const finish = () => { if (done) return; done = true; let g = 0;
        if (kind === 'thrust') g = useMotion ? peak / 22 : peak / 2.2;
        if (kind === 'twist') g = useMotion ? peak / 500 : angle / (Math.PI * 2);
        if (kind === 'shake') g = count / 12;
        if (kind === 'still') g = useMotion ? (stillN ? 1 - (stillErr / stillN) / 1.2 : 0) : (holding ? Math.min(1, (performance.now() - holdStart) / 1300) - stillErr / 400 : 0);
        o.remove(); res(clamp(g, 0, 1)) };
      const loop = () => { if (done) return; const t = performance.now() - t0;
        if (useMotion) { const a = SENS.acc, m = Math.hypot(a.x, a.y, a.z), r = SENS.rot;
          if (kind === 'thrust') peak = Math.max(peak, m);
          if (kind === 'twist') peak = Math.max(peak, Math.abs(r.a) + Math.abs(r.g));
          if (kind === 'shake') { if (m > 14 && lastMag <= 14) count++; lastMag = m }
          if (kind === 'still' && t > 300) { stillErr += m; stillN++ } }
        const prog = kind === 'thrust' ? peak / (useMotion ? 22 : 2.2) : kind === 'twist' ? (useMotion ? peak / 500 : angle / 6.28) : kind === 'shake' ? count / 12 : t / dur;
        fill.style.width = clamp(prog, 0, 1) * 100 + '%';
        if (t > dur) finish(); else requestAnimationFrame(loop) };
      loop();
      if (!useMotion) {
        o.addEventListener('pointerdown', e => { e.preventDefault(); lastPt = [e.clientX, e.clientY, performance.now()]; if (kind === 'shake') { count++; AUD.sfx('cursor') } if (kind === 'still') { holding = true; holdStart = performance.now() } });
        o.addEventListener('pointermove', e => { if (!lastPt) return; const [x, y, t] = lastPt, now = performance.now();
          if (kind === 'thrust') { const v = (y - e.clientY) / Math.max(1, now - t); peak = Math.max(peak, v) }
          if (kind === 'twist') { const cx = innerWidth / 2, cy = innerHeight / 2, a = Math.atan2(e.clientY - cy, e.clientX - cx); if (lastA != null) { let d = a - lastA; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; angle += Math.abs(d) } lastA = a }
          if (kind === 'still' && holding) stillErr += Math.hypot(e.clientX - x, e.clientY - y);
          lastPt = [e.clientX, e.clientY, now] });
        o.addEventListener('pointerup', () => { if (kind === 'still') finish(); lastPt = null });
      }
    });
  },

  /* --- tilt balance: keep the drill on target --- */
  tilt(title) {
    if (MINI.assist()) return Promise.resolve(.65);
    const useTilt = SENS.tilt();
    return new Promise(res => {
      const [o, w] = MINI.overlay(title, useTilt ? 'Tilt to keep the drill inside the ring' : 'Drag to keep the drill inside the ring');
      const box = UI.el('div', null, null, w); Object.assign(box.style, { position: 'relative', width: '200px', height: '200px', margin: '10px auto', borderRadius: '50%', background: '#0007', touchAction: 'none' });
      const ring = UI.el('div', null, null, box); Object.assign(ring.style, { position: 'absolute', left: '70px', top: '70px', width: '60px', height: '60px', border: '3px solid #ffd86b', borderRadius: '50%' });
      const dot = UI.el('div', null, null, box); Object.assign(dot.style, { position: 'absolute', width: '20px', height: '20px', marginLeft: '-10px', marginTop: '-10px', borderRadius: '50%', background: '#ff7a3a', boxShadow: '0 0 12px #ff7a3a' });
      const b0 = SENS.ori.b, g0 = SENS.ori.g; let x = 100, y = 100, vx = 0, vy = 0, inside = 0, n = 0, drag = null; const t0 = performance.now(), dur = 2600;
      box.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId) });
      box.addEventListener('pointermove', e => { if (!drag) return; x += (e.clientX - drag[0]) * .9; y += (e.clientY - drag[1]) * .9; drag = [e.clientX, e.clientY] });
      box.addEventListener('pointerup', () => drag = null);
      let last = t0;
      const loop = () => { const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; const t = now - t0;
        const wob = 160 + t / 12; vx += Math.sin(t / 240) * wob * dt + Math.cos(t / 370) * wob * .7 * dt; vy += Math.cos(t / 290) * wob * dt;
        if (useTilt) { vx += (SENS.ori.g - g0) * 18 * dt; vy += (SENS.ori.b - b0) * 18 * dt }
        vx *= .9; vy *= .9; x = clamp(x + vx * dt * 3, 10, 190); y = clamp(y + vy * dt * 3, 10, 190);
        dot.style.left = x + 'px'; dot.style.top = y + 'px';
        n++; if (Math.hypot(x - 100, y - 100) < 30) inside++;
        if (t > dur) { o.remove(); res(clamp(inside / n * 1.15, 0, 1)) } else requestAnimationFrame(loop) };
      loop();
    });
  },
};
