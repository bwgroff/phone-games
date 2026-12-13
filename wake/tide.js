// Heading zero is north (-Z). Positive angles turn to port.
export const { PI, sin, cos, abs, min, max, hypot, atan2 } = Math,
  TAU = 2 * PI;
export const cap = (n, a = 0, b = 1) => max(a, min(n, b)),
  mix = (a, b, k) => a + (b - a) * k,
  wrap = (a) => atan2(sin(a), cos(a));
export const distance = (a, b) => hypot(a.x - b.x, a.z - b.z),
  bearing = (a, b) => atan2(a.x - b.x, a.z - b.z);
export const smooth = (a, b, rate, dt) => mix(a, b, 1 - Math.exp(-rate * dt));
export function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function wind(s) {
  const t = s.clock;
  return {
    from: mix(
      -1.47,
      -1.21 +
        0.62 * sin(t * 0.047) +
        0.46 * sin(s.x * 0.0067 + t * 0.026) +
        0.18 * cos(s.z * 0.013 - t * 0.12),
      cap((t - 34) / 22),
    ),
    knots: 14 + 3.5 * sin(t * 0.17 + s.z * 0.018) + 2.1 * cos(s.x * 0.025 - t * 0.31) + 1.4 * sin(t * 0.79),
  };
}
// A simplified sailing polar. Reaching is faster than running, and
// below 34 degrees off the wind the sail luffs.
export function polar(angle) {
  const x = (abs(wrap(angle)) * 180) / PI;
  let points = [
    [0, 0.04],
    [28, 0.09],
    [36, 0.31],
    [49, 0.68],
    [75, 0.91],
    [105, 1],
    [130, 0.94],
    [155, 0.8],
    [180, 0.69],
  ];
  for (let i = 1; i < points.length; i++) {
    let [a, l] = points[i - 1],
      [b, h] = points[i];
    if (x <= b) return mix(l, h, (x - a) / (b - a));
  }
  return 0.69;
}
export function wave(x, z, t, rough = 0) {
  return (
    (1 + rough * 0.55) *
    (0.45 * sin(0.224 * x + 0.265 * z + t * 1.43) +
      0.23 * sin(-0.452 * x + 0.218 * z + t * 1.77) +
      0.115 * sin(0.69 * x + 0.56 * z + t * 2.18) +
      0.32 * sin(z * 0.12 + t * 0.9))
  );
}
export function prepare(s) {
  Object.assign(s, {
    rudder: 0,
    turn: 0,
    heel: 0,
    boom: 0,
    drive: 0,
    flight: 0,
    air: 0,
    speed: 0,
    charge: 0,
    sheet: 0.55,
    anchored: false,
    autoTrim: true,
    assist: false,
    cam: s.a,
    boost: 0,
    tack: 0,
  });
  return s;
}
export function helm(s, dt, input) {
  const w = wind(s),
    angle = wrap(s.a - w.from),
    awa = abs(angle),
    power = polar(angle);
  const ideal = cap((awa - 0.53) / 2.56, 0.06, 0.99);
  s.wind = w;
  s.angle = angle;
  s.ideal = ideal;
  if (s.autoTrim) s.sheet = smooth(s.sheet, ideal, 2.4, dt);
  const trim = cap(1 - abs(ideal - s.sheet) * 1.42, 0.22);
  s.eff = trim * power;
  s.tack = max(0, s.tack - dt);
  if (awa < 0.42 && s.speed > 2) {
    if (!s.tack) s.entry = Math.sign(angle);
    s.tack = 3;
  }
  if (s.tack > 0 && awa > 0.8 && trim > 0.82 && Math.sign(angle) !== s.entry) {
    s.tack = 0;
    s.speed = max(s.speed, 9);
    input.event?.('Clean tack');
  }
  s.rudder = smooth(s.rudder, input.steer, 5, dt);
  s.turn = smooth(s.turn, s.rudder * (0.58 + 0.47 * cap(s.speed / 5)) * (s.anchored ? 0.5 : 1), 4, dt);
  s.a = wrap(s.a + s.turn * dt);
  s.cam = wrap(s.cam + wrap(s.a - s.cam) * (1 - Math.exp(-dt * 5.6)));
  s.boom = smooth(s.boom, Math.tanh(sin(angle) * 5) * (0.17 + s.sheet * 1.14), 2.9, dt);
  s.boost = max(0, s.boost - dt);
  const flying = s.boost > 0 && s.songs.length > 0 && !s.anchored;
  s.flight = smooth(s.flight, flying ? 1 : 0, flying ? 1.25 : 2, dt);
  s.drive = smooth(s.drive, s.anchored ? 0 : s.eff, 3, dt);
  let speed = w.knots * 0.5144 * s.drive * (1 - 0.17 * abs(s.rudder)) * (s.relics.includes(1) ? 1.14 : 1);
  if (s.anchored) speed = 0;
  if (s.boost > 0 && !s.anchored) speed = max(speed, flying ? 22 : 13);
  s.speed = smooth(s.speed, speed, s.anchored ? 1.8 : speed > s.speed ? 0.49 : 0.34, dt);
  s.heel = smooth(
    s.heel,
    cap((-0.34 * sin(angle) * s.drive * w.knots) / 14 + 0.16 * s.turn, -0.45, 0.45),
    2.7,
    dt,
  );
  let drift = 0.31 * (1 - s.flight) * (s.anchored ? 0 : 1);
  s.x += dt * (-sin(s.a) * s.speed + drift * sin(w.from));
  s.z += dt * (-cos(s.a) * s.speed + drift * cos(w.from));
}
export function pilot(s, goal) {
  let a = bearing(s, goal),
    w = wind(s),
    rel = wrap(a - w.from);
  if (abs(rel) < 0.78) {
    if (!s.side || s.side * rel < -0.36) s.side = Math.sign(rel) || 1;
    a = w.from + s.side * 0.96;
  } else s.side = Math.sign(rel);
  return cap(wrap(a - s.a) * 2.1, -1, 1);
}
export const races = ['The lantern run', 'The glass squall', 'Race the drowned'];
export const raceStory = [
  'Mara’s old courier route still lights up at dusk. Thread the gold arches in order. The clock starts when you cast off.',
  'Three lightkeepers are stranded in the storm. Pick them up at the flares and return to port. Red water marks a lightning strike.',
  'Race the phantom clipper through the arches. The clock shows how long until it finishes. Cut inside the bends and use your gusts.',
];
export function course(s, id) {
  let port = s.sites[id * 3],
    rand = rng(port.seed),
    route = [],
    a = (id * TAU) / 3;
  let count = [9, 4, 13][id];
  // The course lies outside the harbor, away from other islands.
  for (let i = 1; i <= count; i++) {
    let u = (i / count) * TAU,
      along = (id === 1 ? 112 : 125 + id * 16) * sin(u),
      out = (id === 1 ? 112 : 85 + id * 9) * (1 - cos(u)) + 34;
    along += i === count ? 0 : (rand() - 0.5) * 28;
    route.push({ x: port.x + cos(a) * along + sin(a) * out, z: port.z - sin(a) * along + cos(a) * out });
  }
  return route;
}
export function beginRun(s, id) {
  let route = course(s, id),
    o = s.sites[id * 3];
  s.x = o.x + sin((id * TAU) / 3) * 34;
  s.z = o.z + cos((id * TAU) / 3) * 34;
  s.a = bearing(s, route[0]);
  prepare(s);
  return {
    start: { x: s.x, z: s.z },
    route,
    id,
    index: 0,
    clock: 0,
    limit: [214, 262, 218][id],
    strikes: [],
    warning: 4,
    stun: 0,
  };
}
export function runStep(s, r, dt, event) {
  r.clock += dt;
  r.stun = max(0, r.stun - dt);
  if (r.id === 1) {
    r.warning -= dt;
    if (r.warning < 0) {
      r.warning = 7.2;
      r.strikes.push({ x: s.x - sin(s.a) * s.speed * 1.65, z: s.z - cos(s.a) * s.speed * 1.65, ttl: 2.35 });
      event('Turn away from the red water!');
    }
    for (let q of r.strikes) {
      q.ttl -= dt;
      if (q.ttl <= 0 && !q.spent) {
        q.spent = true;
        if (distance(s, q) < 7.5 && s.flight < 0.25) {
          r.clock += 3;
          s.speed *= 0.3;
          r.stun = 0.6;
          event('Lightning · 3 s lost');
        }
      }
    }
    r.strikes = r.strikes.filter((q) => q.ttl > -0.5);
  }
  if (distance(s, r.route[r.index]) < (r.id === 1 ? 12 : 10)) {
    r.index++;
    s.speed = max(s.speed, 8);
    event(r.id === 1 ? 'Survivor aboard' : 'Through the arch');
    if (r.index >= r.route.length) return 'win';
  }
  if (r.clock > r.limit) return 'lost';
}
// A boss pulls the ship into its wake. The helm now changes lateral
// velocity, with the same delayed rudder response as at sea.
export function duel(s, id) {
  const hp = [129, 172, 209, 296][id];
  return {
    flank: 0,
    side: id % 2 ? 1 : -1,
    shots: 0,
    returnIn: 0,
    id,
    hp,
    max: hp,
    elapsed: 0,
    phase: 1,
    x: 0,
    v: 0,
    bank: 0,
    bossX: 0,
    events: [],
    beat: 0,
    until: 1.8,
    orb: 1,
    air: 0,
    leap: 0,
    immune: 0,
    flash: 0,
    hit: 0,
    echo: 0,
    charge: s.relics.includes(2) ? 1 : 0.42,
    pulse: 0,
    bolts: [],
    streak: 0,
    seed: (s.seed + id * 37) % 239,
    far: 0,
    loot: 0,
  };
}
export function leap(s, b) {
  if (b.leap > 0) return false;
  b.leap = s.crew.includes(2) ? 2.25 : 2.8;
  b.air = 1;
  return true;
}
export function sing(s, b) {
  if (b.charge < 0.999) return false;
  b.charge = 0;
  b.pulse = 1;
  b.returnIn = 0.74;
  b.shots++;
  const amount = 9 + s.level + (s.crew.includes(1) ? 2 : 0) + min(b.streak, 4);
  b.bolts.push({ age: 0, x: b.x, amount });
  return true;
}
export function duelStep(s, b, dt, steer, event) {
  b.elapsed += dt;
  let t = b.elapsed,
    i = b.id;
  for (let k of ['leap', 'immune', 'flash', 'hit', 'pulse', 'echo']) b[k] = max(0, b[k] - dt);
  b.air = max(0, b.air - dt / 1.12);
  b.bossX = 4.8 * sin(t * (0.55 + i * 0.06)) + 0.84 * cos(t * 1.37);
  b.flank = smooth(b.flank, b.charge >= 1 || b.bolts.length ? b.side : 0, 4.7, dt);
  let phase = b.hp / b.max < 0.32 ? 3 : b.hp / b.max < 0.68 ? 2 : 1;
  if (phase !== b.phase) {
    b.phase = phase;
    b.echo = 1.6;
    event(phase === 2 ? 'The tide is turning' : 'Final surge');
    b.until += 0.7;
  }
  // Each singer has a signature pattern and changes it twice.
  let gust = (i === 2 || i === 3) && phase > 1 ? 2.8 * sin(t * 0.92) : 0;
  b.bank = smooth(b.bank, steer, 8, dt);
  b.v = smooth(b.v, b.bank * (13.8 + 0.3 * i) + gust, 5.3, dt);
  b.x = cap(b.x + dt * b.v, -7, 7);
  b.charge = min(1, b.charge + dt * (0.101 + (s.relics.includes(0) ? 0.021 : 0)));
  b.orb -= dt;
  b.until -= dt;
  const launch = (kind, x, width, delay) =>
    b.events.push({ kind, x, width, left: delay, span: delay, passed: false });
  if (b.orb <= 0) {
    let x = sin(b.seed + b.loot * 2.22) * 5.6;
    if (!b.loot) x = 0;
    launch('light', x, s.crew.includes(0) ? 2.9 : 2.25, 3.4);
    b.loot++;
    b.orb = 2.4;
  }
  if (b.until <= 0) {
    let pattern = [
      [0, 0, 1, 0, 2],
      [0, 2, 1, 2, 0],
      [1, 3, 0, 3, 2],
      [0, 3, 2, 1, 3, 1],
    ][i];
    let kind = pattern[b.beat % pattern.length],
      d = 3.45 - 0.18 * i - 0.19 * phase;
    if (phase === 3 && b.beat % 4 === 0) kind = 3;
    const lane = cap(b.x + b.v * 0.17, -5, 5);
    if (kind === 0) launch('flare', lane, 2.4, d);
    if (kind === 1) launch('wall', 0, 11, d);
    if (kind === 2) {
      let gap = 5 * sin(b.seed + b.beat * 1.76);
      launch('gate', gap, 2.65, d + 0.28);
    }
    if (kind === 3) {
      let side = b.x < 0 ? -1 : 1;
      for (let j = 0; j < 3; j++) launch('flare', side * (5 - j * 5), 2.19, d + 0.42 * j);
    }
    b.beat++;
    b.until = max(2.04, 3.75 - 0.23 * i - 0.31 * phase) + (kind === 3 ? 0.58 : 0);
  }
  for (let o of b.events) {
    o.left -= dt;
    if (o.passed || o.left > 0) continue;
    o.passed = true;
    const near = abs(o.x - b.x) < o.width,
      high = sin(PI * b.air) > 0.42;
    if (o.kind === 'light') {
      if (near) {
        b.charge = min(1, b.charge + 0.46);
        b.streak++;
        if (b.streak % 3 === 0) s.hp = min(s.max, s.hp + 2);
        event('chime');
      }
    } else if ((o.kind === 'gate' ? !near : near) && !high && b.immune <= 0) {
      let damage = 4 + Math.min(i, 2) + (phase === 3 ? 1 : 0);
      s.hp = max(0, s.hp - damage);
      b.immune = 1.28;
      b.flash = 0.45;
      b.streak = 0;
      event('damage');
    } else if (high && near && o.kind !== 'gate') {
      b.charge = min(1, b.charge + 0.29);
      event('Perfect leap');
    }
  }
  b.events = b.events.filter((o) => o.left > -0.42);
  for (let v of b.bolts) {
    v.age += dt;
    if (v.age >= 0.62) {
      b.side = b.shots % 3 === 0 ? b.side : -b.side;
      b.hp = max(0, b.hp - v.amount);
      b.hit = 0.48;
      event('impact');
    }
  }
  b.bolts = b.bolts.filter((v) => v.age < 0.62);
  if (!b.hp) return 'win';
  if (!s.hp) return 'lost';
}
