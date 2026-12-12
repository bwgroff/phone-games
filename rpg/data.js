/* Skyshard content. Everything the game knows lives here as plain data, so a procedural
   generator can later produce the same shapes. */
const DB = {};

/* ---------- elements & reactions ---------- */
DB.EL = { fire: { name: 'Fire', col: '#ff7a3a', aura: 'burning' }, ice: { name: 'Ice', col: '#8fe0ff', aura: 'chilled' }, bolt: { name: 'Bolt', col: '#ffe14a', aura: 'charged' },
  water: { name: 'Water', col: '#4a8aff', aura: 'soaked' }, wind: { name: 'Wind', col: '#9dffcf' }, earth: { name: 'Earth', col: '#c89a5a' }, holy: { name: 'Holy', col: '#fff6c8' }, dark: { name: 'Dark', col: '#b06aff' } };
DB.AURA = { burning: { name: 'Burning', col: '#ff7a3a' }, chilled: { name: 'Chilled', col: '#8fe0ff' }, charged: { name: 'Charged', col: '#ffe14a' }, soaked: { name: 'Soaked', col: '#4a8aff' } };
/* incoming element x existing aura -> reaction */
DB.REACT = {
  'fire>chilled': { id: 'shatter', name: 'SHATTER', mult: 2.0 }, 'ice>burning': { id: 'shatter', name: 'SHATTER', mult: 2.0 },
  'bolt>soaked': { id: 'surge', name: 'SURGE', mult: 1.5, stun: true }, 'water>charged': { id: 'surge', name: 'SURGE', mult: 1.5, stun: true },
  'ice>soaked': { id: 'freeze', name: 'FREEZE', mult: 1.2, freeze: true }, 'fire>soaked': { id: 'steam', name: 'STEAM', mult: 1.2, blindAll: true }, 'water>burning': { id: 'steam', name: 'STEAM', mult: 1.2, blindAll: true },
  'earth>burning': { id: 'magma', name: 'MAGMA', mult: 1.7, rend: true }, 'earth>charged': { id: 'ground', name: 'GROUNDED', mult: 1.3, interrupt: true }, 'bolt>chilled': { id: 'brittle', name: 'BRITTLE', mult: 1.4, rend: true },
};
/* wind on any aura -> SPREAD (handled in code) */

/* ---------- characters ---------- */
DB.CHARS = {
  sera: { name: 'Sera', role: 'Shardsinger', spr: { hair: '#3fc8a8', hairStyle: 'pony', cloth: '#c8384a', pants: '#3a3048', cape: '#6a2a6a', boot: '#6a3a2a', accent: '#ffd86b', belt: 1, weapon: 'rod', gem: '#ff9a3a' },
    base: { hp: 110, mp: 34, str: 8, mag: 14, def: 6, mdef: 10, spd: 10 }, grow: { hp: 40, mp: 6.5, str: 1.6, mag: 2.7, def: 1.2, mdef: 2, spd: .45 },
    cmds: ['attack', 'magic', 'sing', 'item'], wtype: ['rod', 'harp'] },
  kael: { name: 'Kael', role: 'Runeknight', spr: { hair: '#f0d070', hairStyle: 'spiky', cloth: '#4a5a8a', pants: '#2a3048', cape: '#2a3a7a', boot: '#3a3048', armor: 1, accent: '#d8b04a', weapon: 'sword' },
    base: { hp: 150, mp: 12, str: 13, mag: 7, def: 10, mdef: 6, spd: 8 }, grow: { hp: 52, mp: 3, str: 2.7, mag: 1.2, def: 2, mdef: 1.3, spd: .4 },
    cmds: ['attack', 'tech', 'magic', 'item'], wtype: ['sword'] },
  brann: { name: 'Brann', role: 'Monk', spr: { hairStyle: 'bald', cloth: '#e08a2a', pants: '#7a3a1a', beard: '#3a2214', skin: '#c88a5a', sash: 1, accent: '#c23b3b', boot: '#4a2a1a', weapon: 'fist' },
    base: { hp: 165, mp: 8, str: 15, mag: 4, def: 8, mdef: 5, spd: 11 }, grow: { hp: 56, mp: 2, str: 3, mag: .8, def: 1.6, mdef: 1.1, spd: .55 },
    cmds: ['attack', 'form', 'magic', 'item'], wtype: ['fist'] },
  mira: { name: 'Mira', role: 'Tinker', spr: { hair: '#e0508a', hairStyle: 'short', cloth: '#3a8a6a', pants: '#4a3a2a', band: 1, accent: '#8a6a3a', belt: 1, boot: '#5a3a2a', weapon: 'dagger' },
    base: { hp: 100, mp: 20, str: 10, mag: 9, def: 6, mdef: 8, spd: 14 }, grow: { hp: 38, mp: 4, str: 2.1, mag: 1.7, def: 1.3, mdef: 1.6, spd: .7 },
    cmds: ['attack', 'gadget', 'steal', 'magic', 'item'], wtype: ['dagger'] },
};
DB.xpNext = lv => Math.round(30 * Math.pow(lv, 1.5));

