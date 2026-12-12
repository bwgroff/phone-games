export const names = ['Mara', 'Tavi', 'Old Finn'];
export const talents = [
  'Recover 2 hull after every chain of four or more.',
  'Add 3 power to every Sun chain.',
  'Carry half your unused guard into the next turn.',
];
export const titles = ['The Cartographer', 'The Glassblower', 'The Last Diver'];
export const beasts = ['Yarrow', 'Red Wake', 'Lullaby', 'The Undertide'];
export const spoils = ['Sea-glass keel', 'Copper heart', 'Moon compass'];
export const powers = ['+10 maximum hull', '+2 power to every chain', 'Begin battles with a full chorus'];
export const prelude = [
  '“Your sister came through here in a boat with no shadow. She paid me to leave the lighthouse burning. That was eleven winters ago.”',
  '“I used to make windows. Then the sea rose to the second floor. Now I make bottles for people with something left to say.”',
  '“The city is still down there. At noon, the bakers hang out their signs. Everybody waves. I never wave back.”',
];
export const meet = [
  'A jade face surfaces in the spray. A brass bell hangs from its horns. When it rings you hear your sister counting, just as she did before diving from the pier.',
  'Steam rises off a long red spine. Hundreds of glass bottles chime between its scales. You can just make out your name on one of them.',
  'All around you the sea goes flat. A violet eye opens beneath the boat. A voice you remember from childhood whispers, “Don’t wake them.”',
  'The current stops. From the flooded city below, thousands of voices sing one note. The oldest of the four rises to silence you.',
];
export const memories = [
  '“I didn’t drown,” says your sister through the bell. “I took a job. Somebody has to keep the city breathing.”',
  'The letter is written on a paper boat. “When you find me, ask the people what they want. The sea has been their sky for a long time.”',
  'In the mirrored eye you see your sister, grey-haired, standing on a roof under the sea. She waves at you. A little boy beside her waves too.',
];
export function generate(seed, rand) {
  const sites = [],
    ports = ['Hearth', 'Aster', 'Gull', 'Lark', 'Briar', 'Cinder', 'Moss', 'Pearl', 'Saffron', 'Dawn'];
  function place(kind, id, a, d, name) {
    sites.push({
      kind,
      id,
      x: Math.sin(a) * d,
      z: Math.cos(a) * d,
      name,
      seed: Math.floor(rand() * 1e7),
      done: false,
    });
  }
  for (let i = 0; i < 3; i++) {
    let a = (i * 2 * Math.PI) / 3 + (i ? rand() * 0.35 - 0.175 : 0);
    place(
      'port',
      i,
      a,
      i ? 120 + rand() * 27 : 128,
      ports.splice(Math.floor(rand() * ports.length), 1)[0] + ['wick', 'haven', 'port'][i],
    );
    place('beast', i, a + 0.67 + rand() * 0.38, 128 + rand() * 34, beasts[i]);
    place(
      'cache',
      i,
      a + 0.12 + rand() * 0.54,
      62 + rand() * 14,
      ['Salt Chapel', 'Drowned Mint', 'The Orrery'][i],
    );
  }
  place('crown', 3, 0, 0, beasts[3]);
  return {
    seed,
    sites,
    x: 0,
    z: 183,
    a: 0,
    clock: 0,
    speed: 0,
    hp: 36,
    max: 36,
    gold: 0,
    level: 1,
    crew: [],
    relics: [],
    songs: [],
    dest: 0,
    home: 0,
    boost: 0,
  };
}
export const lesson =
  'Drag through matching notes, including diagonals. Release to sing. Longer chains hit harder. Gold stars match anything.';
export const symbols = ['☀', '⬡', '✚', '✦'],
  colors = ['#eb573a', '#197ad4', '#139e76', '#ffbe3d'];
export function begin(s, o) {
  let id = o.id,
    hp = [48, 86, 112, 186][id];
  return {
    id,
    hp,
    max: hp,
    turn: 0,
    guard: 0,
    energy: s.relics.includes(2) ? 8 : 0,
    tiles: Array.from({ length: 20 }, roll),
    chain: [],
    streak: 0,
  };
}
function roll() {
  let x = Math.random();
  return x < 0.38 ? 0 : x < 0.69 ? 1 : x < 0.94 ? 2 : 3;
}
export function link(b, i) {
  let p = b.chain,
    last = p.at(-1);
  if (p.length > 1 && i === p.at(-2)) {
    p.pop();
    return true;
  }
  if (p.includes(i)) return false;
  if (
    p.length &&
    (Math.abs((i % 5) - (last % 5)) > 1 || Math.abs(Math.floor(i / 5) - Math.floor(last / 5)) > 1)
  )
    return false;
  let type = p.map((j) => b.tiles[j]).find((x) => x !== 3);
  if (type != null && b.tiles[i] !== 3 && b.tiles[i] !== type) return false;
  p.push(i);
  return true;
}
export function danger(b) {
  return (
    [
      [4, 6, 3, 9],
      [5, 5, 12],
      [9, 4, 8, 14],
      [8, 13, 5, 17],
    ][b.id][b.turn % [4, 3, 4, 4][b.id]] + (b.turn > 14 ? 3 : 0)
  );
}
export function predict(s, b) {
  let n = b.chain.length,
    type = b.chain.map((i) => b.tiles[i]).find((x) => x !== 3) ?? 0;
  let base = s.level + (s.relics.includes(1) ? 2 : 0);
  let damage = base + (type === 0 ? n * 3 + (s.crew.includes(1) ? 3 : 0) : n) + Math.max(n - 3, 0) * 2;
  if (b.id === 1 && type === 1 && danger(b) >= 10) damage += n * 3;
  if (b.id === 2 && type === 2) damage *= 2;
  if (b.id === 3 && b.turn % 2 && type === 0) damage = Math.ceil(damage / 2);
  return {
    type,
    n,
    damage,
    guard: type === 1 ? n * 4 : 0,
    heal: (type === 2 ? n * 3 : 0) + (s.crew.includes(0) && n >= 4 ? 2 : 0),
  };
}
export function resolve(s, b, chorus = false) {
  let { type, n, damage, guard, heal } = predict(s, b);
  if (chorus) {
    if (b.energy < 8) return;
    b.energy = 0;
    damage = 19 + s.songs.length * 4;
    guard = 30;
    heal = 3;
  } else {
    if (!n) return;
    b.energy = Math.min(8, b.energy + n);
    for (let x = 0; x < 5; x++) {
      let pile = [];
      for (let i = x; i < 20; i += 5) if (!b.chain.includes(i)) pile.push(b.tiles[i]);
      while (pile.length < 4) pile.unshift(roll());
      for (let y = 0; y < 4; y++) b.tiles[x + y * 5] = pile[y];
    }
  }
  b.chain = [];
  b.hp = Math.max(0, b.hp - damage);
  let incoming = b.hp ? danger(b) : 0,
    loss = Math.max(0, incoming - guard - b.guard);
  s.hp = Math.max(0, Math.min(s.max, s.hp + heal) - loss);
  b.guard = s.crew.includes(2) ? Math.floor(Math.max(0, guard + b.guard - incoming) / 2) : 0;
  b.turn++;
  return { damage, loss };
}
