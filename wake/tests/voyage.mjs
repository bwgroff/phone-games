// Deterministic helm and encounter checks. Run with Node 22 or later.
import assert from 'node:assert/strict';
import { generate } from '../world.js';
import {
  rng,
  prepare,
  helm,
  pilot,
  beginRun,
  runStep,
  distance,
  bearing,
  wrap,
  duel,
  duelStep,
  basis,
  neutral,
  readMotion,
  leave,
  migration,
  shoot,
  polar,
} from '../tide.js';
const make = (k) => generate(k, rng(k));
assert.deepEqual(make(859), make(859));
assert.notDeepEqual(make(22).sites, make(23).sites);
assert.ok(polar(0) < 0.1 && polar(Math.PI / 2) > polar(Math.PI));
const boat = prepare(make(49));
for (let i = 0; i < 5 * 60; i++) helm(boat, 1 / 60, { steer: 0 });
assert.ok(boat.speed > 3);
boat.anchored = true;
const original = boat.speed;
helm(boat, 1 / 60, { steer: 0 });
assert.ok(boat.speed < original && boat.speed > 0.9 * original);
for (let i = 0; i < 60 * 5; i++) helm(boat, 1 / 60, { steer: 0 });
assert.ok(boat.speed < 0.05);
const port = boat.sites[0],
  whale = migration(port, 5);
boat.x += 90;
boat.cam += 1;
assert.deepEqual(migration(port, 5), whale);
assert.ok(distance(whale, migration(port, 12)) > 10);
const headwind = prepare(make(32));
headwind.a = -1.47;
for (let i = 0; i < 120; i++) helm(headwind, 1 / 60, { steer: 0 });
assert.ok(headwind.speed > 8 && headwind.speed < original);
for (let i = 0; i < 30; i++) helm(headwind, 1 / 60, { steer: 1 });
assert.ok(headwind.a > -0.85);
const idle = prepare(make(99)),
  p = { x: idle.x, z: idle.z },
  enemy = duel(idle, 0);
assert.equal(shoot(idle, enemy, null), false);
assert.ok(shoot(idle, enemy, { side: 1, x: 0, y: 4, z: 0, dx: 1, dy: 0, dz: 0 }));
for (let i = 0; i < 40; i++) duelStep(idle, enemy, 1 / 60);
assert.equal(enemy.hp, enemy.max, 'Firing into open water should miss');
leave(idle, enemy);
assert.equal(distance(idle, p), 0);
for (let i = 0; i < 3; i++) {
  let results = [];
  for (let k = 0; k < 36; k++) {
    let s = generate(k * 718, rng(k * 718));
    s.clock = k * 19;
    let r = beginRun(s, i),
      result,
      boost = 0;
    for (let t = 0; t < 270 * 30; t++) {
      let o = r.route[r.index],
        a = pilot(s, o),
        delta = wrap(bearing(s, o) - s.a);
      if (boost <= 0 && Math.abs(delta) < 0.16) {
        s.boost = 4;
        boost = 14;
      }
      boost -= 1 / 30;
      helm(s, 1 / 30, { steer: a });
      result = runStep(s, r, 1 / 30, () => {});
      if (result) break;
    }
    results.push(result === 'win' ? Math.round(r.clock) : 'x' + r.index);
  }
  assert.ok(results.every(Number.isFinite));
  console.log('Trial', i, results.length, 'wins. Worst time', Math.max(...results));
}

// Calibrated screen frame. Twist clockwise around the horizontal
// forward axis, then turn to face a side of the ship.
for (const pitch of [20, 50, 82, 90]) {
  const zero = neutral(basis({ alpha: 358, beta: pitch, gamma: 0 }));
  for (const side of [-1, 0, 1]) {
    const pose = (lean, twist) => {
      let [x, y, z] = basis({ alpha: 358 - side * 72, beta: 0, gamma: twist });
      return [
        x,
        y.map(
          (v, i) =>
            v * Math.cos(((pitch - lean) * Math.PI) / 180) +
            z[i] * Math.sin(((pitch - lean) * Math.PI) / 180),
        ),
        z.map(
          (v, i) =>
            v * Math.cos(((pitch - lean) * Math.PI) / 180) -
            y[i] * Math.sin(((pitch - lean) * Math.PI) / 180),
        ),
      ];
    };
    let rest = readMotion(pose(0, 0), zero);
    assert.equal(rest.side, side);
    assert.ok(!rest.turn && !rest.power);
    for (const sign of [-1, 1]) {
      let twist = readMotion(pose(0, sign * 18), zero),
        lean = readMotion(pose(sign * 18, 0), zero);
      assert.ok((side ? -side * twist.power : twist.turn) * sign > 0.7);
      assert.ok((side ? side * lean.turn : lean.power) * sign > 0.7);
    }
  }
}
for (let id = 0; id < 4; id++) {
  for (let fps of [30, 60, 90]) {
    for (let steer of [false, true]) {
      const s = prepare(make(321));
      s.level = id + 1;
      s.crew = [0, 1, 2].slice(0, id + 1);
      const b = duel(s, id);
      let result,
        hot = false,
        switched = false,
        missed = false;
      for (let j = 0; j < fps * 95 && !result; j++) {
        if (steer) {
          b.power = b.phase === 'warn' || b.phase === 'ram' ? 1 : 0;
          const d = distance(s, b);
          b.fire = b.phase === 'race' && b.timer > 1 && b.clock > 2;
          if (b.fire)
            shoot(s, b, {
              side: b.flank,
              x: s.x,
              y: 3,
              z: s.z,
              dx: (b.x - s.x) / d,
              dy: (b.y - 3) / d,
              dz: (b.z - s.z) / d,
            });
        }
        result = duelStep(s, b, 1 / fps, (e) => {
          if (e === 'Clean dodge') missed = true;
        });
        if (b.phase === 'dive') switched = true;
        hot ||= b.hot;
      }
      assert.equal(result, steer ? 'win' : 'lost', 'dragon ' + id + ' fps ' + fps + ' steering ' + steer);
      if (steer) assert.ok(missed && switched && hot && s.hp === 36);
      if (fps === 60) console.log('Dragon', id, result, Math.round(b.clock), 'seconds', s.hp, 'hull');
    }
  }
}
