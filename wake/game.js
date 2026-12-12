import { random, build, draw } from './sea.js';
import {
  generate,
  names,
  talents,
  titles,
  spoils,
  powers,
  meet,
  prelude,
  memories,
  lesson,
  begin,
  symbols,
  colors,
  link,
  danger,
  predict,
  resolve,
} from './world.js';
const $ = (id) => document.getElementById(id),
  ui = $('ui'),
  { abs, min, max, sin, cos, PI, hypot, atan2 } = Math;
const clamp = (a, l, h) => max(l, min(a, h)),
  wrap = (a) => atan2(sin(a), cos(a));
const store = 'wakebound-1';
let S,
  mode = 'title',
  buttons = [],
  b,
  focus,
  ac,
  mute = false,
  held,
  until = 0,
  hit = 0,
  last = 0,
  time = 0,
  beat = 0,
  ticks = 0,
  notifyTimer,
  drawn,
  boost = 0,
  selected = 0,
  trailId = null;
let tilt = false,
  lean = 0,
  origin = null,
  lastTilt = 0;
const dist = (o) => hypot(S.x - o.x, S.z - o.z),
  bearing = (o) => atan2(S.x - o.x, S.z - o.z);
function unlock() {
  if (mute) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
  } catch {}
}
function note(freq, d = 0.8, volume = 0.07, offset = 0, to = freq) {
  if (!ac || mute) return;
  const a = ac.currentTime + offset,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.frequency.setValueAtTime(freq, a);
  o.frequency.exponentialRampToValueAtTime(to, a + d);
  g.gain.setValueAtTime(0.0001, a);
  g.gain.exponentialRampToValueAtTime(volume, a + 0.022);
  g.gain.exponentialRampToValueAtTime(0.0001, a + d);
  o.connect(g);
  g.connect(ac.destination);
  o.start(a);
  o.stop(a + d + 0.01);
}
const scale = [220, 247, 277, 330, 370, 440, 494, 554, 660, 740, 880];
function music(dt) {
  if (!ac || mute) return;
  beat -= dt;
  if (beat > 0) return;
  let battle = mode === 'fight',
    root = [110, 82.41, 92.5, 73.42][Math.floor(ticks / 8) % 4];
  beat = battle ? 0.305 : 0.52;
  if (ticks % 4 === 0) {
    note(root, 3, 0.083);
    note(root * 1.5, 2, 0.037);
    if (battle) note(140, 0.23, 0.18, 0, 42);
  }
  if (ticks % 2 || battle)
    note(scale[[0, 2, 4, 7, 6, 4, 3, 2, 1, 3, 4, 6, 5, 4, 3, 1][ticks % 16]], 1.15, 0.032);
  ticks++;
}
function notify(s, d = 2800) {
  $('pop').textContent = s;
  $('pop').style.opacity = 1;
  clearTimeout(notifyTimer);
  notifyTimer = setTimeout(() => ($('pop').style.opacity = 0), d);
}
function save() {
  if (!S || mode === 'title') return;
  try {
    localStorage.setItem(store, JSON.stringify(S));
  } catch {
    notify('Storage unavailable · Keep this tab open');
  }
}
function load() {
  try {
    return JSON.parse(localStorage.getItem(store));
  } catch {
    return null;
  }
}
const btn = (label, fn, cls = '') =>
  '<button class="' + cls + '" data-cmd="' + (buttons.push(fn) - 1) + '">' + label + '</button>';
