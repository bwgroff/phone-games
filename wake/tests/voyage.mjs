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
  sing,
  leap,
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
const idle = make(99),
  enemy = duel(idle, 0);
assert.equal(sing(idle, enemy), false);
assert.equal(leap(idle, enemy), true);
assert.equal(leap(idle, enemy), false);
for (let i = 0; i < 6000 && idle.hp; i++) duelStep(idle, enemy, 1 / 30, 0, () => {});
assert.equal(idle.hp, 0, 'A motionless boat should not survive the undertow');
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
for (let i = 0; i < 4; i++) {
  let wins = 0,
    health = 0,
    duration = 0;
  for (let k = 0; k < 30; k++) {
    let s = generate(k * 123, rng(k * 123));
    s.level = i + 1;
    s.crew = [0, 1, 2].slice(0, i + 1);
    let b = duel(s, i),
      turn = 0;
    for (let j = 0; j < 10000; j++) {
      if (j % 6 === 0) {
        let obs = b.events.find((o) => !o.passed && o.kind !== 'light' && o.left < 1.45),
          orb = b.events.find((o) => o.kind === 'light' && !o.passed);
        let x = orb?.x ?? 0;
        if (obs && obs.left < 0.68 && b.leap <= 0) leap(s, b);
        if (obs && obs.left < 1 && obs.kind === 'gate') x = obs.x;
        turn = Math.sign(x - b.x) * Math.min(1, Math.abs(x - b.x) / 5);
        if (b.charge === 1 && Math.abs(b.flank) > 0.98) sing(s, b);
      }
      let result = duelStep(s, b, 1 / 30, turn, () => {});
      if (result) {
        wins += result === 'win' ? 1 : 0;
        health += s.hp;
        duration += b.elapsed;
        break;
      }
    }
  }
  assert.ok(wins >= 18);
  console.log('fight', i, wins, health / 30, duration / 30);
}
