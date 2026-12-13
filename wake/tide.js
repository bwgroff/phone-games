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

// Local battle coordinates, north at the top. Creature, ship and shots
// advance in metres independently of the framing and zoom.
export function duel(s, id) {
  const hp = [185, 254, 307, 417][id];
  let b = {
    id,
    hp,
    max: hp,
    x: 0,
    z: -17,
    y: 4,
    vx: 0,
    vz: 3,
    yaw: 0,
    clock: 0,
    phase: 'circle',
    timer: 1.85,
    pattern: 0,
    goal: 0,
    throttle: 0.12,
    fire: false,
    cd: 0,
    dash: 0,
    dashCD: 0,
    immune: 0,
    flash: 0,
    hit: 0,
    heat: 0,
    hot: false,
    shots: [],
    embers: [],
    zones: [],
    chain: [],
    sparks: [],
    attacks: 0,
    hits: 0,
    landing: { x: s.x, z: s.z, a: s.a },
  };
  s.x = 0;
  s.z = 13;
  s.a = s.cam = 0;
  s.speed = 5;
  s.boost = s.flight = s.heel = s.turn = 0;
  s.anchored = false;
  s.assist = false;
  for (let i = 0; i < 30; i++) b.chain.push({ x: 0, z: b.z - i * 1.38 });
  return b;
}
export function leave(s, b) {
  Object.assign(s, b.landing);
  s.cam = s.a;
  s.anchored = true;
  s.speed = s.turn = s.rudder = s.heel = 0;
}
export function dash(s, b) {
  if (b.dashCD > 0) return false;
  b.dash = 0.55;
  b.immune = max(b.immune, 0.63);
  b.dashCD = s.crew.includes(2) ? 2.1 : 2.9;
  s.a = b.goal;
  s.speed = 32;
  return true;
}
export const reach = (s) => 38 + (s.crew.includes(0) ? 8 : 0) + (s.relics.includes(2) ? 6 : 0);
export function shoot(s, b, event) {
  const r = distance(s, b);
  if (b.hot || b.cd > 0 || r > reach(s) || b.phase === 'dive') return false;
  const lead = r / 66,
    dx = b.x + b.vx * lead - s.x,
    dz = b.z + b.vz * lead - s.z,
    v = 66 / max(0.01, hypot(dx, dz));
  b.shots.push({ x: s.x, z: s.z, vx: dx * v, vz: dz * v, age: 0, span: lead });
  b.heat += s.relics.includes(0) ? 0.118 : 0.151;
  if (b.heat >= 1) b.hot = true;
  b.cd = 0.245;
  event('shoot');
  return true;
}
function burst(b, p, red = false) {
  b.sparks.push({ x: p.x, z: p.z, age: 0, red });
}
function damage(s, b, event, amount) {
  if (b.immune > 0) return;
  b.immune = 1.1;
  s.hp = max(0, s.hp - amount);
  b.flash = 0.43;
  burst(b, s, true);
  event('damage');
}
function set(b, phase, timer) {
  b.phase = phase;
  b.timer = timer;
}
function plan(s, b) {
  let moves = [
    ['rush', 'breath', 'rush'],
    ['breath', 'rush', 'breath'],
    ['dive', 'rush', 'breath'],
    ['rush', 'dive', 'breath', 'rush'],
  ][b.id];
  let move = moves[b.pattern++ % moves.length];
  if (move === 'dive') {
    set(b, 'dive', 2.25);
    b.tx = s.x - 6 * sin(s.a);
    b.tz = s.z - 6 * cos(s.a);
    b.zones.push({ x: b.tx, z: b.tz, r: 10, time: 2.25, max: 2.25 });
    return;
  }
  const lead = move === 'rush' ? 1.42 : 1.61;
  const x = s.x - sin(s.a) * s.speed * lead - b.x,
    z = s.z - cos(s.a) * s.speed * lead - b.z;
  const angle = atan2(x, z);
  b.ax = sin(angle);
  b.az = cos(angle);
  b.fan = move === 'rush' || b.id === 0 ? 1 : b.hp < b.max * 0.45 ? 5 : 3;
  set(b, move === 'rush' ? 'aim' : 'inhale', 1.42 - b.id * 0.1);
}
function moveDragon(s, b, dt, event) {
  let d = max(0.01, distance(s, b)),
    nx = (s.x - b.x) / d,
    nz = (s.z - b.z) / d;
  let vx = 0,
    vz = 0,
    response = 6,
    side = b.pattern % 2 ? -1 : 1,
    low = b.hp < b.max * 0.45;
  b.timer -= dt;
  switch (b.phase) {
    case 'circle': {
      const speed = cap((d - 21) * 1.15, -10, 21),
        orbit = 7 + b.id * 1.1;
      vx = nx * speed + nz * side * orbit;
      vz = nz * speed - nx * side * orbit;
      if (b.timer <= 0 && d < 37) plan(s, b);
      break;
    }
    case 'aim':
    case 'inhale':
      if (b.timer <= 0) {
        b.attacks++;
        event('roar');
        if (b.phase === 'aim') set(b, 'rush', min(1.7, (d + 15) / 32));
        else {
          const count = b.fan;
          for (let i = 0; i < count; i++) {
            const a = atan2(b.ax, b.az) + (i - (count - 1) / 2) * 0.255;
            b.embers.push({ x: b.x, z: b.z, vx: sin(a) * 23, vz: cos(a) * 23, age: 0 });
          }
          set(b, 'recover', 1.45);
        }
      }
      break;
    case 'rush':
      vx = b.ax * 34;
      vz = b.az * 34;
      response = 17;
      if (d < 6.1) damage(s, b, event, 10 + b.id);
      if (b.timer <= 0 || hypot(b.x, b.z) > 148) set(b, 'recover', 1.44);
      break;
    case 'dive':
      vx = (b.tx - b.x) * 3.1;
      vz = (b.tz - b.z) * 3.1;
      if (b.timer <= 0) {
        b.attacks++;
        event('roar');
        set(b, 'recover', 1.6);
      }
      break;
    case 'recover':
      if (b.timer <= 0) set(b, 'circle', low ? 1.15 : 1.84);
      break;
  }
  b.vx = smooth(b.vx, vx, response, dt);
  b.vz = smooth(b.vz, vz, response, dt);
  b.x += dt * b.vx;
  b.z += dt * b.vz;
  const face =
    b.phase === 'aim' || b.phase === 'inhale' || b.phase === 'rush' ? atan2(b.ax, b.az) : atan2(nx, nz);
  b.yaw += wrap(face - b.yaw) * min(1, dt * 6);
  b.y = smooth(
    b.y,
    b.phase === 'dive'
      ? -11
      : b.phase === 'rush'
        ? 1.6
        : b.phase === 'inhale'
          ? 8
          : 4.5 + 1.6 * sin(b.clock * 2.6),
    6,
    dt,
  );
  b.chain[0].x = b.x;
  b.chain[0].z = b.z;
  for (let i = 1; i < b.chain.length; i++) {
    const p = b.chain[i],
      q = b.chain[i - 1],
      dx = p.x - q.x,
      dz = p.z - q.z,
      l = hypot(dx, dz) || 1;
    p.x = q.x + (dx / l) * 1.42;
    p.z = q.z + (dz / l) * 1.42;
  }
}
export function duelStep(s, b, dt, event = () => {}) {
  b.clock += dt;
  for (let k of ['immune', 'dashCD', 'dash', 'flash', 'cd', 'hit']) b[k] = max(0, b[k] - dt);
  let turn = wrap(b.goal - s.a);
  s.turn = smooth(s.turn, cap(turn * 8, -5.9, 5.9), 15, dt);
  s.a = wrap(s.a + s.turn * dt);
  s.speed = smooth(
    s.speed,
    b.dash > 0 ? 32 : (4 + 10 * b.throttle) * (s.relics.includes(1) ? 1.14 : 1),
    5,
    dt,
  );
  s.x -= sin(s.a) * s.speed * dt;
  s.z -= cos(s.a) * s.speed * dt;
  s.drive = 1;
  s.heel = smooth(s.heel, cap(s.turn * 0.103, -0.36, 0.36), 7, dt);
  b.heat = max(0, b.heat - dt * (b.hot ? 0.4 : b.fire ? 0.073 : 0.75));
  if (b.hot && b.heat < 0.15) b.hot = false;
  b.burst = max(0, (b.burst || 0) - dt);
  if (b.fire || b.burst) shoot(s, b, event);
  moveDragon(s, b, dt, event);
  for (let v of b.shots) {
    v.age += dt;
    v.x += dt * v.vx;
    v.z += dt * v.vz;
    if (b.phase !== 'dive' && distance(v, b) < 4.8) {
      let amt = (2.8 + 0.36 * s.level + (s.crew.includes(1) ? 0.84 : 0)) * (b.phase === 'recover' ? 1.85 : 1);
      b.hp = max(0, b.hp - amt);
      b.hit = 0.17;
      b.hits++;
      burst(b, v);
      event('impact');
      v.age = 5;
    }
  }
  b.shots = b.shots.filter((v) => v.age < 0.92);
  for (let f of b.embers) {
    f.age += dt;
    f.x += dt * f.vx;
    f.z += dt * f.vz;
    if (distance(f, s) < 3.8) {
      damage(s, b, event, 8 + b.id);
      f.age = 4;
    }
    if (b.id === 1 && f.age > 1.05 && !f.marked) {
      f.marked = true;
      b.zones.push({ x: f.x, z: f.z, r: 6, time: 1.55, max: 1.55 });
    }
  }
  b.embers = b.embers.filter((f) => f.age < 2.85);
  for (let q of b.zones) {
    q.time -= dt;
    if (q.time <= 0) {
      burst(b, q, true);
      if (distance(s, q) < q.r) damage(s, b, event, 10);
    }
  }
  b.zones = b.zones.filter((q) => q.time > 0);
  for (let q of b.sparks) q.age += dt;
  b.sparks = b.sparks.filter((q) => q.age < 0.52);
  if (!b.hp) return 'win';
  if (!s.hp) return 'lost';
  if (hypot(s.x, s.z) > 162) return 'escape';
}