/* ---------- Paths: permanent talent forks at Lv 4/8/12/16 ---------- */
DB.PATHS = {
  sera: [
    [{ id: 'wellspring', name: 'Wellspring', desc: 'Healing +40%, healing spells cost 25% less MP.' }, { id: 'emberheart', name: 'Ember Heart', desc: 'Marks you apply last 2 turns longer; your reactions hit 30% harder.' }],
    [{ id: 'virtuoso', name: 'Virtuoso', desc: 'Wider rhythm windows. A perfect song echoes a second time.' }, { id: 'harmonist', name: 'Harmonist', desc: 'A correct Resonate also strikes the exposed weakness for free.' }],
    [{ id: 'conduit', name: 'Conduit', desc: 'Your spells ignore elemental resistance.' }, { id: 'sanctuary', name: 'Sanctuary', desc: 'Your heals also grant Regen.' }],
    [{ id: 'finale', name: 'Finale', desc: 'Learn the song Requiem of Dawn: revive and heal the whole party.' }, { id: 'supernova', name: 'Supernova', desc: 'Learn Starfall. Your first Starfall each battle is free.' }]],
  kael: [
    [{ id: 'bulwark', name: 'Bulwark', desc: 'Learn Aegis now. +15% defense. Counter while guarding allies.' }, { id: 'reaver', name: 'Reaver', desc: 'Physical damage +15%. Rend also causes Bleed.' }],
    [{ id: 'runeward', name: 'Runeward', desc: 'Absorb the first enemy spell each battle (nullify it, gain MP).' }, { id: 'executioner', name: 'Executioner', desc: 'Sunder deals x4 to stunned, frozen or charging foes.' }],
    [{ id: 'oathkeeper', name: 'Oathkeeper', desc: 'Once per battle, take a lethal blow meant for an ally.' }, { id: 'bloodedge', name: 'Blood Edge', desc: 'Physical attacks drain 15% of damage dealt.' }],
    [{ id: 'unbroken', name: 'Unbroken', desc: 'Once per battle, survive a lethal hit with 1 HP.' }, { id: 'skyrend', name: 'Skyrend', desc: 'Skybreaker strikes every enemy.' }]],
  brann: [
    [{ id: 'flowing', name: 'Flowing', desc: 'Gain Chi when struck. Whirlwind Kick costs 1 Chi.' }, { id: 'ironfist', name: 'Iron Fist', desc: 'Attacks +20%. Stunning Palm knockback doubled.' }],
    [{ id: 'glacialpalm', name: 'Glacial Palm', desc: 'Stunning Palm marks the target Chilled.' }, { id: 'stormpalm', name: 'Storm Palm', desc: 'Stunning Palm marks the target Charged.' }],
    [{ id: 'mountain', name: 'Mountain', desc: 'Inner Mantra also grants Ward to the party.' }, { id: 'tempest', name: 'Tempest', desc: 'Hundred Fists costs 4 Chi and hits 8 times.' }],
    [{ id: 'perfectform', name: 'Perfect Form', desc: 'Start every battle with 3 Chi.' }, { id: 'laststand', name: 'Last Stand', desc: 'Below 30% HP, deal double damage.' }]],
  mira: [
    [{ id: 'alchemist', name: 'Alchemist', desc: 'Gadgets get +1 use. Items heal 50% more.' }, { id: 'cutpurse', name: 'Cutpurse', desc: 'Steals never fail on blind or sleeping foes. Attacks also steal.' }],
    [{ id: 'tinker', name: 'Tinker', desc: 'New gadget: Frost Canister (all foes Chilled).' }, { id: 'saboteur', name: 'Saboteur', desc: 'Bio Mist also Slows. Flash Bomb also Rends.' }],
    [{ id: 'overclock', name: 'Overclock', desc: 'Gadgets are fast: your next turn comes 40% sooner.' }, { id: 'fortune', name: 'Fortune', desc: 'Double gold. Rare drops twice as likely.' }],
    [{ id: 'chainreact', name: 'Chain Reaction', desc: 'Reactions you trigger spread to every enemy.' }, { id: 'grandheist', name: 'Grand Heist', desc: 'Every successful steal Hastes the party.' }]],
};
DB.PATH_LV = [4, 8, 12, 16];
DB.RESPEC_COST = 2000;

/* ---------- spells ---------- */
const SP = (name, el, mp, tgt, kind, pow, extra) => Object.assign({ name, el, mp, tgt, kind, pow }, extra || {});
DB.SPELLS = {
  flame: SP('Flame', 'fire', 5, 'enemy', 'dmg', 22), blaze: SP('Blaze', 'fire', 14, 'enemies', 'dmg', 30),
  frost: SP('Frost', 'ice', 5, 'enemy', 'dmg', 22), glacier: SP('Glacier', 'ice', 14, 'enemies', 'dmg', 30),
  spark: SP('Spark', 'bolt', 6, 'enemy', 'dmg', 24), storm: SP('Storm', 'bolt', 16, 'enemies', 'dmg', 32),
  tide: SP('Tide', 'water', 5, 'enemy', 'dmg', 20), deluge: SP('Deluge', 'water', 15, 'enemies', 'dmg', 28),
  gust: SP('Gust', 'wind', 7, 'enemies', 'dmg', 12, { desc: 'Spreads marks to every foe.' }), tempest: SP('Tempest', 'wind', 22, 'enemies', 'dmg', 44),
  stone: SP('Stone', 'earth', 6, 'enemy', 'dmg', 26), quake: SP('Quake', 'earth', 18, 'enemies', 'dmg', 36),
  radiance: SP('Radiance', 'holy', 24, 'enemy', 'dmg', 70), starfall: SP('Starfall', null, 40, 'enemies', 'dmg', 72),
  drain: SP('Drain', 'dark', 12, 'enemy', 'drain', 28), venom: SP('Venom', 'dark', 5, 'enemy', 'status', 0, { st: 'poison', hit: .9 }),
  sleep: SP('Sleep', 'dark', 7, 'enemy', 'status', 0, { st: 'sleep', hit: .75 }), slow: SP('Slow', null, 7, 'enemy', 'status', 0, { st: 'slow', hit: .85 }),
  mend: SP('Mend', null, 4, 'ally', 'heal', 26), renew: SP('Renew', null, 14, 'allies', 'heal', 20), revive: SP('Revive', null, 12, 'ally', 'revive', .3),
  cleanse: SP('Cleanse', null, 5, 'ally', 'cleanse', 0), ward: SP('Ward', null, 8, 'allies', 'buff', 0, { st: 'ward' }),
  haste: SP('Haste', null, 8, 'ally', 'buff', 0, { st: 'haste' }), regen: SP('Regen', null, 6, 'ally', 'buff', 0, { st: 'regen' }),
};
DB.WHITE = new Set(['mend', 'renew', 'revive', 'cleanse', 'regen']);

