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
  s.eff = 0.64 + 0.36 * trim * power;
  s.tack = max(0, s.tack - dt);
  if (awa < 0.42 && s.speed > 2) {
    if (!s.tack) s.entry = Math.sign(angle);
    s.tack = 3;
  }
  if (s.tack > 0 && awa > 0.8 && trim > 0.82 && Math.sign(angle) !== s.entry) {
    s.tack = 0;
    s.speed = max(s.speed, 18);
    input.event?.('Clean tack');
  }
  s.rudder = smooth(s.rudder, input.steer, 13, dt);
  s.turn = smooth(s.turn, s.rudder * (1.43 + 0.61 * cap(s.speed / 8)) * (s.anchored ? 0.5 : 1), 11, dt);
  s.a = wrap(s.a + s.turn * dt);
  s.cam = wrap(s.cam + wrap(s.a - s.cam) * (1 - Math.exp(-dt * 10)));
  s.boom = smooth(s.boom, Math.tanh(sin(angle) * 5) * (0.17 + s.sheet * 1.14), 2.9, dt);
  s.boost = max(0, s.boost - dt);
  const flying = s.boost > 0 && s.songs.length > 0 && !s.anchored;
  s.flight = smooth(s.flight, flying ? 1 : 0, flying ? 1.25 : 2, dt);
  s.drive = smooth(s.drive, s.anchored ? 0 : s.eff, 8, dt);
  let speed =
    (11 + w.knots * 0.325) * s.drive * (1 - 0.17 * abs(s.rudder)) * (s.relics.includes(1) ? 1.14 : 1);
  speed *= 1 + (input.throttle || 0) * 0.58;
  if (s.anchored) speed = 0;
  if (s.boost > 0 && !s.anchored) speed = max(speed, flying ? 31 : 24);
  s.speed = smooth(s.speed, speed, s.anchored ? 4.2 : speed > s.speed ? 2.6 : 1.8, dt);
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
  return cap(wrap(bearing(s, goal) - s.a) * 1.65, -1, 1);
}
export const races = ['The lantern run', 'The glass squall', 'Race the drowned'];
export const raceStory = [
  'Sail through all 9 gold arches in order before time runs out.',
  'Three lightkeepers are stranded in the storm. Pick them up at the flares and return to port. Red water marks a lightning strike.',
  'Pass through 13 arches in order. Finish before the ghost ship catches you at the last arch. The timer shows how long you have left.',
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
    limit: [123, 148, 135][id],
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
    event(r.id === 1 ? (r.index === 4 ? 'Back in port' : 'Keeper rescued') : 'Through the arch');
    if (r.index >= r.route.length) return 'win';
  }
  if (r.clock > r.limit) return 'lost';
}
// A whale follows a fixed migration route outside the first harbor.
export function migration(port, clock) {
  const t = clock % 95,
    arc = (TAU * t) / 95,
    u = (t + 1) % 19;
  return {
    x: port.x + 78 * sin(arc - 0.46),
    z: port.z + 88 + 28 * cos(arc),
    y: -7 + 11 * sin(PI * cap(u / 10)),
    yaw: atan2(78 * cos(arc - 0.46), -28 * sin(arc)),
    pitch: -0.68 * cos(PI * cap(u / 10)),
  };
}