const meter = (n, total) => '<div class="bar"><i style="width:' + (100 * n) / total + '%"></i></div>';
function page(name) {
  mode = name;
  buttons = [];
  held = null;
  trailId = null;
  drawn = null;
  ui.innerHTML = '';
  $('pop').style.opacity = 0;
}
ui.onclick = (e) => {
  let el = e.target.closest('[data-cmd]');
  if (!el) return;
  unlock();
  note(550, 0.21, 0.028);
  buttons[+el.dataset.cmd]?.();
};
function panel(tag, title, body, choices, name = 'story') {
  page(name);
  ui.innerHTML =
    '<div class=shade></div><section class=panel><small>' +
    tag +
    '</small><h2>' +
    title +
    '</h2><p>' +
    body +
    '</p><div class=options>' +
    choices.map(([label, fn], i) => btn(label, fn, i ? '' : 'go')).join('') +
    '</div></section>';
}
function title() {
  page('title');
  let prior = load();
  S = { sites: [{ kind: 'port', x: -36, z: 0, seed: 125 }], x: 0, z: 46, a: 0, speed: 0.67, clock: 0 };
  build(S.sites);
  ui.innerHTML =
    '<div class=shade></div><div class=hero><small>The sunken choir</small><h1>Wakebound</h1></div><div class=center>' +
    btn(prior ? (prior.ending ? 'View ending' : 'Continue voyage') : 'Set sail', () => start(prior), 'go') +
    '</div><header><a href="../" class=round aria-label="Arcade">‹</a>' +
    (prior
      ? btn('New sea', () =>
          panel(
            'New expedition',
            'Leave this sea?',
            'A fresh chart replaces your saved voyage when you set sail.',
            [
              ['Set sail', () => start(null)],
              ['Keep my voyage', title],
            ],
          ),
        )
      : '') +
    '</header>';
}
function start(prior) {
  let seed = Math.floor(Math.random() * 999999);
  boost = 0;
  S = prior || generate(seed, random(seed));
  S.flight = 0;
  build(S.sites);
  S.speed = 0;
  if (S.ending) return end(S.ending);
  if (prior) return sail();
  panel(
    'The first tide',
    'A letter from below',
    'Your sister vanished eleven years ago. This morning a letter washed up on deck in her handwriting.<br><br><i>“Find the three voices. Bring them to the eye of the sea. And please, come alone.”</i>',
    [
      [
        'Follow the lighthouse',
        () => {
          sail();
          notify('Auto-sailing · Drag left or right to take the helm', 4200);
        },
      ],
    ],
  );
}
function sail() {
  page('sail');
  focus = null;
  save();
  ui.innerHTML =
    '<div class=shade></div><header><div class=pill id=hull></div><div class=pill>' +
    S.songs.length +
    ' / 3 songs</div>' +
    btn('☰', log, 'round') +
    '</header><button id=nav data-cmd="' +
    (buttons.push(() => chart()) - 1) +
    '"></button><div id=stick><i></i></div><div id=course></div><footer>' +
    btn('Chart', () => chart()) +
    btn('Sail', action, 'go') +
    btn('Gust', gust) +
    '</footer>';
  status();
}
function near() {
  return S.sites.find((o) => dist(o) < (o.kind === 'port' ? 28 : 25));
}
function next() {
  for (let i of [0, 1, 3, 4, 6, 7, 9]) if (!S.sites[i].done) return i;
  return 9;
}
function status() {
  let dest = S.sites[S.dest],
    o = near(),
    f = ui.querySelectorAll('footer button');
  $('hull').innerHTML = 'Hull ' + S.hp + ' / ' + S.max + meter(S.hp, S.max);
  $('nav').textContent = dest
    ? dest.name + '  ·  ' + Math.round(dist(dest)) + ' m  ↗'
    : 'Choose a course  ▾';
  $('course').textContent = o
    ? '⚓  ' + o.name
    : dest
      ? 'Following chart · Drag to steer'
      : tilt
        ? 'Tilt to steer'
        : 'Drag left or right to steer';
  f[1].textContent = o
    ? { port: 'Dock', cache: 'Explore', beast: 'Approach', crown: 'Approach' }[o.kind]
    : dest
      ? 'Drop anchor'
      : S.speed
        ? 'Stop'
        : 'Set sail';
  f[2].textContent = boost > 0 ? Math.ceil(boost) + ' s' : S.songs.length ? 'Soar' : 'Gust';
  f[2].disabled = boost > 0;
}
function gust() {
  if (boost <= 0) {
    boost = S.songs.length ? 10 : 7;
    if (S.songs.length) [330, 440, 554, 660].forEach((f, i) => note(f, 2, 0.09, i * 0.15));
    if (!S.speed) S.speed = 1;
    note(130, 1, 0.14, 0, 520);
  }
}
function action() {
  let o = near();
  if (o) {
    S.flight = 0;
    boost = 0;
    S.speed = 0;
    S.dest = -1;
    return visit(o);
  }
  if (S.dest >= 0 || S.speed) {
    S.dest = -1;
    S.speed = 0;
  } else S.speed = 1;
  status();
}
function visit(o) {
  focus = o;
  let i = o.id;
  if (o.kind === 'port') {
    S.home = S.sites.indexOf(o);
    S.hp = S.max;
    if (!o.done)
      return panel(o.name + ' · ' + titles[i], names[i], prelude[i] + '<br><br><b>' + talents[i] + '</b>', [
        [
          'Welcome aboard',
          () => {
            S.crew.push(i);
            o.done = true;
            save();
            chart(S.home + 1);
          },
        ],
        [
          'Travel alone',
          () => {
            o.done = true;
            save();
            chart(S.home + 1);
          },
        ],
      ]);
    let choices = [];
    if (!S.crew.includes(i))
      choices.push([
        'Recruit ' + names[i],
        () => {
          S.crew.push(i);
          save();
          visit(o);
        },
      ]);
    if (S.gold >= 3)
      choices.push([
        'Reinforce hull · 3 pearls',
        () => {
          S.gold -= 3;
          S.max += 8;
          visit(o);
        },
      ]);
    choices.push(['Chart a course', () => chart(next())], ['Undock', sail]);
    save();
    return panel(
      'Harbor · ' + S.gold + ' pearls',
      o.name,
      'The yard has repaired your hull. Three pearls buy eight more hull points.<br><br>' +
        (S.crew.includes(i) ? names[i] + ' is aboard.' : talents[i]),
      choices,
    );
  }
  if (o.done)
    return panel(
      'Quiet water',
      o.name,
      o.kind === 'cache' ? 'The shrine has nothing left to give.' : memories[i],
      [
        ['Chart a course', () => chart(next())],
        ['Leave', sail],
      ],
    );
  if (o.kind === 'cache')
    return panel(
      'A drowned shrine',
      o.name,
      [
        'A skeleton in a wedding dress sits at a table set for two. The plates are clean.',
        'An old coin rolls up the stairs, against the tide. Beneath it is a small, warm machine.',
        'The model planets are still moving. One has a painted sea, and on that sea a tiny version of your boat.',
      ][i] +
        '<br><br>' +
        spoils[i] +
        ' · ' +
        powers[i],
      [
        [
          'Take the relic',
          () => {
            S.relics.push(i);
            if (!i) {
              S.max += 10;
              S.hp += 10;
            }
            o.done = true;
            save();
            chart(next());
          },
        ],
        [
          'Sell for 5 pearls',
          () => {
            S.gold += 5;
            o.done = true;
            save();
            chart(next());
          },
        ],
      ],
    );
  if (i === 3 && S.songs.length < 3)
    return panel(
      'The still center',
      'A closed eye',
      'Three voices must sound together. You have found ' + S.songs.length + ' of them.',
      [
        ['Find the next voice', () => chart(next())],
        ['Leave', sail],
      ],
    );
  panel(
    i === 3 ? 'The fourth voice' : 'Voice ' + (i + 1),
    o.name,
    meet[i] +
      '<br><br>' +
      [
        lesson,
        'On heavy hits, chains of Guard throw the heat back at Red Wake.',
        'Lullaby is vulnerable to healing songs. Use green chains to turn repairs into damage.',
        'The crown resists Sun on alternate turns. A full chorus breaks through.',
      ][i],
    [
      ['Sing back', () => fight(o)],
      ['Sail away', sail],
    ],
  );
}
const icon = (o) => (o.done ? '✓' : { port: '⚓', cache: '✧', beast: '♬', crown: '♛' }[o.kind]);
function chart(j = S.dest >= 0 ? S.dest : next()) {
  page('map');
  selected = j;
  let o = S.sites[j],
    pos = (p) => 'left:' + (50 + p.x / 4.05) + '%;top:' + (50 + p.z / 4.05) + '%';
  let desc = {
    port: 'Harbor · Free repairs and a crew member',
    cache: 'Ruins · Recover a relic or sell it',
    beast: 'Sea voice · Win its song',
    crown: 'Final voice · Requires all three songs',
  }[o.kind];
  ui.innerHTML =
    '<div class=shade></div><section class=map><div class=row><small>Sea chart · ' +
    S.seed +
    '</small>' +
    btn('×', sail, 'round') +
    '</div><div id=world>' +
    S.sites
      .map(
        (p, k) =>
          '<button aria-label="' +
          p.name +
          '" class="pin ' +
          (p.done ? 'done ' : '') +
          (j === k ? 'selected' : '') +
          '" style="' +
          pos(p) +
          '" data-cmd="' +
          (buttons.push(() => chart(k)) - 1) +
          '">' +
          icon(p) +
          '</button>',
      )
      .join('') +
    '<i id=boat style="' +
    pos(S) +
    '"></i></div><div class=row><h2>' +
    o.name +
    '</h2><small>' +
    Math.round(dist(o)) +
    ' m</small></div><p id=quest>' +
    (o.done && o.kind !== 'port' ? 'Already explored' : desc) +
    '<br><span class=muted>Tap a landmark to change course.</span></p><div class=row>' +
    btn('Log', log) +
    btn(
      dist(o) < 24 ? 'Visit' : 'Sail here',
      () => {
        if (dist(o) < 24) {
          S.dest = -1;
          S.speed = 0;
          visit(o);
        } else {
          S.dest = j;
          sail();
        }
      },
      'go',
    ) +
    '</div></section>';
}
function log() {
  let crew = S.crew
    .map((i) => '<div class=ledger><b>' + names[i] + '</b> · ' + talents[i] + '</div>')
    .join('');
  let stuff = S.relics.map((i) => '<div class=ledger>' + spoils[i] + ' · ' + powers[i] + '</div>').join('');
  panel(
    'Level ' + S.level + '  ·  ' + S.gold + ' pearls',
    'Captain’s log',
    'Recover three songs, then sail to the crown. Dock in any port to repair and upgrade your hull.<br><br>' +
      crew +
      stuff +
      S.songs.map((i) => '<div class=ledger>' + memories[i] + '</div>').join(''),
    [
      ['Return to sea', sail],
      ['Sea chart', () => chart()],
      [tilt ? 'Disable tilt' : 'Enable tilt steering', sensors],
      [
        mute ? 'Sound on' : 'Sound off',
        () => {
          mute = !mute;
          if (mute) ac?.suspend();
          else unlock();
          log();
        },
      ],
      [
        'Save & quit',
        () => {
          save();
          title();
        },
      ],
    ],
  );
}
async function sensors() {
  if (tilt) {
    tilt = false;
    return log();
  }
  try {
    let d = window.DeviceOrientationEvent;
    if (!d || (d.requestPermission && (await d.requestPermission()) !== 'granted')) throw Error();
    origin = null;
    tilt = true;
    lastTilt = 0;
    sail();
    notify('Hold level to calibrate');
    setTimeout(() => {
      if (tilt && !lastTilt) {
        tilt = false;
        notify('Tilt unavailable · Drag to steer');
      }
    }, 1700);
  } catch {
    notify('Tilt unavailable · Drag to steer');
  }
}
addEventListener('deviceorientation', (e) => {
  if (!tilt || e.gamma == null) return;
  let v = e.gamma;
  if (origin == null) origin = v;
  lean = clamp((v - origin) / 18, -1, 1);
  lastTilt = performance.now();
});
function steer(dt) {
  S.clock += dt;
  boost = max(0, boost - dt);
  let dest = S.sites[S.dest];
  if (dest) {
    let d = dist(dest);
    if (d < 22) {
      S.speed = 0;
      S.dest = -1;
      boost = 0;
      S.flight = 0;
      save();
      note(660);
      return;
    }
    let turn = wrap(bearing(dest) - S.a);
    S.a += clamp(turn, -2.25 * dt, 2.25 * dt);
    S.speed = max(0, cos(turn));
  } else {
    let steer = held ? held.turn : tilt && performance.now() - lastTilt < 600 ? lean : 0;
    S.a -= steer * dt * 1.85;
  }
  let flying = S.songs.length && boost > 4 && S.speed;
  S.flight = clamp((S.flight || 0) + (flying ? 0.85 : -1.3) * dt, 0, 1);
  let ds = dt * S.speed * (boost > 4 ? (flying ? 24 : 37) : 17);
  S.x -= ds * sin(S.a);
  S.z -= ds * cos(S.a);
  let r = hypot(S.x, S.z);
  if (r > 195) {
    S.x *= 194 / r;
    S.z *= 194 / r;
    S.a = atan2(S.x, S.z);
    notify('The tide turns you home');
  }
  for (let o of S.sites) {
    let d = dist(o),
      limit = o.kind === 'port' ? 17 : 12;
    if (d >= limit) continue;
    let a = bearing(o);
    if (dest && o !== dest) a += (wrap(bearing(dest) - a) > 0 ? -1 : 1) * dt * 1.55;
    S.x = o.x + sin(a) * limit;
    S.z = o.z + cos(a) * limit;
  }
}
const cv = document.querySelector('canvas');
cv.onpointerdown = (e) => {
  if (mode !== 'sail') return;
  cv.setPointerCapture(e.pointerId);
  held = { x: e.clientX, y: e.clientY, turn: 0 };
  let s = $('stick');
  s.style.cssText = 'display:block;left:' + (held.x - 40) + 'px;top:' + (held.y - 40) + 'px';
};
cv.onpointermove = (e) => {
  if (!held || mode !== 'sail') return;
  let dx = e.clientX - held.x,
    dy = e.clientY - held.y;
  if (abs(dx) + abs(dy) < 6) return;
  S.dest = -1;
  S.speed = 1;
  held.turn = clamp(dx / 58, -1, 1);
  $('stick').firstChild.style.transform = 'translate(' + held.turn * 28 + 'px,' + clamp(dy, -20, 20) + 'px)';
};
cv.onlostpointercapture = () => {
  held = null;
  if ($('stick')) $('stick').style.display = 'none';
};
function fight(o) {
  focus = o;
  b = begin(S, o);
  page('fight');
  beat = 0;
  note(74, 2, 0.18, 0, 38);
  board();
}
function board() {
  buttons = [];
  ui.innerHTML =
    '<div class=shade></div><header><div id=foe class=pill>' +
    focus.name +
    ' · ' +
    b.hp +
    ' / ' +
    b.max +
    meter(b.hp, b.max) +
    '</div>' +
    btn('Retreat', () => {
      save();
      sail();
    }) +
    '</header><div id=impact></div><section class=board><div class=row><b>Hull ' +
    S.hp +
    ' / ' +
    S.max +
    '</b><small>Incoming ' +
    danger(b) +
    (b.guard ? ' · Guard ' + b.guard : '') +
    '</small></div><div id=grid>' +
    b.tiles
      .map(
        (x, j) =>
          '<button aria-label="' +
          ['Sun', 'Guard', 'Heal', 'Wild'][x] +
          '" data-slot="' +
          j +
          '" class=rune style="--tint:' +
          colors[x] +
          '">' +
          symbols[x] +
          '</button>',
      )
      .join('') +
    '</div><p id=preview>' +
    [
      'Trace matching notes to sing',
      'Guard reflects heavy hits',
      'Healing deals double power',
      b.turn % 2 ? 'Sun resisted · Use Guard or Heal' : 'Sun at full power',
    ][b.id] +
    '</p><div class=row style="margin-top:8px">' +
    btn('Help', guide) +
    btn(b.energy === 8 ? 'Sing chorus' : 'Chorus ' + b.energy + '/8', () => cast(true), 'go') +
    '</div></section>';
  ui.querySelector('.go').disabled = b.energy < 8;
  let grid = $('grid');
  grid.onpointerdown = (e) => {
    if (trailId != null) return;
    grid.setPointerCapture(e.pointerId);
    trailId = e.pointerId;
    b.chain = [];
    trace(e);
  };
  grid.onpointermove = trace;
  grid.onpointercancel = () => {
    b.chain = [];
    trailId = null;
    board();
  };
  grid.onpointerup = (e) => {
    if (e.pointerId !== trailId) return;
    trailId = null;
    cast(false);
  };
}
function trace(e) {
  if (e.pointerId !== trailId) return;
  let tile = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-slot]');
  if (!tile || !link(b, +tile.dataset.slot)) return;
  let p = predict(S, b);
  note(scale[min(10, p.n + 1)], 0.43, 0.095);
  [...$('grid').children].forEach((el, i) => el.classList.toggle('active', b.chain.includes(i)));
  $('preview').textContent =
    p.damage +
    ' power' +
    (p.heal ? ' · Heal ' + p.heal : '') +
    (p.guard ? ' · Guard ' + p.guard : '') +
    ' · Take ' +
    (b.hp > p.damage ? max(0, danger(b) - p.guard - b.guard) : 0);
}
function guide() {
  b.chain = [];
  panel(
    'How to sing',
    'The choir',
    lesson +
      '<br><br>☀ Sun deals triple base damage.<br>⬡ Guard blocks 4 per tile this turn.<br>✚ Heal repairs 3 per tile.<br>✦ Wild joins any color.<br><br>All chains deal damage. A single tile works too. Every eight notes unlock a chorus that blocks a hit, heals and deals heavy damage.',
    [
      [
        'Resume',
        () => {
          page('fight');
          board();
        },
      ],
    ],
    'guide',
  );
}
function cast(chorus) {
  if (mode !== 'fight') return;
  let result = resolve(S, b, chorus);
  if (!result) return;
  hit = chorus ? 1.35 : 0.8;
  if (chorus) [220, 330, 440, 554, 660, 880].forEach((f, i) => note(f, 1.7, 0.09, 0.09 * i));
  else note(180, 0.65, 0.15, 0, 65);
  if (b.hp === 0) {
    S.hp = min(S.max, S.hp + 12);
    S.gold += 3;
    S.level++;
    focus.done = true;
    if (focus.id === 3) {
      S.ending = 'choice';
      save();
      return end('choice');
    }
    S.songs.push(focus.id);
    boost = 0;
    save();
    panel(
      'Song recovered · +3 pearls',
      focus.name,
      memories[focus.id] +
        (S.songs.length === 1
          ? '<br><br><b>Soar unlocked.</b> Tap Soar at sea to fly with your new companion.'
          : '') +
        '<br><br>Level ' +
        S.level +
        ' · Your chains gain 1 power.',
      [
        ['Open chart', () => chart(next())],
        ['Keep sailing', sail],
      ],
      'victory',
    );
  } else if (!S.hp) {
    let port = S.sites[S.home];
    S.hp = S.max;
    S.x = port.x;
    S.z = port.z + 22;
    S.a = 0;
    S.dest = -1;
    S.speed = 0;
    save();
    panel(
      'Washed ashore',
      'Still breathing',
      'A fishing boat brings you back to ' +
        port.name +
        '. The shipwright patched your hull. Your crew and cargo are safe.',
      [
        ['Try again', () => chart(S.sites.indexOf(focus))],
        ['Dock', () => visit(port)],
      ],
    );
  } else {
    board();
    $('impact').textContent = '−' + result.damage + (result.loss ? '  /  Hull −' + result.loss : '  /  Safe');
    until = time + 1.1;
  }
}
function end(choice) {
  if (choice === 'choice') {
    let choices = [
      ['Raise the city', () => end('rise')],
      ['Let them stay', () => end('stay')],
    ];
    if (S.crew.length === 3) choices.unshift(['Build a passage', () => end('bridge')]);
    return panel(
      'The last tide',
      'A familiar face',
      'The sea opens like a door. Your sister is there with her son, and behind them a city full of lights.<br><br>“Some of us want the sun,” she says. “Some of us have gills now.”' +
        (S.crew.length === 3
          ? '<br><br>Your crew unfolds a map, a glass bell and a coil of rope. There is a third way.'
          : ''),
      choices,
    );
  }
  S.ending = choice;
  const [name, body] = {
    rise: [
      'The second sunrise',
      'The city rises. For a week the whole coast smells of salt and wet books. Your sister opens a bakery on the pier. Her son visits at high tide.',
    ],
    stay: [
      'A deeper sky',
      'You anchor over the tallest tower. Every Sunday a letter arrives in a bubble. The boy has started drawing maps of places the sun has never seen.',
    ],
    bridge: [
      'The glass road',
      'Mara draws the route. Tavi blows a bell of clear glass. Finn takes the first passengers down. At sunset your nephew steps onto the pier, looks up and asks who lit all those stars.',
    ],
  }[choice];
  panel(
    'Voyage complete · Sea ' + S.seed,
    name,
    body +
      '<br><br>' +
      S.crew.length +
      ' companions · ' +
      S.relics.length +
      ' relics · ' +
      S.gold +
      ' pearls',
    [
      ['New voyage', () => start(null)],
      ['Title screen', title],
    ],
  );
  save();
}
function frame(ms) {
  let dt = Math.min(0.1, (ms - last) / 1000);
  last = ms;
  time += dt;
  hit = max(0, hit - dt * 2);
  if (mode === 'sail') {
    steer(dt);
    if (!drawn || time - drawn > 0.14) {
      status();
      drawn = time;
    }
    if (Math.floor(time / 4) !== Math.floor((time - dt) / 4)) save();
  }
  if (mode === 'fight' && time > until && $('impact').textContent) $('impact').textContent = '';
  music(dt);
  draw(S, time, mode === 'guide' ? 'fight' : mode, focus, hit);
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'sail') {
    save();
    log();
  }
});
title();
$('cover').remove();
requestAnimationFrame(frame);