/* ---------- Starshards (teach spells, level-up bonus, summon) ---------- */
DB.SHARDS = {
  emberwing: { name: 'Emberwing', desc: 'A phoenix spirit, warm as a hearth.', spells: { flame: 25, blaze: 7, revive: 6, regen: 10 }, bonus: { mag: 2 }, col: '#ff7a3a',
    summon: { name: 'Phoenix Dive', mp: 22, el: 'fire', pow: 40, revive: .25 } },
  rimefang: { name: 'Rimefang', desc: 'A wolf of the high glaciers.', spells: { frost: 25, glacier: 7, slow: 12 }, bonus: { spd: 1 }, col: '#8fe0ff',
    summon: { name: "Winter's Howl", mp: 22, el: 'ice', pow: 40 } },
  gaius: { name: 'Gaius', desc: 'An old titan of stone and patience.', spells: { stone: 20, quake: 6, ward: 10 }, bonus: { hp: 40, def: 1 }, col: '#c89a5a',
    summon: { name: "Titan's Bulwark", mp: 26, el: 'earth', pow: 34, wardAll: true } },
  mareth: { name: 'Mareth', desc: 'The tide-mother of the sunken lakes.', spells: { tide: 20, deluge: 6, mend: 18, renew: 6, cleanse: 12 }, bonus: { mp: 6 }, col: '#4a8aff',
    summon: { name: 'Mother Tide', mp: 30, heal: 40, soakAll: true } },
  nyx: { name: 'Nyx', desc: 'A moth of the long night. It hums lullabies.', spells: { sleep: 15, venom: 18, drain: 8, slow: 10 }, bonus: { mag: 1, mdef: 1 }, col: '#b06aff',
    summon: { name: 'Night Veil', mp: 24, sleepAll: true } },
  thundris: { name: 'Thundris', desc: 'A storm serpent, furious from captivity.', spells: { spark: 20, storm: 6, haste: 8, gust: 10 }, bonus: { str: 2 }, col: '#ffe14a',
    summon: { name: 'Coil of Heaven', mp: 30, el: 'bolt', pow: 50 } },
};
DB.SUMMON_ORDER = ['emberwing', 'rimefang', 'gaius', 'mareth', 'nyx', 'thundris'];

