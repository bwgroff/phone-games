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
  dash,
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
assert.ok(dash(idle, enemy));
assert.ok(!dash(idle, enemy));
assert.ok(shoot(idle, enemy, () => {}));
assert.ok(!shoot(idle, enemy, () => {}));
idle.z = -161;
assert.equal(duelStep(idle, enemy, 0.05), 'escape');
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

for (let id = 0; id < 4; id++) {
  for (let fps of [30, 60, 90]) {
    for (let steer of [false, true]) {
      const s = prepare(make(321));
      s.level = id + 1;
      s.crew = [0, 1, 2].slice(0, id + 1);
      const b = duel(s, id);
      let result,
        hot = false;
      b.fire = true;
      for (let j = 0; j < fps * 90 && !result; j++) {
        if (steer && j % (fps / 5) === 0) {
          b.goal = bearing(s, b) + (distance(s, b) > 29 ? 0.35 : 1.6);
          b.throttle = 0.86;
          if (['aim', 'inhale', 'dive'].includes(b.phase) && b.timer < 0.4) dash(s, b);
        }
        result = duelStep(s, b, 1 / fps);
        hot ||= b.hot;
      }
      assert.equal(result, steer ? 'win' : 'lost', 'dragon ' + id + ' fps ' + fps + ' steering ' + steer);
      assert.ok(hot && b.hits > 0 && b.attacks >= 2);
      if (fps === 60) console.log('Dragon', id, result, Math.round(b.clock), 'seconds', s.hp, 'hull');
    }
  }
}
