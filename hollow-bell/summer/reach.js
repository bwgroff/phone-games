/* Skyshard audio: a tiny chiptune sequencer (pulse lead, pulse arps, triangle bass, noise drums)
   plus synthesized sound effects. All music is original. */
const AUD = (() => {
  let ac = null, master, musG, sfxG, noiseBuf, pulse = {}, cur = null, timer = null;
  const vol = { music: 0.75, sfx: 0.7 };
  try { const v = JSON.parse(localStorage.getItem('bell-vol') || 'null'); if (v) Object.assign(vol, v) } catch (e) {}

  function unlock() {
    try {
      if (!ac) {
        try{if(navigator.audioSession) navigator.audioSession.type='playback'}catch{};const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        ac = new A(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
        musG = ac.createGain(); musG.gain.value = vol.music; musG.connect(master);
        sfxG = ac.createGain(); sfxG.gain.value = vol.sfx; sfxG.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        for (const duty of [0.125, 0.25, 0.5]) { const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * duty); pulse[duty] = ac.createPeriodicWave(re, im) }
        if (pending) { const p = pending; pending = null; play(p) }
      }
      if (ac.state !== 'running') ac.resume().catch(()=>{});
    } catch (e) {}
  }
  const ok = () => ac && ac.state === 'running';
  document.addEventListener('visibilitychange', () => { try { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume() } catch (e) {} });
  function setVol(k, v) { vol[k] = v; try { localStorage.setItem('bell-vol', JSON.stringify(vol)) } catch (e) {} if (ac) { (k === 'music' ? musG : sfxG).gain.value = v } }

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
    crossing: {bpm:104,chords:'Dm Bb F C Dm Gm A A',arp:'harp',bass:'root4',drum:'k...h...k.k.h...',lead:0.25,
    mel:'A4 . D5 . . F5 E5 D5 | C5 . Bb4 . D5 . . . | A4 . C5 . F5 . A5 . | G5 . . . E5 . C5 . | D5 . . A4 D5 . F5 . | G5 . F5 . D5 . Bb4 . | A4 . E5 . C#5 . B4 . | A4 . . . . . - -'},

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
  return { ok, unlock, play, stop, sfx, ambient, tone, note, setVol, vol, get current() { return cur && cur.name } };
})();


/* Skyshard maps: legends, people, chests, triggers and the story script.
   Event steps are plain arrays run by Field.run(): ['say', who, text], ['battle', formation, opts], ... */
const L = (tile, walk, extra) => Object.assign({ tile, walk: !!walk }, extra || {});
const ILEG = st => ({ U: L('iup_' + st), H: L('ihood'), '#': L('iwall_' + st), w: L('iwin_' + st), h: L('fireplace'), I: L('ipillar_s'), a: L('ialtar_s'), Z: L('istatue_s'), ',': L(st === 's' ? 'stone' : 'ifloor_' + st, 1), r: L(st === 's' ? 'carpet' : 'irug', 1), C: L(st === 's' ? 'stone' : 'ifloor_' + st, 1),
  B: L('ibed_' + st), t: L('itable_' + st), S: L('ishelf_' + st), k: L('icounter_' + st), b: L('ibarrel_' + st), x: L('icrate_' + st), o: L('iplant_' + st), P: L('save', 1, { save: 1 }), F: L('forge'), A: L('ianvil_d'), R: L('irack_d'), '+': L(st === 's' ? 'stone' : 'ifloor_' + st, 1, { exit: 1 }) });
const LEG = {
  world: { '.': L('grass', 1, { enc: 1 }), ',': L('plains', 1, { enc: 1 }), T: L('forest', 1, { enc: 1 }), '^': L('mountain'), A: L('snowmtn'), '~': L('sea'), '*': L('snow', 1, { enc: 1 }), Y: L('pine', 1, { enc: 1 }),
    '-': L('road', 1, { enc: .5 }), s: L('sand', 1, { enc: 1 }), '|': L('planks', 1), '=': L('bridge', 1), h: L('hills', 1, { enc: 1 }),
    X: L('rocks', 0, { flag: 'rocks_cleared', alt: 'sand' }), B: L('barricade', 0, { flag: 'barricade_open', alt: 'road' }),
    F: L('ntown', 1, { enter: 'frost' }), W: L('wtown', 1, { enter: 'town' }), M: L('wmonk', 1, { enter: 'monastery' }), R: L('wruins', 1, { enter: 'ruins' }), I: L('wtower', 1, { enter: 'spire' }), r: L('water') },
  mine: { '#': L('cavewall'), '.': L('cavefloor', 1, { enc: 1 }), '+': L('exit', 1, { exit: 1 }), P: L('save', 1, { save: 1 }), C: L('cavefloor', 1), c: L('crystal'), R: L('crystal') },
  town: { H: L('hedge'), C: L('cliff'), '=': L('stairs', 1), t: L('towntree'), b: L('barrel'), x: L('crate'), l: L('lamp'), o: L('bush'), g: L('grass', 1), d: L('cobble', 1), W: L('woodwall'), D: L('door', 0, { door: 1 }), S: L('stall'), k: L('counter'), f: L('fence'), '"': L('flowers', 1), u: L('well'), P: L('save', 1, { save: 1 }), '+': L('cobble', 1, { exit: 1 }), '~': L('water'), '|': L('planks', 1), M: L('windmill'), Q: L('fountain'), ':': L('crops'), e: L('fbed'), y: L('post'), _: L('plaza', 1), s: L('pstall'), n: L('pcounter'), i: L('plamp'), j: L('pbarrel') },
  monastery: { T: L('aforest'), c: L('censer'), m: L('maple'), '.': L('stone', 1), g: L('grass', 1), z: L('zen'), r: L('zrock'), '~': L('water'), C: L('cliff'), '=': L('stairs', 1), l: L('slantern'), L: L('glantern'), f: L('flags'), p: L('fpost'), B: L('bell'), Y: L('torii'), q: L('stone'), W: L('woodwall'), D: L('door', 0, { door: 1 }), P: L('save', 1, { save: 1 }), '+': L('stone', 1, { exit: 1 }) },
  frost: { '#': L('ncliff'), D: L('ndoor', 0, { door: 1 }), F: L('nface'), r: L('nrail', 1), s: L('nstair', 1), k: L('cart'), T: L('watertower'), p: L('pipe'), f: L('nfence'), G: L('gate'), q: L('ncobble'), m: L('minemouth', 1, { enter: 'mine' }), '.': L('ncobble', 1), '=': L('ngrate', 1), '*': L('nsnow', 1), W: L('nwall'), b: L('snowbarrel'), c: L('coal'), B: L('boiler'), l: L('nlamp'), x: L('ncrate'), P: L('save', 1, { save: 1 }), '+': L('ncobble', 1, { exit: 1 }) },
  ruins: { o: L('rpillar'), s: L('rstatue'), '#': L('ruinwall'), '.': L('ruinfloor', 1, { enc: 1 }), w: L('water'), v: L('murk', 0, { flag: 'ruins_lever', alt: 'ruinfloor' }), L: L('lever', 0, { flagTile: 'ruins_lever', alt: 'leverdown' }), '(': L('ruinfloor', 1, { enc: 1 }), C: L('ruinfloor', 1), P: L('save', 1, { save: 1 }), '+': L('ruinfloor', 1, { exit: 1 }) },
  spire: { '#': L('metalwall'), '.': L('metal', 1, { enc: 1 }), r: L('redcarpet', 1), G: L('grate', 1, { enc: 1 }), m: L('machine'), o: L('machine'), C: L('metal', 1), P: L('save', 1, { save: 1 }), '+': L('metal', 1, { exit: 1 }) },
};


/* Skyshard core: game state, characters, stats, saving, UI window helpers. */
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const Game = { s: null, mode: 'title', opts: { assist: false, textSpeed: 1, buzz: true } };
function buzz(p) { try { if (Game.opts.buzz !== false && navigator.vibrate && !Game.auto) navigator.vibrate(p) } catch (e) {} }
try { Object.assign(Game.opts, JSON.parse(localStorage.getItem('hollow2-opts') || '{}')) } catch (e) {}
function saveOpts() { try { localStorage.setItem('hollow2-opts', JSON.stringify(Game.opts)) } catch (e) {} }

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
  if(!quiet)for(const [name,,,key,level] of lessons[c.id]||[])if(c.lv===level)
   msgs.push(cname(c.id)+' learned '+name+'!')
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
function gainAP(){return []}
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
  if (S.party.length < 4) S.party.push(id);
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
const SAVE_KEY = window.book ? 'reach-'+book.id+'-v'+book.version : 'hollow2-save';
function saveGame() { try { Game.s.savedAt = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(Game.s)); return localStorage.getItem(SAVE_KEY) !== null } catch (e) { return false } }
function savedLabel() { const t = Game.s && Game.s.savedAt; if (!t) return 'Not saved yet'; const d = new Date(t); return 'Saved ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + (Date.now() - t > 864e5 ? ' ' + d.toLocaleDateString() : '') }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY) } catch (e) { return false } }
function loadGame() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.roster) { for (const k in s.inv || {}) if (!DB.ITEMS[k]) delete s.inv[k]; for(const c of Object.values(s.roster))if(c.equip?.relic==='ring')c.hp=Math.min(c.hp,stats(c).mhp); Game.s = s; return true } } catch (e) {} return false }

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
      const leave=[...box.querySelectorAll('button')].find(btn=>/^(Back|Close|Cancel)$/.test(btn.textContent.trim()))
      if(leave)leave.dataset.dismiss='yes'
      for(const b of box.querySelectorAll('.desc'))if(b.textContent.startsWith('Auto-perform timed'))b.textContent='Skip timed techniques and score two successes.'
      if (Game.auto && items.length) setTimeout(() => { const f = items.find(i => !i.disabled); w.remove(); res(f ? (f.value !== undefined ? f.value : f.label) : null) }, 5);
    });
  },
  pfURL(id) { UI._pf = UI._pf || {}; if (UI._pf[id]) return UI._pf[id]; const [c, x] = GFX.canvas(16, 18); x.drawImage(GFX.person(DB.CHARS[id].spr, 0, 0), 0, 1,16,24); return UI._pf[id] = c.toDataURL() },
  toast(text, ms) { const old = document.getElementById('toast'); if (old) old.remove(); const t = UI.el('div', 'win', esc(text)); t.id = 'toast'; setTimeout(() => t.remove(), ms || 1800) },
  banner(text) { const b = UI.el('div', 'win', esc(text)); b.id = 'areaName'; setTimeout(() => b.remove(), 2700) },
};