// Convert deviceorientation (intrinsic ZXY) to right, forward and up
// in the phone's calibrated frame. Project the neutral forward vector
// onto the horizon so that twisting the screen doesn't turn the camera.
const rad = PI / 180;
export function basis({ alpha, beta, gamma }, angle = 0) {
  const a = alpha * rad,
    p = beta * rad,
    r = gamma * rad,
    h = angle * rad;
  const X = [
      cos(a) * cos(r) - sin(a) * sin(p) * sin(r),
      sin(a) * cos(r) + cos(a) * sin(p) * sin(r),
      -cos(p) * sin(r),
    ],
    Y = [-sin(a) * cos(p), cos(a) * cos(p), sin(p)],
    Z = [
      cos(a) * sin(r) + sin(a) * sin(p) * cos(r),
      sin(a) * sin(r) - cos(a) * sin(p) * cos(r),
      cos(p) * cos(r),
    ];
  return [X.map((v, i) => v * cos(h) - Y[i] * sin(h)), Y.map((v, i) => v * cos(h) + X[i] * sin(h)), Z];
}
const dot = (u, v) => u.reduce((a, n, i) => a + n * v[i], 0);
function azimuth(m, f) {
  const axis = (i) => m.reduce((a, v, k) => a + f[k] * v[i], 0);
  return atan2(axis(0), axis(1));
}
export function neutral(m) {
  const up = m.map((v) => v[2]),
    p = atan2(up[1], up[2]);
  const f = [0, cos(p), -sin(p)],
    right = [hypot(up[1], up[2]), -up[0] * sin(p), -up[0] * cos(p)];
  return { f, right, az: azimuth(m, f) };
}
export function readMotion(m, n, last = 0) {
  const yaw = wrap(azimuth(m, n.f) - n.az) / rad;
  const u = m.map((v) => v[2]);
  const side = abs(yaw) > (last && Math.sign(yaw) === last ? 27 : 43) ? Math.sign(yaw) : 0;
  const roll = -Math.asin(cap(dot(u, n.right), -1, 1)) / rad;
  const pitch = -Math.asin(cap(dot(u, n.f), -1, 1)) / rad;
  const axis = (v) => Math.sign(v) * cap((abs(v) - 5) / 16);
  // A left look maps forward lean to left rudder and right twist to speed.
  const turn = axis(side ? side * pitch : roll),
    power = axis(side ? -side * roll : pitch);
  const look = side ? side * cap(84 + (abs(yaw) - 78) * 0.78, 56, 127) : yaw * 0.68;
  return { side, turn, power, look: look * rad, lift: cap(-pitch / 6, -1, 1) };
}
export function duel(s, id) {
  const hp = [150, 204, 256, 330][id],
    flank = id % 2 ? 1 : -1;
  const b = {
    id,
    hp,
    max: hp,
    flank,
    x: -flank * 6,
    z: -38,
    y: 5,
    vx: flank * 13,
    vz: -7,
    yaw: flank * 2,
    clock: 0,
    phase: 'race',
    timer: 8,
    attacks: 0,
    turn: 0,
    power: 0,
    flash: 0,
    hit: 0,
    shots: [],
    sparks: [],
    heat: 0,
    cd: 0,
    hot: false,
    chain: [],
    landing: { x: s.x, z: s.z, a: s.a },
  };
  s.x = s.z = s.a = s.cam = s.flight = s.boost = s.heel = s.turn = 0;
  s.speed = 16;
  s.anchored = s.assist = false;
  for (let i = 0; i < 30; i++) b.chain.push({ x: b.x - flank * i * 1.25, z: b.z + i * 0.72 });
  return b;
}
export function leave(s, b) {
  Object.assign(s, b.landing);
  s.cam = s.a;
  s.anchored = true;
  s.speed = s.turn = s.rudder = s.heel = 0;
}
export const reach = (s) => 38 + (s.crew.includes(0) ? 8 : 0) + (s.relics.includes(2) ? 6 : 0);
// Light pulses follow the sight line captured at the moment of firing.
export function shoot(s, b, aim, event = () => {}) {
  if (!aim?.side || b.hot || b.cd > 0 || b.victory) return false;
  const { x, y, z, dx, dy, dz } = aim;
  b.shots.push({ x, y, z, dx, dy, dz, age: 0, side: aim.side });
  b.cd = 0.46;
  b.heat += s.relics.includes(0) ? 0.16 : 0.21;
  if (b.heat >= 1) b.hot = true;
  event('shoot');
  return true;
}
function burst(b, p, red = false) {
  b.sparks.push({ x: p.x, y: p.y || 1, z: p.z, age: 0, red });
}
function phase(b, name, time) {
  b.phase = name;
  b.timer = time;
}
function chase(s, b, dt, event) {
  const fx = -sin(s.a),
    fz = -cos(s.a),
    rx = cos(s.a),
    rz = -sin(s.a);
  b.timer -= dt;
  if (b.phase === 'race' && b.timer <= 0) {
    // The destination is fixed at the warning. A later change of
    // course or speed makes the dragon miss the moving boat.
    b.windup = 1.65 - 0.13 * b.id + (b.id === 3 && b.attacks % 2 ? 0.6 : 0);
    const lead = b.windup + 1.15;
    b.tx = s.x + fx * s.speed * lead;
    b.tz = s.z + fz * s.speed * lead;
    phase(b, 'warn', b.windup);
    event('roar');
  } else if (b.phase === 'warn' && b.timer <= 0) {
    phase(b, 'ram', 1.85);
    b.attacks++;
    b.struck = false;
    b.vx = (b.tx - b.x) / 1.15;
    b.vz = (b.tz - b.z) / 1.15;
  } else if (b.phase === 'ram' && b.timer <= 0) {
    if (!b.struck) event('Clean dodge');
    b.flank *= -1;
    phase(b, 'dive', 1.55);
  } else if (b.phase === 'dive' && b.timer <= 0) {
    phase(b, 'race', 5.8 - 0.55 * b.id + (b.hp > b.max * 0.4 ? 1 : 0));
  }
  if (b.phase !== 'ram') {
    const wide = 25 + sin(b.clock * 1.32) * 2.5 + (b.id === 2 ? 5 * cos(1.8 * b.clock) : 0);
    const ahead = b.phase === 'warn' ? 2 : 3 + sin(b.clock * (0.94 + 0.12 * b.id)) * (b.id === 1 ? 7 : 4);
    const dx = s.x + fx * ahead + rx * b.flank * wide - b.x,
      dz = s.z + fz * ahead + rz * b.flank * wide - b.z;
    const gain = min(1.82, 29 / max(0.1, hypot(dx, dz)));
    b.vx = smooth(b.vx, fx * s.speed + dx * gain, 4, dt);
    b.vz = smooth(b.vz, fz * s.speed + dz * gain, 4, dt);
  }
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  const face = b.phase === 'warn' ? atan2(s.x - b.x, s.z - b.z) : atan2(b.vx, b.vz);
  b.yaw += wrap(face - b.yaw) * min(1, dt * 6);
  b.y = smooth(
    b.y,
    b.phase === 'dive'
      ? -10
      : b.phase === 'ram'
        ? 1.6
        : b.phase === 'warn'
          ? 7
          : 4.7 + (b.id === 2 ? 4 : 2) * sin(b.clock * 2.25),
    5,
    dt,
  );
  if (b.phase === 'ram' && !b.struck && distance(s, b) < 5.5) {
    b.struck = true;
    b.flash = 0.48;
    s.hp = max(0, s.hp - 8 - b.id);
    burst(b, s, true);
    event('damage');
  }
  b.chain[0] = { x: b.x, z: b.z };
  for (let i = 1; i < b.chain.length; i++) {
    let p = b.chain[i],
      q = b.chain[i - 1],
      x = p.x - q.x,
      z = p.z - q.z,
      d = hypot(x, z) || 1;
    p.x = q.x + (1.48 * x) / d;
    p.z = q.z + (1.48 * z) / d;
  }
}
export function duelStep(s, b, dt, event = () => {}) {
  b.clock += dt;
  for (let k of ['flash', 'hit', 'cd']) b[k] = max(0, b[k] - dt);
  s.turn = smooth(s.turn, -b.turn * 0.83, 6, dt);
  s.a = wrap(s.a + dt * s.turn);
  s.cam = s.a;
  s.heel = smooth(s.heel, s.turn * 0.4, 5, dt);
  s.speed = smooth(
    s.speed,
    (16 + 10 * b.power) * (s.relics.includes(1) ? 1.14 : 1),
    s.crew.includes(2) ? 5 : 2.7,
    dt,
  );
  s.x -= sin(s.a) * s.speed * dt;
  s.z -= cos(s.a) * s.speed * dt;
  s.drive = 1;
  b.heat = max(0, b.heat - dt * (b.hot ? 0.51 : b.fire ? 0.105 : 0.64));
  if (b.hot && b.heat < 0.12) b.hot = false;
  chase(s, b, dt, event);
  for (const v of b.shots) {
    v.age += dt;
    // The glowing bolt shares the boat's forward motion.
    v.x += dt * (v.dx * 104 - sin(s.a) * s.speed);
    v.z += dt * (v.dz * 104 - cos(s.a) * s.speed);
    v.y += dt * v.dy * 104;
    const neck = b.chain[2];
    const direct = hypot(v.x - b.x, v.z - b.z, v.y - b.y) < 4.25;
    const collar = b.id !== 3 && hypot(v.x - neck.x, v.z - neck.z, v.y - 0.72 * b.y) < 3.35;
    if (b.phase !== 'dive' && (direct || collar)) {
      b.hit = 0.23;
      b.hp = max(0, b.hp - (8 + s.level + (s.crew.includes(1) ? 2 : 0)) * (b.phase === 'warn' ? 1.6 : 1));
      burst(b, v);
      v.done = true;
      event('impact');
    } else if (v.y < 0 || v.age * 104 > reach(s) + 5) {
      v.done = true;
      burst(b, v);
    }
  }
  b.shots = b.shots.filter((v) => !v.done);
  for (const p of b.sparks) p.age += dt;
  b.sparks = b.sparks.filter((p) => p.age < 0.48);
  if (!s.hp) return 'lost';
  if (!b.hp) return 'win';
}