/* ---------- signature commands ---------- */
DB.TECHS = { // Kael
  rend: { name: 'Rend', lv: 1, mult: 1.0, rend: true, desc: 'Strike and halve defense for 3 turns.' },
  riposte: { name: 'Riposte', lv: 3, stance: true, desc: 'Stance: counter every physical attack until your next turn.' },
  sunder: { name: 'Sunder', lv: 6, mult: 1.5, sunder: true, desc: 'x1.5; x3 against stunned, frozen or charging foes. Breaks Freeze.' },
  aegis: { name: 'Aegis', lv: 10, cover: true, desc: 'Guard all allies: take their physical hits at half damage until your next turn.' },
  skybreaker: { name: 'Skybreaker', lv: 15, mult: 2.6, mp: 14, el: 'holy', desc: 'Holy blade. x2.6.' },
};
DB.FORMS = { // Brann (motion gestures)
  palm: { name: 'Stunning Palm', chi: 1, lv: 1, mult: 1.3, knock: .5, gesture: 'thrust', desc: 'Jab the phone forward. Knocks the foe back on the timeline; interrupts charges.' },
  whirl: { name: 'Whirlwind Kick', chi: 2, lv: 1, mult: .85, all: true, gesture: 'twist', desc: 'Twist the phone. Hits every foe.' },
  mantra: { name: 'Inner Mantra', chi: 2, lv: 5, heal: .18, gesture: 'still', desc: 'Hold the phone perfectly still. Heals the party, cleanses Brann.' },
  fang: { name: 'Dragon Fang', chi: 3, lv: 9, mult: 2.6, pierce: true, gesture: 'thrust', desc: 'A devastating jab that ignores Ward and defense.' },
  fists: { name: 'Hundred Fists', chi: 5, lv: 13, hits: 6, mult: .7, gesture: 'shake', desc: 'Shake like mad. Each hit pushes the foe back.' },
};
DB.SONGS = { // Sera (rhythm) — plus Resonate (interval ear test)
  mending: { name: 'Mending Ballad', mp: 6, lv: 1, st: 'regen', beats: [0, 2, 4, 5, 6], desc: 'Party Regen. Better timing, longer Regen.' },
  resonate: { name: 'Resonate', mp: 3, lv: 2, ear: true, desc: 'Name the interval to expose a foe\'s weakness (x2.5) for 3 turns.' },
  valor: { name: 'Valor Anthem', mp: 10, lv: 5, st: 'valor', beats: [0, 1, 2, 4, 6, 7], desc: 'Party damage +30% while it lasts.' },
  dirge: { name: 'Dirge of Ages', mp: 10, lv: 8, st: 'slow', foes: true, beats: [0, 3, 4, 6], desc: 'Slows every foe.' },
  lullaby: { name: 'Lullaby', mp: 12, lv: 11, st: 'sleep', foes: true, beats: [0, 2, 3, 4, 6], desc: 'Puts foes to sleep. Accuracy is your timing.' },
  requiem: { name: 'Requiem of Dawn', mp: 30, lv: 99, path: 'finale', beats: [0, 1, 2, 3, 4, 5, 6, 7], desc: 'Revive and heal the whole party.' },
};
DB.GADGETS = { // Mira
  scan: { name: 'Scan Lens', lv: 1, uses: 99, desc: 'Reveal a foe\'s weaknesses and HP.' },
  rain: { name: 'Rain Flask', lv: 1, uses: 2, aura: 'soaked', all: true, desc: 'All foes Soaked.' },
  coil: { name: 'Spark Coil', lv: 1, uses: 2, el: 'bolt', pow: 18, desc: 'A bolt to one foe (triggers reactions).' },
  flash: { name: 'Flash Bomb', lv: 1, uses: 2, st: 'blind', all: true, desc: 'Blind every foe.' },
  drill: { name: 'Gyro Drill', lv: 10, uses: 2, tilt: true, mult: 2.4, pierce: true, desc: 'Tilt to keep the drill on target. Ignores defense.' },
  bio: { name: 'Bio Mist', lv: 11, uses: 2, st: 'poison', all: true, desc: 'Poison every foe.' },
  chrono: { name: 'Chrono Spring', lv: 13, uses: 1, st: 'haste', party: true, desc: 'Haste the whole party.' },
  frostcan: { name: 'Frost Canister', lv: 99, path: 'tinker', uses: 2, aura: 'chilled', all: true, desc: 'All foes Chilled.' },
};