/* Skyshard field: tile maps, tap-to-move, people, chests, encounters, and the event script runner. */
const Field = {
  map: null, px: 0, py: 0, dir: 0, path: [], moveT: 0, from: null, busy: false, frame: 0, t: 0, S: 2,

  enter(id, x, y, dir, quiet) {
    const S = Game.s, M = MAPS[id];
    // Saves on the former eastern road or headland land at the port gate.
    if(id==='world'&&x>=28&&y>=12&&y<=17&&M.rows[y]?.[x]==='~')[x,y]=[28,15]
    if(M.quarter)[x,y]=Quarters.landing(M,x,y)
    if(M.arrival&&M.rows[y]?.[x]==='@')[x,y]=M.arrival

    this.pending=null;this.map = M; S.map = id; this.px = S.x = x; this.py = S.y = y; this.trail = []; this.dir = S.dir = dir || 0; this.path = []; this.from = null;
    { const [bx, by] = [[0, -1], [0, 1], [1, 0], [-1, 0]][this.dir] || [0, 1]; this.trail = []; let cx = x, cy = y; for (let i = 0; i < 3; i++) { const c = this.cell(cx + bx, cy + by); if (c && c.walk && !c.L.exit && !c.L.door && !c.L.enter) { cx += bx; cy += by } this.trail.push([cx, cy, this.dir]) } }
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
        if (!this.cell(nx,ny).L.door && !this.cell(nx,ny).L.exit && !this.cell(nx,ny).L.enter && prev.size < 6000) q.push([nx, ny]);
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
    this.t += dt; if(this.busyFade)return;
    if (this.busy || Game.mode !== 'field') return;
    this.npcLife(dt);
    if (this.from) {
      this.moveT += dt / .124;
      if (this.moveT >= 1) { this.from = null; brewStep();this.arrive() } return;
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
    if (c.L.enter) { const dest=MAPS[c.L.enter].entry||c.L.enter,d=MAPS.world.doors[dest]; this.path = []; AUD.sfx('door'); await this.fadeOut(); return this.enter(dest, d[0], d[1], d[2]) }
    if (c.L.door && M.links) { const l = M.links[this.px + ',' + this.py]; if (l) {
      this.path=[]
      if(M.returnBridge&&!S.flags[M.returnBridge]){
       S.flags[M.returnBridge]=1
       await this.run([['sfx','door'],['say','','The stones behind you rise out of the water. A causeway now leads straight back to the entrance.']])
      }
      AUD.sfx('door');await this.fadeOut()
      return this.enter(l[0],l[1],l[2],l[3],!MAPS[l[0]].passage&&!M.level)
    } }
    if (c.L.exit) { const e = M.exitTo; this.path = []; AUD.sfx('door'); await this.fadeOut(); return this.enter(e[0], e[1], e[2], e[3], e[4]) }
    const trg = (M.triggers || []).find(t => t.x === this.px && t.y === this.py && !(t.once && S.flags[t.once]));
    if (trg) { this.path = []; await this.run(typeof trg.steps === 'string' ? EVENTS[trg.steps] : trg.steps); return }
    if (c.L.save && !this.path.length && !Game.auto) { this.busy = true; const v = await UI.choose('Save point', [{ label: 'Save your journey', value: 'save', right: savedLabel() }, { label: 'Orin’s still', value: 'still' }], { style: { position: 'absolute', left: '10%', right: '10%', top: '30%' } }); this.busy = false; if (v === 'save') await Menu.save(); if (v === 'still') { Game.mode = 'menu'; await Menu.still(); Game.mode = 'field' } }
    // encounters
    if (c.L.enc && (M.zone || M.zones) && S.flags.intro) {
      const cleared=M.root&&S.flags[({mine:'drill',spire:'mint',ruins:'won'})[M.root]]
      S.encSteps -= c.L.enc*(cleared ? .56 : 1);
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
        if(op==='freight'){await Campaign.freight();return}
        if(op==='scene'){await Campaign.play(a);return}
        else if(op==='bell'){if(await bellEvent(a)===false)return}
        else if (op === 'say') await UI.say(a, b);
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
    this.update(dt); guide();
    const T = 16 * this.S, cam = this.cam(); let ox = cam.x, oy = cam.y;
    if (this.shakeT > 0) { this.shakeT -= dt; ox += rand(-6, 6); oy += rand(-6, 6) }
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const x0 = Math.floor(ox / T), y0 = Math.floor(oy / T) - 1, x1 = Math.ceil((ox + W) / T), y1 = Math.ceil((oy + H) / T) + 1, fr = (this.t * 2 | 0) % 2;
    const vault=M.id==='ruins'||M.depths
    if(vault)VaultArt.draw(ctx,M,T,ox,oy,this.t)
    const WATER = new Set(['sea', 'water', 'murk']), wet = (x, y) => { const c = this.cell(x, y); return !c || WATER.has(c.tile) || c.tile === 'bridge' || c.tile === 'vbridge' || c.tile === 'planks' };
    const tall = [];
    const GRASSY = new Set(['grass', 'plains', 'hills', 'forest', 'mountain', 'town', 'monastery', 'tower', 'well', 'fence', 'sign', 'bush', 'towntree', 'wtown', 'wtower', 'maple', 'aforest']);
    const LANDEDGE = new Set(['grass', 'plains', 'hills', 'forest', 'road', 'mountain', 'snow', 'pine', 'town', 'monastery', 'tower', 'cave', 'wtown', 'wtower', 'snowmtn']);
    const houses = this.houses(), lamps = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = this.cell(x, y); if (!c) continue; const sx = x * T - ox, sy = y * T - oy;
      const nz = (Math.sin(x * .37 + y * .21) + Math.sin(x * .13 - y * .29 + 1.7) + Math.sin((x + y) * .19 + .4)) / 3, v = GRASSY.has(c.tile) ? (nz < -.25 ? 0 : nz > .3 ? 2 : 1) : (x * 7 + y * 13) % 3;
      if(vault){
        if(!['@','!'].includes(c.ch)&&['crystal','save','lever','leverdown','machine'].includes(c.tile)){
          const img=GFX.prop(c.tile,v,fr)
          if(img)tall.push({x,y,img,prop:1})
          else ctx.drawImage(GFX.tile(c.tile,v,fr),sx,sy,T,T)
          if(['crystal','machine','save'].includes(c.tile))lamps.push([x,y,c.tile])
        }
        if(this.chestAt(x,y))tall.push({x,y,isChest:1,open:!!Game.s.flags['chest:'+M.id+':'+x+','+y]})
        continue
      }
      if (houses.cells.has(x + ',' + y)) { ctx.drawImage(GFX.tile(M.night ? 'ncobble' : 'grass', 1), sx, sy, T, T); continue }
      if (GFX.isWall(c.tile)) { const below = this.cell(x, y + 1); if(M.depths&&(!below||GFX.isWall(below.tile)))continue; ctx.drawImage(GFX.wallTile(c.tile, !below || GFX.isWall(below.tile), v), sx, sy, T, T); continue }
      ctx.drawImage(GFX.tile(c.tile, v, GFX.ANIM.has(c.tile) ? fr : 0), sx, sy, T, T);
      if(M.id==='ruins'&&c.tile==='ruinfloor'){
       const a=ctx.createRadialGradient(sx+T/2,sy+T/2,1,sx+T/2,sy+T/2,T*.72)
       a.addColorStop(0,'#182e3950');a.addColorStop(1,'#06141b70')
       ctx.fillStyle=a;ctx.fillRect(sx,sy,T,T)
       if((x+y*7)%5===0){ctx.save();ctx.translate(sx+T/2,sy+T/2);ctx.rotate(.785);ctx.strokeStyle='#b7955e88';ctx.strokeRect(-6,-6,12,12);ctx.restore()}
      }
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
    if(M.quarter)Quarters.draw(ctx,M,T,ox,oy,this.t,tall)
    if (this.prints) for (const p of this.prints) { if (p.map !== M.id) continue; p.t -= dt || .016; if (p.t <= 0) continue; const q = this.S, sx = p.x * T - ox, sy = p.y * T - oy, v = p.dir < 2; ctx.fillStyle = 'rgba(90,110,150,' + Math.min(.5, p.t / 8) + ')';
      if (v) { ctx.fillRect(sx + T * (p.f ? .3 : .55), sy + T * .25, q * 2, q * 3); ctx.fillRect(sx + T * (p.f ? .55 : .3), sy + T * .65, q * 2, q * 3) } else { ctx.fillRect(sx + T * .25, sy + T * (p.f ? .4 : .62), q * 3, q * 2); ctx.fillRect(sx + T * .62, sy + T * (p.f ? .62 : .4), q * 3, q * 2) } }
    for (const h of houses.list) if (h.y1 >= y0 && h.y0 <= y1 + 2) tall.push({ y: h.y1, x: h.x0, img: GFX.house(h.w, h.h, h.roof, h.kind, h.door), house: 1 });
    if(!vault)for(const spot of M.spots||[])tall.push({...spot,landmark:true})
    for (const ba of (M.bossArt || [])) { if (Game.s.flags[ba.unless] || !DB.ENEMIES[ba.id]) continue; const E = DB.ENEMIES[ba.id]; tall.push({ y: ba.y, x: ba.x, boss: ba, img: GFX.monster(E.tpl, E.pal, 64) }) }
    for (const n of this.npcs()) { const k = n.from ? Math.min(1, n.mt) : 1, nx = n.from ? n.from[0] + (n.x - n.from[0]) * k : n.x, ny = n.from ? n.from[1] + (n.y - n.from[1]) * k : n.y; tall.push({ npc: n, y: ny, x: nx, img: GFX.person(typeof n.spr === 'string' ? DB.CHARS[n.spr].spr : n.spr, n.dir || 0, n.from ? (k < .5 ? 1 : 0) : ((this.t * 1.2 | 0) % 2 && n.idle ? 1 : 0)), person: 1 }) }
    const lead = Game.s.party[0] || 'sera';
    if (M.id !== 'world') for (let i = 1; i < Math.min(4, Game.s.party.length); i++) { // party followers trail the leader
      const tr = this.trail || [], to = tr[i - 1], fr = tr[i] || to; if (!to) continue; const mv = !!this.from, k = mv ? this.moveT : 1, fx = mv ? fr[0] + (to[0] - fr[0]) * k : to[0], fy = mv ? fr[1] + (to[1] - fr[1]) * k : to[1];
      const dx = to[0] - fr[0], dy = to[1] - fr[1], dir = dy > 0 ? 0 : dy < 0 ? 1 : dx < 0 ? 2 : dx > 0 ? 3 : to[2], id = Game.s.party[i]; if (!DB.CHARS[id]) continue;
      tall.push({ y: fy - .01 * i, x: fx, img: GFX.person(DB.CHARS[id].spr, dir, mv ? (k < .5 ? (this.frame ^ (i & 1))+1 : 0) : 0), person: 1 }) }
    tall.push({ y: this.ry, x: this.rx, img: GFX.person(DB.CHARS[lead].spr, this.dir, this.from ? (this.moveT < .5 ? this.frame+1 : 0) : 0), person: 1, me: 1 });
    tall.sort((a, b) => a.y - b.y || (a.person ? 1 : 0) - (b.person ? 1 : 0));
    for (const o of tall) {
      const sx = Math.round(o.x * T - ox), sy = Math.round(o.y * T - oy);
      try {
      if(o.district){Quarters.paint(ctx,o,sx,sy,T,this.t);continue}
      if(o.landmark){paintPlace(ctx,o,sx,sy,T,this.t);continue}
      if (o.boss) { const w = o.boss.w * T, bob = Math.round(Math.sin(this.t * 2 + o.x) * this.S * 1.5); ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(sx + T / 2, sy + T * .9, w * .35, T * .18, 0, 0, 7); ctx.fill(); ctx.drawImage(o.img, Math.round(sx + T / 2 - w / 2), Math.round(sy + T - w + bob), w, w); continue }
      if (o.isChest) { this.drawChest(ctx, sx, sy, T, o.open); if (!o.open) { const ph = (this.t * 1.3 + o.x * .7) % 2.4; if (ph < .6) { const a = Math.sin(ph / .6 * Math.PI), q = this.S, cx = sx + T * .72, cy = sy + T * .2; ctx.fillStyle = 'rgba(255,248,200,' + a + ')'; ctx.fillRect(cx - q * 2 * a, cy, q * 4 * a + q, q); ctx.fillRect(cx, cy - q * 2 * a, q, q * 4 * a + q) } } continue }
      if (!o.img) continue;
      if (o.person) { const gc = o.me && this.cell(this.px, this.py), deep = gc && (gc.tile === 'forest' || gc.tile === 'pine' || gc.tile === 'aforest');
        if (!deep) { ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(sx + T / 2, sy + T - this.S * 1.5, T * .34, this.S * 2, 0, 0, 7); ctx.fill() } const walk=o.me?this.from:o.npc?o.npc.from:this.from, lift=walk?Math.abs(Math.sin(this.t*24))*this.S:Math.sin(this.t*3+o.x)*.5*this.S;
        const scale=this.personScale||1, pw=Math.round(T*scale), ph=Math.round(T*1.5*scale+(walk?0:lift));
        ctx.drawImage(o.img,Math.round(sx+(T-pw)/2),Math.round(sy+T-this.S-(walk?lift:0))-ph,pw,ph);
        if (o.npc && o.npc.emote && o.npc.emote.t > 0) { const e = o.npc.emote; e.t -= dt || .016; const q = this.S, bx = sx + T * .55, by = sy - T * .95 - Math.max(0, (e.t - 1.6)) * T * 2; ctx.globalAlpha = Math.min(1, e.t * 3); ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, q * 9, q * 8); ctx.fillRect(bx + q, by + q * 8, q * 2, q * 2); ctx.strokeStyle = '#1a1424'; ctx.lineWidth = q; ctx.strokeRect(bx, by, q * 9, q * 8); ctx.fillStyle = e.ch === '♥' ? '#e83a5a' : '#1a1424'; ctx.font = 'bold ' + (q * 7) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(e.ch, bx + q * 4.5, by + q * 6.6); ctx.textAlign = 'left'; ctx.globalAlpha = 1 }
        if (deep && !this.from) { const pr = GFX.prop(gc.tile, (this.px * 7 + this.py * 13) % 3, 0); if (pr) { const pw = pr.width / 16 * T, ph = pr.height / 16 * T, cut = ph * .42; ctx.drawImage(pr, 0, pr.height * (1 - .42), pr.width, pr.height * .42, Math.round(this.px * T - ox - (pw - T) / 2), Math.round(this.py * T - oy + T - cut), pw, cut) } }
        continue }
      if (o.sails) { const pw = o.img.width / 16 * T; ctx.drawImage(o.img, Math.round(sx + T / 2 - pw / 2), Math.round(sy + T - 44 / 16 * T - pw / 2), pw, pw); continue }
      if (o.house) { const hh = o.img.height / 16 * T; ctx.drawImage(o.img, sx, sy + T - hh, o.img.width / 16 * T, hh); continue }
      const pw = o.img.width / 16 * T, ph = o.img.height / 16 * T; ctx.drawImage(o.img, Math.round(sx - (pw - T) / 2), Math.round(sy + T - ph), pw, ph);
      } catch (e) { console.error(e) } // one bad sprite must never hide the rest of the scene
    }
    if(M.id==='ruins'){
      ctx.save()
      for(let j=0;j<90;j++){let x=((j*137+this.t*6)%W),y=(j*89+H-this.t*11%H)%H;ctx.fillStyle='rgba(114,248,227,'+(.42+.35*Math.sin(this.t+j))+')';ctx.fillRect(x,y,2,2)}
      ctx.restore()
    }
    if(M.quarter)Quarters.air(ctx,M,T,ox,oy,this.t)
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
    if (M.id === 'world') { const NAMES = { F: 'Frostmere', W: 'Saltwind', M: 'Cinderwick', R: 'Bellvault', I: 'Ironspire' }; ctx.font = '600 12px system-ui,sans-serif'; ctx.textAlign = 'center';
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
    if (M.glow === 'cave') { const g = ctx.createRadialGradient(px, py, T * 1.6, px, py, T * 5.5); g.addColorStop(0, 'rgba(4,4,16,0)'); g.addColorStop(1, 'rgba(4,4,16,.29)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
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
    if (false) {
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

};
addEventListener('load',()=>Main.boot());
function generate(seed){
 let z=seed>>>0,rand=n=>{z=(Math.imul(1664525,z)+1013904223)>>>0;return Math.floor(z/4294967296*n)}
 let route=[1,2,3];let a=route.splice(rand(3),1)[0],b=route.splice(rand(2),1)[0],c=route[0]
 let plot=[
 ['The Borrowed Hour','Every clock in the valley has struck five four times. The sun still hasn’t risen.','My father died just before sunrise. I rang the bell to have one more hour with him. Every time we get to the end, the hour starts over.','Let the morning come','Give them one last minute','The sun rises. Across the valley the clocks strike six.','The hands pause just long enough for a goodbye. Then the sun rises.'],
 ['Choir of Glass','The children have been singing the same tune since midnight. They can’t stop long enough to eat or sleep.','My little brother was feverish. I asked the bell to sing him to sleep. He’s asleep now, but every other child in the valley has to keep singing.','Wake the boy','Let Linn take their place','The singing stops. Somewhere below, a little boy wakes up and asks for water.','Linn sings the last verse alone. By morning the children can speak again. Linn can barely whisper.'],
 ['The Last Crossing','The morning ferry brought back people who died years ago. Now some of the living are fading away.','I rang the bell to bring my sister home. A whole ferry came back with her. The ferryman wants one of us for every passenger.','Send the ferry back','Trade Linn’s memories','The families on the pier say their goodbyes. As the boat pulls away, the missing townspeople reappear.','The ferryman accepts the bargain. Everyone comes home. Linn walks past her mother on the pier without recognizing her.']
 ][rand(3)]
 return {a,b,c,plot,clue:['a brass key','a spare key','an iron key'][rand(3)],weak:rand(2),flip:rand(2),boss:['Gilt Moth','Moon Moth','Cinder Moth'][rand(3)]}
}

// The Hollow Bell • Reach campaign. Shared Skyshard rendering and rules, isolated save.
const MAPS={}, EVENTS={}, towns=['The Reach','Cinderwick','Frostmere','Saltwind','Bellvault'],folk=['','Ivo','Sister Edda','Pip'], ids=['world','monastery','frost','town','ruins'], sites=[[19,15],[9,15],[19,6],[29,15],[19,24]]
let q
for(const [id,name,hair,cloth] of [['sera','Linn','#77e3ea','#833399'],['kael','Rook','#ed6e3b','#15537c'],['mira','Nell','#ffca70','#29806d']]){
 const c=DB.CHARS[id];c.name=name;c.role=({sera:'Lightweaver',kael:'Duelist',mira:'Clockmaker'})[id];Object.assign(c.spr,{hair,cloth})
}
Object.assign(DB.TUNE,{hp:1.85,dmg:1.25,bossDmg:1.48,bossHp:1.45})
DB.TECHS.sunder.lv=3;DB.TECHS.aegis.lv=4
DB.ENEMIES.ironmaw.name='The Mainspring'
DB.ENEMIES.lancer.name='Glass lancer'
DB.ENEMIES.trooper.name='Tin pilgrim'
DB.ENEMIES.scout.name='Bell keeper'
DB.FORMATIONS.ruins=[['crab','thorn'],['eel','wolf'],['wisp','wisp']]
const say=(who,line)=>['say',who,line]
function grid(w,h,fn){return Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>fn(x,y)))}
function map(id,tiles,leg,extra){MAPS[id]={id,rows:tiles.map(r=>typeof r==='string'?r:r.join('')),leg,...extra}}
function person(id,x,y,cloth,talk,wander=0){return {id,x,y,dir:0,spr:{hair:['#ffc880','#b37658','#fff2bc'][x%3],cloth,boot:'#472a3a',pants:'#25213a',belt:1},talk,wander,still:!wander}}
function build(seed){
 q=generate(seed)
 let z=seed,roll=n=>((z=(Math.imul(z,1664525)+1013904223)>>>0)>>>8)%n
 const tiles=grid(39,31,(x,y)=>{
 let dx=x-19,dy=y-15,r=Math.hypot(dx*.8,dy)
 if(r>13.6+roll(4)*.53)return '~'
 if(r>13.2)return y<9?'*':'s'
 if(y<9+2*Math.sin(x*.48)+roll(3))return roll(5)?roll(3)?'*':'Y':'A'
 if(x===24+Math.round(1.5*Math.sin((y-15)/3))||y===20+Math.round(1.6*Math.sin((x-19)/3)))return 'r'
 if(Math.cos(x*.75)+Math.sin(y*.83)+roll(5)/5>1.82)return '^'
 return Math.cos(x*.55-y*.34)+roll(6)*.25>1.12?'T':roll(7)?roll(4)?'.':',':'h'
 })
 // The pass, the ridge road and the two river crossings.
 const route=(...points)=>{
 let [x,y]=points[0]
 for(let [a,b] of points){
 do{tiles[y][x]=tiles[y][x]==='r'?(a===x?'|':'='):'-'
 if(x===a&&y===b)break
 if(x!==a)x+=Math.sign(a-x);else y+=Math.sign(b-y)
 }while(true)
 }}
 route([9,15],[12,15],[12,13],[16,13],[16,15],[29,15])
 route([19,6],[19,10],[20,10],[20,12],[19,12],[19,18],[18,18],[18,22],[19,22],[19,24])
 tiles[15][24]='=';tiles[20][18]='|'
 // The port sits on a point at the head of a tidal inlet.
 for(const [y,lo,hi] of [[12,33,34],[13,31,35],[14,30,38],[15,30,38],[16,29,38],[17,30,32]]){
  for(let x=lo;x<=hi;x++)tiles[y][x]='~'
 }
 tiles[16][27]='.';tiles[16][28]='s';tiles[14][29]='s';tiles[13][30]='s'
  sites.forEach(([x,y],i)=>{tiles[y][x]='-MFWR'[i]})
 map('world',tiles,LEG.world,{name:'The Reach',music:'crossing',canSave:true,doors:{monastery:[10,16,1],town:[10,16,1],frost:[10,16,1],ruins:[10,18,1]},zone:'plains',zones:[[0,0,38,10,'snow'],[0,11,13,18,'hills']],rate:[21,30]})
 // Each town has an independent street plan, service doors and a local errand.
 for(let i=1;i<=3;i++){
 const id=ids[i],fire=i===1,snow=i===2,port=i===3
 const road=port?'d':'.'
 const music=['','temple','frost','town'][i],spots=[],links={},objs=[],chests={},npcs=[]
 const a=grid(39,36,(x,y)=>port?'~':(!x||x===38||!y||y===35)?snow?'#':'T':road)
 const layouts=[
 null,
 [[10,28],[23,14],[7,23],[25,19],[8,13],[24,10],[6,8],[27,24],[11,18],[21,16]],
 [[17,28],[12,9],[22,26],[6,16],[12,7],[23,17],[28,8],[8,25],[17,15],[19,24]],
 [[8,28],[26,19],[6,19],[15,12],[28,12],[26,25],[6,6],[17,19],[10,14],[12,21]]
 ][i]
 const [start,lead,inn,forge,site,detail,loot,cache,kid,seller]=layouts
 const [sx,sy]=start
 const base=4*(i-1)
 function place([x,y],cell,size,title,door){
 spots.push({x,y,cell,size,title})
 if(door)links[[x,y]]=[id+door,5,6,1]
 }
 place(inn,base,5,'Inn','Inn');place(forge,base+1,5,port?'Bazaar':'Forge','Forge')
 place(site,base+2,snow?7:5,['','Mill','Cathedral','Beacon'][i])
 place(detail,base+3,5,['','Clockworks','Fountain',''][i])
 const errand='found'+i,paid='paid'+i
 const [ask,found,thanks]=[
 [],['My ring slipped off while I was working at the mill. Could you look under the wheel on the west bank?','You find a wedding ring caught between the spokes.','That’s my ring! I’ve spent half the morning searching the river.'],
 ['My brother hid his music somewhere in the cathedral. He used to fold the sheets into little birds. Will you look for one?','A paper swallow rests on the cathedral steps. A single bar of music runs across its wings.','I remember this hymn. He used to whistle the high notes because he couldn’t reach them.'],
 ['My father left his logbook at the lighthouse. The long pier north of here leads out to it.','A salt-stiff logbook. The last page is a drawing of a little girl fishing off the pier.','That was my first catch. He drew it twice its size.']
 ][i]
 const friend=['','Mara','Ansel','Bea'][i]
 objs.push({x:site[0],y:site[1],steps:[['if',errand,[say('',found)],[say('',found),['flag',errand],say('Linn','We should bring this to '+friend+' by the south gate.')]]]})
 if(!port)objs.push({x:detail[0],y:detail[1],steps:[say('',fire?'You rest on the bench beneath the clock.':'The fountain is dry for winter. You warm your hands on the steam pipe under the rim.'),['heal'],say('','HP and MP restored.')]})
 const citizen=(key,[x,y],cloth,lines,walk=0)=>{npcs.push(person(key,x,y,cloth,lines,walk))}
 citizen('lead',lead,'#bb3549',[['bell',i]])
 citizen('child',kid,'#4281a6',[say('Child',['','My dad works at the mill. I get to pull the whistle on Saturdays.','Watch out on the stairs. I slipped twice this morning.','Don’t leave your lunch on the pier. The gulls got mine.'][i])],2)
 citizen('seller',seller,'#398768',[say('Apothecary','Supplies for the road?'),['shop','frostItems']])
 citizen(friend,[sx-1,sy-1],'#9a5da9',[['if',paid,[say(friend,thanks)],[['if',errand,[say(friend,thanks),['give','hipotion',2],['gold',75],['flag',paid],say('','Received 75 crowns.')],[say(friend,ask)]]]]])
 citizen('porter',[sx+2,sy-3],'#89684a',[say('Porter',['','Cross the canal at either bridge. Ivo works just south of the clock.','Take the west stairs, then the north stairs to the cathedral. Sister Edda keeps watch there.','Pip is counting cargo on the east jetty. Follow the market down to the sea.'][i])])
 citizen('regular',[[0,0],[29,11],[26,9],[13,18]][i],'#497b95',[say(['','Timekeeper','Organist','Fishwife'][i],['','At noon I set every clock in town by the length of that chimney’s shadow.','I give lessons in the chapel. You can hear the organ all the way down the hill.','My son takes his boat out at dawn. If you want fresh fish, come by early.'][i])],2)
 for(const [x,y] of [loot,cache]){chests[[x,y]]={item:x===loot[0]?'hipotion':['','ether','icegem','firegem'][i],n:2}}
 const [wx,wy]=sites[i]
 MAPS.world.doors[id]=[sx,33,1]
 map(id,a,{...LEG[id],'~':L('water'),'|':L('planks',1),'^':L('pine'),Z:L(snow?'nsnow':port?'cobble':'grass')},{name:towns[i],music,amb:fire?'bell':snow?'wind':'birds',night:snow,dusk:fire,warm:port,ambient:fire?'leaf':port?'butterfly':null,canSave:true,exitTo:['world',wx+(fire?1:port?-1:0),wy+(snow?1:0),0],npcs,links,spots,chests,objs,lead})
 Quarters.build(MAPS[id],i)
 for(let inn of [true,false]){
 const st=snow?'n':'d'
 map(id+(inn?'Inn':'Forge'),['#UUUUHUUUU#','##w##h##w##',inn?'#B,B,,,S,o#':'#R,,A,,,R,#','#,,,,r,,,,#','#,,,,r,,t,#','#o,,,r,,,,#','#,,,,r,,,,#','#####+#####'],ILEG(st),{name:inn?'The Lantern':'Brass & Bone',inside:st,music,amb:'hearth',exitTo:[id,...(inn?layouts[2]:forge).map((n,j)=>n+j),0],npcs:[person('keeper',5,3,'#499a82',inn?[say('Host','Two beds and a hammock. Breakfast if the chickens cooperate.'),['inn',15]]:[['shop','thornGear']])]})
 }
}
 // Bellvault: two galleries around a flooded nave, linked by a retracting catwalk.
 const v=grid(37,35,(x,y)=>x<2||x>34||y<2||y>32?'#':'w')
 const deck=(x,y,w,h,ch='.')=>{for(let j=y;j<y+h;j++)v[j].fill(ch,x,x+w)}
 deck(13,25,11,8);deck(17,32,3,3);deck(17,34,3,1,'+')
 deck(5,27,25,2,'b');deck(14,26,9,4)
 deck(3,20,7,10);deck(8,16,2,7,'b');deck(4,14,8,4)
 deck(4,8,2,7,'b');deck(2,4,9,7)
 deck(25,24,9,7);deck(30,15,2,10,'b');deck(24,13,10,5)
 deck(24,8,2,6,'b');deck(23,5,11,5)
 deck(11,15,14,2,'j');deck(15,14,7,5)
 deck(17,10,3,4,'v');deck(17,19,3,6,'v')
 deck(14,3,8,7);deck(17,9,3,1)
 deck(10,21,4,2,'b');deck(12,20,3,4)
 const spots=[]
 function ruin(x,y,cell,size){spots.push({x,y,cell,size});deck(x-(size>>1),y-size+1,size,size,'Z')}
 ruin(18,7,12,7);ruin(5,7,15,5);ruin(30,8,14,5)
 for(const [x,y] of [[14,26],[22,26],[4,24],[9,13],[27,13],[33,27],[13,7],[23,7]])ruin(x,y,13,3)
 for(const [x,y] of [[7,20],[11,17],[17,18],[19,14],[26,25],[21,31],[15,31],[33,15]])v[y][x]='c'
 const first=q.flip?30:5
 v[9][5]=first===5?'L':'K';v[9][30]=first===30?'L':'K'
 v[30][19]='P';v[17][18]='P'
 const leg={...LEG.ruins,Z:L('ruinfloor'),b:L('grate',1,{enc:.6}),c:L('crystal'),j:L('murk',0,{flag:'first',alt:'grate'}),v:L('murk',0,{flag:'opened',alt:'grate'}),L:L('lever',0,{flagTile:'first',alt:'leverdown'}),K:L('lever',0,{flagTile:'opened',alt:'leverdown'})}
 MAPS.world.doors.ruins=[18,32,1]
 map('ruins',v,leg,{name:'Bellvault · The drowned nave',spots,music:'dungeon',amb:'drip',glow:'ruins',zone:'ruins',rate:[30,41],exitTo:['world',19,23,1],chests:{'3,28':{item:'hipotion',n:3},'33,30':{item:'ether',n:3},'13,21':{item:'runeblade'},'18,15':{item:'hipotion',n:2}},objs:[5,30].map(x=>({x,y:9,steps:[['bell',x===first?'first':'second']]})),triggers:[{x:18,y:9,once:'won',steps:[['bell','final']]}],bossArt:[{x:18,y:8,id:'warden',unless:'won',w:3}]})
 const boss=['rourke','vorn2','siphon'][['The Borrowed Hour','Choir of Glass','The Last Crossing'].indexOf(q.plot[0])]
 DB.ENEMIES.warden={...DB.ENEMIES[boss],name:({'rourke':'The Hour Thief','vorn2':'Glass Cantor','siphon':'The Ferryman'})[boss],hp:2150,str:30,mag:25,def:14,mdef:12,spd:12,xp:500,gold:500,ap:12,aegis:false,weak:[q.weak?'ice':'fire'],absorb:[],immune:[],resist:[],skills:[['attack',3],['flamelance',1]]}
}
function targetSite(){return [q.a,q.b,q.c,4][Game.s.chapter]||4}
function objective(){
 const s=Game.s,i=targetSite(),m=ids.indexOf(s.map)
 if(s.flags.won)return 'Epilogue · '+q.plot[0]
 if(m===0){
 const [x,y]=sites[i],dx=x-Field.px,dy=y-Field.py
 return (Math.abs(dx)>Math.abs(dy)?dx>0?'East →':'← West':dy>0?'↓ South':'↑ North')+' · '+towns[i]
 }
 if(m<0)return Field.map.passage?'Stairs · return to town':'South door · return outside'
 if(m!==i)return 'South exit · seek '+towns[i]
 if(i!==4)return compass(localGoal())+' '+folk[i]+' · red coat'
 return compass(localGoal())+' '+(s.flags.opened?'Central bridge':(!!q.flip!==!!s.flags.first?'East':'West')+' lever')
}
function guide(){
 const s=Game.s
 let b=$('#guide')
 if(Game.mode!=='field'||Field.busy){if(b)b.remove();return}
 if(!b){b=UI.el('button','win fbtn');b.id='guide';b.onclick=()=>Field.run([say('Journal',q.plot[0]+' • '+s.seed+'\n'+objective()+'. '+(['Tap a path to walk or drag to steer. Tap people and doors.','Carry '+q.clue+' to '+folk[q.b]+'.','Ask '+folk[q.c]+' about the key.','In Bellvault, cross the outer bridges to the two levers. Tap each in order.'][s.chapter]||s.end)),say('Combat','Flame and Frost shatter a foe. Rain then Frost freezes it. Reactions earn two Chime notes. Strike restores 3 MP and adds one note. Use two notes to stop a charge, or three for Refrain or Finale.')])}
 let t=objective();if(b.textContent!==t)b.textContent=t
}
const motif=(last=74)=>[69,74,77,last].forEach((n,i)=>n&&AUD.tone(n,1.1,[0,.36,.88,1.62][i]))
function variation(){return ['The Borrowed Hour','Choir of Glass','The Last Crossing'].indexOf(q.plot[0])}
const witnesses=[
 ['The mill whistle has blown twelve times. The night shift can’t leave until morning.','I watch the same icicle fall. Every minute it grows back.','Our last boat has been ten minutes late for two days.'],
 ['The apprentices are singing into empty moulds. The bronze hums back.','We moved the children to the chapel. Their voices are giving out and they’re still singing.','The harbour glass has started to crack. My boy sings even when he sleeps.'],
 ['My father came in to work this morning. We buried him in his apron. He still had it on.','I recognized three people coming down the pass. I buried all three last winter.','Half the passengers knew my name. I could see the pier through my hands.']
]
async function encounterBell(form,boss=false){
 Field.path=[];Field.pending=null;saveGame()
 const result=await Battle.start(form,{boss,noflee:true,backdrop:({monastery:'monastery',town:'lake',frost:'snow',ruins:'ruins',mine:'cave',spire:'spire'})[Game.s.map]||'plains'})
 if(result!=='win')return false
 Field.enter(Game.s.map,Game.s.x,Game.s.y,Game.s.dir,true)
 return true
}
async function bellEvent(i){
 const say=UI.say.bind(UI),f=Game.s.flags,k=variation()
 if(typeof i==='number'){
 const who=folk[i]
 if(f.won)return say(who,['The sun came up. I’d forgotten how red it is.','The children are back in school. I could hear them laughing from here.','They’ve cancelled the morning ferry. Nobody complained.'][k])
 await say(who,witnesses[k][i-1])
 if(i!==targetSite())return
 if(i===q.a){
 await say(who,'I went up to Bellvault when I heard the bell. I found '+q.clue+' in the lock. Here, take it.')
 await say('Rook','I know this mark. '+folk[q.b]+' cut this key. We should ask who ordered it.')
 await say(who,'Wait. Those guards followed me back from the vault. Get inside!')
 await say('Combat','Use Flame, then Frost on the same enemy to break its armor.')
 if(!await encounterBell(['trooper','scout','trooper']))return
 await say('Linn','We’d better get to '+towns[q.b]+' before the rest of the guards do.')
 }else if(i===q.b){
 await say(who,'Yes, I cut that key. '+folk[q.c]+' said the bell needed repairs. Was that a lie?')
 await say('Rook','We took the clapper out years ago. Nobody’s supposed to ring it.')
 await say(who,'Nell! Can you get the workshop door shut?')
 await say('Nell','Too late. The guards brought a drill.')
 await say('Combat','Use Strike to earn notes. When the drill charges, spend two notes on Chime → Hush.')
 if(!await encounterBell('ironmaw',true))return
 joinChar('mira');obtainShard('mareth');Game.s.roster.mira.spells.tide=100
 await say('Nell','I used to service those machines. You’ll need someone who knows the locks at Bellvault. I’m coming with you.')
 await say('','Nell joined! Haste brings a friend forward. Time slip delays a foe and shocks wet enemies.')
 }else{
 AUD.stop();motif(69)
 await say('Linn',folk[q.b]+' told us about the key. What did you ask the bell for?')
 await say(who,q.plot[2])
 await say('Rook','Linn. When we buried Ma, you spent a week up there. Did you ever pull the rope?')
 await say('Linn','I got as far as the door. Then I remembered what Ma said about the price.')
 await say(who,'Keep the key. It fits both locks in Bellvault. Start with the '+(q.flip?'east':'west')+' lever. The guardian fears '+(q.weak?'ice':'fire')+'.')
 obtainShard('gaius');AUD.play(Field.map.music)
 }
 healAll();Game.s.chapter++;saveGame()
 if(!Game.auto)await train(heroOrder[Game.s.chapter-1])
 UI.toast(Game.s.chapter===2?'Orin · Mastery available in Menu → Still':'Restored • Next stop, '+towns[targetSite()])
 return
 }
 if(i==='first'||i==='second'){
 if(Game.s.chapter<3)return say('Rook','There’s a keyhole beneath the rust.')
 if(f.opened||i==='first'&&f.first)return say('Linn','It’s locked in place.')
 if(i==='second'&&!f.first)return say('Rook','The other bank first.')
 AUD.sfx('door');Field.shakeT=.7
 if(i==='first'){f.first=1;await say('Nell','Hear that? A catwalk just rose between the galleries. Head back south to cross it.')}else{f.opened=1;healAll();await say('Nell','The north bridge is up. Let’s head back to the middle island.')}
 saveGame();return
 }
 if(i==='final'){
 Game.s.y=Field.py=10;
 await say('','On the bell’s lip, two names scratched with a nail. Linn. Rook.')
 await say('Rook','You wrote mine backwards.')
 await say('Nell',['Watch the dial. When it gets close to twelve, use Hush to stop the guardian.','When the glass lights up, the whole choir discharges. Save two notes.','The ferryman’s drawing the river up into the bell. Hush it before the wave hits.'][k])
 if(!await encounterBell(['warden'],true))return
 AUD.stop();AUD.ambient(null);motif(69)
 if(k===2)await say('Rook','Linn, look. That’s Ma on the upper deck.')
 await say('Nell',['If we start the clock now, the hour ends. I could hold the gears for another minute, but you’ll have to help me.','We can wake the boy, or someone else can finish the song. It’ll cost them their voice.','There’s another fare written here. The ferryman will take one person’s memories of everyone they’ve lost.'][k])
 await say('Linn',['A minute would give them time to say goodbye.','I know that song. I can finish it.','I could bring Ma home, Rook. But I wouldn’t remember her.'][k])
 const choice=await UI.choose('One last ring',[3,4].map(j=>({label:q.plot[j],value:j})),{back:false,style:{position:'absolute',top:'42%',left:'8%',right:'8%'}})
 const s=Game.s;s.end=q.plot[choice+2];s.chapter=4;s.flags.won=1;healAll()
 Field.enter('world',19,15,0,true);saveGame();AUD.stop();motif(choice===3?74:72)
 await say('',s.end)
 await say('Rook','Ma used to whistle three notes to call us home. Do you remember what we’d whistle back?')
 if(choice===4&&k===2)await say('Linn','No. Will you teach me?')
 else {motif(74);await say('',choice===4&&k===1?'Linn taps the tune on the rail. Rook sings it for her.':'Linn whistles four notes. Rook joins in on the last two.')}
 AUD.play('crossing');await say('','The Hollow Bell  •  '+q.plot[0]+'\nFin  •  Seed '+s.seed)
 Main.title()
 }
}
function prepare(seed){
 build(seed);newGame();let s=Game.s
 s.districts=1;s.seed=seed;s.chapter=0;s.flags.intro=1;s.encSteps=17;s.inv.ether=4;s.inv.feather=3
 joinChar('kael');obtainShard('rimefang');joinChar('brann');still()
 for(let c of Object.values(s.roster)){levelUp(c,true);c.xp=30}
 Object.assign(s.roster.sera.spells,{spark:100,mend:100});s.roster.kael.spells.frost=100;healAll()
 for(let i=1;i<=3;i++){
 const child=MAPS[ids[i]].npcs[1]
 const normal=child.talk
 child.talk=[['if','won',normal,[say(variation()===1?'':'Child',['Mum’s woken me up for school three times already.','A child keeps singing as she writes “Please help” in the dirt.','Grandpa was on that boat. Mum says he died before I was born.'][variation()])]]]
 }
}
async function begin(seed){
 prepare(seed)
 Field.enter('world',19,15,1,true)
 AUD.play('crossing');motif(null)
 await Field.run([say('','Linn and Rook are on their way home when they hear three notes from Bellvault. It’s the call their mother used to whistle.'),say('Rook','That bell hasn’t rung since Ma died. I took the clapper out myself.'),say('Linn','Then who’s ringing it?'),['music','crossing'],say('',q.plot[1]),say('Tip','Orin makes supplies as you walk. Open Menu → Still to choose a recipe.'),say('Linn','Find '+folk[q.a]+' in '+towns[q.a]+'. They were on watch last night.'),['tip','Tap the road or drag to walk. Tap people, chests and doors. The top left opens your journal.']])
 saveGame()
}
// Shared bell charge. Ordinary blows build meter, elemental chains accelerate it.
const baseCmd=Battle.doCmd,baseMenu=Battle.menu,baseFoe=Battle.foeTurn,baseTurn=Battle.partyTurn
Battle.partyTurn=async function(u){
 const b=this.B,before=b.reactions;b.notes??=0
 const rank=await baseTurn.call(this,u)
 b.notes=Math.min(3,b.notes+2*(b.reactions-before))
 return rank
}
Battle.foeTurn=async function(u){
 if(u.eid!=='warden'&&u.eid!=='ironmaw'||u.charge)return baseFoe.call(this,u)
 u.cycle=(u.cycle||0)+1
 if(u.cycle%2===0)return this.foeSkill(u,'attack')
 let sk=u.eid==='ironmaw'?'drill':u.hp<u.mhp*.5?['execution','overload','tidal'][variation()]:'flamelance'
 u.charge={sk,t:sk==='flamelance'?1:2}
 await this.say(DB.ESKILL[sk].name+' · '+(DB.ESKILL[sk].all?'entire party':'one ally'),650);return 1.15
}
const drawField=Field.draw
Field.draw=function(c,w,h,dt){
 drawField.call(this,c,w,h,dt)
 if(this.busy||Game.mode!=='field')return
 let i=targetSite(),m=ids.indexOf(this.map.id),pos=m===0?sites[i]:m===i&&m!==4?[10,13]:null
 if(m===i&&m>0)pos=localGoal()
 if(pos&&!Game.s.flags.won){
 let t=16*this.S,cam=this.cam(),x=(pos[0]+.5)*t-cam.x,y=(pos[1]-.7)*t-cam.y+Math.sin(this.t*4)*3
 c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#472737';c.fillRect(-6,-6,12,12);c.fillStyle='#ffda67';c.fillRect(-4,-4,8,8);c.restore()
 }
}
// A sprite rises above its base tile. Accept a tap on either half.
const fieldTap=Field.tap
Field.tap=function(x,y){
 const t=16*this.S,cam=this.cam(),tx=Math.floor((x+cam.x)/t),ty=Math.floor((y+cam.y)/t)
 if(this.npcs().some(n=>n.x===tx&&n.y===ty+1)&&!this.npcs().some(n=>n.x===tx&&n.y===ty))y+=t
 if(this.map.id==='world'&&this.cell(tx,ty+1)?.L.enter)y+=t
 if(this.map.id==='ruins'&&Math.abs(tx-18)<=1&&ty>=5&&ty<=8&&Game.s.flags.opened){x=t*18.5-cam.x;y=t*9.5-cam.y}
 return fieldTap.call(this,x,y)
}
// The crisis leaves traces on the streets. These disappear when the bell falls silent.
const paintStreet=Field.draw
Field.draw=function(ctx,w,h,dt){
 paintStreet.call(this,ctx,w,h,dt)
 const i=ids.indexOf(this.map.id)
 if(window.book||i<1||i>3||Game.s.flags.won||this.fade>.1)return
 const t=this.t,T=this.S*16,cam=this.cam(),k=variation()
 ctx.save()
 if(k===0){
 ctx.fillStyle='rgba(48,33,88,.15)';ctx.fillRect(0,0,w,h)
 }else if(k===1){
 const n=this.map.npcs[1]
 ctx.fillStyle='#ffe69b';ctx.font='bold 19px Georgia'
 for(let j=0;j<4;j++){let f=(t*.5+j*.25)%1;ctx.globalAlpha=1-f;ctx.fillText('♪',(n.x+.5+Math.sin(6*f)*.36)*T-cam.x,(n.y-.5-f*2)*T-cam.y)}
 }else{
 ctx.globalCompositeOperation='screen'
 for(let j=0;j<3;j++){
 const f=(t*.045+j*.17)%1
 ctx.globalAlpha=.45*Math.sin(Math.PI*f)
 const img=GFX.person({hair:'#c9eeee',cloth:'#70bcd0',pants:'#80aabb',boot:'#5e7c9a'},3,Math.floor(t*4)%2)
 ctx.drawImage(img,Math.round((2+16*f)*T-cam.x),Math.round((13.45+.08*Math.sin(t*2+j))*T-cam.y),T,T*1.5)
 }
 }
 ctx.restore()
}

// The Reach • media playback is unlocked by the same click that begins the journey.
const art='../hollow-bell/art/',faces={sera:0,kael:1,mira:2,brann:4}
const portrait=id=>art+'face'+faces[id]+'.webp'
UI.pfURL=Battle.faceURL=portrait
const music=(()=>{
 const songs={crossing:0,prelude:0,frost:1,temple:1,town:2,battle:3,battle2:3,dungeon:4,boss:5,final:5}
 const media=typeof Audio==='function'?new Audio():null,play=AUD.play,stop=AUD.stop,set=AUD.setVol
 let requested='crossing',current=-1,enabled=false,attempt=0,fallback=false
 const setVolume=()=>{if(media){media.muted=AUD.vol.music<=0;media.volume=clamp(AUD.vol.music*.65,0,1)}}
 function start(force){
 if(!enabled||!media||!requested||document.hidden)return
 const key=songs[requested]
 if(key===undefined)return
 if(key===current&&!media.paused&&!fallback&&!force)return
 const ticket=++attempt
 stop();fallback=false
 if(current!==key){current=key;media.src=art+'score'+key+'.mp3';media.loop=true}
 setVolume()
 const fail=()=>{if(ticket===attempt){fallback=true;media.pause();play(requested)}}
 try{media.play()?.catch(fail)}catch{fail()}
 }
 AUD.setVol=(k,v)=>{set(k,v);setVolume()}
 AUD.play=name=>{
 requested=name
 if(!media)return play(name)
 if(name in songs)start()
 else{attempt++;media.pause();play(name)}
 }
 AUD.stop=()=>{requested=null;attempt++;media?.pause();stop()}
 function activate(){
 AUD.unlock();enabled=true;start(true);AUD.sfx('ok')
 }
 if(media){
 document.addEventListener('visibilitychange',()=>{if(document.hidden){attempt++;media.pause()}else start()})
 document.addEventListener('click',()=>{if(enabled&&media.paused&&requested in songs)start()},true)
 }
 return {activate,progress:()=>media&&!media.paused&&media.currentTime>0?media.currentTime:0}
})()
const scenery=[]
if(typeof Image!=='undefined')for(let i=0;i<4;i++){const a=new Image();a.src=art+'arena'+i+'.webp';scenery.push(a)}
Main.drawSky=function(c,dt){
 this.t=(this.t||0)+dt
 c.fillStyle='#080f1d';c.fillRect(0,0,this.W,this.H)
}
Main.title=function(){
 Game.mode='title';UI.clear();AUD.ambient(null);AUD.play('crossing')
 let prev;try{prev=JSON.parse(localStorage.getItem(SAVE_KEY))}catch{}
 const t=UI.el('div',null,'<div class="painting"></div><div class="embers"></div><div class="letter">A TALE OF THE REACH</div><h1>The Hollow Bell</h1><div class="orn">◆</div>');t.id='title'
 const w=UI.el('div','opening',null,t)
 const opt=(name,fn)=>{let b=UI.el('button','start',name,w);b.onclick=()=>{music.activate();fn()};return b}
 if(prev&&window.book&&prev.flags.won)opt('Epilogue  ·  '+prev.end,async()=>{UI.clear();Game.s=prev;await Campaign.epilogue();Main.title()});else if(prev)opt('Continue  ·  '+(window.book?'Chapter '+(prev.chapter+1):prev.map==='world'?'The Reach':towns[ids.indexOf(prev.map)]||'The Lantern'),()=>{if(loadGame()){let s=Game.s;prepare(s.seed);Game.s=s;joinChar("brann");still();if(!s.districts&&MAPS.world.doors[s.map]){[s.x,s.y]=MAPS.world.doors[s.map]}s.districts=1;Field.enter(s.map,s.x,s.y,s.dir)}})
 opt('New journey',()=>{if(prev&&!confirm('Replace your current '+(window.book?.title||'Hollow Bell')+' save?'))return;begin(Number(seed.value)>>>0||73)})
 const row=UI.el('div','titleRow','<label>Seed <input inputmode="numeric" maxlength="9" value="'+(prev?1+Math.floor(Math.random()*999999):73)+'"></label>',w)
 const seed=row.querySelector('input')
 if(window.book){
 t.querySelector('h1').textContent=book.title
 t.querySelector('.letter').textContent=book.subtitle
 row.querySelector('label').textContent=book.region+' · v1.34.3'
 t.querySelector('.painting').style.filter='hue-rotate(310deg) saturate(.8)'
 }
 const sound=UI.el('button',null,'♫  Test music',row)
 sound.onclick=()=>{AUD.setVol('music',.75);music.activate();sound.textContent='♫  Starting…';const old=music.progress();setTimeout(()=>{sound.textContent=music.progress()>old?'♫  Music on':'♫  Tap to retry'},1250)}
 const link=UI.el('a','back',window.book?'The Hollow Bell  ›':'Borrowed Years  ›',t)
 link.href=window.book?'9.html':'?campaign=years';link.style.left='auto';link.style.right='12px'
 const back=UI.el('a','back','‹  Arcade',t);back.href='../index.html'
}
const oldBackdrop=GFX.backdrop
GFX.backdrop=function(kind,w,h){
 const idx=({snow:1,monastery:0,ruins:3,cave:3,spire:0})[kind]??2
 const img=scenery[idx];if(!img?.naturalWidth)return oldBackdrop(kind,w,h)
 if(!img.dimmed){
 const [cv,c]=GFX.canvas(img.naturalWidth,img.naturalHeight)
 c.drawImage(img,0,0)
 const g=c.createLinearGradient(0,0,0,cv.height)
 g.addColorStop(0,'#10132215');g.addColorStop(.46,'#10132273');g.addColorStop(1,'#10132299')
 c.fillStyle=g;c.fillRect(0,0,cv.width,cv.height);img.dimmed=cv
 }
 return img.dimmed
}
const oldUI=Battle.buildUI
Battle.buildUI=function(){oldUI.call(this);this.B.notes=0;this.B.chains=0}
Battle.renderParty=function(){
 const b=this.B;if(b.fast)return
 const w=$('#bparty');if(!w)return
 w.innerHTML=b.party.map(u=>'<div class="ally '+(u===b.actor?'acting ':'')+(u.ko?'fallen':'')+'"><img src="'+portrait(u.id)+'"><div><strong>'+u.name+'</strong><small>'+u.hp+' <i>HP</i>　'+u.mp+' <i>MP</i></small><div class="life"><div style="width:'+100*u.hp/u.mhp+'%"></div></div><em>'+Object.keys(u.st).filter(k=>u.st[k]).join(' ')+'</em></div></div>').join('')
}
Battle.renderTL=function(){
 let b=this.B;if(b.fast)return
 const w=$('#tl');if(!w)return
 const timeline=this.alive().map(u=>({u,n:u.next}));let html=''
 for(let i=0;i<6&&timeline.length;i++){
 timeline.sort((a,b)=>a.n-b.n)
 const a=timeline[0],u=a.u;a.n+=this.wait(u)
 const src=u.side==='p'?portrait(u.id):u.icon??(u.icon=GFX.monster(u.E.tpl,u.E.pal,56).toDataURL())
 html+='<div title="'+esc(u.name)+'" class="turn '+(u.side==='e'?'enemy':'')+'"><img alt="'+esc(u.name)+'" src="'+src+'">'+(u.charge?'<b>!</b>':'')+'</div>'
 }
 w.innerHTML=html
}
// Each class retains its elemental opener. Preview the same modifiers used by strike().
const kit={
 sera:['Flame','Burn one foe ·','fire'],
 kael:['Frost','Slow one foe ·','ice'],
 mira:['Rain','Soak all foes ·','water']
}
const combos={shatter:'Shatter · double damage',freeze:'Freeze · stop their turn',steam:'Steam · blind all foes',surge:'Surge · stun'}
function preview(u,t,skill,id){
 const spec=id
 const el=spec?spec.el:skill?kit[u.id][2]:null,e=t.E,ice=el==='ice',phys=!skill||ice||!!spec?.phys
 let n=spec?.phys?u.atk*spec.phys*100/(100+(t.st.rend?.5:1)*t.def*2.5):phys?u.atk*(ice?1.1:1)*100/(100+(t.st.rend?.5:1)*t.def*2.5):(spec?.mag||(el==='water'?12:22))*(u.mag+10)*10/(100+(spec?.pierce?0:t.mdef*2.5))
 let notes=[]
 n*=u.dmgMul||1; if(u.st.valor)n*=1.3
 if(t.st.ward&&!spec?.pierce)n*=.6
 if(phys){n*=e.physRes||1;if(t.st.frozen){n*=2;notes.push('Break ×2')}if(u.st.blind)notes.push('May miss')}
 if(el){
 if(e.absorb.includes(el))return 'Absorbs · heals foe'
 if(e.immune.includes(el))return 'Immune'
 if(e.weak.includes(el)){n*=2;notes.push('Weak ×2')}
 else if(e.resist.includes(el)){n*=.5;notes.push('Resists')}
 if(el==='wind'&&t.aura)notes.push('Spread')
 const r=t.aura&&DB.REACT[el+'>'+t.aura.k]
 if(r){n*=r.mult*(1+(u.tr?.reactPct||0)+(hasPath(u.c,'emberheart')?.3:0));notes.push(combos[r.id]||r.name)}
 }
 return ['≈'+Math.round(n)+' dmg',...notes].join(' · ')
}

// Optional manual techniques. The battle loop awaits the trial, so a boss keeps
// its HP, auras and queued action until the result is applied.
const trials={
 prism:['Prism','Tap the odd gem for 5 seconds. First miss ends the streak. Keep all earned power.','3 blind · 6 ignore magic defense and Ward.'],
 duel:['Duel','Match three flashes.','Two parries delay the enemy. Three also cancel a charge.'],
 dial:['Time slip','Stop the hand inside the gold arc. Three passes. Each catch delays your target.','Three catches also give your team Haste.']
}
const talents={
 sera:[['Refraction','Each Prism match also deals 15 light damage to every other foe.'],['Afterglow','Heal allies by 5% per match, up to 20%.']],
 kael:[['Riposte','Each parry adds another 40% of Attack to Duel.'],['Sanctuary','Two parries give the whole party 40% damage reduction for two turns.']],
 mira:[['Borrowed time','Once per battle, two catches give Nell another turn immediately.'],['Rewind','Each catch restores 2 MP to every other active ally.']]
}
const heroOrder=['sera','kael','mira']
const talent=id=>Game.s.training?.[id]
const available=id=>Game.s.chapter>heroOrder.indexOf(id)&&Game.s.party.includes(id)
function untrained(){return heroOrder.some(id=>available(id)&&talent(id)==null)}
async function train(id){
 const opts=talents[id]
 const v=await UI.choose(cname(id)+' · '+DB.CHARS[id].role,opts.map(([label,info],value)=>({label,info,value})),{desc:'Choose a permanent technique for this journey. You can decide later in Menu → Training.'})
 if(v==null||!opts[v])return
 const ok=await UI.choose('Learn '+opts[v][0]+'?',[{label:'Learn permanently',value:1,info:opts[v][1]}])
 if(ok){(Game.s.training??={})[id]=v;AUD.sfx('level');if(Menu.canSave()&&!saveGame())UI.toast('Could not save. Try Save again.')}
}
// Levels are authoritative so a save from an earlier release learns retroactively.
const lessons={
 kael:[
  ['Point','Match the cell. Two parries also halve armor for 3 turns.',5,'point',3],
  ['Cross','Match both. Two parries also give Rook a counterattack.',7,'cross',5],
  ['Feint','Shifting controls. Two parries earn a Chime note.',9,'feint',7]],
 sera:[
  ['Sunburst','Light damage to all. Blinded foes take double.',5,'sun',3],
  ['Halo','Ward the party for 2 turns. Clear blind and slow.',9,'halo',6]],
 mira:[
  ['Wind up','Advance one ally immediately and restore 6 MP. Cannot target Nell.',5,'windup',5],
  ['Still hour','Delay all foes by half a turn. Soaked foes lose a full turn.',10,'hour',7]],
 brann:[
  ['Moon tea','Brew a draught that restores 12 MP.',0,'moon',4],
  ['Storm glass','Brew 330 base lightning damage. Pair with Rain.',0,'storm',7]]
}
const duelIds=['duel','point','cross','feint']
const learnedArts=id=>(lessons[id]||[]).filter(row=>Game.s.roster[id]?.lv>=row[4])
const skillList=id=>[...arts[id],...learnedArts(id)]
Menu.training=async function(){
 for(;;){
  const id=await UI.choose('Training',Game.s.party.map(id=>{
   const lv=Game.s.roster[id].lv,next=lessons[id].find(r=>r[4]>lv)
   return {label:cname(id)+' · Lv '+lv,value:id,right:id==='brann'?'Still':talents[id][talent(id)]?.[0]||(available(id)?'Choose talent':''),
    info:DB.CHARS[id].role+' · '+(next?'Next at Lv '+next[4]+' — '+next[0]:'All level skills learned')}
  }),{desc:'Level skills unlock automatically. Story milestones open permanent choices.'})
  if(!id)return
  const lab=id==='brann',perk=talents[id]?.[talent(id)],lv=Game.s.roster[id].lv
  const rows=lessons[id].map(([label,info,cost,key,req])=>({label,info:(cost?cost+' MP · ':'')+info,right:'Lv '+req+(lv>=req?' · Learned':' · Locked'),disabled:true}))
  rows.unshift(lab?{label:'Open travelling still',value:'lab',info:'Choose recipes and brewing specialties.'}:
   {label:perk?.[0]||'Choose talent',info:perk?.[1]||(available(id)?'Choose a permanent passive.':window.book?book.training[heroOrder.indexOf(id)]:'Continue the story.'),disabled:!!perk||!available(id),value:'talent'})
  const action=await UI.choose(cname(id)+' · Lv '+lv,rows,{desc:lab?'Learned recipes join the still rotation.':arts[id].map(a=>a[0]).join(' · ')})
  if(action==='talent')await train(id)
  if(action==='lab')await this.still()
 }
}
const prismPower=n=>14+9*Math.min(n,3)+12*Math.max(0,n-3)
function prismScore(n){
 return n+' matched · ×'+(prismPower(n)/14).toFixed(1)+(n>=6?' · Pierce':n>=3?' · Blind':'')
}
const duelModes=[
 ['Line','Match the bright stroke.',1],
 ['Cell','Match its square on the pad.',1.2],
 ['Cross','Match both in either order.',1.55],
 ['Feint','Watch the cue. The required controls change each round.',1.8]
]
function trial(u,t,id,drill=0){
 const [title,how,prize]=trials[id],light=id==='prism',duel=id==='duel'
 const quick=Battle.B?.opts?.practice&&Game.mode==='battle'
 return new Promise(resolve=>{
 const panel=quick?$('#bcmd'):null
 if(panel){panel.replaceChildren();panel.scrollTop=0}
 const cover=UI.el('div',quick?'inlineTrial':'trialCover','',panel)
 const box=UI.el('div','win trial','',cover)
 const face=GFX.monster(t.E.tpl,t.E.pal,96)
 UI.el('div','matchup','<img src="'+portrait(u.id)+'"><span>'+u.name+'  ×  '+esc(t.name)+'</span><img src="'+face.toDataURL()+'">',box)
 const heading=UI.el('h2','',title,box)
 const prompt=UI.el('p','',how,box)
 const bar=UI.el('div','sand','<i></i>',box).firstChild
 const arena=UI.el('div','arena25','',box)
 const score=UI.el('div','marks',prize,box)
 const passive=talents[u.id][talent(u.id)]
 const tip=UI.el('small','',passive?passive.join(' · '):'',box)
 let hits=0,round=0,frame,open=true,active=false,end,needle,phase=0,symbols=false,mode=0,duration,serial=0
 function finish(cancel=false){
  if(!open)return
  open=false;cancelAnimationFrame(frame)
  if(cancel){cover.remove();resolve(null);return}
  prompt.textContent=light?prismScore(hits):['Glancing hit','Good','Great','Perfect'][hits]+' · '+hits+'/3'
  arena.style.pointerEvents='none'
  setTimeout(()=>{cover.remove();resolve(duel?{hits,mode}:hits)},480)
 }
 function mark(ok){
  if(!active||!open)return
  active=false;round++;hits+=+ok
  AUD.sfx(ok?'ok':'miss');if(ok)buzz(14)
  if(light){
   if(!ok){score.textContent='Miss · streak banked';return finish()}
   score.textContent=quick?'◆ × '+hits:prismScore(hits)
   return next()
  }
  score.textContent='◆ '.repeat(hits)+'× '.repeat(round-hits)+'◇ '.repeat(3-round)
  arena.style.opacity='.46'
  if(round===3)return finish()
  setTimeout(()=>{if(open)next()},230)
 }
 function next(){
  active=true;arena.style.opacity='1';arena.replaceChildren()
  const turn=++serial,random=n=>Math.floor(Math.random()*n)
  function valid(){
   if(!open||turn!==serial||!active)return false
   if(performance.now()<end)return true
   if(light)finish();else mark(false)
   return false
  }
  if(light){
   arena.className='arena25 gems'
   const hue=random(360),answer=random(9),delta=Math.max(22,80-10*hits)
   for(let i=0;i<9;i++){
    const btn=UI.el('button','',symbols?(i===answer?'X':'O'):'',arena)
    btn.dataset.clue=i===answer?'X':'O'
    btn.style.setProperty('--gem',((hue+(i===answer?delta:0))%360)+'deg')
    btn.setAttribute('aria-label','Gem '+(i+1)+(symbols?(i===answer?' X':' O'):''))
    btn.onclick=()=>{if(valid())mark(i===answer)}
   }
  }else if(duel){
   const cell=random(9),line=random(3),task=mode===3?random(3):mode
   const needed=new Set(task===2?['Line','Cell']:[duelModes[task][0]])
   const cue=()=>{prompt.textContent='Match '+[...needed].join(' + ')}
   cue()
   arena.className='arena25 blade'
   const grid=UI.el('div','bladeGrid','',arena)
   for(let i=0;i<9;i++){
    const tile=UI.el('div',i===cell?'lit':'','',grid)
    for(let j=0;j<3;j++)UI.el('i',i===cell&&j===line?'flare':'','',tile)
   }
   const controls=UI.el('div','guards','',arena)
   if(mode===3&&random(2))controls.style.flexDirection='row-reverse'
   for(const key of mode===0?['Line']:mode===1?['Cell']:['Line','Cell']){
    const pad=UI.el('div',key==='Cell'?'cellPad':'linePad','',controls)
    if(!needed.has(key))pad.classList.add('rest')
    const icons=['╱','━','╲']
    for(let i=0;i<(key==='Cell'?9:3);i++){
     const btn=UI.el('button','',key==='Cell'?String(i+1):icons[i],pad)
     btn.disabled=!needed.has(key)
     btn.setAttribute('aria-label',key+' '+(i+1))
     btn.onclick=()=>{
      if(!valid()||!needed.has(key))return
      if(i!==(key==='Cell'?cell:line))return mark(false)
      needed.delete(key);btn.classList.add('caught')
      if(!needed.size)return mark(true)
      pad.classList.add('rest');cue();buzz(10)
     }
    }
   }
   duration=[1700,1450,1200][round]+(task===2?650:task===1?170:0)+(mode===3?250:0)
   end=performance.now()+duration
  }else{
   duration=2600;end=performance.now()+duration
   arena.className='arena25 clock25'
   needle=UI.el('div','dial25','<i></i>',arena).firstChild
   phase=0
   UI.el('button','',quick?'◼':'Stop',arena).onclick=()=>{if(valid())mark(phase>=.43&&phase<=.57)}
  }
 }
 function tick(now){
  if(!open)return
  const left=Math.max(0,end-now)
  bar.style.width=Math.min(100,100*left/duration)+'%'
  if(active&&!duel&&!light){
   phase=((2600-left)/[1900,1600,1300][round])%1
   if(quick)arena.lastChild.style.background=phase>=.43&&phase<=.57?'#ffcf68':'#233644'
   needle.style.transform='rotate('+(360*phase-180)+'deg)'
  }
  if(left<=0){if(light)return finish();if(active)mark(false)}
  if(open)frame=requestAnimationFrame(tick)
 }
 function start(i){
  mode=i;tip.hidden=true;tip.style.display='none';box.classList.add('playing')
  prompt.textContent=light?'Tap the odd gem':'Stop in the gold arc'
  if(duel)heading.textContent=i<2?heading.textContent+' · '+duelModes[i][0]:heading.textContent
  score.textContent=light?(quick?'◆ × 0':'3 blind · 6 pierce'):'◇ ◇ ◇'
  duration=5000;end=performance.now()+duration;next();frame=requestAnimationFrame(tick)
 }
 if(quick){
  if(light){
   const clues=UI.el('button','','○ ◇',box)
   clues.setAttribute('aria-label','Toggle shape clues')
   clues.onclick=()=>{
    symbols=!symbols
    clues.textContent=symbols?'◉ ◆':'○ ◇'
    for(const btn of arena.children)btn.textContent=symbols?btn.dataset.clue:''
   }
  }
  if(duel)heading.textContent=drill?skillList(u.id).find(r=>r[3]===duelIds[drill])[0]:'Duel'
  box.classList.add('playing')
  tip.style.display='none'
  prompt.hidden=true
  arena.style.opacity='.4'
  score.textContent=''
  bar.style.background='#ffe8ae'
  setTimeout(()=>{if(open){bar.style.background='';start(duel?drill:0)}},320)
  return
 }
 if(light)UI.el('button','', 'Show shape clues',arena).onclick=e=>{symbols=!symbols;e.currentTarget.textContent=symbols?'Shape clues on':'Show shape clues'}
 if(duel){
  const [label,hint,mul]=duelModes[drill]
  heading.textContent=drill?skillList(u.id).find(r=>r[3]===duelIds[drill])[0]:'Duel'
  prompt.textContent=hint+' Three flashes · ×'+mul+' per parry.'
  UI.el('button','ready','Begin',arena).onclick=()=>start(drill)
 }else UI.el('button','ready','Begin',arena).onclick=()=>start(0)
 UI.el('button','','Back',arena).onclick=()=>finish(true)
 cover.onpointerdown=e=>{if(e.target===cover&&!end)finish(true)}
 })
}
function trialAttack(id,hits,u,mode=0){
 if(id==='prism')return {mag:prismPower(hits),pierce:hits>=6,el:'holy'}
 if(id==='duel')return {phys:1+hits*duelModes[mode][2]*(talent(u.id)===0?1.05:.65)}
 return {mag:12+hits*4,el:'bolt'}
}
async function resolveTrial(u,t,id,result){
 const {hits,mode}=typeof result==='number'?{hits:result,mode:0}:result
 const b=Battle.B,team=Battle.alive('p'),perk=talent(u.id)
 if(!b.fast){AUD.sfx('react');Battle.bigText(id==='prism'?prismScore(hits):(mode?lessons.kael[mode-1][0]:trials[id][0])+' · '+hits+'/3','#ffda88')}
 if(id==='duel')await Battle.lunge(u)
 else Battle.castFx(u,id==='prism'?'holy':'bolt')
 await Battle.strike(u,t,trialAttack(id,hits,u,mode))
 if(id==='prism'){
 if(hits>=3&&!t.ko)t.st.blind=3
 if(perk===0&&hits)for(const f of Battle.alive('e'))if(f!==t)Battle.dmg(f,hits*15,'#ffdf82')
 if(perk===1&&hits)for(const p of team)Battle.heal(p,Math.ceil(p.mhp*.05*Math.min(4,hits)))
 }else if(id==='duel'&&hits>=2){
 if(!t.ko){
 t.next+=Battle.wait(t)*.7
 if(hits===3&&t.charge){t.charge=null;Battle.pop(t,'Interrupted','#ffdf82')}
 else Battle.pop(t,'Delayed','#ffdf82')
 }
 if(mode===1&&!t.ko)t.st.rend=3
 if(mode===2)u.st.riposte=2
 if(mode===3)b.notes=Math.min(3,b.notes+1)
 if(perk===1)for(const p of team)p.st.ward=Math.max(2,p.st.ward||0)
 }else if(id==='dial'){
 if(!t.ko&&hits){t.next+=Battle.wait(t)*.28*hits;Battle.pop(t,'Delayed','#ffdf82')}
 if(hits===3)for(const p of team)p.st.haste=3
 if(perk===1)for(const p of team)if(p!==u)p.mp=Math.min(p.mmp,p.mp+2*hits)
 if(perk===0&&hits>=2&&!u.borrowed){u.borrowed=true;u.next-=Battle.wait(u)}
 }
 await Battle.sleep(250)
}

const schools={brann:['Brews','Private stock'],sera:['Light','Flame · Mend · Prism'],kael:['Blade','Frost · Duel · Guard'],mira:['Time','Rain · Slip · Haste']}
const arts={
 sera:[['Flame','Burn one foe. Pair with Frost for double damage.',3,'signature'],['Mend','Heal 40% HP and clear blind and slow.',5,'mend'],['Prism','5s streak. 3 blind, 6 pierce.',6,'prism']],
 kael:[['Frost','Slow one foe. Freeze wet or shatter burning.',3,'signature'],['Duel','Match flashes. 2 delay, 3 interrupt.',5,'duel'],['Guard','Cut damage by 40% until the ally’s second turn.',2,'guard']],
 mira:[['Rain','Soak all foes for Frost, Flame or Time slip.',3,'signature'],['Time slip','Stop a dial to shock and delay one foe.',5,'dial'],['Haste','Advance one ally and speed up their turns.',4,'haste']]
}
function chorus(b){
 const party=Battle.alive('p'),foes=Battle.alive('e')
 const marked=foes.filter(f=>f.aura).length
 const dmg=Math.round(party.reduce((s,p)=>s+p.atk+p.mag,0)*.85)
 return [
 ['Hush','Cancel all charged attacks and delay the casters.',2,'hush',!foes.some(t=>t.charge)],
 ['Refrain','Heal 25% HP and bring the other heroes up next.',3,'refrain',party.length<2],
 ['Finale',dmg+' to all. Consume each mark for '+dmg+' extra on that foe. '+marked+' marked.',3,'finale',party.length<2,dmg]
 ]
}
async function skillBook(u,group){
 const b=Battle.B,w=$('#bcmd'),n=group?b.notes:u.mp,unit=group?' notes':' MP'
 w.replaceChildren()
 UI.el('div','tactic',group?'Chime · '+n+'/3 notes. Strike +1, combo +2.':u.name+' · '+schools[u.id][0]+' · '+n+' MP',w)
 const list=group?chorus(b):skillList(u.id)
 return new Promise(resolve=>{
 const g=UI.el('div','skills codex',null,w)
 for(const [label,text,cost,id,off] of list){
 let btn=UI.el('button',id==='hush'&&!off?'ready':'',label+' · '+cost+unit+'<small>'+(off?(id==='hush'?'No charges to interrupt.':'Needs two active heroes.'):text)+'</small>',g)
 btn.disabled=off||cost>n
 btn.onclick=()=>resolve(id)
 }
 UI.el('button','','Back',g).onclick=()=>resolve(null)
 })
}
Battle.menu=function(u){
 const b=this.B,w=$('#bcmd'),danger=this.alive('e').find(f=>f.charge),[name,desc]=u.id==='brann'?['Brews',formulas(still()).reduce((n,k)=>n+still().stock[k],0)+' ready · '+(nextBrew()?Math.max(1,nextBrew().cost-still().progress)+' steps':'full')]:schools[u.id]
 const link=(u.id!=='brann'||still().stock.cinder)&&this.alive('e').find(t=>t.aura&&DB.REACT[kit[u.id][2]+'>'+t.aura.k])
 w.innerHTML='<div class="commandTop"><strong>'+u.name+'</strong><span>CHIME  '+'◆'.repeat(b.notes)+'<i>'+'◇'.repeat(3-b.notes)+'</i></span></div>'
 const hint=danger?DB.ESKILL[danger.charge.sk].name+' in '+danger.charge.t+' · Hush costs 2 notes':link?kit[u.id][0]+' on '+link.name+' → '+DB.REACT[kit[u.id][2]+'>'+link.aura.k].name:b.notes===3?'Finale hits marked enemies twice.':'Flame + Frost doubles the second hit.'
 UI.el('div',danger?'alarm':'tactic',hint,w)
 const g=UI.el('div','skills',null,w)
 return new Promise(done=>{
 b.cmdResolve=done
 for(const [label,info,key,lit] of [['Strike','One foe · +3 MP, +1 note','attack'],[name,desc,'book',link],['Chime',danger?'Hush · stop charges':'Shared · 2–3 notes','group',b.notes===3||danger&&b.notes>=2],['Pack',b.opts.boss||b.opts.noflee?'Use an item':'Items or flee','bag']]){
 const btn=UI.el('button',lit?'ready':'',label+'<small>'+info+'</small>',g)
 btn.onclick=()=>{if(b.cmdResolve){b.cmdResolve=null;AUD.sfx('ok');done(key)}}
 }
 if(Game.auto)setTimeout(()=>done('attack'),5)
 })
}
async function perform(u,id,auto){
 const b=Battle.B,group=chorus(b).find(r=>r[3]===id)
 if(group){
 const [name,desc,cost,,off,power]=group
 if(off||b.notes<cost)return null
 if(!auto&&!await Battle.sub(name+' · '+cost+' notes',[{label:'Perform '+name,info:desc,value:1}]))return null
 b.notes-=cost
 if(!b.fast){motif();Battle.bigText(name,'#ffda88')}
 const team=Battle.alive('p')
 for(const p of team)Battle.castFx(p,'holy')
 if(id==='hush'){
 for(const f of Battle.alive('e'))if(f.charge){f.charge=null;f.next+=Battle.wait(f)*.8;Battle.pop(f,'Silenced','#ffc761')}
 }else if(id==='refrain'){
 for(const p of team){Battle.heal(p,Math.ceil(p.mhp*.25));if(p!==u)p.next=u.next}
 }else{
 b.shakeT=.5
 for(const f of Battle.alive('e')){Battle.castFx(f,'holy');Battle.dmg(f,power*(f.aura?2:1),'#ffd977');f.aura=null}
 }
 await Battle.say(team.map(p=>p.name).join(' + ')+' · '+name,730);return 1
 }
 const row=skillList(u.id).find(r=>r[3]===id)
 if(!row||u.mp<row[2])return null
 const [name,desc,cost]=row
 const drill=Math.max(0,duelIds.indexOf(id))
 if(drill>0)id='duel'
 if(['sun','halo','hour'].includes(id)){
  const list=Battle.alive(id==='halo'?'p':'e')
  if(!list.length||!auto&&!await Battle.sub(name+' · '+cost+' MP',[{value:1,label:id==='halo'?'All allies':'All foes',info:desc}]))return null
  u.mp-=cost;Battle.clearCmd()
  if(!b.fast){Battle.bigText(name,'#ffdf92');AUD.sfx(id==='halo'?'heal':'bolt')}
  for(const p of list){
   Battle.castFx(p,id==='hour'?'bolt':'holy')
   if(id==='sun')await Battle.strike(u,p,{mag:p.st.blind?34:17,el:'holy'})
   if(id==='halo'){p.st.ward=Math.max(p.st.ward||0,2);delete p.st.blind;delete p.st.slow}
   if(id==='hour'){p.next+=Battle.wait(p)*(p.aura?.k==='soaked'?1:.5);Battle.pop(p,'Delayed','#94efff')}
  }
  await Battle.sleep(400);return 1
 }
 const help=['guard','mend','haste','windup'].includes(id)
 const list=Battle.alive(help?'p':'e').filter(p=>id!=='windup'||p!==u)
 if(!list.length||u.mp<cost)return null
 const single=b.opts?.practice&&!help&&list.length===1&&!auto
 if(single)Battle.clearCmd()
 const t=auto||(single&&list[0])||await new Promise(resolve=>{
 const w=$('#bcmd');w.replaceChildren();UI.el('div','tactic',name+' · '+desc,w)
 const done=t=>{b.picking=null;Battle.clearCmd();resolve(t)}
 b.picking={kind:help?'ally':'enemy',list,cb:done}
 const g=UI.el('div','targets',null,w)
 for(const p of list){
 let info=help?p.hp+'/'+p.mhp+' HP · '+p.mp+' MP':trialRange(u,p,id,drill)
 UI.el('button','',p.name+'<small>'+info+'</small>',g).onclick=()=>done(p)
 }
 UI.el('button','','Back',g).onclick=()=>done(null)
 })
 if(!t)return null
 if(!list.includes(t))return null
 const preset=auto?1:Game.opts.assist?2:0
 const hits=help?0:preset?(id==='duel'?{hits:preset,mode:drill}:preset):await trial(u,t,id,drill)
 if(hits==null)return null
 u.mp-=cost;Battle.clearCmd()
 if(!help){await resolveTrial(u,t,id,hits);return 1}
 if(!b.fast){AUD.sfx('heal');b.cut={id:u.id,text:name,start:b.t}}
 Battle.castFx(t,'holy');Battle.hitFx(t,'heal')
 if(id==='mend'){Battle.heal(t,Math.ceil(t.mhp*.4));delete t.st.blind;delete t.st.slow}
 if(id==='windup'){t.next=u.next;t.mp=Math.min(t.mmp,t.mp+6)}
 if(id==='guard')t.st.ward=2
 if(id==='haste'){t.st.haste=3;if(t!==u)t.next=u.next}
 await Battle.say(name+' · '+t.name,600)
 return 1
}
function trialRange(u,p,id,drill=0){
 if(id==='prism')return '3 hits '+preview(u,p,true,trialAttack(id,3,u))+' · 6 hits '+preview(u,p,true,trialAttack(id,6,u))
 const low=preview(u,p,true,trialAttack(id,0,u)),high=preview(u,p,true,trialAttack(id,3,u,id==='duel'?drill:0))
 return low.startsWith('≈')?high.replace('≈','≈'+low.match(/[0-9]+/)[0]+'–'):low
}
Battle.pickHit=function(u,skill){
 const w=$('#bcmd'),b=this.B,list=this.alive('e'),all=skill&&u.id==='mira'
 w.replaceChildren()
 const el=kit[u.id][2]
 const info=!skill?'Strike · Restore 3 MP and gain 1 note.':el==='fire'?'Flame · 3 MP. Burns each turn. Frost doubles the hit on a burning foe.':el==='ice'?'Frost · 3 MP. Slows. Double damage against burning foes.':'Rain · 3 MP. Soak all. Follow with Frost to freeze or Flame to blind.'
 UI.el('div','tactic',info,w)
 return new Promise(resolve=>{
 const done=t=>{b.picking=null;this.clearCmd();resolve(t?[t]:null)}
 b.picking={kind:'enemy',list,cb:done}
 const g=UI.el('div','targets',null,w)
 for(const t of list){
 const btn=UI.el('button','',t.name+'<small>'+preview(u,t,skill)+'</small>',g)
 if(all)btn.disabled=true;else btn.onclick=()=>done(t)
 }
 if(all){b.picking=null;UI.el('button','ready','Soak all',g).onclick=()=>{this.clearCmd();resolve(list)}}
 UI.el('button','','Back',g).onclick=()=>done(null)
 if(Game.auto)setTimeout(()=>done(list[0]),1)
 })
}
Battle.doCmd=async function(u,cmd,auto){
 const b=this.B
 if(cmd==='bag'){
 if(!b.opts.boss&&!b.opts.noflee){const k=await this.sub('Pack',[{label:'Items',value:'item'},{label:'Flee',value:'flee',info:'Attempt to escape this fight.'}]);if(!k)return null;return baseCmd.call(this,u,k)}
 return baseCmd.call(this,u,'item')
 }
 if(cmd==='book'&&u.id==='brann')return brewCommand(u)
 if(cmd==='book'||cmd==='group'){
 const chosen=await skillBook(u,cmd==='group')
 if(!chosen)return null
 cmd=chosen
 }
 if(cmd!=='signature'&&cmd!=='attack')return perform(u,cmd,auto)
 const skill=cmd==='signature'
 const targets=auto?(skill&&u.id==='mira'?this.alive('e'):[auto]):await this.pickHit(u,skill)
 if(!targets)return null
 if(!skill){
  await this.lunge(u)
  const twin=u.tr?.twin, power=twin&&!DB.ITEMS[u.c?.equip.relic]?.twin ? .65 : 1
  for(let hit=0;hit<(twin?2:1)&&!targets[0].ko;hit++)
   await this.strike(u,targets[0],{phys:power,basic:true})
  u.mp=Math.min(u.mmp,u.mp+3+(u.tr?.mpHit||0))
  b.notes=Math.min(3,b.notes+1)
  return 1
 }
 const [name,,el]=kit[u.id],group=u.id==='mira'
 u.mp-=3;this.clearCmd()
 const oldCount=b.reactions,combo=targets.some(t=>t.aura&&DB.REACT[el+'>'+t.aura.k])
 b.cut={id:u.id,text:combo?name+'  ×  Combo':name,start:b.t}
 AUD.sfx(el);this.castFx(u,el);await this.sleep(480)
 for(let t of targets)if(!t.ko)await this.strike(u,t,u.id==='kael'?{phys:1.1,el}:{mag:group?12:22,el})
 
 return 1.05
}
const oldDraw=Battle.draw
Battle.draw=function(c,w,h,dt){
 oldDraw.call(this,c,w,h,dt)
 let b=this.B;if(!b)return
 c.save()
 for(let i=0;i<26;i++){let x=((i*83+b.t*9)%w),y=b.H-((b.t*20+i*47)%b.H);c.fillStyle=b.backdrop==='ruins'?'#90ffe5':'#ffda8c';c.globalAlpha=.4+.3*Math.sin(i+b.t*2);c.fillRect(x,y,2,2)}
 c.globalAlpha=1
 if(b.cut){
 let v=(b.t-b.cut.start)/.44
 if(v>=1)b.cut=null
 else{const y=b.H*.38;c.translate(Math.max(0,.18-v)*w*4,y);c.globalAlpha=Math.min(1,(1-v)*5);c.fillStyle='#101629ed';c.fillRect(0,0,w,56);c.fillStyle='#ffd483';c.fillRect(0,55,w,1)
 const img=$('#bparty img[src="'+portrait(b.cut.id)+'"]');if(img?.naturalWidth)c.drawImage(img,0,img.naturalHeight*.22,img.naturalWidth,img.naturalHeight*.45,0,0,125,55)
 c.font='italic bold 21px Georgia';c.textAlign='left';c.fillText(b.cut.text,138,35)}
 }
 c.restore()
}
// Field atlas. Draw at native pixel scale and cache each seasonal variant.
;(()=>{
 const tile=GFX.tile,prop=GFX.prop,cache=new Map()
 function canvas(key,w,h,draw){
 if(cache.has(key))return cache.get(key)
 const [img,c]=GFX.canvas(w,h)
 const box=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),a,b)}
 let seed=33;for(const ch of key)seed=Math.imul(seed,31)+ch.charCodeAt(0)
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)%n}
 draw(box,rand,c);cache.set(key,img);return img
 }
 const ground={
 grass:['#729854','#80a65b','#9db961','#628954'],plains:['#87a15a','#a2bb66','#ffdb91','#d8d497'],
 darkgrass:['#47785e','#548457','#608c54','#397068'],snow:['#cddde2','#dce8e7','#eff5eb','#b3c8d7'],
 nsnow:['#8293b7','#98abcd','#b7cde2','#7584ab'],sand:['#d6aa6a','#e7bf83','#f1d395','#c19360'],
 road:['#c59b65','#d9ae77','#f0c78e','#ac805f'],stone:['#655868','#836971','#987a70','#523e56'],cobble:['#9d8877','#b99e81','#d5b38c','#867064'],
 ncobble:['#43577c','#536a8a','#7987a8','#334362'],ruinfloor:['#2a4051','#385364','#607579','#1b2d41']}
 GFX.tile=(name,v=0,f=0)=>{
 const id=GFX.PROPOF[name]?.[1]||name,p=ground[id]
 if(!p)return tile(name,v,f)
 return canvas('g'+id+v,16,16,(b,r)=>{
 b(0,0,16,16,p[0])
 if(['stone','cobble','ncobble','ruinfloor'].includes(id)){
 for(let y=0;y<16;y+=4)for(let x=-(y%8);x<16;x+=8){b(x,y,7,3,p[1]);b(x+1,y,3+r(4),1,p[2]);b(x+1,y+3,5,1,p[3]);if(!r(4))b(x+4,y+2,2,1,p[0])}
 }else{
 for(let i=0;i<34;i++)b(r(16),r(16),1+r(3),1,p[r(4)])
 if(['grass','plains'].includes(id))for(let i=0;i<4;i++){let x=r(15),y=r(15);b(x,y,1,2,p[3]);b(x+1,y-1,1,2,p[2]);if(id==='plains')b(x,y-1,1,1,'#fff0d7')}
 }
 })
 }
 GFX.prop=(n,v=0,f=0)=>{
 if(n==='mountain'||n==='snowmtn'||n==='hills'){
 const snow=n==='snowmtn',hill=n==='hills',h=(hill?14:28)+v%4
 return canvas(n+v,24,h,(b,r)=>{
 const p=hill?['#344d4a','#50745a','#80a35d','#b4bf76']:['#302c47','#4e4865','#776581','#ae8b8c']
 for(let y=0;y<h;y++){
 let hw=Math.floor(y*11/h),mid=11+Math.round((v%3-1)*Math.sin(y/6)*2)
 for(let x=-hw;x<=hw;x++){
 let l=x<Math.sin(y*.51)*1.5?2:0;l+=r(4)?1:0
 if(x===-hw||x===hw)l=0
 let col=y<(snow?h*.64:hill?0:6)+Math.sin(x*1.8)*2?(x>0?'#a4b9cd':'#fff5dc'):p[l]
 if(y>h-3&&r(2))col=snow?'#bbd2df':'#658554'
 b(mid+x,y,1,1,col)
 }}
 })
 }
 if(['forest','aforest','pine','towntree','maple'].includes(n)){
 const ice=n==='pine',big=['towntree','maple'].includes(n),red=n==='aforest'||n==='maple',w=big?30:20,h=big?38:24
 const p=red?['#482843','#913144','#d45435','#ed843f','#ffbd61']:ice?['#213352','#364967','#527589','#a9c8d6','#e8f8f6']:['#163b42','#205454','#377354','#659544','#a1bb5d']
 return canvas('leaf'+n+v,w,h,(b,r)=>{
 let tree=(x,y,k)=>{
 b(x-1,y-6,3,7,'#35283a');b(x-1,y-5,1,4,'#976447')
 for(let j=0;j<4;j++){let span=Math.round((6-j)*k)
 for(let l=0;l<span+2;l++){
 let t=y-3-j*3*k-l,half=Math.floor(span-l*.76)
 for(let m=-half;m<=half;m++){
 let shade=m>0?1:2;if(l>span*.6)shade++;if(r(5)===0)shade++;if(!l||Math.abs(m)===half)shade=0
 b(x+m,t+r(2),1,2,p[Math.min(shade,4)])
 }}}
 }
 if(big)tree(15,36,1.8);else{tree(5,19,.86);tree(14,17+v%3,.94);tree(10,23,.82)}
 })
 }
 return prop(n,v,f)
 }
})()
// Animate the party's clothing in the wind, with separate frames for casting and running.
Object.assign(DB.CHARS.kael.spr,{cape:'#902439',accent:'#f6be76'})
Object.assign(DB.CHARS.sera.spr,{robe:1,cape:'#662954',accent:'#efbd60'})
;(()=>{
 const actor=GFX.battler,walk=GFX.person
 const heroId=spec=>Object.keys(faces).find(id=>DB.CHARS[id].spr===spec)
 GFX.person=(s,d,f)=>heroId(s)?ValeArt.hero(heroId(s),d,f,null,Field.t):walk(s,d,f)
 GFX.battler=(s,p,f)=>heroId(s)?ValeArt.hero(heroId(s),2,f,p,Battle.B?.t):actor(s,p,f)
})()
const beginFight=Battle.start
Battle.start=function(...args){
 if(!args[1]?.sim)$('#guide')?.remove()
 const m=Field.map
 if(m?.level&&!args[1]?.boss&&Array.isArray(args[0])){
  const {hp,power,reward}=m.profile
  const enemyProfile={}
  for(const id of args[0]){
   const e=DB.ENEMIES[id]
   if(!e||e.boss)continue
   enemyProfile[id]={...e,hp:Math.round(e.hp*hp),mag:Math.round(e.mag*power),str:Math.round(e.str*power),
    xp:Math.round(e.xp*reward),gold:Math.round(e.gold*reward),ap:Math.round(e.ap*reward)}
  }
  args[1]={...args[1],enemyProfile}
 }
 return beginFight.apply(this,args)
}
const arrange=Battle.layout
Battle.layout=function(){
 arrange.call(this)
 if(this.B.party.length===4)this.B.party.forEach((p,i)=>{p.px=this.B.W*(i%2?.87:.74);p.py=this.B.H*(.48+i*.16)})
 for(const e of this.B.foes)e.py=Math.min(e.py,this.B.H-41)
}


