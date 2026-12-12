/* Skyshard audio: a tiny chiptune sequencer (pulse lead, pulse arps, triangle bass, noise drums)
   plus synthesized sound effects. All music is original. */
const AUD = (() => {
  let ac = null, master, musG, sfxG, noiseBuf, pulse = {}, cur = null, timer = null;
  const vol = { music: 0.55, sfx: 0.7 };
  try { const v = JSON.parse(localStorage.getItem('skyshard-vol') || 'null'); if (v) Object.assign(vol, v) } catch (e) {}

  function unlock() {
    try {
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        ac = new A(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
        musG = ac.createGain(); musG.gain.value = vol.music; musG.connect(master);
        sfxG = ac.createGain(); sfxG.gain.value = vol.sfx; sfxG.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        for (const duty of [0.125, 0.25, 0.5]) { const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty); pulse[duty] = ac.createPeriodicWave(re, im) }
        if (pending) { const p = pending; pending = null; play(p) }
      }
      if (ac.state !== 'running') ac.resume();
    } catch (e) {}
  }
  const ok = () => ac && ac.state === 'running';
  document.addEventListener('visibilitychange', () => { try { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume() } catch (e) {} });
  function setVol(k, v) { vol[k] = v; try { localStorage.setItem('skyshard-vol', JSON.stringify(vol)) } catch (e) {} if (ac) { (k === 'music' ? musG : sfxG).gain.value = v } }

  /* ---------- notes ---------- */
  const NI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(t) { const m = /^([A-G])([#b]?)(-?\d)$/.exec(t); if (!m) return null; return 12 * (+m[3] + 1) + NI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], aug: [0, 4, 8] };
  function chord(s) { const m = /^([A-G][#b]?)(.*)$/.exec(s); return { root: midi(m[1] + '3'), iv: QUAL[m[2]] || QUAL[''] } }

  function voice(dest, type, f, t, dur, v, opts) {
    const o = ac.createOscillator(), g = ac.createGain();
    if (pulse[type]) o.setPeriodicWave(pulse[type]); else o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (opts && opts.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.5; lg.gain.value = f * 0.006; l.connect(lg); lg.connect(o.frequency); l.start(t + 0.12); l.stop(t + dur + 0.05) }
    if (opts && opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
    const a = (opts && opts.a) || 0.008, r = Math.min(dur * 0.9, (opts && opts.r) || 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setValueAtTime(v, t + Math.max(a, dur - r)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dest, t, dur, v, f, type) {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = type || 'highpass'; fl.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + 0.02);
  }

  /* ---------- songs ----------
     mel: one token per 8th note; "." holds, "-" rests, "|" is ignored (bar marks).
     chords: one per bar. arp/bass/drum are styles. */
  const SONGS = {
    prelude: { bpm: 70, chords: 'Am F C G Am F E E', arp: 'harp', bass: 'whole', drum: '', lead: 0.25,
      mel: 'E5 . . . D5 . C5 . | C5 . . . A4 . . . | G4 . . . C5 . E5 . | D5 . . . . . . . | E5 . . . A5 . . . | G5 . F5 . E5 . C5 . | B4 . . . . . . . | G#4 . . . . . - - ' },
    town: { bpm: 96, chords: 'G Em C D G Em Am D', arp: 'eighth', bass: 'root4', drum: 'k...h...k.k.h...', lead: 0.5,
      mel: 'B4 . D5 . G5 . F#5 E5 | D5 . . . B4 . . . | C5 . E5 . G5 . E5 . | F#5 . . . . . - - | B4 . D5 . G5 . A5 B5 | G5 . . . E5 . . . | E5 . C5 . A4 . C5 . | D5 . . . . . . - ' },
    world: { bpm: 112, chords: 'D A Bm G D A G A', arp: 'up', bass: 'oct8', drum: 'k...s...k.k.s...', lead: 0.25,
      mel: 'A4 . D5 . . E5 F#5 . | E5 . . . C#5 . A4 . | B4 . D5 . F#5 . B5 . | A5 . . G5 F#5 . E5 . | F#5 . . . D5 . A4 . | E5 . . F#5 E5 . C#5 . | D5 . E5 . F#5 . G5 . | A5 . . . . . - - ' },
    dungeon: { bpm: 84, chords: 'Dm Bb Gm A Dm C Bb A', arp: 'slow', bass: 'whole', drum: 'k.......h.......', lead: 0.125,
      mel: 'D5 . . . F5 . E5 . | D5 . . . . . - - | Bb4 . . . D5 . C5 . | A4 . . . . . - - | F5 . . . A5 . G5 . | E5 . . . G5 . F5 . | D5 . . . F5 . E5 . | C#5 . . . . . - - ' },
    frost: { bpm: 76, chords: 'Dm Bb F C Dm Gm A A', arp: 'slow', bass: 'whole', drum: '', lead: 0.125,
      mel: 'A4 . D5 . E5 . F5 . | D5 . . . . . - - | F5 . . . E5 . D5 . | C5 . . . . . - - | A4 . D5 . F5 . A5 . | G5 . . . F5 . E5 . | E5 . . . C#5 . E5 . | D5 . . . . . - - ' },
    temple: { bpm: 66, chords: 'Am Em F G Am Em Dm E', arp: 'harp', bass: 'whole', drum: '', lead: 0.5,
      mel: 'E5 . . . G5 . A5 . | G5 . E5 . . . - - | C5 . D5 . E5 . . . | D5 . . . . . - - | A5 . . . G5 . E5 . | G5 . . . D5 . E5 . | D5 . C5 . A4 . . . | B4 . . . . . - - ' },
    battle: { bpm: 152, chords: 'Em C D B Em C Am B', arp: 'up', bass: 'oct8', drum: 'k.h.s.h.k.k.s.hh', lead: 0.25,
      mel: 'E5 . B4 . E5 . G5 . | F#5 . E5 . D5 . E5 . | F#5 . . . A5 . F#5 . | D#5 . . . B4 . . . | G5 . F#5 . E5 . B5 . | A5 . G5 . E5 . C5 . | C5 . D5 . E5 . A5 . | F#5 . . . D#5 . B4 . ' },
    battle2: { bpm: 158, chords: 'Am F G E Am F Dm E', arp: 'up', bass: 'oct8', drum: 'k.hsk.h.k.hsk.hh', lead: 0.25,
      mel: 'A4 . C5 . E5 . A5 . | G5 . F5 . E5 . C5 . | D5 . . . B4 . G4 . | G#4 . B4 . E5 . . . | A5 . G5 . A5 . E5 . | F5 . E5 . D5 . C5 . | D5 . F5 . A5 . D5 . | E5 . . . G#5 . B5 . ' },
    boss: { bpm: 164, chords: 'Dm Bb C A Dm Gm Bb A7', arp: 'up', bass: 'oct8', drum: 'k.hsk.h.k.hsk.ss', lead: 0.5,
      mel: 'D5 . F5 . A5 . G#5 A5 | F5 . . . D5 . Bb4 . | C5 . E5 . G5 . F5 E5 | C#5 . . . E5 . A5 . | D6 . C6 . A5 . F5 . | G5 . A5 . Bb5 . D6 . | C6 . Bb5 . A5 . F5 . | E5 . . . C#5 . A4 . ' },
    final: { bpm: 150, chords: 'Bm G A F# Bm G Em F#', arp: 'up', bass: 'oct8', drum: 'k.hsk.hsk.hsk.ss', lead: 0.25,
      mel: 'F#5 . . . B5 . A5 . | G5 . . . D5 . E5 . | F#5 . E5 . C#5 . A4 . | A#4 . . . C#5 . F#5 . | B5 . . . D6 . C#6 . | B5 . . . G5 . B5 . | A5 . G5 . E5 . G5 . | F#5 . . . . . - - ' },
    victory: { bpm: 132, chords: 'C F G C Am F G C', arp: 'eighth', bass: 'root4', drum: 'k...s...k...s...', lead: 0.5,
      mel: 'G4 C5 E5 G5 . . E5 G5 | A5 . . . F5 . A5 . | G5 . F5 . D5 . B4 . | C5 . . . . . - - | E5 . . . A5 . . . | F5 . A5 . C6 . A5 . | G5 . . . B5 . D6 . | C6 . . . . . - - ' },
  };
  const DRUMS = { k: (t) => { voice(musG, 'sine', 140, t, 0.12, 0.5, { slide: 45, a: 0.002 }) }, s: (t) => noise(musG, t, 0.12, 0.22, 1800), h: (t) => noise(musG, t, 0.04, 0.08, 7000) };

  function compile(name) {
    const S = SONGS[name], step = 60 / S.bpm / 2, toks = S.mel.split(/\s+/).filter(x => x && x !== '|'), chords = S.chords.split(' ').map(chord);
    const bars = chords.length, events = [];
    for (let i = 0; i < toks.length; i++) { const tk = toks[i]; if (tk === '.' || tk === '-') continue; let n = 1; while (toks[i + n] === '.') n++; events.push({ t: i * step, d: n * step, f: hz(midi(tk)), ch: 'lead' }) }
    chords.forEach((c, b) => {
      const t0 = b * 8 * step, tones = c.iv.map(x => c.root + 12 + x);
      if (S.arp === 'harp') { const seq = [...tones, ...tones.map(x => x + 12)]; for (let i = 0; i < 16; i++) { const k = i < 8 ? i % seq.length : (15 - i) % seq.length; events.push({ t: t0 + i * step / 2, d: step * 1.6, f: hz(seq[k]), ch: 'arp', v: 0.05 }) } }
      if (S.arp === 'up') for (let i = 0; i < 16; i++) events.push({ t: t0 + i * step / 2, d: step / 2.2, f: hz(tones[i % tones.length]), ch: 'arp', v: 0.035 });
      if (S.arp === 'eighth') for (let i = 0; i < 8; i++) events.push({ t: t0 + i * step, d: step * 0.8, f: hz(tones[(i % 4 === 3 ? 1 : i % 3)]), ch: 'arp', v: 0.04 });
      if (S.arp === 'slow') for (let i = 0; i < 4; i++) events.push({ t: t0 + i * 2 * step, d: step * 2.5, f: hz(tones[i % tones.length]), ch: 'arp', v: 0.045 });
      const r = c.root - 12;
      if (S.bass === 'whole') events.push({ t: t0, d: 8 * step * 0.95, f: hz(r), ch: 'bass' });
      if (S.bass === 'root4') for (let i = 0; i < 4; i++) events.push({ t: t0 + i * 2 * step, d: step * 1.6, f: hz(i === 2 ? r + 7 : r), ch: 'bass' });
      if (S.bass === 'oct8') for (let i = 0; i < 8; i++) events.push({ t: t0 + i * step, d: step * 0.8, f: hz(i % 2 ? r + 12 : r), ch: 'bass' });
      if (S.drum) for (let i = 0; i < 16; i++) { const k = S.drum[i]; if (k && DRUMS[k]) events.push({ t: t0 + i * step / 2, ch: 'drum', k }) }
    });
    events.sort((a, b) => a.t - b.t);
    return { events, len: bars * 8 * step, lead: S.lead };
  }
  const cache = {};
  let pending = null;
  function play(name) {
    if (cur && cur.name === name) return;
    stop();
    if (!name) return;
    if (!ac) { pending = name; return }
    const song = cache[name] || (cache[name] = compile(name));
    const st = { name, song, start: ac.currentTime + 0.08, idx: 0, loop: 0 };
    cur = st;
    const tick = () => {
      if (cur !== st || !ok()) return;
      const horizon = ac.currentTime + 0.25;
      for (;;) {
        const ev = song.events[st.idx], t = st.start + st.loop * song.len + (ev ? ev.t : song.len);
        if (!ev) { st.loop++; st.idx = 0; continue }
        if (t > horizon) break;
        if (t >= ac.currentTime - 0.05) {
          if (ev.ch === 'lead') voice(musG, song.lead, ev.f, t, ev.d, 0.085, { vib: ev.d > 0.3, r: 0.06 });
          else if (ev.ch === 'arp') voice(musG, 0.125, ev.f, t, ev.d, ev.v);
          else if (ev.ch === 'bass') voice(musG, 'triangle', ev.f, t, ev.d, 0.2);
          else if (ev.ch === 'drum') DRUMS[ev.k](t);
        }
        st.idx++;
      }
    };
    tick(); timer = setInterval(tick, 50);
  }
  function stop() { if (timer) clearInterval(timer); timer = null; cur = null; pending = null }

  /* ---------- sfx ---------- */
  const F = {
    cursor() { voice(sfxG, 0.5, 1320, ac.currentTime, 0.04, 0.06) },
    ok() { const t = ac.currentTime; voice(sfxG, 0.5, 880, t, 0.05, 0.07); voice(sfxG, 0.5, 1320, t + 0.05, 0.07, 0.07) },
    back() { voice(sfxG, 0.5, 520, ac.currentTime, 0.07, 0.06, { slide: 300 }) },
    hit() { const t = ac.currentTime; noise(sfxG, t, 0.12, 0.35, 900, 'lowpass'); voice(sfxG, 'square', 180, t, 0.08, 0.12, { slide: 60 }) },
    crit() { const t = ac.currentTime; noise(sfxG, t, 0.25, 0.45, 1400, 'lowpass'); voice(sfxG, 'sawtooth', 220, t, 0.18, 0.14, { slide: 40 }) },
    miss() { voice(sfxG, 'sine', 900, ac.currentTime, 0.12, 0.06, { slide: 1500 }) },
    fire() { const t = ac.currentTime; noise(sfxG, t, 0.5, 0.4, 600, 'lowpass'); noise(sfxG, t + 0.05, 0.4, 0.2, 2500, 'bandpass') },
    ice() { const t = ac.currentTime; for (let i = 0; i < 5; i++) voice(sfxG, 'sine', 2000 + i * 340, t + i * 0.035, 0.12, 0.05) },
    bolt() { const t = ac.currentTime; noise(sfxG, t, 0.35, 0.45, 3000); voice(sfxG, 'sawtooth', 90, t, 0.3, 0.12, { slide: 40 }) },
    water() { const t = ac.currentTime; noise(sfxG, t, 0.6, 0.3, 500, 'bandpass'); voice(sfxG, 'sine', 400, t, 0.3, 0.08, { slide: 150 }) },
    wind() { noise(sfxG, ac.currentTime, 0.7, 0.3, 1200, 'bandpass') },
    earth() { const t = ac.currentTime; noise(sfxG, t, 0.6, 0.5, 200, 'lowpass'); voice(sfxG, 'triangle', 70, t, 0.5, 0.3, { slide: 35 }) },
    holy() { const t = ac.currentTime; [0, 4, 7, 12, 16].forEach((n, i) => voice(sfxG, 'sine', 660 * Math.pow(2, n / 12), t + i * 0.05, 0.5, 0.06)) },
    shadow() { const t = ac.currentTime; voice(sfxG, 'sawtooth', 160, t, 0.6, 0.1, { slide: 60 }); noise(sfxG, t, 0.5, 0.15, 300, 'lowpass') },
    heal() { const t = ac.currentTime; [0, 7, 12, 19].forEach((n, i) => voice(sfxG, 0.25, 523 * Math.pow(2, n / 12), t + i * 0.07, 0.25, 0.06)) },
    react() { const t = ac.currentTime; voice(sfxG, 0.25, 330, t, 0.3, 0.1, { slide: 1320 }); noise(sfxG, t + 0.1, 0.3, 0.3, 1500) },
    big() { const t = ac.currentTime; noise(sfxG, t, 1.2, 0.5, 120, 'lowpass'); voice(sfxG, 'sawtooth', 55, t, 1.0, 0.2, { slide: 30 }) },
    level() { const t = ac.currentTime; [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => voice(sfxG, 0.25, 523 * Math.pow(2, n / 12), t + i * 0.08, 0.14, 0.07)) },
    chest() { const t = ac.currentTime; [0, 5, 9, 12].forEach((n, i) => voice(sfxG, 0.5, 784 * Math.pow(2, n / 12), t + i * 0.06, 0.12, 0.06)) },
    door() { noise(sfxG, ac.currentTime, 0.2, 0.2, 400, 'bandpass') },
    stepw() { voice(sfxG, 'triangle', 180 + Math.random() * 40, ac.currentTime, 0.035, 0.05) },
    steps() { noise(sfxG, ac.currentTime, 0.07, 0.05, 2500 + Math.random() * 1500, 'bandpass') },
    bell() { const t = ac.currentTime; for (const [m, v] of [[1, .16], [2.76, .06], [5.4, .03]]) voice(sfxG, 'sine', 196 * m, t, 3.5, v, { a: 0.004, r: 3.3 }) },
    encounter() { const t = ac.currentTime; for (let i = 0; i < 6; i++) voice(sfxG, 0.5, 300 + i * 160, t + i * 0.04, 0.06, 0.07); noise(sfxG, t + 0.2, 0.3, 0.2, 1000) },
    ko() { voice(sfxG, 'square', 300, ac.currentTime, 0.5, 0.08, { slide: 60 }) },
    steal() { const t = ac.currentTime; voice(sfxG, 0.25, 1500, t, 0.05, 0.06); voice(sfxG, 0.25, 2000, t + 0.06, 0.08, 0.06) },
  };
  /* ---------- ambience: sparse synthesized sounds under the music ---------- */
  let ambT = null;
  const AMB = {
    wind() { const t = ac.currentTime, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = 'bandpass'; fl.Q.value = 2; fl.frequency.setValueAtTime(300, t); fl.frequency.linearRampToValueAtTime(900 + Math.random() * 500, t + 1.6); fl.frequency.linearRampToValueAtTime(250, t + 3.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 1.4); g.gain.linearRampToValueAtTime(0.0001, t + 3.5); s.connect(fl); fl.connect(g); g.connect(sfxG); s.start(t); s.stop(t + 3.6); return 4 + Math.random() * 5 },
    birds() { const t = ac.currentTime, n = 2 + (Math.random() * 3 | 0), f0 = 2200 + Math.random() * 1400; for (let i = 0; i < n; i++) voice(sfxG, 'sine', f0, t + i * 0.13, 0.08, 0.025, { slide: f0 * (1.25 + Math.random() * .3) }); return 2.5 + Math.random() * 5 },
    bell() { const t = ac.currentTime; for (const [m, v] of [[1, .07], [2.76, .025], [5.4, .012]]) voice(sfxG, 'sine', 196 * m, t, 4, v, { a: 0.005, r: 3.8 }); return 14 + Math.random() * 8 },
    drip() { const t = ac.currentTime, f = 900 + Math.random() * 900; voice(sfxG, 'sine', f, t, 0.09, 0.04, { slide: f * 1.8 }); return 1.5 + Math.random() * 4 },
    hearth() { const t = ac.currentTime; for (let i = 0; i < 3; i++) if (Math.random() < .7) noise(sfxG, t + Math.random() * .4, 0.03, 0.05, 2000 + Math.random() * 3000); return .4 + Math.random() * .9 },
  };
  function ambient(kind) { if (ambT) clearTimeout(ambT); ambT = null; if (!kind || !AMB[kind]) return; const go = () => { let next = 3; try { if (ok()) next = AMB[kind]() } catch (e) {} ambT = setTimeout(go, next * 1000) }; ambT = setTimeout(go, 600) }
  function sfx(n) { if (ok() && F[n]) try { F[n]() } catch (e) {} }
  function tone(m, dur, delay) { if (ok()) voice(sfxG, 'triangle', hz(m), ac.currentTime + (delay || 0), dur, .3) }
  function note(n) { if (ok()) voice(sfxG, 0.25, hz(72 + n), ac.currentTime, .18, .08) }
  return { unlock, play, stop, sfx, ambient, tone, note, setVol, vol, get current() { return cur && cur.name } };
})();