/* ---------- items & equipment ---------- */
DB.ITEMS = {
  potion: { name: 'Potion', kind: 'use', price: 40, heal: 150, desc: 'Restore 150 HP.' },
  hipotion: { name: 'Hi-Potion', kind: 'use', price: 220, heal: 600, desc: 'Restore 600 HP.' },
  ether: { name: 'Ether', kind: 'use', price: 160, mp: 40, desc: 'Restore 40 MP.' },
  feather: { name: 'Phoenix Feather', kind: 'use', price: 140, revive: .35, desc: 'Revive a fallen ally.' },
  remedy: { name: 'Remedy', kind: 'use', price: 80, cleanse: true, desc: 'Cure all ailments.' },
  elixir: { name: 'Elixir', kind: 'use', price: 0, heal: 9999, mp: 999, desc: 'Fully restore one ally.' },
  tent: { name: 'Tent', kind: 'use', price: 160, tent: true, field: true, desc: 'Fully restore the party. World map and save points only.' },
  smoke: { name: 'Smoke Bomb', kind: 'use', price: 50, flee: true, desc: 'Escape from a normal battle.' },
  firegem: { name: 'Fire Gem', kind: 'use', price: 90, el: 'fire', pow: 30, desc: 'Fire damage to one foe. Anyone can use it.' },
  icegem: { name: 'Ice Gem', kind: 'use', price: 90, el: 'ice', pow: 30, desc: 'Ice damage to one foe.' },
  boltgem: { name: 'Bolt Gem', kind: 'use', price: 90, el: 'bolt', pow: 30, desc: 'Bolt damage to one foe.' },
  watergem: { name: 'Water Gem', kind: 'use', price: 90, el: 'water', pow: 30, desc: 'Water damage to one foe.' },
  /* weapons */
  ironsword: { name: 'Iron Sword', kind: 'weapon', type: 'sword', atk: 12, price: 0 },
  frostbrand: { name: 'Frostbrand', kind: 'weapon', type: 'sword', atk: 26, imbue: 'ice', price: 1400, desc: 'Every hit is Ice and chills.' },
  runeblade: { name: 'Runeblade', kind: 'weapon', type: 'sword', atk: 22, mag: 6, mpHit: 4, price: 1300, desc: '+6 Mag. Hits restore 4 MP.' },
  cleaver: { name: 'Ogre Cleaver', kind: 'weapon', type: 'sword', atk: 48, heavy: true, price: 2600, desc: 'Huge damage, but attacks act 30% slower.' },
  sunsteel: { name: 'Sunsteel', kind: 'weapon', type: 'sword', atk: 44, price: 3400 },
  skyrender: { name: 'Skyrender', kind: 'weapon', type: 'sword', atk: 62, imbue: 'holy', price: 0, desc: 'Holy edge.' },
  oakrod: { name: 'Oak Rod', kind: 'weapon', type: 'rod', atk: 5, mag: 2, price: 0 },
  emberrod: { name: 'Ember Rod', kind: 'weapon', type: 'rod', atk: 10, mag: 5, imbue: 'fire', price: 900, desc: 'Hits are Fire and burn.' },
  lyre: { name: 'Lyre of Dawn', kind: 'weapon', type: 'harp', atk: 8, mag: 6, songs: 1.3, price: 1200, desc: 'Songs +30%. Wider rhythm windows.' },
  starrod: { name: 'Star Rod', kind: 'weapon', type: 'rod', atk: 14, mag: 10, price: 2200 },
  aurora: { name: 'Aurora Staff', kind: 'weapon', type: 'rod', atk: 20, mag: 16, price: 0, desc: 'Radiant.' },
  wraps: { name: 'Hand Wraps', kind: 'weapon', type: 'fist', atk: 14, price: 0 },
  tiger: { name: 'Tiger Claws', kind: 'weapon', type: 'fist', atk: 26, twin: true, price: 1500, desc: 'Attacks strike twice at 65%.' },
  stormknuckle: { name: 'Stormknuckle', kind: 'weapon', type: 'fist', atk: 30, imbue: 'bolt', price: 1700, desc: 'Every hit is Bolt and charges.' },
  dragonfist: { name: 'Dragon Fist', kind: 'weapon', type: 'fist', atk: 50, price: 3600 },
  bodkin: { name: 'Bodkin', kind: 'weapon', type: 'dagger', atk: 12, spd: 1, price: 0 },
  galedagger: { name: 'Gale Dagger', kind: 'weapon', type: 'dagger', atk: 24, spd: 2, imbue: 'wind', price: 1300, desc: 'Wind hits spread marks.' },
  kris: { name: "Thief's Kris", kind: 'weapon', type: 'dagger', atk: 26, mug: true, price: 1500, desc: 'Every attack also tries to steal.' },
  venomfang: { name: 'Venom Fang', kind: 'weapon', type: 'dagger', atk: 28, poison: .5, price: 1500, desc: 'Hits may poison.' },
  mythrilkris: { name: 'Mythril Kris', kind: 'weapon', type: 'dagger', atk: 42, spd: 3, price: 3200 },
  /* armor */
  vest: { name: 'Padded Vest', kind: 'armor', def: 6, mdef: 4, price: 0 },
  chain: { name: 'Chain Mail', kind: 'armor', def: 14, mdef: 6, price: 600 },
  silkrobe: { name: 'Silk Robe', kind: 'armor', def: 6, mdef: 16, mag: 3, price: 700 },
  sagerobe: { name: "Sage's Robe", kind: 'armor', def: 6, mdef: 22, magPct: .5, hpPct: -.3, price: 2200, desc: 'Magic +50%, but max HP -30%.' },
  stormcloak: { name: 'Stormcloak', kind: 'armor', def: 16, mdef: 16, absorb: 'bolt', weak: 'ice', price: 1800, desc: 'Absorbs Bolt. Weak to Ice.' },
  mythril: { name: 'Mythril Mail', kind: 'armor', def: 26, mdef: 14, price: 2400 },
  starplate: { name: 'Star Plate', kind: 'armor', def: 36, mdef: 26, price: 0 },
  /* relics */
  anklet: { name: 'Swift Anklet', kind: 'relic', startHaste: true, price: 1500, desc: 'Start every battle Hasted.' },
  echo: { name: 'Echo Band', kind: 'relic', echo: .3, price: 2000, desc: '30% chance spells cast twice.' },
  lens: { name: "Sage's Lens", kind: 'relic', reactPct: .5, price: 1500, desc: 'Reactions you trigger deal +50%.' },
  twinhilt: { name: 'Twin Hilt', kind: 'relic', twin: true, price: 1800, desc: 'Attacks strike twice at 65%.' },
  fang: { name: 'Vampire Fang', kind: 'relic', drain: .15, price: 1400, desc: 'Physical hits drain 15%.' },
  mirror: { name: 'Mirror Ward', kind: 'relic', startWard: true, price: 1200, desc: 'Start every battle with Ward.' },
  coin: { name: 'Lucky Coin', kind: 'relic', goldPct: .5, stealPct: .3, price: 900, desc: '+50% gold. Steals more likely.' },
  metronome: { name: 'Metronome', kind: 'relic', rhythm: 1.6, price: 700, desc: 'Timing windows for songs and timed hits are much wider.' },
  ironheart: { name: 'Iron Heart', kind: 'relic', hpPct: .2, price: 1000, desc: 'Max HP +20%.' },
  chibead: { name: 'Chi Bead', kind: 'relic', chiStart: 2, price: 900, desc: 'Brann starts battles with 2 Chi. Others: +10% attack.' },
};
DB.SHOPS = {
  frostItems: ['potion', 'ether', 'feather', 'remedy', 'tent', 'icegem', 'firegem'],
  thornItems: ['potion', 'hipotion', 'ether', 'feather', 'remedy', 'tent', 'smoke', 'firegem', 'icegem', 'boltgem', 'watergem'],
  thornGear: ['chain', 'silkrobe', 'emberrod', 'lyre', 'runeblade', 'frostbrand', 'tiger', 'stormknuckle', 'galedagger', 'kris', 'metronome', 'coin', 'mirror', 'chibead'],
  monk: ['potion', 'hipotion', 'ether', 'feather', 'remedy', 'tent', 'ironheart', 'fang', 'anklet'],
  camp: ['potion', 'hipotion', 'ether', 'feather', 'remedy', 'tent', 'mythril', 'stormcloak', 'sagerobe', 'cleaver', 'sunsteel', 'starrod', 'dragonfist', 'mythrilkris', 'venomfang', 'echo', 'lens', 'twinhilt'],
};

