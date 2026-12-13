import { random, build, draw } from './sea.js';
import {
  names,
  talents,
  titles,
  spoils,
  powers,
  prelude,
  meet,
  memories,
  generate,
  expand,
  stories,
  epilogues,
} from './world.js';
import {
  helm,
  pilot,
  prepare,
  cap,
  beginRun,
  races,
  raceStory,
  runStep,
  duel,
  duelStep,
  leap,
  sing,
  distance,
} from './tide.js';
const $ = (id) => document.getElementById(id),
  ui = $('ui'),
  { abs, min, max, sin, cos, PI, hypot, atan2 } = Math;
const clamp = (a, l, h) => max(l, min(a, h)),
  wrap = (a) => atan2(sin(a), cos(a));
const store = 'wakebound-2';
let S,
  mode = 'title',
  buttons = [],
  b = null,
  run = null,
  side = 0,
  ctx = {},
  slow = 0,
  keys = {},
  paused = false,
  ac,
  mute = false,
  held,
  last = 0,
  time = 0,
  beat = 0,
  ticks = 0,
  notifyTimer,
  drawn,
  boost = 0;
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
let surf;
function ambience() {
  if (!surf) {
    let clip = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate),
      data = clip.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    let src = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      level = ac.createGain();
    src.buffer = clip;
    src.loop = true;
    filter.type = 'lowpass';
    level.gain.value = 0.001;
    src.connect(filter);
    filter.connect(level);
    level.connect(ac.destination);
    src.start();
    surf = { filter, level };
  }
  let speed = b ? 1 : cap(S.speed / 9);
  surf.filter.frequency.setTargetAtTime(290 + speed * 660 + 110 * sin(time * 2.3), ac.currentTime, 0.12);
  surf.level.gain.setTargetAtTime(0.052 + speed * 0.083 + 0.022 * sin(time * 1.42), ac.currentTime, 0.11);
}

