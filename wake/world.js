export const names = ['Mara', 'Tavi', 'Old Finn'];
export const talents = [
  'Mara extends your firing range by 8 m.',
  'Tavi makes every bolt hit harder.',
  'Finn shortens your Dash cooldown by 0.8 seconds.',
];
export const titles = ['The Cartographer', 'The Glassblower', 'The Last Diver'];
export const beasts = ['Yarrow', 'Red Wake', 'Lullaby', 'The Undertide'];
export const spoils = ['Sea-glass keel', 'Copper heart', 'Moon compass'];
export const powers = [
  'Fire longer before overheating',
  'Sail 14% faster',
  'Extend your firing range by 6 m',
];
export const prelude = [
  '“Lina? I taught her to read a chart. She marked a way into the drowned city before she left. I can show you where to start.”',
  '“Red Wake melted half my workshop last night. I saved enough glass to focus the light from your ship.”',
  '“I used to dive for pearls above the city. I saw your sister down there last summer. She was teaching a little boy to swim.”',
];
export const meet = [
  'A gold band cuts into Yarrow’s neck. Every time the dragon tries to sing, the band tightens. Break the spell with light.',
  'Red Wake spits fire across the water. Watch where the flames land. They explode a second time.',
  'Lullaby slips beneath your keel. When the water turns red, get outside the circle before the dragon bursts through.',
  'The three songs open a passage to the city. The Undertide rises to block your boat. Defeat it to reach Lina.',
];
export const memories = [
  'The gold band snaps. In Yarrow’s song you hear Lina. “I survived the sinking. Hundreds of us did. The Undertide sealed us in.”',
  'Red Wake sings in Lina’s voice. “We built a life here. Some want to come home. Others are afraid of losing the only home they know.”',
  'Lullaby shows you a boy with your sister’s eyes. “My son,” Lina says. “He’s never seen the sky.”',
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
  '“My brother took our chart of Yarrow’s reef to light the harbor lamps. Follow the arches to the last lamp and bring him home.”',
  '“Three keepers are stranded in the storm. Bring them back. They know how to break Red Wake’s spell.”',
  '“That ghost ship stole my chart of Lullaby’s den. Beat it around the harbor and it has to give the chart back.”',
];
export const epilogues = [
  'Mara’s brother is at the last lamp, feeding it pages of his logbook. He hands you the chart. “Yarrow is trapped by a gold collar. Shoot it with light to free the dragon and claim its song.”',
  'The keepers climb ashore. One leaves a blue lens on your deck. “This will cut through Red Wake’s collar. Free the dragon to hear its song.”',
  'The ghost ship folds into a single sheet of paper. It’s Finn’s chart. A gold circle marks where Lullaby sleeps. Break the collar to win the dragon’s song.',
];