/* ---------- enemies ---------- */
const EN = (name, tpl, pal, s, extra) => Object.assign({ name, tpl, pal, weak: [], resist: [], absorb: [], immune: [], skills: [['attack', 1]] }, s, extra || {});
const pal = (a, b, c, e, d) => ({ a, b, c, e: e || '#ff3a3a', d });
DB.ENEMIES = {
  rat: EN('Cave Rat', 'rat', pal('#8a6a5a', '#5a4038', '#e8a8a0'), { hp: 32, str: 6, mag: 2, def: 2, mdef: 2, spd: 9, xp: 7, ap: 1, gold: 8 }, { skills: [['attack', 3], ['bite', 1]] }),
  bat: EN('Frost Bat', 'bat', pal('#6a7ab8', '#3a4888', '#fff', '#ffe14a'), { hp: 36, str: 7, mag: 6, def: 2, mdef: 5, spd: 13, xp: 9, ap: 1, gold: 10 }, { weak: ['fire'], absorb: ['ice'], skills: [['attack', 3], ['spell:frost', 1]] }),
  trooper: EN('Imperial Trooper', 'soldier', pal('#6a6f7a', '#3a3f4a', '#8a2a2a', null, '#8a2a2a'), { hp: 60, str: 9, mag: 4, def: 5, mdef: 3, spd: 9, xp: 13, ap: 1, gold: 20 }, { weak: ['bolt'], steal: 'potion', drop: ['potion', .3] }),
  scout: EN('Magitek Scout', 'machine', pal('#8a8f9a', '#4a4f5c', '#ffd86b', '#ff5a3a'), { hp: 120, str: 11, mag: 9, def: 9, mdef: 4, spd: 8, xp: 30, ap: 2, gold: 45 }, { weak: ['bolt'], resist: ['fire'], steal: 'ether', skills: [['attack', 2], ['beam', 1]] }),
  ironmaw: EN('Ironmaw', 'machine', pal('#b8743a', '#5a3a1c', '#e8e8f0', '#3ad8ff'), { hp: 720, str: 14, mag: 11, def: 10, mdef: 7, spd: 9, xp: 160, ap: 6, gold: 250, boss: true, scale: 1.6 }, { weak: ['bolt', 'water'], steal: 'hipotion', skills: [['attack', 3], ['drill', 2], ['steam', 2]] }),
  lynx: EN('Snow Lynx', 'beast', pal('#e8e8f4', '#a8b0c8', '#8a96b8', '#3ad8ff'), { hp: 78, str: 12, mag: 4, def: 5, mdef: 5, spd: 14, xp: 20, ap: 1, gold: 22 }, { weak: ['fire'], resist: ['ice'], skills: [['attack', 3], ['bite', 1]] }),
  islime: EN('Rime Slime', 'slime', pal('#9fd0ff', '#5a8ac8', '#fff', '#1a2a5a'), { hp: 70, str: 9, mag: 10, def: 12, mdef: 3, spd: 7, xp: 18, ap: 1, gold: 18 }, { weak: ['fire'], absorb: ['ice'], skills: [['attack', 2], ['spell:frost', 1]] }),
  wolf: EN('Plains Wolf', 'beast', pal('#8a7a5a', '#5a4a32', '#c8a86a', '#ffd86b'), { hp: 110, str: 20, mag: 5, def: 6, mdef: 5, spd: 13, xp: 34, ap: 2, gold: 30 }, { skills: [['attack', 3], ['bite', 1]] }),
  thorn: EN('Thornling', 'plant', pal('#c23b6a', '#2a7a2a', '#ffe14a', '#fff'), { hp: 120, str: 17, mag: 13, def: 6, mdef: 6, spd: 8, xp: 36, ap: 2, gold: 32 }, { weak: ['fire'], resist: ['water', 'earth'], steal: 'remedy', skills: [['attack', 2], ['poisonbite', 2]] }),
  lancer: EN('Imperial Lancer', 'soldier', pal('#4a5a8a', '#2a3048', '#c8a84a', null, '#2a3a6a'), { hp: 180, str: 22, mag: 8, def: 10, mdef: 6, spd: 10, xp: 52, ap: 2, gold: 60 }, { weak: ['bolt'], steal: 'hipotion', skills: [['attack', 3], ['lunge', 1]] }),
  rourke: EN('Captain Rourke', 'general', pal('#8a2a2a', '#3a1a1a', '#c8c8d0', '#ffd86b', '#5a1a1a'), { hp: 2000, str: 30, mag: 26, def: 12, mdef: 10, spd: 11, xp: 600, ap: 10, gold: 600, boss: true, scale: 1.4 }, { weak: ['bolt'], steal: 'anklet', skills: [['attack', 3], ['flamelance', 2], ['rally', 1]] }),
  knight: EN('Drowned Knight', 'knight', pal('#4a7a7a', '#2a4a4a', '#8a6a3a', '#7affd8'), { hp: 330, str: 35, mag: 11, def: 18, mdef: 8, spd: 9, xp: 120, ap: 3, gold: 90 }, { undead: true, weak: ['holy', 'fire'], resist: ['ice'], absorb: ['water'], steal: 'hipotion', skills: [['attack', 3], ['cleave', 1]] }),
  crab: EN('Reef Crab', 'crab', pal('#d85a3a', '#8a2a1a', '#ffd8c8', '#ffe14a'), { hp: 260, str: 32, mag: 8, def: 34, mdef: 8, spd: 8, xp: 110, ap: 3, gold: 80 }, { weak: ['bolt'], resist: ['fire', 'ice'], absorb: ['water'], steal: 'ether', skills: [['attack', 3], ['harden', 1]] }),
  wisp: EN('Will-o-Wisp', 'wisp', pal('#7affd8', '#2a8a8a', '#fff', '#0a2a2a'), { hp: 190, str: 14, mag: 32, def: 6, mdef: 28, spd: 13, xp: 115, ap: 3, gold: 70 }, { weak: ['water'], absorb: ['fire'], resist: ['ice', 'bolt'], steal: 'ether', skills: [['spell:flame', 2], ['spell:frost', 2], ['spell:spark', 1]] }),
  eel: EN('Mire Eel', 'eel', pal('#3a7a5a', '#1a4a3a', '#ffd86b', '#ff3a3a'), { hp: 280, str: 34, mag: 19, def: 12, mdef: 10, spd: 16, xp: 125, ap: 3, gold: 85 }, { weak: ['bolt'], absorb: ['water'], skills: [['attack', 3], ['spell:tide', 1]] }),
  mimic: EN('Mimic', 'mimic', pal('#a8743f', '#6a4422', '#ffd86b', '#ff3a3a'), { hp: 700, str: 42, mag: 23, def: 20, mdef: 20, spd: 12, xp: 400, ap: 6, gold: 500, scale: 1.2 }, { steal: 'echo', drop: ['elixir', 1], skills: [['attack', 2], ['bite', 2]] }),
  pyre: EN('Pyre Head', 'hydrahead', pal('#d84a2a', '#8a2a1a', '#ffd86b', '#fff'), { hp: 900, str: 36, mag: 36, def: 16, mdef: 16, spd: 10, xp: 500, ap: 6, gold: 300, boss: true, scale: 1.3 }, { weak: ['ice'], absorb: ['fire'], skills: [['attack', 1], ['spell:blaze', 1], ['spell:flame', 1]] }),
  rime: EN('Rime Head', 'hydrahead', pal('#5aa8e8', '#2a5a8a', '#fff', '#fff'), { hp: 900, str: 36, mag: 36, def: 16, mdef: 16, spd: 10, xp: 500, ap: 6, gold: 300, boss: true, scale: 1.3 }, { weak: ['fire'], absorb: ['ice'], skills: [['attack', 1], ['spell:glacier', 1], ['spell:frost', 1]] }),
  hcore: EN('Hydra Core', 'core', pal('#3a6a8a', '#1a2a3a', '#ffd86b', '#3ad8ff'), { hp: 2000, str: 28, mag: 42, def: 20, mdef: 20, spd: 8, xp: 1200, ap: 10, gold: 1000, boss: true, scale: 1.7, shielded: ['pyre', 'rime'] }, { weak: ['bolt'], absorb: ['water'], steal: 'lens', skills: [['tidal', 2], ['siphon', 1]] }),
  mk2: EN('Magitek Armor II', 'machine', pal('#4a505c', '#2a2e38', '#ff5a3a', '#ff5a3a'), { hp: 620, str: 52, mag: 35, def: 24, mdef: 12, spd: 10, xp: 300, ap: 4, gold: 160 }, { weak: ['bolt', 'water'], resist: ['fire'], steal: 'hipotion', skills: [['attack', 3], ['missile', 2]] }),
  guard: EN('Elite Guard', 'soldier', pal('#2a2e38', '#1a1d24', '#ffd86b', null, '#8a1a2a'), { hp: 520, str: 55, mag: 14, def: 22, mdef: 16, spd: 12, xp: 280, ap: 4, gold: 150 }, { counter: true, steal: 'mythril', skills: [['attack', 3], ['lunge', 1]] }),
  wraith: EN('Shard Wraith', 'wisp', pal('#b06aff', '#4a2a8a', '#fff', '#fff'), { hp: 470, str: 17, mag: 55, def: 10, mdef: 32, spd: 14, xp: 300, ap: 5, gold: 140 }, { physRes: .5, weak: ['holy'], resist: ['dark'], steal: 'ether', skills: [['spell:storm', 1], ['spell:blaze', 1], ['spell:drain', 1]] }),
  drake: EN('Sky Drake', 'drake', pal('#4a9a8a', '#2a5a4a', '#ffd86b', '#ff3a3a'), { hp: 760, str: 58, mag: 38, def: 18, mdef: 16, spd: 17, xp: 360, ap: 5, gold: 180 }, { weak: ['ice'], immune: ['earth'], steal: 'feather', skills: [['attack', 2], ['breath', 1]] }),
  siphon: EN('Shard Siphon', 'core', pal('#ffe14a', '#4a4f5c', '#ff5a3a', '#ff5a3a'), { hp: 3600, str: 42, mag: 56, def: 22, mdef: 22, spd: 9, xp: 1600, ap: 12, gold: 1500, boss: true, scale: 1.8 }, { weak: ['water'], absorb: ['bolt'], skills: [['siphon', 2], ['overload', 1], ['spell:storm', 2]] }),
  vorn: EN('General Vorn', 'general', pal('#2a2e38', '#1a1d24', '#ffd86b', '#ff3a3a', '#8a1a2a'), { hp: 6400, str: 70, mag: 40, def: 26, mdef: 22, spd: 13, xp: 0, ap: 0, gold: 0, boss: true, scale: 1.6 }, { counter: true, steal: 'skyrender', skills: [['attack', 3], ['execution', 2], ['cleave', 2], ['warcry', 1]] }),
  vorn2: EN('Vorn, Shardbound', 'dragon', pal('#2a1a3a', '#1a0a2a', '#ffd86b', '#ff3a3a'), { hp: 7400, str: 70, mag: 66, def: 26, mdef: 26, spd: 14, xp: 0, ap: 0, gold: 0, boss: true, scale: 2.2, aegis: true }, { skills: [['attack', 2], ['skybreath', 2], ['cataclysm', 2], ['gaze', 1]] }),
};
/* enemy skills */
DB.ESKILL = {
  attack: { name: 'Attack', phys: 1 }, bite: { name: 'Bite', phys: 1.3 }, lunge: { name: 'Lunge', phys: 1.6 },
  poisonbite: { name: 'Venom Bite', phys: .9, st: 'poison', stc: .5 }, cleave: { name: 'Cleave', phys: .85, all: true },
  beam: { name: 'Magitek Beam', mag: 16, el: 'fire' }, steam: { name: 'Steam Vent', mag: 14, el: 'fire', all: true },
  drill: { name: 'Drill Charge', charge: 2, phys: 3.0, tell: 'revs its drill...' },
  flamelance: { name: 'Flame Lance', charge: 1, mag: 34, el: 'fire', all: true, tell: 'raises a burning lance!' },
  rally: { name: 'Rally', self: 'haste' }, harden: { name: 'Harden', self: 'ward' }, warcry: { name: 'War Cry', self: 'haste' },
  tidal: { name: 'Tidal Cannon', charge: 3, mag: 46, el: 'water', all: true, tell: 'draws in the lake...' },
  siphon: { name: 'Siphon', mpDrain: 18 },
  overload: { name: 'Overload', charge: 2, mag: 62, el: 'bolt', all: true, tell: 'crackles with stolen power...' },
  missile: { name: 'Missile', charge: 1, phys: 2.6, tell: 'locks on!' },
  breath: { name: 'Gale Breath', mag: 30, el: 'wind', all: true },
  execution: { name: 'Execution', charge: 2, phys: 3.6, tell: 'raises his blade high...' },
  skybreath: { name: 'Sky Breath', mag: 48, el: 'wind', all: true },
  cataclysm: { name: 'Cataclysm', charge: 3, mag: 96, all: true, tell: 'gathers the fallen sky...' },
  gaze: { name: 'Dread Gaze', st: 'sleep', stc: .6, mag: 0 },
};
DB.FORMATIONS = {
  mine: [['rat', 'rat'], ['bat', 'bat'], ['trooper', 'trooper'], ['rat', 'bat', 'rat'], ['trooper', 'rat'], ['scout']],
  snow: [['bat', 'lynx'], ['lynx'], ['islime', 'islime'], ['lynx', 'bat', 'bat'], ['trooper', 'trooper', 'trooper']],
  plains: [['wolf', 'wolf'], ['thorn', 'wolf'], ['lancer'], ['thorn', 'thorn', 'wolf'], ['lancer', 'trooper']],
  hills: [['wolf', 'wolf', 'wolf'], ['lancer', 'thorn'], ['thorn', 'thorn']],
  ruins: [['knight'], ['crab', 'eel'], ['wisp', 'wisp'], ['eel', 'eel'], ['knight', 'wisp'], ['crab', 'crab'], ['eel', 'wisp', 'eel']],
  lake: [['eel', 'eel'], ['wisp', 'thorn'], ['crab']],
  west: [['mk2'], ['guard', 'guard'], ['drake'], ['lancer', 'lancer', 'lancer']],
  spire: [['mk2'], ['guard', 'guard'], ['wraith', 'guard'], ['drake'], ['mk2', 'wraith'], ['wraith', 'wraith']],
  /* scripted */
  tut: ['trooper', 'trooper'], ironmaw: ['ironmaw'], raid1: ['trooper', 'trooper', 'trooper'], raid2: ['lancer', 'trooper', 'lancer'],
  rourke: ['scout', 'rourke', 'scout'], mira: ['crab', 'eel', 'crab'], mimic: ['mimic'], hydra: ['pyre', 'hcore', 'rime'],
  siphon: ['siphon'], vorn: ['vorn'], vorn2: ['vorn2'],
};
/* global tuning (set from the balance simulator) */
DB.TUNE = { hp: 1.6, dmg: 1.5, bossHp: 1.0, bossDmg: 1.85, gold: .65 };
DB.BACKDROP = { mine: 'cave', snow: 'snow', plains: 'plains', hills: 'plains', ruins: 'ruins', lake: 'ruins', west: 'plains', spire: 'spire' };