const scale = [220, 247, 277, 330, 370, 440, 494, 554, 660, 740, 880];
function music(dt) {
  if (!ac || mute) return;
  ambience();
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
  if (!S || mode === 'title' || !S.edition || run || b) return;
  try {
    localStorage.setItem(store, JSON.stringify(S));
  } catch {
    notify('Storage unavailable · Keep this tab open');
  }
}
function load() {
  try {
    let current = JSON.parse(localStorage.getItem(store));
    if (current) return current;
    let old = JSON.parse(localStorage.getItem('wakebound-1'));
    return old && !old.ending ? expand(old) : null;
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
  side = 0;
  b = run = null;
  let prior = load();
  S = {
    sites: [{ kind: 'port', id: 0, x: -49, z: -21, seed: 125 }],
    x: 0,
    z: 46,
    a: 0,
    speed: 0.67,
    clock: 0,
  };
  build(S.sites);
  ui.innerHTML =
    '<div class=shade></div><div class=hero><small>✦ &nbsp; The singing sea &nbsp; ✦</small><h1>Wakebound</h1></div><div class=center>' +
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
  let keepTrim = prior?.autoTrim ?? true;
  S = prepare(prior || generate(seed, random(seed)));
  S.autoTrim = keepTrim;
  boost = 0;
  side = 0;
  b = run = null;
  time = S.clock;
  build(S.sites);
  if (S.ending) return end(S.ending);
  if (prior) {
    S.anchored = true;
    sail();
    notify('Welcome back · Chart shows your next stop');
    return;
  }
  panel(
    'I   /   A letter from below',
    'Eleven winters',
    'Your sister vanished in a flat calm. This morning you found her handwriting on the inside of a seashell.<br><br><i>“Get the three singers to answer you. Meet me where their voices cross.”</i><br><br>Drag the lower screen to steer. Follow the gold marker to the lighthouse.',
    [
      [
        'Take the helm',
        () => {
          sail();
          notify('Drag low to turn · Swipe high to look aside', 4200);
        },
      ],
    ],
  );
}
function next() {
  for (let i = 0; i < 3; i++) {
    if (!S.trials[i]) return i * 3;
    if (!S.songs.includes(i)) return i * 3 + 1;
  }
  return 9;
}
const stationName = (k) => (k < 0 ? 'Port' : k > 0 ? 'Starboard' : 'Helm');
function switchTo(k) {
  if (!['fight', 'sail'].includes(mode)) return;
  side = k;
  held = null;
  ctx.target = null;
  ctx.salvage = null;
  slow = k ? 2.45 : 0;
  if (!b && k) {
    S.rudder = S.turn = 0;
    S.cam = S.a;
  }
  if ($('stick')) $('stick').style.display = 'none';
  note(k ? 330 : 440, 0.4, 0.05);
  refresh();
}
function target() {
  return run ? run.route[run.index] : S.sites[S.dest];
}
function near() {
  return S.sites.find((o) => dist(o) < (o.kind === 'port' ? 39 : 34));
}
function sail() {
  page(b ? 'fight' : 'sail');
  side = 0;
  paused = false;
  ctx = {};
  save();
  ui.innerHTML =
    '<div class=shade></div><header><div id=hull></div><div id=readout></div>' +
    btn('Ⅱ', pause, 'round') +
    '</header>' +
    '<div id=ribbon></div><div id=aim hidden></div><div id=stick><i></i></div><div id=wash></div>' +
    '<div id=console><div id=prompt></div><div id=actions>' +
    (b
      ? btn('Leap', jump, 'go') + btn('Look', () => switchTo(side ? 0 : b.side))
      : (run ? btn('Route', pause) : btn('Chart', () => chart())) +
        btn('Sail', action, 'go') +
        btn('Gust', gust)) +
    '</div><div id=stations>' +
    [-1, 0, 1].map((k) => btn(stationName(k), () => switchTo(k))).join('') +
    '</div></div>';
  refresh();
}
function refresh() {
  if (!$('hull')) return;
  let o = near(),
    g = target(),
    w = S.wind,
    buttons = ui.querySelectorAll('#actions button'),
    controls = ui.querySelectorAll('#stations button');
  controls.forEach((el, i) => {
    el.className = i - 1 === side ? 'here' : b && b.charge === 1 && i - 1 === b.side ? 'lit' : '';
  });
  $('hull').innerHTML = '<small>Hull ' + S.hp + ' / ' + S.max + '</small>' + meter(S.hp, S.max);
  let hint = '',
    label = '';
  if (b) {
    $('readout').innerHTML =
      '<b>' + S.sites[b.id === 3 ? 9 : 3 * b.id + 1].name + '</b>' + meter(b.hp, b.max);
    let ready = b.charge >= 1;
    let approaching = b.events
      .filter((o) => o.kind !== 'light' && o.left > 0)
      .sort((a, b) => a.left - b.left)[0];
    $('ribbon').innerHTML = '<span>Song ' + Math.floor(b.charge * 100) + '%</span>' + meter(b.charge, 1);
    label = b.leap > 0 ? b.leap.toFixed(1) + ' s' : 'Leap';
    buttons[0].disabled = b.leap > 0;
    buttons[1].textContent = side
      ? 'Face forward'
      : ready
        ? 'Turn ' + stationName(b.side).toLowerCase()
        : 'Look aside';
    hint = ready
      ? side === b.side
        ? 'Tap the gold ring on its brow'
        : 'Look ' + stationName(b.side).toLowerCase() + ' · Song ready'
      : side
        ? 'Return to the helm'
        : 'Steer through the gold lights';
    if (!side && approaching && approaching.left < 1.52) {
      let msg =
        approaching.kind === 'gate'
          ? 'Find the gap'
          : approaching.kind === 'wall'
            ? 'Leap the wave'
            : 'Dodge the fire';
      hint = (approaching.left < 0.82 ? 'Now!  ' : '') + msg + ' · ' + approaching.left.toFixed(1);
    }
  } else {
    let turn = g ? wrap(bearing(g) - S.a) : 0,
      deg = Math.round((abs(turn) * 180) / PI);
    let windText = w ? Math.round(w.knots) + ' kn' : '—';
    $('readout').innerHTML =
      '<span class=wind style="transform:rotate(' +
      wrap(S.a - (w?.from || 0) + PI) +
      'rad)">↑</span><span><small>Wind ' +
      windText +
      '</small><br>' +
      (S.speed * 1.944).toFixed(1) +
      ' kn</span>';
    let name = run
      ? run.id === 1
        ? run.index === 3
          ? 'Return home'
          : 'Rescue ' + (run.index + 1) + ' / 3'
        : 'Gate ' + (run.index + 1) + ' / ' + run.route.length
      : g?.name;
    let arrow = deg < 8 ? '↑' : turn < 0 ? '→' : '←';
    $('ribbon').innerHTML = g
      ? '<strong>' +
        arrow +
        ' ' +
        (deg < 8 ? '' : deg + '° ') +
        '</strong> ' +
        name +
        ' · ' +
        Math.round(dist(g)) +
        ' m' +
        (run ? '<br>' + Math.ceil(run.limit - run.clock) + ' s left' : '')
      : 'Open water · ' + S.songs.length + ' / 3 songs';
    label = run
      ? S.autoTrim
        ? 'Trim sail'
        : 'Auto trim'
      : o
        ? o.kind === 'port'
          ? 'Dock'
          : o.kind === 'cache'
            ? 'Explore'
            : 'Approach'
        : S.anchored
          ? 'Set sail'
          : 'Anchor';
    buttons[2].textContent = boost > 0 ? Math.ceil(boost) + ' s' : S.songs.length ? 'Soar' : 'Gust';
    buttons[2].disabled = boost > 0;
    hint = S.anchored
      ? 'Anchored · Set sail when ready'
      : S.assist
        ? 'Pilot on · Drag low for control'
        : abs(S.angle ?? 1) < 0.61
          ? 'Into wind · Bear away 50°'
          : S.autoTrim
            ? 'Auto trim · Drag low to steer'
            : 'Sail ' + Math.round(S.sheet * 100) + '% · Aim for ' + Math.round((S.ideal || 0) * 100) + '%';
    if (side)
      hint = ctx.salvage ? 'Tap the ring to recover a pearl' : stationName(side) + ' · Heading and trim held';
    if (o && !run && !side && !S.assist)
      hint = o.name + ' · ' + (o.kind === 'port' ? 'Safe harbor' : 'Within reach');
  }
  buttons[b ? 0 : 1].textContent = label;
  $('prompt').textContent = hint;
  $('console').classList.toggle('ready', !!b && b.charge >= 1);
}
function gust() {
  if (boost > 0 || b) return;
  S.anchored = false;
  S.boost = S.songs.length ? 6 : 4;
  boost = S.songs.length ? 18 : 14;
  [330, 440, 554, 660].forEach((f, i) => note(f, 1, 0.055, i * 0.12));
}
function action() {
  if (run) {
    S.autoTrim = !S.autoTrim;
    notify(S.autoTrim ? 'Auto trim' : 'Drag up to haul in · Down to ease');
    return;
  }
  let o = near();
  if (o) {
    S.dest = -1;
    S.anchored = true;
    S.flight = S.boost = S.speed = 0;
    side = 0;
    S.assist = false;
    save();
    return visit(o);
  }
  S.anchored = !S.anchored;
  if (S.anchored) {
    S.boost = 0;
    S.assist = false;
  }
  refresh();
}
function jump() {
  if (b && leap(S, b)) {
    note(147, 0.52, 0.13, 0, 780);
    refresh();
  }
}
function pause() {
  if (!b && !run) {
    save();
    return log();
  }
  paused = true;
  let go = () => sail();
  let retreat = () => {
    b = null;
    run = null;
    prepare(S);
    S.anchored = true;
    save();
    sail();
  };
  panel(
    b ? 'In the undertow' : 'Harbor trial',
    b ? 'Answer the singer' : races[run.id],
    b
      ? 'Drag low to steer. Gold lights charge your song. Dodge red breakers or leap just before impact.<br><br>When the song fills, tap the glowing side station, then tap the gold ring on the singer. Time slows briefly when you turn.'
      : raceStory[run.id] +
          '<br><br>Use Gust or Soar for headwinds. Drag low to turn. The arrow shows the bearing to your next mark.',
    [
      ['Resume', go],
      ['Leave encounter', retreat],
    ],
    'pause',
  );
}
function visit(o) {
  let i = o.id;
  if (o.kind === 'port') {
    S.home = S.sites.indexOf(o);
    S.hp = S.max;
    save();
    if (!o.done) {
      let join = (accept) => {
        if (accept) S.crew.push(i);
        o.done = true;
        save();
        visit(o);
      };
      return panel(o.name + ' · ' + titles[i], names[i], prelude[i] + '<br><br>' + talents[i], [
        ['Welcome aboard', () => join(true)],
        ['Travel alone', () => join(false)],
      ]);
    }
    let choices = [];
    if (!S.trials[i]) choices.push(['Begin · ' + races[i], () => brief(i)]);
    else choices.push(['Chart a course', () => chart(next())]);
    if (!S.crew.includes(i))
      choices.push([
        'Recruit ' + names[i],
        () => {
          S.crew.push(i);
          visit(o);
        },
      ]);
    if (S.gold >= 3 && S.upgrades < 5)
      choices.push([
        'Reinforce hull · 3 pearls',
        () => {
          S.gold -= 3;
          S.max += 6;
          S.upgrades++;
          visit(o);
        },
      ]);
    if (S.trials[i]) choices.push(['Race again', () => brief(i)]);
    choices.push([
      'Undock',
      () => {
        S.anchored = true;
        sail();
      },
    ]);
    return panel(
      'Full repairs · ' + S.gold + ' pearls',
      o.name,
      S.trials[i]
        ? 'The lighthouse burns blue. Three pearls buy six hull points, up to five upgrades.'
        : stories[i],
      choices,
    );
  }
  if (o.done)
    return panel(
      'Quiet water',
      o.name,
      o.kind === 'cache' ? 'You have already explored this shrine.' : memories[i],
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
          'Keep the relic',
          () => {
            S.relics.push(i);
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
  if (i !== 3 && !S.trials[i])
    return panel(
      'A silent voice',
      o.name,
      'Find the tuning relic at ' + S.sites[i * 3].name + ' first. Complete the harbor trial to earn it.',
      [
        ['Show me', () => chart(i * 3)],
        ['Leave', sail],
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
      '<br><br>Drag to catch gold and dodge red. Leap breaking waves. When your song fills, turn to the glowing side and tap the golden ring.',
    [
      ['Enter the undertow', () => fight(o)],
      ['Sail away', sail],
    ],
  );
}
function brief(i) {
  panel(
    'Harbor trial · ' + (i + 1),
    races[i],
    raceStory[i] +
      '<br><br>Drag low to turn. The arrow points to the next target. Use Gust to cross a headwind.',
    [
      ['Cast off', () => launch(i)],
      ['Back', () => visit(S.sites[i * 3])],
    ],
  );
}
function launch(i) {
  run = beginRun(S, i);
  boost = 0;
  side = 0;
  sail();
}
function fight(o) {
  b = duel(S, o.id);
  beat = 0;
  sail();
  note(84, 2, 0.18, 0, 43);
}
function finish(result) {
  side = 0;
  paused = false;
  if (run) {
    let i = run.id,
      seconds = Math.round(run.clock),
      o = S.sites[3 * i];
    run = null;
    prepare(S);
    S.x = o.x;
    S.z = o.z + 28;
    S.anchored = true;
    if (result === 'lost')
      return panel(
        'Time ran out',
        races[i],
        'Try a wider angle when the sail goes slack. A gust will carry you through the tightest turn.',
        [
          ['Retry', () => launch(i)],
          ['Back to port', () => visit(o)],
        ],
      );
    S.best ??= {};
    S.best[i] = min(S.best[i] ?? 9999, seconds);
    if (!S.trials[i]) S.gold += 2;
    S.trials[i] = true;
    S.hp = S.max;
    save();
    return panel(seconds + ' s · Best ' + S.best[i] + ' s', races[i], epilogues[i], [
      ['Find ' + S.sites[i * 3 + 1].name, () => chart(i * 3 + 1)],
      ['Dock', () => visit(o)],
    ]);
  }
  let i = b.id,
    o = S.sites[i === 3 ? 9 : 3 * i + 1];
  b = null;
  if (result === 'lost') {
    S.hp = S.max;
    save();
    return panel(
      'The tide lets go',
      'Still breathing',
      'The crew has patched your hull. Try leaping later, just before a red crest reaches the bow.',
      [
        ['Try again', () => fight(o)],
        ['Withdraw', sail],
      ],
    );
  }
  o.done = true;
  S.gold += 3;
  S.level++;
  S.hp = S.max;
  if (i === 3) {
    S.ending = 'choice';
    save();
    return reveal();
  }
  S.songs.push(i);
  boost = 0;
  save();
  panel(
    'Song recovered · +3 pearls',
    o.name,
    memories[i] +
      (S.songs.length === 1
        ? '<br><br><b>Soar unlocked.</b> Tap Soar at sea to fly with your new companion.'
        : '') +
      '<br><br>Level ' +
      S.level +
      ' · Your song grows stronger.',
    [
      ['Open chart', () => chart(next())],
      ['Keep sailing', sail],
    ],
  );
}
const icon = (o) =>
  o.kind === 'port'
    ? S.trials[o.id]
      ? '⚓'
      : '⚑'
    : o.done
      ? '✓'
      : { cache: '✧', beast: '♬', crown: '♛' }[o.kind];
function courseTo(j, assist) {
  S.dest = j;
  S.anchored = false;
  S.assist = assist;
  S.side = 0;
  if (assist) S.autoTrim = true;
  side = 0;
  sail();
  if (assist) notify('Pilot sailing · Drag low to take over');
}
function chartArt(j) {
  const coord = (n) => 200 + n / 3.325;
  const x = coord(S.x),
    y = coord(S.z),
    o = S.sites[j];
  let paths = '';
  for (let i = 0; i < 12; i++)
    paths += '<path d="M200 200L200 9" transform="rotate(' + i * 30 + ' 200 200)" stroke="#f7f4c51c"/>';
  for (let p of S.pearls)
    if (!p.taken)
      paths += '<circle cx="' + coord(p.x) + '" cy="' + coord(p.z) + '" r="1.7" fill="#ffdc88aa"/>';
  return (
    '<svg class="chartArt" viewBox="0 0 400 400">' +
    paths +
    '<path d="M' +
    x +
    ' ' +
    y +
    ' L' +
    coord(o.x) +
    ' ' +
    coord(o.z) +
    '" stroke="#ffe29e" stroke-width="2" stroke-dasharray="5 5"/><path d="M' +
    x +
    ' ' +
    y +
    'l' +
    -sin(S.a) * 20 +
    ' ' +
    -cos(S.a) * 20 +
    '" stroke="#ff8565" stroke-width="3"/></svg>'
  );
}
function chart(j = S.dest >= 0 ? S.dest : next()) {
  page('map');
  let o = S.sites[j],
    pos = (p) => 'left:' + cap(50 + p.x / 13.3, 1, 99) + '%;top:' + cap(50 + p.z / 13.3, 1, 99) + '%';
  let desc = {
    port: S.trials[o.id] ? 'Harbor · Free repairs and upgrades' : 'Harbor trial · ' + races[o.id],
    cache: 'Shrine · Recover a relic or sell it',
    beast: S.trials[o.id]
      ? 'Singer · Enter the undertow'
      : 'First finish the trial in ' + S.sites[o.id * 3].name,
    crown: 'Final voice · Requires all three songs',
  }[o.kind];
  ui.innerHTML =
    '<div class=shade></div><section class=map><div class=row><small>Sea ' +
    S.seed +
    ' · ' +
    S.songs.length +
    ' / 3 songs</small>' +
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
    chartArt(j) +
    '<i id=boat style="' +
    pos(S) +
    '"></i></div><div class=row><h2>' +
    o.name +
    '</h2><small>' +
    Math.round(dist(o)) +
    ' m</small></div><p id=quest>' +
    (o.done && o.kind !== 'port' ? 'Already explored' : desc) +
    '<br><span class=muted>Tap a landmark or follow the story.</span></p><div class=row>' +
    btn('Story', () => chart(next())) +
    (dist(o) < 34
      ? btn(
          'Visit',
          () => {
            S.dest = -1;
            S.anchored = true;
            S.speed = S.flight = 0;
            visit(o);
          },
          'go',
        )
      : btn('Pilot', () => courseTo(j, true)) + btn('Set course', () => courseTo(j, false), 'go')) +
    '</div></section>';
}
function advice() {
  panel(
    'Helm guide',
    'Read the wind',
    'The arrow by your speed shows where the wind blows. Sail across it for speed. If the wind points at you, turn 50° to one side, then cross back as the destination moves off your bow.<br><br>Drag low to turn. Manual trim lets you drag up to haul in or down to ease the sheet. Match the suggested percentage.<br><br>Swipe across the horizon to look to either side. Heading and trim stay locked. Tap a marked pearl to draw it aboard from the side. Use Helm to face forward.<br><br>On the chart, Set course marks a target. Pilot steers and tacks for you.',
    [['Back', log]],
  );
}
function log() {
  let crew = S.crew
    .map((i) => '<div class=ledger><b>' + names[i] + '</b> · ' + talents[i] + '</div>')
    .join('');
  let stuff = S.relics.map((i) => '<div class=ledger>' + spoils[i] + ' · ' + powers[i] + '</div>').join('');
  panel(
    'Trials ' + S.trials.filter(Boolean).length + '/3 · Level ' + S.level + '  ·  ' + S.gold + ' pearls',
    'Captain’s log',
    'Finish each harbor trial to wake its singer. Bring all three songs to the crown. Gold lights buy upgrades at port.<br><br>' +
      crew +
      stuff +
      S.songs.map((i) => '<div class=ledger>' + memories[i] + '</div>').join(''),
    [
      ['Return to sea', sail],
      ['Helm guide', advice],
      [
        S.autoTrim ? 'Use manual trim' : 'Use auto trim',
        () => {
          S.autoTrim = !S.autoTrim;
          sail();
        },
      ],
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
function reveal() {
  page('reveal');
  S.sceneTime = 0;
  [82, 123, 165, 247, 330, 415, 494, 660, 830, 988, 1320].forEach((n, i) => note(n, 4, 0.097, i * 0.39));
  ui.innerHTML =
    '<div class=shade></div><div class="center reveal"><small>The fourth voice</small><h2>The city breathes</h2>' +
    btn('Meet your sister', () => end('choice'), 'go') +
    '</div>';
}
function end(choice) {
  S.sceneTime = Math.max(S.sceneTime || 0, 6);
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
const cv = document.querySelector('canvas');
cv.onpointerdown = (e) => {
  if (!['fight', 'sail'].includes(mode) || held) return;
  unlock();
  cv.setPointerCapture(e.pointerId);
  held = {
    x: e.clientX,
    y: e.clientY,
    turn: 0,
    high: e.clientY < innerHeight * 0.43 || !!side,
    id: e.pointerId,
    sheet: S.sheet,
  };
  if (!held.high) {
    let s = $('stick');
    s.style.cssText = 'display:block;left:' + (held.x - 40) + 'px;top:' + (held.y - 40) + 'px';
  }
};
cv.onpointermove = (e) => {
  if (!held || held.id !== e.pointerId) return;
  let dx = e.clientX - held.x,
    dy = e.clientY - held.y;
  if (held.high) {
    if (abs(dx) > 53 && abs(dx) > abs(dy)) switchTo(side ? 0 : Math.sign(dx));
    return;
  }
  if (abs(dx) + abs(dy) < 5) return;
  S.assist = false;
  held.turn = cap(dx / 64, -1, 1);
  if (!S.autoTrim && !b) S.sheet = cap(held.sheet + dy / 145);
  if (S.anchored) S.anchored = false;
  $('stick').firstChild.style.transform = 'translate(' + held.turn * 28 + 'px,' + cap(dy, -20, 20) + 'px)';
};
function resonate(x, y) {
  if (!b && side && ctx.salvage) {
    let q = ctx.salvage;
    if (!q.p.taken && hypot(x - q.x, y - q.y) < 58) {
      q.p.taken = true;
      S.gold++;
      event('+1 pearl · Salvaged');
      ctx.salvage = null;
      save();
    }
    return;
  }
  if (!b || side !== b.side || b.charge < 1 || !ctx.target?.visible || abs(b.flank) < 0.78) return;
  let d = hypot(x - ctx.target.x, y - ctx.target.y);
  if (d > max(51, innerWidth * 0.118)) {
    notify('Aim for the gold ring', 800);
    return;
  }
  if (sing(S, b)) {
    if (d < 24) b.bolts.at(-1).amount += 4;
    [165, 330, 440, 554, 660, 880].forEach((f, i) => note(f, 1, 0.095, i * 0.048));
  }
}
cv.onpointerup = (e) => {
  if (!held || e.pointerId !== held.id) return;
  if (held.high && hypot(e.clientX - held.x, e.clientY - held.y) < 20) resonate(e.clientX, e.clientY);
  held = null;
  if ($('stick')) $('stick').style.display = 'none';
};
cv.onlostpointercapture = () => {
  held = null;
  if ($('stick')) $('stick').style.display = 'none';
};
onkeydown = (e) => {
  if (!['sail', 'fight'].includes(mode) || e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    b ? jump() : gust();
  }
  if (e.code === 'KeyQ') switchTo(-1);
  if (e.code === 'KeyE') switchTo(1);
  if (e.code === 'KeyW') switchTo(0);
  if (e.code === 'Escape') pause();
};
onkeyup = (e) => (keys[e.code] = false);
function event(msg) {
  if (msg === 'damage') {
    note(160, 0.49, 0.22, 0, 31);
    return;
  }
  if (msg === 'chime') {
    note(659);
    note(987, 0.55, 0.043, 0.11);
    return;
  }
  if (msg === 'impact') {
    note(90, 0.45, 0.18, 0, 375);
    return;
  }
  if (msg.includes('Lightning')) note(107, 0.7, 0.19, 0, 36);
  else {
    note(440);
    note(660, 0.64, 0.074, 0.14);
  }
  notify(msg, 1200);
}
function step(dt) {
  let steer =
    held && !held.high
      ? held.turn
      : keys.ArrowLeft
        ? -1
        : keys.ArrowRight
          ? 1
          : tilt && performance.now() - lastTilt < 640
            ? lean
            : 0;
  slow = max(0, slow - dt);
  boost = max(0, boost - dt);
  if (b) {
    let charged = b.charge >= 1;
    if (b.returnIn > 0) {
      b.returnIn = max(0, b.returnIn - dt);
      if (!b.returnIn) switchTo(0);
    }
    let result = duelStep(S, b, dt * (side && slow > 0 && !b.returnIn ? 0.32 : 1), side ? 0 : steer, event);
    if (result) return finish(result);
    if (!charged && b.charge >= 1) {
      note(880);
      note(1320, 0.7, 0.068, 0.2);
    }
    return;
  }
  S.clock += dt;
  let g = target();
  if (S.assist && g && !run) {
    steer = -pilot(S, g);
    if (!side && dist(g) > 110 && boost <= 0 && abs(wrap(bearing(g) - S.a)) < 0.19) gust();
  } else if (!side && S.assist) S.assist = false;
  let auto = S.autoTrim;
  if (side) {
    S.autoTrim = false;
    S.turn = S.rudder = 0;
  }
  helm(S, dt, { steer: side ? 0 : -steer, event });
  S.autoTrim = auto;
  if (run) {
    let result = runStep(S, run, dt, event);
    if (result) return finish(result);
  } else {
    if (g && dist(g) < 29 && (!side || S.assist)) {
      S.anchored = true;
      S.assist = false;
      S.boost = 0;
      S.dest = -1;
      S.speed *= 0.34;
      note(660);
      save();
    }
    for (let p of S.pearls)
      if (!p.taken && dist(p) < 6.5 && S.flight < 0.45) {
        p.taken = true;
        S.gold++;
        event('+1 pearl');
      }
  }
  let r = hypot(S.x, S.z);
  if (r > 830) {
    S.x *= 824 / r;
    S.z *= 824 / r;
    S.a = S.cam = atan2(S.x, S.z);
    notify('The current turns you back');
  }
  if (S.flight < 0.65)
    for (let o of S.sites) {
      let d = dist(o),
        limit = o.kind === 'port' ? 19 : 14;
      if (d >= limit) continue;
      let a = bearing(o);
      if (S.assist && g && o !== g) a += (wrap(bearing(g) - a) > 0 ? -1 : 1) * dt * 0.74;
      S.x = o.x + sin(a) * limit;
      S.z = o.z + cos(a) * limit;
    }
}
function frame(ms) {
  let dt = min(0.1, (ms - last) / 1000);
  last = ms;
  if (!paused) {
    time += dt;
    if (S.ending) S.sceneTime = (S.sceneTime || 0) + dt;
  }
  if (['fight', 'sail'].includes(mode)) {
    let left = dt;
    while (left > 0 && ['fight', 'sail'].includes(mode)) {
      let sub = min(1 / 60, left);
      step(sub);
      left -= sub;
    }
    if (!drawn || time - drawn > 0.095) {
      refresh();
      drawn = time;
    }
    if (mode === 'sail' && Math.floor(time / 4) !== Math.floor((time - dt) / 4)) save();
  }
  music(dt);
  Object.assign(ctx, { side, dt, run, fight: b, goal: mode === 'sail' ? target() : null });
  draw(S, time, mode, ctx);
  if ($('aim')) {
    let ret = $('aim'),
      q = b ? ctx.target : ctx.salvage;
    ret.className = b ? '' : 'catch';
    ret.hidden = b ? !(side === b.side && b.charge >= 1 && q?.visible && abs(b.flank) > 0.78) : !q;
    if (!ret.hidden) {
      ret.style.left = q.x + 'px';
      ret.style.top = q.y + 'px';
    }
    $('wash').style.opacity = (b?.flash || run?.stun || 0) * 1.6;
  }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    keys = {};
    if (['sail', 'fight'].includes(mode)) {
      save();
      pause();
    }
    ac?.suspend();
  } else if (!mute) ac?.resume();
});
title();
$('cover').remove();
requestAnimationFrame(frame);