DB.PATH_LV=[]
Battle.pathChoices=async()=>{}
Menu.open=async function(){
 Game.mode='menu';Field.path=[];Field.pending=null;AUD.sfx('ok')
 for(;;){
 const [f,w]=this.frame(null)
 w.innerHTML='<div class="gold">'+Game.s.gold+' crowns · '+fmtTime(Game.s.time)+'</div><p class="small">'+esc(objective())+'</p>'+partyChars().map(c=>{c.pendingPath=[];return this.charRow(c)}).join('')
 this.paint(w)
 const k=await UI.choose(null,['Items','Equip','Training','Still','Combat guide','Config','Save','Close'].map(label=>({label,right:(label==='Training'&&untrained()||label==='Still'&&labChoice())?'◆':'',disabled:label==='Save'&&!this.canSave()})),{parent:f,grid:true,back:false})
 f.remove()
 if(!k||k==='Close')break
 if(k==='Combat guide')await UI.choose('Combat',[{label:'Close'}],{desc:'Orin brews while walking. Use tea and heals in Items. Auto saves bombs for bosses. Strike hits one foe and restores 3 MP. Check Training for new level skills. Blade techniques share the Duel delay and interrupt bonuses. Auto gets one success. Assist gives two and skips timed challenges.  Flame burns, Frost slows, and Rain soaks the enemy group. Pair Flame with Frost on one foe for double damage. After Rain, use Frost to freeze one foe or Flame to blind the group. Strike earns one note and a reaction earns two. Hush spends two to cancel charges. Refrain heals and advances allies. Finale hits all foes and consumes marks for double damage. Each costs three notes.',back:false})
 else await this[k.toLowerCase()]()
 }
 Game.mode='field'
}
function battleBack(){
 return [...document.querySelectorAll('#bcmd button')].find(b=>b.textContent.trim()==='Back')
}
const tapBattle=Battle.tap
Battle.tap=function(x,y){
 if(document.querySelector('.trialCover'))return
 const pick=this.B?.picking
 tapBattle.call(this,x,y)
 if(pick&&this.B?.picking!==pick)return
 battleBack()?.click()
}
document.addEventListener('pointerdown',e=>{
 const back=[...document.querySelectorAll('[data-dismiss=yes]')].pop()
 const btn=back||(Game.mode==='battle'?battleBack():null)
 if(e.target.closest('.trialCover'))return
 if(!btn||e.target.closest('#bcmd,#autoBtn')||Game.mode==='battle'&&e.target===Game.cv)return
 const pane=btn.closest('.win')
 if(pane?.contains(e.target)||e.target.closest('.win')?.parentElement===pane?.parentElement&&pane?.parentElement.matches('.full'))return
 e.preventDefault();e.stopImmediatePropagation();btn.click()
},true)

