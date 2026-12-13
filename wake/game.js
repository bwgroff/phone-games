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
  basis,
  neutral,
  readMotion,
  smooth,
  shoot,
  leave,
  rng,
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
  if (!S || S.practice || mode === 'title' || !S.edition || run || b) return;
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
const instructions =
  'Race beside the dragon. Turn your phone toward it to take the <b>light cannon</b>. Turn a little more to move the sight. Tip the screen slightly to aim up or down. Aim at the head and hold <b>Fire</b>.<br><br>When it roars, change speed or turn to dodge the ram. It resurfaces on the other side.';
function practice() {
  const start = () => {
    S = prepare(generate(138, rng(138)));
    build(S.sites);
    S.practice = true;
    fight(S.sites[1]);
  };
  panel('Practice · No save changes', 'Race Yarrow', instructions, [
    ['Set up motion', () => sensors(start)],
    [
      'Start without motion',
      () => {
        tilt = false;
        start();
      },
    ],
    ['Back', title],
  ]);
}
function fireStart() {
  if (!b || b.victory || mode !== 'fight' || !side) return;
  b.fire = true;
  if (ctx.aim?.side === side) shoot(S, b, ctx.aim, event);
}
function combatUI() {
  b.fire = false;
  ui.innerHTML =
    '<div class=shade></div><header><div id=hull></div><div id=readout></div>' +
    btn('❚❚', pause, 'round') +
    '</header><div id=ribbon></div><div id=stick><i></i></div><div id=wash></div><div id=sight hidden><i></i></div><div id=console><div id=prompt></div><div id=deck>' +
    btn(tilt ? 'Center' : 'Motion', () => {
      if (tilt && latest) {
        center();
        b.fire = false;
        ctx.aim = null;
        notify('Forward reset', 900);
      } else sensors();
    }) +
    '<div id=temp></div><button id=fire>Fire</button></div><div id=stations>' +
    [-1, 0, 1].map((k) => btn(stationName(k), () => switchTo(k))).join('') +
    '</div></div>';
  let fire = $('fire');
  fire.onpointerdown = (e) => {
    e.preventDefault();
    unlock();
    fire.setPointerCapture(e.pointerId);
    fireStart();
  };
  fire.onlostpointercapture =
    fire.onpointerup =
    fire.onpointercancel =
      () => {
        if (b) b.fire = false;
      };
  combatStatus();
}
function combatStatus() {
  const o = S.sites[b.id === 3 ? 9 : b.id * 3 + 1],
    range = Math.round(distance(S, b));
  $('hull').innerHTML = '<small>Hull ' + S.hp + ' / ' + S.max + '</small>' + meter(S.hp, S.max);
  $('readout').innerHTML = '<b>' + o.name + ' · ' + Math.ceil(b.hp) + '</b>' + meter(b.hp, b.max);
  const warn = b.phase === 'warn' || b.phase === 'ram',
    where = b.flank < 0 ? '← Left' : 'Right →';
  const relative = wrap(S.a - bearing(b) - (ctx.look ?? (side * PI) / 2));
  const cue = abs(relative) < 0.16 ? '' : relative < 0 ? '← ' : '→ ';
  $('ribbon').textContent = b.victory
    ? b.id === 3
      ? 'Passage open'
      : o.name + ' is free'
    : warn
      ? b.struck
        ? 'Hull hit'
        : 'Ram! Change speed now'
      : b.phase === 'dive'
        ? 'Diving · Look ' + where
        : side !== b.flank
          ? where + ' · ' + (tilt ? 'Turn to aim' : 'Tap ' + stationName(b.flank))
          : cue + stationName(side) + ' · ' + range + ' m';
  $('ribbon').className = warn ? 'alert' : '';
  $('temp').innerHTML =
    '<small>' +
    Math.round(S.speed * 1.944) +
    ' kn · ' +
    (b.hot ? 'Hot' : b.turn < -0.14 ? '←' : b.turn > 0.14 ? '→' : '↑') +
    '</small>' +
    meter(b.heat, 1);
  $('temp').className = b.hot || b.heat > 0.74 ? 'hot' : '';
  $('fire').className = b.fire ? 'held' : '';
  $('fire').disabled = !side || !!b.victory;
  $('fire').textContent = b.hot ? 'Cool…' : 'Fire';
  $('sight').hidden = !side || !!b.victory;
  $('sight').className = b.hit ? 'hit' : '';
  $('prompt').textContent = tilt
    ? axisHint(side)
    : side
      ? 'Drag to aim · Hold Fire'
      : 'Drag to steer or change speed';
  ui.querySelectorAll('#stations button').forEach(
    (el, i) => (el.className = i - 1 === side ? 'here' : i - 1 === b.flank ? 'lit' : ''),
  );
}
function axisHint(k) {
  return k
    ? k < 0
      ? 'Twist right to speed up · Lean forward for left'
      : 'Twist left to speed up · Lean forward for right'
    : 'Twist to steer · Lean forward to speed up';
}
function title() {
  paused = false;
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
    btn('Dragon practice', practice, 'practice') +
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
    return panel(
      'Continue voyage',
      objective(),
      'Your voyage is saved. Set your forward direction before you sail.',
      [
        ['Set up motion', () => sensors(() => sail())],
        [
          'Continue without motion',
          () => {
            tilt = false;
            motion = null;
            sail();
          },
        ],
      ],
    );
  }
  panel(
    'I   /   A letter from below',
    'Lina is alive',
    'Eleven years after the city sank, a letter arrives from your sister.<br><br><i>“The Undertide trapped us down here. Free the three dragons it cursed. Their songs will open a path to us. Start with Mara at ' +
      S.sites[0].name +
      '.”</i><br><br>Follow the gold marker to the lighthouse. Tap <b>Dock</b> to meet Mara.',
    [
      ['Set up motion', () => sensors(() => sail())],
      [
        'Start without motion',
        () => {
          tilt = false;
          motion = null;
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
function objective(j = next()) {
  let p = S.sites[j];
  return (p.kind === 'port' ? 'Dock at ' : p.kind === 'crown' ? 'Defeat ' : 'Free ') + p.name;
}
function routeChoice(j = next()) {
  const p = S.sites[j];
  return dist(p) < 34
    ? ['Visit ' + p.name, () => visit(p)]
    : ['Auto-sail to ' + p.name, () => courseTo(j, true)];
}
const stationName = (k) => (k < 0 ? 'Port' : k > 0 ? 'Starboard' : 'Helm');
function switchTo(k) {
  if (tilt) {
    notify('Turn your phone to look · Pause for touch controls', 1500);
    return;
  }
  manualLook = null;
  lift = 0;
  chooseStation(k);
}
function target() {
  return run ? run.route[run.index] : S.sites[S.dest];
}
function iCanFight(o) {
  return o.kind === 'crown' ? S.songs.length === 3 : S.trials[o.id];
}
function near() {
  return S.sites.find((o) => dist(o) < (o.kind === 'port' ? 39 : 34));
}
function sail() {
  manualLook = null;
  lift = 0;
  page(b ? 'fight' : 'sail');
  side = 0;
  paused = false;
  ctx = {};
  if (b) return combatUI();
  save();
  ui.innerHTML =
    '<div class=shade></div><header><div id=hull></div><div id=readout></div>' +
    btn('❚❚', pause, 'round') +
    '</header>' +
    '<div id=ribbon></div><div id=aim hidden></div><div id=stick><i></i></div><div id=wash></div>' +
    '<div id=console><div id=prompt></div><div id=actions>' +
    ((run ? btn('Help', pause) : btn('Chart', () => chart())) +
      btn('Sail', action, 'go') +
      btn('Gust', gust)) +
    '</div><div id=stations>' +
    [-1, 0, 1].map((k) => btn(stationName(k), () => switchTo(k))).join('') +
    '</div></div>';
  refresh();
}
function refresh() {
  if (!$('hull')) return;
  if (b) return combatStatus();
  let o = near(),
    g = target(),
    w = S.wind,
    buttons = ui.querySelectorAll('#actions button'),
    controls = ui.querySelectorAll('#stations button');
  controls.forEach((el, i) => {
    el.className = i - 1 === side ? 'here' : '';
  });
  $('hull').innerHTML = '<small>Hull ' + S.hp + ' / ' + S.max + '</small>' + meter(S.hp, S.max);
  let hint = '',
    label = '';
  {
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
      : g && S.dest === next()
        ? objective()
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
      : objective() + (near() === S.sites[next()] ? '' : ' · Tap Chart');
    label = run
      ? S.autoTrim
        ? 'Trim sail'
        : 'Auto trim'
      : o && (!g || o === g)
        ? o.kind === 'port'
          ? 'Dock'
          : o.kind === 'cache'
            ? 'Explore'
            : o.done
              ? 'Visit'
              : iCanFight(o)
                ? 'Fight'
                : 'Inspect'
        : S.anchored
          ? 'Set sail'
          : 'Anchor';
    buttons[2].textContent = boost > 0 ? Math.ceil(boost) + ' s' : S.songs.length ? 'Soar' : 'Gust';
    buttons[2].disabled = boost > 0;
    hint = S.anchored
      ? 'Anchored · Set sail when ready'
      : S.assist
        ? tilt
          ? 'Auto-sailing · Twist to steer'
          : 'Auto-sailing · Drag low to steer'
        : abs(S.angle ?? 1) < 0.61
          ? 'Headwind · Turn for more speed'
          : S.autoTrim
            ? 'Auto trim · Drag low to steer'
            : 'Sail ' + Math.round(S.sheet * 100) + '% · Aim for ' + Math.round((S.ideal || 0) * 100) + '%';
    if (tilt && !S.anchored && !S.assist) hint = axisHint(side);
    if (side && (!tilt || ctx.salvage))
      hint = ctx.salvage ? 'Tap the ring to recover a pearl' : stationName(side) + ' · Heading and trim held';
    if (o && !run && !side && (!g || g === o)) hint = o.name + ' · Tap ' + label;
  }
  buttons[1].textContent = label;
  $('prompt').textContent = hint;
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
  if (o && (!target() || target() === o)) {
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
function pause() {
  if (b?.victory) return finish('win');
  if (b) b.fire = false;
  if (!b && !run) {
    save();
    return log();
  }
  paused = true;
  let go = () => sail();
  let retreat = () => {
    if (b) {
      if (S.practice) return title();
      leave(S, b);
    }
    b = null;
    run = null;
    prepare(S);
    S.anchored = true;
    save();
    sail();
  };
  panel(
    b ? 'Dragon fight' : 'Harbor trial',
    b ? 'Fight from the helm' : races[run.id],
    b
      ? instructions
      : raceStory[run.id] + '<br><br>Drag low to steer toward the arrow. Boost on straight stretches.',
    [
      ['Resume', go],
      [tilt ? 'Recenter motion' : 'Set up motion', () => sensors(go)],
      ...(tilt
        ? [
            [
              'Use touch',
              () => {
                tilt = false;
                motion = null;
                go();
              },
            ],
          ]
        : []),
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
    else choices.push(routeChoice());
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
        ? 'Your ship is repaired. Spend 3 pearls to add 6 hull points.<br><br>Next · ' + objective() + ''
        : stories[i],
      choices,
    );
  }
  if (o.done)
    return panel(
      'Quiet water',
      o.name,
      o.kind === 'cache' ? 'You have already explored this shrine.' : memories[i],
      [routeChoice(), ['Leave', sail]],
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
      'Dragon locked',
      o.name,
      'Complete the trial at ' + S.sites[i * 3].name + ' to learn how to break the collar.',
      [routeChoice(i * 3), ['Leave', sail]],
    );
  if (i === 3 && S.songs.length < 3)
    return panel(
      'The Undertide',
      'Passage sealed',
      'Free all three dragons to open the way to Lina. Songs recovered · ' + S.songs.length + ' / 3',
      [routeChoice(), ['Leave', sail]],
    );
  panel(i === 3 ? 'Final battle' : 'Dragon ' + (i + 1), o.name, meet[i] + '<br><br>' + instructions, [
    [tilt ? 'Start fight' : 'Set up motion', () => (tilt ? fight(o) : sensors(() => fight(o)))],
    ...(!tilt ? [['Start without motion', () => fight(o)]] : []),
    ['Sail away', sail],
  ]);
}
function brief(i) {
  panel(
    'Harbor trial · ' + (i + 1),
    races[i],
    raceStory[i] +
      '<br><br>' +
      (tilt ? 'Twist to steer. ' : 'Drag low to turn. ') +
      'The arrow points to the next target. Tap ' +
      (S.songs.length ? 'Soar' : 'Gust') +
      ' for a burst of speed.',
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
    S.dest = -1;
    S.z = o.z + 28;
    S.anchored = true;
    if (result === 'lost')
      return panel(
        'Time ran out',
        races[i],
        'Follow the arrow to each mark. Boost on the straights and release your turn just before the arrow points up.',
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
      routeChoice(S.songs.includes(i) ? next() : i * 3 + 1),
      ['Chart', () => chart(next())],
      ['Dock', () => visit(o)],
    ]);
  }
  let i = b.id,
    o = S.sites[i === 3 ? 9 : 3 * i + 1];
  leave(S, b);
  b = null;
  if (S.practice) {
    return panel(
      'Dragon practice',
      result === 'win' ? 'Yarrow is free' : 'Ship lost',
      (result === 'win'
        ? 'The curse breaks. In the story, each freed dragon gives you a song.'
        : 'Look toward Yarrow and aim at its head. Change speed when it roars.') +
        ' Your voyage is unchanged.',
      [
        [
          'Try again',
          () => {
            S.hp = S.max;
            fight(o);
          },
        ],
        ['Title screen', title],
      ],
    );
  }
  if (result === 'lost') {
    S.hp = S.max;
    save();
    return panel(
      'The tide lets go',
      'Still breathing',
      'Your hull is repaired. When the dragon roars, speed up or slow down to dodge its ram.',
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
    'Song ' + S.songs.length + ' / 3 · +3 pearls',
    o.name,
    memories[i] +
      (S.songs.length === 1
        ? '<br><br><b>Soar unlocked.</b> Tap Soar at sea to fly with your new companion.'
        : '') +
      '<br><br>Level ' +
      S.level +
      ' · Stronger bolts<br><b>Next · ' +
      objective() +
      '</b>',
    [routeChoice(), ['Chart', () => chart(next())], ['Keep sailing', sail]],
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
  if (assist) notify(tilt ? 'Twist to take over' : 'Auto-sailing · Drag low to take over');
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
      ? 'Break the collar to earn a song'
      : 'First finish the trial in ' + S.sites[o.id * 3].name,
    crown: 'Reach Lina · Requires all three songs',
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
    '<br><span class=muted>Next · ' +
    objective() +
    '</span></p><div class=row>' +
    (j === next() ? '' : btn('Next', () => chart(next()))) +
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
      : btn('Steer myself', () => courseTo(j, false)) + btn('Auto-sail', () => courseTo(j, true), 'go')) +
    '</div></section>';
}
function advice() {
  panel(
    'Helm guide',
    'Read the wind',
    'With motion on, twist to turn and tip forward to accelerate. Look left or right to keep steering from the rail. With touch, drag low to steer. You can sail directly into the wind, but sailing across it is faster. Tap Gust or Soar for a burst of speed.<br><br>Swipe high to look over the side while you hold course. Tap a marked pearl to collect it. Tap Helm to face forward.<br><br>On the chart, Steer myself marks your target. Auto-sail takes you there. Drag to take over. With manual trim on, drag up or down to match the suggested percentage.',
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
    '<b>Next · ' +
      objective() +
      '</b><br><br>Complete a trial at each port to unlock a dragon fight. Free all three dragons to reach Lina. Dock to repair your ship and spend pearls.<br><br>' +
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
      [tilt ? 'Recenter motion' : 'Set up motion', () => sensors()],
      ...(tilt
        ? [
            [
              'Disable motion',
              () => {
                tilt = false;
                motion = null;
                sail();
              },
            ],
          ]
        : []),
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
let frameZero = null,
  motion = null,
  latest = null,
  screenAngle = null,
  manualLook = null,
  lift = 0;
function orientation(e) {
  if (!tilt || ![e.alpha, e.beta, e.gamma].every(Number.isFinite)) return;
  const rotation = window.orientation ?? window.screen?.orientation?.angle ?? 0;
  if (screenAngle !== rotation) {
    screenAngle = rotation;
    frameZero = null;
  }
  latest = basis(e, rotation);
  lastTilt = performance.now();
  if (!frameZero) center();
  motion = readMotion(latest, frameZero, motion?.side || 0);
  if (mode === 'setup' && $('axes')) {
    $('axes').innerHTML =
      '<b>' +
      stationName(motion.side) +
      '</b> · ' +
      Math.round((motion.look * 180) / PI) +
      '°<br>' +
      axisHint(motion.side) +
      '<br>' +
      (motion.turn < -0.08 ? '← Left' : motion.turn > 0.08 ? 'Right →' : 'Straight') +
      ' · ' +
      (motion.power > 0.08 ? 'Faster' : motion.power < -0.08 ? 'Slower' : 'Cruise');
    ui.querySelector('.go').disabled = false;
  }
}
function center() {
  if (!latest) return;
  frameZero = neutral(latest);
  motion = readMotion(latest, frameZero);
  manualLook = null;
  lift = 0;
  side = 0;
  lean = 0;
}
function setup(next) {
  paused = true;
  tilt = true;
  latest = frameZero = motion = null;
  lastTilt = 0;
  panel(
    'Motion check',
    'Face forward',
    'Hold your phone comfortably, screen facing you. Twist like a steering wheel to turn the boat. Point the phone left or right like a camera to look over the rail. Test each direction below. Face forward again and tap Center &amp; play.<br><br><span id=axes>Waiting for motion…</span>',
    [
      [
        'Center & play',
        () => {
          center();
          next();
        },
      ],
      [
        'Use touch instead',
        () => {
          tilt = false;
          motion = null;
          next();
        },
      ],
    ],
    'setup',
  );
  ui.querySelector('.go').disabled = true;
  setTimeout(() => {
    if (mode === 'setup' && !latest && $('axes'))
      $('axes').textContent = 'No motion readings. Open in Safari and allow motion access, or use touch.';
  }, 2200);
}
async function sensors(next = () => sail()) {
  paused = true;
  try {
    const d = window.DeviceOrientationEvent;
    if (!d || (d.requestPermission && (await d.requestPermission()) !== 'granted')) throw Error();
    addEventListener('deviceorientation', orientation);
    setup(next);
  } catch {
    tilt = false;
    motion = null;
    panel(
      'Motion unavailable',
      'No motion access',
      'Open in Safari and allow Motion and Orientation access. You can also use the station buttons and drag to aim.',
      [
        ['Use touch', next],
        ['Try again', () => sensors(next)],
      ],
      'setup',
    );
  }
}
function chooseStation(k) {
  if (!['fight', 'sail'].includes(mode) || k === side) return;
  side = k;
  held = null;
  ctx.aim = ctx.salvage = null;
  if (b) b.fire = false;
  if ($('stick')) $('stick').style.display = 'none';
  note(k ? 330 : 440, 0.22, 0.04);
  refresh();
}
function reveal() {
  page('reveal');
  S.sceneTime = 0;
  [82, 123, 165, 247, 330, 415, 494, 660, 830, 988, 1320].forEach((n, i) => note(n, 4, 0.097, i * 0.39));
  ui.innerHTML =
    '<div class=shade></div><div class="center reveal"><small>The Undertide falls</small><h2>The city breathes</h2>' +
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
      'The sea opens like a door. Lina is there with her son, and behind them a city full of lights.<br><br>“Some of us want the sun,” she says. “Some of us have gills now.”' +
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
  if (!['fight', 'sail'].includes(mode) || held || (b && tilt)) return;
  unlock();
  cv.setPointerCapture(e.pointerId);
  held = {
    x: e.clientX,
    y: e.clientY,
    turn: 0,
    look: manualLook ?? (side * PI) / 2,
    lift,
    high: !b && (e.clientY < innerHeight * 0.43 || !!side),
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
  if (b) {
    if (side && !tilt) {
      manualLook = cap(held.look + dx / 310, -2.28, 2.28);
      lift = cap(held.lift - dy / 118, -1.7, 1.7);
    } else {
      held.turn = cap(dx / 60, -1, 1);
      held.power = cap(-dy / 65, -1, 1);
    }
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
  if (b && e.code === 'KeyF') fireStart();
  if (e.code === 'Space') {
    e.preventDefault();
    b ? fireStart() : gust();
  }
  if (e.code === 'KeyQ') switchTo(-1);
  if (e.code === 'KeyE') switchTo(1);
  if (e.code === 'KeyW') switchTo(0);
  if (e.code === 'Escape') pause();
};
onkeyup = (e) => {
  keys[e.code] = false;
  if (b && ['KeyF', 'Space'].includes(e.code)) b.fire = false;
};
function event(msg) {
  if (msg === 'shoot') {
    note(172, 0.34, 0.18, 0, 38);
    note(875, 0.19, 0.078, 0, 246);
    return;
  }
  if (msg === 'roar') {
    note(131, 0.95, 0.21, 0, 36);
    note(82, 0.75, 0.12, 0, 43);
    return;
  }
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
  const fresh = tilt && motion && performance.now() - lastTilt < 1800;
  if (tilt && motion) chooseStation(motion.side);
  lean = smooth(lean, fresh ? motion.turn : 0, 11, dt);
  let steer = held && !held.high && !tilt ? held.turn : keys.ArrowLeft ? -1 : keys.ArrowRight ? 1 : lean;
  let throttle = keys.ArrowUp ? 1 : keys.ArrowDown ? -1 : fresh ? motion.power : held?.power || 0;
  boost = max(0, boost - dt);
  if (b) {
    if (b.victory) {
      b.victory += dt;
      if (b.victory >= 0.98) finish('win');
      return;
    }
    b.turn = steer;
    b.power = throttle;
    if (b.fire && side && ctx.aim?.side === side) shoot(S, b, ctx.aim, event);
    const result = duelStep(S, b, dt, event);
    if (result === 'win') {
      b.victory = 0.001;
      b.shots = [];

      b.sparks = [];
      b.fire = false;
      b.phase = 'recover';
      [220, 330, 440, 660, 880].forEach((n, i) => note(n, 1.2, 0.09, i * 0.105));
    } else if (result) finish(result);
    return;
  }
  S.clock += dt;
  let g = target();
  if (tilt && (abs(steer) > 0.2 || abs(throttle) > 0.24)) S.assist = false;
  if (S.assist && g && !run) {
    steer = -pilot(S, g);
    if (!side && dist(g) > 110 && boost <= 0 && abs(wrap(bearing(g) - S.a)) < 0.19) gust();
  } else if (!side && S.assist) S.assist = false;
  let auto = S.autoTrim;
  if (side && !tilt) {
    S.autoTrim = false;
    S.turn = S.rudder = 0;
  }
  helm(S, dt, { steer: side && !tilt ? 0 : -steer, throttle, event });
  S.autoTrim = auto;
  if (run) {
    let result = runStep(S, run, dt, event);
    if (result) return finish(result);
  } else {
    if (g && dist(g) < 29 && (!side || tilt || S.assist)) {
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
  if (!paused && ['fight', 'sail'].includes(mode)) {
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
  Object.assign(ctx, {
    side,
    look: tilt && motion ? motion.look : manualLook,
    lift: tilt && motion ? motion.lift : lift,
    dt,
    run,
    fight: b,
    goal: mode === 'sail' ? target() : null,
  });
  draw(S, time, mode, ctx);
  if (b && $('wash')) $('wash').style.opacity = b.flash * 1.65;
  if ($('aim')) {
    let ret = $('aim'),
      q = ctx.salvage;
    ret.className = 'catch';
    ret.hidden = !q;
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
