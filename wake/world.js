export const names = ['Mara', 'Tavi', 'Old Finn'];
export const talents = [
  'Draw in lights from farther away in a duel.',
  'Resonant songs deal 2 more power.',
  'Leap again half a second sooner.',
];
export const titles = ['The Cartographer', 'The Glassblower', 'The Last Diver'];
export const beasts = ['Yarrow', 'Red Wake', 'Lullaby', 'The Undertide'];
export const spoils = ['Sea-glass keel', 'Copper heart', 'Moon compass'];
export const powers = [
  'Charge your song 20% faster',
  '14% more speed under sail',
  'Start each duel fully charged',
];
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
  return expand({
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
  });
}
export function expand(s) {
  let seed = s.seed,
    next = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  for (let p of [...s.sites, s]) {
    p.x *= 3.46;
    p.z *= 3.46;
  }
  s.trials = [false, false, false];
  s.pearls = [];
  s.visited = [];
  s.upgrades = 0;
  for (let id = 0; id < 3; id++) {
    let a = s.sites[id * 3],
      b = s.sites[id * 3 + 1],
      c = s.sites[id * 3 + 2],
      d = s.sites[((id + 1) % 3) * 3];
    for (let [u, v] of [
      [a, b],
      [b, c],
      [c, d],
      [c, s.sites[9]],
    ]) {
      for (let k = 1; k <= 5; k++) {
        let t = k / 6;
        s.pearls.push({
          x: u.x + (v.x - u.x) * t + 25 * (next() - 0.5),
          z: u.z + (v.z - u.z) * t + 25 * (next() - 0.5),
        });
      }
    }
  }
  if (!s.clock) {
    s.z = s.sites[0].z + 147;
    for (let j = 0; j < 3; j++) s.pearls.push({ x: 3 * Math.sin(j * 2), z: s.z - 30 * (1 + j) });
  }
  s.songs.forEach((i) => (s.trials[i] = true));
  s.edition = 2;
  return s;
}
export const stories = [
  'A skiff lies in pieces beneath the lighthouse. Mara pushes a sealed logbook into your hands. “The courier never came back. Follow the signal fires. If the last one is burning, my brother made it.”',
  'The keeper drops his telescope. “It’s the glass tide. Three of ours are still on the rocks.” A brass launch bell starts ringing on its own.',
  'A black sail appears outside the harbor. Finn stops breathing for a moment. “That’s my old boat. I watched it sink. Beat it home and the sea has to give back what it took.”',
];
export const epilogues = [
  'The last lamp is warm. A boy in a coat three sizes too big is feeding it pages of a shipping ledger. “I was starting to run out of names.” He hands you a bronze tuning fork.',
  'The third keeper climbs out with something under her coat. A lamp, its flame burning underwater. “Take this. She said it would know your voice.”',
  'A man steps down from the empty mast, tips his hat to Finn and vanishes. On the deck lies a silver whistle. It is still full of air.',
];