Battle.autoAct=async function(u){
 const foes=this.alive('e'),b=this.B,el=kit[u.id][2]
 if(b.notes>=2&&foes.some(t=>t.charge))return this.doCmd(u,'hush',true)
 const team=this.alive('p'),weak=team.find(p=>p.hp<p.mhp*.38)
 if(b.notes===3&&team.length>1)return perform(u,weak?'refrain':'finale',true)
 if(u.id==='brann'){
 const stock=still().stock
 if(weak&&stock.balm)return brewCommand(u,{key:'balm',target:weak})
 if(b.opts.boss&&stock.cinder&&foes.some(t=>t.aura?.k==='chilled'))return brewCommand(u,{key:'cinder',target:foes.find(t=>t.aura?.k==='chilled')})
 return this.doCmd(u,'attack',foes[0])
 }
 if(u.id==='sera'&&weak&&u.mp>=5)return perform(u,'mend',weak)
 if(u.id==='mira'&&u.mp>=5&&foes.some(t=>t.aura?.k==='soaked'))return perform(u,'dial',foes.find(t=>t.aura?.k==='soaked'))
 if(u.id==='kael'&&u.mp>=5&&foes.some(t=>t.charge))return perform(u,'duel',foes.find(t=>t.charge))
 const good=foes.filter(t=>!t.E.immune.includes(el)&&!t.E.absorb.includes(el)&&!t.E.resist.includes(el))
 const t=good.find(t=>t.aura&&DB.REACT[el+'>'+t.aura.k])||good.find(t=>t.E.weak.includes(el))||good.find(t=>!t.aura)
 return this.doCmd(u,t&&u.mp>=3?'signature':'attack',t||foes[0])
}
const sheet=n=>{if(typeof Image==='undefined')return null;const im=new Image();im.src=art+n+'.webp';return im}
const places=sheet("places")
const beasts=sheet('foes'),land=sheet('land')
const stamp=(c,img,i,x,y,s)=>c.drawImage(img,i%4*128,Math.floor(i/4)*128,128,128,Math.round(x-s/2),Math.round(y-s),s,s)
const bestiary='trooper scout wolf thorn lancer bat lynx islime crab eel wisp ironmaw rourke vorn2 siphon'.split(' '),sprites=new Map()
GFX.monster=function(tpl,pal,size){
 let i=bestiary.findIndex(k=>DB.ENEMIES[k]?.pal===pal)
 if(i<0)i=15
 const key=i+'/'+size
 if(sprites.has(key))return sprites.get(key)
 const [cv,c]=GFX.canvas(size,size)
 function draw(){c.clearRect(0,0,size,size);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';stamp(c,beasts,i,size/2,size,size)}
 if(beasts.naturalWidth)draw();else beasts.addEventListener('load',draw,{once:true})
 cv.bellCell=i;sprites.set(key,cv);return cv
}
// Use the full atlas resolution for live sprites while leaving the shared
// renderer's logical sprite dimensions, hit boxes and flash masks intact.
const paintBattle=Battle.draw
Battle.draw=function(ctx,...args){
 const blit=ctx.drawImage
 ctx.drawImage=function(img,...coords){
 if(img.bellCell===undefined||coords.length!==4||!beasts.naturalWidth)return blit.call(this,img,...coords)
 const i=img.bellCell
 this.save()
 this.imageSmoothingEnabled=true
 this.shadowColor='#100b19';this.shadowBlur=4
 const [x,y,w,h]=coords
 blit.call(this,beasts,i%4*128,Math.floor(i/4)*128,128,128,x,y,w,h)
 this.restore()
 }
 try{return paintBattle.call(this,ctx,...args)}finally{delete ctx.drawImage}
}


// Bake only the ground. Tile data remains authoritative for travel and taps.
let chart
function atlas(M,plan=null){
 const W=plan?.width||39,H=plan?.height||31,T=32,[cv,c]=GFX.canvas(W*T,(H+1)*T),tile=(x,y)=>M.rows[y]?.[x]||'~'
 let seed=(plan?plan.seed:Game.s.seed)>>>0
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const water=k=>plan?k==='~':'~r=|'.includes(k),snow=k=>'*AYF'.includes(k)
 const mask=(x,y,test)=>{
 const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
 return (1-b)*((1-a)*test(tile(i,j))+a*test(tile(i+1,j)))+b*((1-a)*test(tile(i,j+1))+a*test(tile(i+1,j+1)))
 }
 const sin=Math.sin
 for(let j=0;j<cv.height;j+=2)for(let i=0;i<cv.width;i+=2){
 const x=i/T-.5+.084*sin(j*.22)+.03*sin(j*.6+i*.34),y=j/T-.5+.08*sin(i*.17)+.04*sin(i*.41-j*.31)
 const n=.5*sin(x*2+y)+.4*sin(y*4-x*2)+.29*sin(x*8+y*6)+.22*sin(y*13)+rand()*.46
 const d=mask(x,y,water)+.05*n
 let col=d>.97?'#19577b':d>.79?'#226f8b':d>.58?'#299499':d>.49?'#64c1b0':d>.43?'#d0e8bd':d>.36?'#99734f':d>.21?'#dbbd7b':
 mask(x,y,snow)+n*.18>.42||!plan&&y<9+sin(x*.48)*1.6+n*.6?n>.84?'#f3f4de':n>.1?'#d0e3dd':n>-.5?'#aacbd0':'#88acb6':
 n>.99?'#b9bc62':n>.59?'#9db157':n>.06?'#84a250':n>-.5?'#69934d':'#508550'
 c.fillStyle=col;c.fillRect(i,j,2,2)
 if(rand()<.085){c.fillStyle=rand()<.5?'#fff4b622':'#052d391c';c.fillRect(i,j,d>.5?7:3,2)}
 }
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 const road=k=>'-=|MFWRIJ'.includes(k)
 const linksByTile=new Map()
 if(plan)for(const path of plan.roads)for(let j=1;j<path.length;j++){
  for(const [u,v] of [[path[j-1],path[j]],[path[j],path[j-1]]]){
   if(!linksByTile.has(u))linksByTile.set(u,new Set())
   linksByTile.get(u).add(v)
  }
 }
 // Roads and bridges occupy the ground plane. Project foreground terrain over them.
 const [,pen]=GFX.canvas(cv.width,cv.height)
 if(plan)WorldGen.courses(pen,plan)
 const pt=(x,y)=>{
  const X=x*T+16,Y=y*T+16
  if(tile(x,y)!=='-')return [X,Y]
  // Bend around uphill terrain, keeping the curve within the walkable tile.
  const peak=(dx,dy)=>Number('^A'.includes(tile(x+dx,y+dy)))
  const rise=peak(0,1)
  return [X+4*sin(y*1.46+x*.65)+5*(peak(-1,0)-peak(1,0)),Y+(rise?-10:5*sin(x*1.14+y*.72))]
 }
 pen.lineJoin=pen.lineCap='round'
 for(let [color,width] of [['#49362655',14],['#88623c',10],['#cc9755',8],['#f1cc84',4]]){
 pen.lineWidth=width;pen.strokeStyle=color;pen.beginPath()
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(road(tile(x,y))){
 const [X,Y]=pt(x,y)
 const links=[[1,0],[0,1],[-1,0],[0,-1]].filter(([a,b])=>{
  if(plan)return linksByTile.get(y*W+x)?.has((y+b)*W+x+a)
  if(!road(tile(x+a,y+b)))return false
  // Keep adjacent stretches of a switchback from forming a ladder.
  return !(b&&road(tile(x-1,y))&&road(tile(x-1,y+b))&&road(tile(x+1,y))&&road(tile(x+1,y+b)))
 })
 const ends=links.map(([a,b])=>{const [u,v]=pt(x+a,y+b);return [(X+u)/2,(Y+v)/2]})
 if(ends.length===2){
  pen.moveTo(...ends[0]);pen.quadraticCurveTo(X,Y,...ends[1])
 }else for(const end of ends){pen.moveTo(X,Y);pen.lineTo(...end)}
 }
 pen.stroke()
 }
 for(let y=0;y<M.rows.length;y++)for(let x=0;x<M.rows[y].length;x++){
 if(!'=|'.includes(tile(x,y)))continue
 const r=tile(x,y)==='|'?Math.PI/2:0
 pen.save();pen.translate(x*T+16,y*T+16);pen.rotate(r)
 pen.fillStyle='#503326';pen.fillRect(-23,-10,46,20)
 for(let a=-22;a<23;a+=5){pen.fillStyle='#cf884b';pen.fillRect(a,-8,4,16);pen.fillStyle='#ffce75';pen.fillRect(a,-8,1,16)}
 for(const a of [-21,19])for(const b of [-11,7]){
  pen.fillStyle='#4b2f30';pen.fillRect(a-2,b,6,6);pen.fillStyle='#ffdb8c';pen.fillRect(a-1,b,4,3)
 }
 pen.restore()
 }
 ValeArt.relief(c,tile,rand,pen,plan)
 if(plan){
  WorldGen.paint(c,plan,land,stamp)
  return {M,cv}
 }
 for(let i=1;i<sites.length;i++){
  const [x,y]=sites[i],port=ids[i]==='town',X=x*T+16,Y=y*T+26
  if(port){
   c.save();c.translate(X,Y)
   for(const [a,b,len] of [[8,-5,45],[-19,8,46]]){
    c.fillStyle='#17394d99';c.fillRect(a,b+3,len,7)
    c.fillStyle='#502f29';c.fillRect(a,b,len,7)
    for(let u=1;u<len;u+=4){c.fillStyle='#d69957';c.fillRect(a+u,b+1,3,5)}
    for(let u=7;u<len;u+=11){c.fillStyle='#5b392d';c.fillRect(a+u,b-2,3,4);c.fillStyle='#ffda87';c.fillRect(a+u,b-2,3,1)}
   }
   c.restore()
   stamp(c,land,15,X+83,Y+7,33)
  }
  stamp(c,land,MAPS[ids[i]]?.icon??(i+7),X+(port?4:0),Y+(port?10:0),75)
 }
 return {M,cv}
}
const localDraw=Field.draw
Field.draw=function(ctx,W,H,dt){
 const m=this.map
 if(m?.id!=='world'||!land?.naturalWidth)return localDraw.call(this,ctx,W,H,dt)
 this.vw=W;this.vh=H;this.S=Math.max(1.625,Math.round(W/13)/16,Math.ceil(H/30)/16)
 this.update(dt);guide()
 if(chart?.M!==m)chart=atlas(m)
 const T=this.S*16,{x:ox,y:oy}=this.cam(),t=this.t
 ctx.save();ctx.translate(-ox,-oy);ctx.imageSmoothingEnabled=true
 ctx.drawImage(chart.cv,0,0,39*T,32*T)
 for(let i=0;i<220;i++){
 const x=i*73%39,y=i*47%31
 if(!'r~'.includes(m.rows[y][x]))continue
 ctx.fillStyle='rgba(203,255,252,'+(.32+.3*Math.sin(i+t*2))+')';ctx.fillRect((x+.48+.18*Math.sin(t+i))*T,(y+.5)*T,7,1.5)
 }
 for(const [x,y] of this.path){ctx.fillStyle='#663c26';ctx.fillRect((x+.5)*T-3,(y+.5)*T-3,6,6);ctx.fillStyle='#fffab5';ctx.fillRect((x+.5)*T-2,(y+.5)*T-2,4,4)}
 const X=(this.rx+.5)*T,Y=(this.ry+1)*T
 ctx.fillStyle='#17212e88';ctx.beginPath();ctx.ellipse(X,Y-3,T*.43,5,0,0,7);ctx.fill()
 ctx.imageSmoothingEnabled=false
 ctx.drawImage(GFX.person(DB.CHARS[Game.s.party[0]].spr,this.dir,this.from&&this.moveT<.5?this.frame+1:0),Math.round(X-T/2),Math.round(Y-T*1.5),T,1.5*T)
 ctx.textAlign='center';ctx.font='bold 15px Georgia'
 for(let i=1;i<sites.length;i++){
 const x=(sites[i][0]+.5)*T,y=(sites[i][1]-1.55)*T,on=i===targetSite()&&!Game.s.flags.won
 const w=Math.ceil(ctx.measureText(towns[i]).width/2)+10
 ctx.fillStyle='#102331ee';ctx.strokeStyle=on?'#ffdc71':'#9da995'
 ctx.fillRect(x-w,y-16,w*2,22);ctx.strokeRect(x-w,y-16,w*2,22)
 ctx.fillStyle=on?'#ffdc71':'#faf3d3';ctx.fillText(towns[i],x,y)
 if(on)ctx.fillText('◆',x,y-21+3*Math.sin(t*4))
 }
 ctx.restore()
    if (this.fade > 0 || this.fadeDir > 0) { this.fade = Math.max(0, Math.min(1, (this.fade || 0) + (this.fadeDir || -1) * (dt || .016) * (this.fadeDir > 0 ? 6 : 3.2))); if (this.fade > 0) { ctx.fillStyle = 'rgba(0,0,0,' + this.fade + ')'; ctx.fillRect(0, 0, W, H) } }
}
const localTap=Field.tap
Field.tap=function(x,y){
 if(this.map?.id==='world'&&land?.naturalWidth){
 const cam=this.cam(),T=16*this.S
 for(const [a,b] of sites.slice(1)){
 const dx=x+cam.x-(a+.5)*T,dy=y+cam.y-b*T
 if(Math.abs(dx)<(dy<-T?50:T)&&dy>=-1.55*T-16&&dy<.82*T)return fieldTap.call(this,(a+.5)*T-cam.x,(b+.5)*T-cam.y)
 }}
 return localTap.call(this,x,y)
}

function paintPlace(c,o,x,y,t,time){
 if(o.cell<12)return District(c,o,x,y,t,time)
 if(!places?.naturalWidth)return
 const n=o.cell,w=t*o.size,X=x+t/2,Y=y+t+(n===11?Math.sin(time*2)*3:0)
 c.save()
 c.fillStyle='#110f224f';c.beginPath();c.ellipse(X,Y-t*.13,w*.49,t*.28,0,0,7);c.fill()
 c.imageSmoothingEnabled=true
 c.drawImage(places,n%4*160,Math.floor(n/4)*160,160,160,Math.round(X-w/2),Math.round(Y-w),w,w)
 if(n>=12){
 const glow=c.createRadialGradient(X,Y-w*.41,0,X,Y-w*.41,w*.51)
 glow.addColorStop(0,n>=12?'#56eddb55':'#ffb44b4f');glow.addColorStop(1,'#00000000')
 c.globalCompositeOperation='screen';c.globalAlpha=.75+.24*Math.sin(time*2+n)
 c.fillStyle=glow;c.fillRect(X-w/2,Y-w,w,w);c.globalAlpha=1;c.globalCompositeOperation='source-over'
 }
 if(o.title){
 c.font='bold 14px Georgia';c.textAlign='center';const r=c.measureText(o.title).width/2+7
 c.fillStyle='#111625ee';c.strokeStyle='#d6b077';c.fillRect(X-r,Y-20,r*2,19);c.strokeRect(X-r,Y-20,r*2,19)
 c.fillStyle='#ffeac0';c.fillText(o.title,X,Y-6)
 }
 c.restore()
}
const streetTap=Field.tap
Field.tap=function(x,y){
 const T=this.S*16,cam=this.cam(),tx=(x+cam.x)/T,ty=(y+cam.y)/T
 for(const h of this.map.quarter?.homes||[])if(h.name&&tx>=h.x&&tx<h.x+h.w&&ty>=h.y+1-h.h&&ty<h.y+1)
  return fieldTap.call(this,(h.x+(h.w>>1)+.5)*T-cam.x,(h.y+.5)*T-cam.y)
 for(const p of this.map.spots||[])if(p.title&&Math.abs(tx-p.x-.5)<p.size/2&&ty>=p.y+1-p.size&&ty<p.y+1){
 return fieldTap.call(this,(p.x+.5)*T-cam.x,(p.y+.5)*T-cam.y)
 }
 return streetTap.call(this,x,y)
}
function localGoal(){
 const m=Field.map
 if(m.id==='ruins'){
 if(Game.s.flags.opened)return [18,9]
 return [!!q.flip!==!!Game.s.flags.first?30:5,9]
 }
 return m.lead
}
function compass(pos){
 const dx=pos[0]-Field.px,dy=pos[1]-Field.py
 return Math.abs(dx)+Math.abs(dy)<2?'◆':Math.abs(dx)>Math.abs(dy)?dx>0?'→':'←':dy>0?'↓':'↑'
}

// Orin's travelling still. One completed tile is one tick of brewing time.
Object.assign(DB.CHARS.brann,{name:'Orin',role:'Alchemist'})
Object.assign(DB.CHARS.brann.spr,{cloth:'#196556',accent:'#97db72',skin:'#a96040',beard:'#322331'})
kit.brann=['Cinder','Burn','fire']
const recipes={
 moon:['Moon tea',85,'Restore 12 MP to one ally.',12],
 storm:['Storm glass',156,'330 base lightning to one foe. Pair with Rain.',330],
 balm:['Balm',42,'Restore 90 HP to one ally.',90],
 cinder:['Cinder bomb',108,'180 base fire damage to one foe. Pair with Frost.',180],
 tea:['Iron tea',66,'Ward one ally for 3 turns (−40% damage). Use before a fight or during it.'],
 mist:['Silver mist',105,'Restore 165 HP to each standing ally.',165],
 burst:['Star bomb',144,'260 base fire damage to every foe.',260]
}
function still(){
 const l=Game.s.lab??={stock:{balm:1,cinder:3,mist:0,burst:0},steps:0,progress:0,cursor:0,focus:'cycle',path:null,master:null}
 l.stock.tea??=0;l.stock.moon??=0;l.stock.storm??=0
 return l
}
function formulas(l){
 return ['balm','cinder',...(l.path?[l.path==='herbal'?'mist':'burst']:[]),'tea',...learnedArts('brann').map(r=>r[3])]
}
function brewCost(k,l){
 const specialist=k==='balm'&&l.path==='herbal'||k==='cinder'&&l.path==='ember'
 return Math.ceil(recipes[k][1]/((l.master==='quick'?1.5:1)*(specialist?1.5:1)))
}
function nextBrew(){
 const l=still(),keys=formulas(l)
 for(let j=0;j<keys.length;j++){
  const i=(l.cursor+j)%keys.length,k=keys[i]
  if(l.focus!=='cycle'&&l.focus!==k)continue
  const shared=l.master==='apothecary'&&k==='balm'
  const count=shared?Game.s.inv.potion||0:l.stock[k]
  if(count>=(shared?12:3))continue
  // Each recipe keeps its own unfinished batch, including on a focus change.
  l.batches??={[k]:l.progress||0}
  l.progress=l.batches[k]||0
  return {k,i,shared,cost:brewCost(k,l),label:shared?'Pack potion':recipes[k][0]}
 }
}
function canDrink(c,k){
 return c.hp>0&&(k==='tea'?!c.ironTea:k==='moon'?c.mp<stats(c).mmp:c.hp<stats(c).mhp)
}
Menu.fieldBrews=function(){
 const l=still()
 return formulas(l).filter(k=>['balm','mist','tea','moon'].includes(k)&&l.stock[k]).map(k=>({
  label:recipes[k][0],value:'brew-'+k,right:'Orin ×'+l.stock[k],
  info:k==='tea'?'Begin next battle with Ward for 3 turns.':recipes[k][2],
  disabled:!Game.s.party.includes('brann')||Game.s.roster.brann.hp<=0||!partyChars().some(c=>canDrink(c,k))
 }))
}
Menu.drink=async function(k){
 const l=still(),team=partyChars()
 if(!this.fieldBrews().some(row=>row.value==='brew-'+k&&!row.disabled))return
 const whole=k==='mist'
 const id=await UI.choose(recipes[k][0],whole?[{label:'Heal party',value:'all',info:recipes[k][2]}]:
 team.map(c=>({value:c.id,label:cname(c.id),disabled:!canDrink(c,k),right:k==='moon'?c.mp+'/'+stats(c).mmp+' MP':c.hp+'/'+stats(c).mhp+' HP',info:c.ironTea?'Ward ready for next battle':''})))
 if(!id)return
 const targets=team.filter(c=>(whole||c.id===id)&&canDrink(c,k))
 if(!targets.length||!l.stock[k])return
 l.stock[k]--
 let restored=0
 for(const c of targets){
  if(k==='tea')c.ironTea=true
  else if(k==='moon'){restored=Math.min(stats(c).mmp-c.mp,recipes[k][3]);c.mp+=restored}
  else{
   const amount=Math.min(recipes[k][3],stats(c).mhp-c.hp)
   c.hp+=amount;restored+=amount
  }
 }
 AUD.sfx('heal')
 UI.toast(k==='tea'?cname(id)+' · Ward ready for next battle':'Restored '+restored+(k==='moon'?' MP':' HP'))
}
function labChoice(){
 const l=still()
 return !l.path?l.steps>=20:!l.master&&Game.s.chapter>=2
}
function brewStep(){
 if(!Game.s.party.includes('brann'))return
 const l=still(),r=nextBrew()
 l.steps++
 if(r)l.batches[r.k]=++l.progress
 if(r&&l.progress>=r.cost){
 l.batches[r.k]=0
 l.progress=0;l.cursor=(r.i+1)%formulas(l).length
 if(r.shared)addItem('potion',1)
 else l.stock[r.k]++
 if(!Game.auto)UI.toast('Orin · '+r.label+' +1',1100)
 }
 if(l.steps===20&&!l.path&&!Game.auto)UI.toast('Orin · choose a recipe in Menu → Still')
}
function labLine(){
 const r=nextBrew()
 return r?r.label+' · '+Math.max(1,r.cost-still().progress)+' steps':'Bottles full'
}
Menu.still=async function(){
 const l=still()
 for(;;){
 const r=nextBrew(),f=this.frame('Orin · Travelling still'),w=f[1]
 w.innerHTML+='<p class="gold">'+labLine()+'</p><div class="life"><div style="width:'+(r?Math.min(100,100*l.progress/r.cost):100)+'%"></div></div><div class="small">'+[l.path==='herbal'?'Herbalist':l.path?'Embercraft':'Apprentice',l.master==='quick'?'Quick still':l.master?'Apothecary':'',l.steps+' steps'].filter(Boolean).join(' · ')+'</div>'
 const desc=l.master==='apothecary'?'New balms enter the Pack as 150 HP potions, up to 12. Existing balms stay with Orin.':'Walk to refill up to 3 per recipe. Use heals and tea in Items.'
 const opts=['cycle',...formulas(l)].map(k=>{
 const shared=k==='balm'&&l.master==='apothecary'
 return {label:(l.focus===k?'◆ ':'')+(k==='cycle'?'Rotate recipes':shared?'Pack potion':recipes[k][0]),value:k,right:k==='cycle'?'Auto':shared?(Game.s.inv.potion||0)+'/12':l.stock[k]+'/3',info:k==='cycle'?'Skip full recipes. Tap a recipe to focus.':brewCost(k,l)+' steps · '+(shared?'Anyone can use these from Pack.':recipes[k][2])}
 })
 if(!l.master)opts.unshift({label:l.path?'Mastery':'Specialize',value:'learn',disabled:!labChoice(),right:labChoice()?'Choose':l.path?'Chapter 3':l.steps+'/20 steps'})
 const k=await UI.choose(null,opts,{parent:f[0],desc})
 f[0].remove()
 if(!k)return
 if(k==='learn'){
 const choices=l.path?[['apothecary','Apothecary','Stabilize future balms as shared Potions in the Pack.'],['quick','Quick still','Brew every private recipe 50% faster.']]:[['herbal','Herbalist','Silver mist heals 165 HP per ally. Brew Balm 50% faster.'],['ember','Embercraft','Star bomb deals 260 base fire damage to all. Brew Cinder 50% faster.']]
 const value=await UI.choose('Choose a permanent branch',choices.map(([value,label,info])=>({label,value,info})))
 if(value&&await UI.choose('Learn '+choices.find(c=>c[0]===value)[1]+'?',[{label:'Learn permanently',value:1}])){
 l[l.path?'master':'path']=value;l.focus='cycle'
 if(value==='apothecary')l.cursor=0
 AUD.sfx('level')
 if(this.canSave())saveGame()
 }
 }else l.focus=k
 }
}
async function brewCommand(u,auto){
 if(u.id!=='brann')return null
 const l=still(),b=Battle.B
 const key=auto?.key||await Battle.sub('Brews · '+labLine(),formulas(l).map(k=>({value:k,label:recipes[k][0],right:'×'+l.stock[k],disabled:!l.stock[k],info:recipes[k][2]})))
 if(!key||!l.stock[key])return null
 const healing=key==='balm'||key==='mist'||key==='tea'||key==='moon',area=key==='burst'||key==='mist'
 let target=auto?.target||await Battle.target(area?(healing?'allies':'enemies'):healing?'ally':'enemy')
 if(!target)return null
 const targets=(Array.isArray(target)?target:[target]).filter(t=>!t.ko)
 if(!targets.some(t=>!healing||(key==='tea'?(t.st.ward||0)<3:key==='moon'?t.mp<t.mmp:t.hp<t.mhp))){
  if(!b.fast)UI.toast('No effect · bottle kept')
  return null
 }
 l.stock[key]--
 if(!b.fast){AUD.sfx(healing?'heal':'fire');b.cut={id:u.id,text:recipes[key][0],start:b.t}}
 Battle.castFx(u,healing?'holy':key==='storm'?'bolt':'fire')
 await Battle.sleep(300)
 for(const t of targets){
 if(key==='moon'){t.mp=Math.min(t.mmp,t.mp+recipes[key][3]);Battle.pop(t,'MP restored','#80dfff')}
 else if(key==='tea'){t.st.ward=Math.max(t.st.ward||0,3);Battle.pop(t,'Ward','#9edaff')}
 else if(healing){Battle.hitFx(t,'heal');Battle.heal(t,Math.min(t.mhp-t.hp,recipes[key][3]))}
 else await Battle.strike(u,t,{mag:recipes[key][3],fixedMag:0,el:key==='storm'?'bolt':'fire'})
 }
 await Battle.sleep(280);return 1
}
