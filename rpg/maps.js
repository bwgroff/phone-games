/* Skyshard maps: legends, people, chests, triggers and the story script.
   Event steps are plain arrays run by Field.run(): ['say', who, text], ['battle', formation, opts], ... */
const L = (tile, walk, extra) => Object.assign({ tile, walk: !!walk }, extra || {});
const ILEG = st => ({ U: L('iup_' + st), H: L('ihood'), '#': L('iwall_' + st), w: L('iwin_' + st), h: L('fireplace'), I: L('ipillar_s'), a: L('ialtar_s'), Z: L('istatue_s'), ',': L(st === 's' ? 'stone' : 'ifloor_' + st, 1), r: L(st === 's' ? 'carpet' : 'irug', 1), C: L(st === 's' ? 'stone' : 'ifloor_' + st, 1),
  B: L('ibed_' + st), t: L('itable_' + st), S: L('ishelf_' + st), k: L('icounter_' + st), b: L('ibarrel_' + st), x: L('icrate_' + st), o: L('iplant_' + st), P: L('save', 1, { save: 1 }), F: L('forge'), A: L('ianvil_d'), R: L('irack_d'), '+': L(st === 's' ? 'stone' : 'ifloor_' + st, 1, { exit: 1 }) });
const LEG = {
  world: { '.': L('grass', 1, { enc: 1 }), ',': L('plains', 1, { enc: 1 }), T: L('forest', 1, { enc: 1 }), '^': L('mountain'), A: L('snowmtn'), '~': L('sea'), '*': L('snow', 1, { enc: 1 }), Y: L('pine', 1, { enc: 1 }),
    '-': L('road', 1, { enc: .5 }), s: L('sand', 1, { enc: 1 }), '|': L('planks', 1), '=': L('bridge', 1), h: L('hills', 1, { enc: 1 }),
    X: L('rocks', 0, { flag: 'rocks_cleared', alt: 'sand' }), B: L('barricade', 0, { flag: 'barricade_open', alt: 'road' }),
    F: L('ntown', 1, { enter: 'frost' }), W: L('wtown', 1, { enter: 'town' }), M: L('wmonk', 1, { enter: 'monastery' }), R: L('wruins', 1, { enter: 'ruins' }), I: L('wtower', 1, { enter: 'spire' }), r: L('water') },
  mine: { '#': L('cavewall'), '.': L('cavefloor', 1, { enc: 1 }), '+': L('exit', 1, { exit: 1 }), P: L('save', 1, { save: 1 }), C: L('cavefloor', 1), c: L('crystal'), R: L('crystal') },
  town: { H: L('hedge'), C: L('cliff'), '=': L('stairs', 1), t: L('towntree'), b: L('barrel'), x: L('crate'), l: L('lamp'), o: L('bush'), g: L('grass', 1), d: L('cobble', 1), W: L('woodwall'), D: L('door', 0, { door: 1 }), S: L('stall'), k: L('counter'), f: L('fence'), '"': L('flowers', 1), u: L('well'), P: L('save', 1, { save: 1 }), '+': L('cobble', 1, { exit: 1 }), '~': L('water'), '|': L('planks', 1), M: L('windmill'), Q: L('fountain'), ':': L('crops'), e: L('fbed'), y: L('post'), _: L('plaza', 1), s: L('pstall'), n: L('pcounter'), i: L('plamp'), j: L('pbarrel') },
  monastery: { T: L('aforest'), c: L('censer'), m: L('maple'), '.': L('stone', 1), g: L('grass', 1), z: L('zen'), r: L('zrock'), '~': L('water'), C: L('cliff'), '=': L('stairs', 1), l: L('slantern'), L: L('glantern'), f: L('flags'), p: L('fpost'), B: L('bell'), Y: L('torii'), q: L('stone'), W: L('woodwall'), D: L('door', 0, { door: 1 }), P: L('save', 1, { save: 1 }), '+': L('stone', 1, { exit: 1 }) },
  frost: { '#': L('ncliff'), D: L('ndoor', 0, { door: 1 }), F: L('nface'), r: L('nrail', 1), s: L('nstair', 1), k: L('cart'), T: L('watertower'), p: L('pipe'), f: L('nfence'), G: L('gate'), q: L('ncobble'), m: L('minemouth', 1, { enter: 'mine' }), '.': L('ncobble', 1), '=': L('ngrate', 1), '*': L('nsnow', 1), W: L('nwall'), b: L('snowbarrel'), c: L('coal'), B: L('boiler'), l: L('nlamp'), x: L('ncrate'), P: L('save', 1, { save: 1 }), '+': L('ncobble', 1, { exit: 1 }) },
  ruins: { o: L('rpillar'), s: L('rstatue'), '#': L('ruinwall'), '.': L('ruinfloor', 1, { enc: 1 }), w: L('water'), v: L('murk', 0, { flag: 'ruins_lever', alt: 'ruinfloor' }), L: L('lever', 0, { flagTile: 'ruins_lever', alt: 'leverdown' }), '(': L('ruinfloor', 1, { enc: 1 }), C: L('ruinfloor', 1), P: L('save', 1, { save: 1 }), '+': L('ruinfloor', 1, { exit: 1 }) },
  spire: { '#': L('metalwall'), '.': L('metal', 1, { enc: 1 }), r: L('redcarpet', 1), G: L('grate', 1, { enc: 1 }), m: L('machine'), o: L('machine'), C: L('metal', 1), P: L('save', 1, { save: 1 }), '+': L('metal', 1, { exit: 1 }) },
};

const MAPS = {
  world: { name: 'The Shardlands', music: 'world', canSave: true,
    zones: [[1, 1, 15, 12, 'snow'], [24, 5, 38, 13, 'hills'], [1, 23, 14, 30, 'west'], [18, 19, 30, 27, 'lake']], zone: 'plains', rate: [12, 22],
    doors: { frost: [12, 21, 1], mine: [8, 2, 0], town: [14, 22, 1], monastery: [12, 24, 1], ruins: [11, 26, 1], spire: [10, 28, 1] } },
  mine: { name: 'Frosthollow Mines', music: 'dungeon', amb: 'drip', glow: 'cave', zone: 'mine', rate: [11, 20], back: 'cave', exitTo: ['frost', 13, 2, 0],
    chests: { '3,15': { item: 'potion', n: 3 }, '8,9': { item: 'icegem', n: 2 }, '18,4': { item: 'ether', n: 1, gold: 120 } },
    npcs: [{ id: 'kaelnpc', x: 13, y: 18, spr: 'kael', dir: 3, if: 'kael_npc' },
      { id: 'trp1', x: 12, y: 17, spr: { hood: '#5a6a84', cloth: '#3a4a62', pants: '#2a3044', boot: '#1e1e2a' }, dir: 0, still: 1, if: 'troopers' },
      { id: 'trp2', x: 17, y: 17, spr: { hood: '#5a6a84', cloth: '#3a4a62', pants: '#2a3044', boot: '#1e1e2a' }, dir: 0, still: 1, if: 'troopers' }],
    objs: [{ x: 14, y: 20, steps: [['say', 'Sera', 'The crystal is quiet now. The wolf is with me.']] }],
    triggers: [{ x: 8, y: 2, once: 'mine_boss', steps: 'ironmaw' }], bossArt: [{ x: 8, y: 1, id: 'ironmaw', unless: 'mine_boss', w: 3 }] },
  frost: { name: 'Frosthollow', music: 'frost', amb: 'wind', canSave: true, night: 1, exitTo: ['world', 7, 6, 0], onEnter: 'frostin',
    houses: { '2,3': { kind: 'inn', roof: 'night' }, '18,3': { kind: 'shop', roof: 'night' }, '2,11': { kind: 'house', roof: 'night' }, '18,11': { kind: 'house', roof: 'night' }, '20,17': { kind: 'shack', roof: 'night' } },
    npcs: [
      { id: 'finn', x: 6, y: 7, spr: { hair: '#6a4a2a', cloth: '#5a4030', pants: '#2a2030', beard: '#6a4a2a' }, dir: 0, talk: [['say', 'Innkeeper', 'Curfew or no curfew, a bed is a bed. 20 crowns.'], ['inn', 20]] },
      { id: 'fshop', x: 21, y: 7, spr: { hair: '#c8c8c8', cloth: '#3a5a6a', pants: '#2a3044', beard: '#c8c8c8' }, dir: 0, talk: [['say', 'Shopkeep', 'Quick, before the patrol comes round. What do you need?'], ['shop', 'frostItems']] },
      { id: 'g1', x: 12, y: 2, still: 1, spr: { hood: '#5a6a84', cloth: '#3a4a62', pants: '#2a3044', boot: '#1e1e2a' }, dir: 0, talk: [['say', 'Guard', 'The mine is sealed by order of General Vorn. Move along.']] },
      { id: 'g2', x: 15, y: 2, still: 1, spr: { hood: '#5a6a84', cloth: '#3a4a62', pants: '#2a3044', boot: '#1e1e2a' }, dir: 0, talk: [['if', 'monastery_done', [['say', 'Guard', 'Word is Captain Rourke got beaten by a girl, a deserter and a monk.'], ['say', 'Guard', '...I didn\'t say that. You didn\'t hear it.']], [['say', 'Guard', 'Something woke down there tonight. The whole mountain hummed.']]]] },
      { id: 'old', x: 8, y: 15, spr: { hood: '#6a5a7a', cloth: '#4a3a5a', robe: 1 }, dir: 3, talk: [['say', 'Old Woman', 'My grandmother said the ice was full of sleeping gods. The Empire says it is full of fuel.'], ['say', 'Old Woman', 'One of them is lying.']] },
      { id: 'miner2', x: 16, y: 10, spr: { hair: '#3a2a1a', cloth: '#6a5a3a', pants: '#3a3048', band: 1, accent: '#5a5f6a' }, dir: 2, talk: [['say', 'Miner', 'Thirty years I worked that seam. Never heard it sing until the Empire brought the drill.'], ['say', 'Miner', 'Road south goes to Thornwick. Free folk there.']] },
      { id: 'kidf', x: 6, y: 19, wander: 2, spr: { hair: '#e8c84a', cloth: '#8a3a3a', pants: '#3a3048' }, dir: 1, talk: [['say', 'Kid', 'Are you the girl from the mine? The soldiers are looking for a girl from the mine.'], ['say', 'Kid', '...I didn\'t see anything.']] },
      { id: 'hoodf', x: 24, y: 15, wander: 2, spr: { hood: '#5a6a84', cloth: '#3a4a62', pants: '#2a3044', boot: '#1e1e2a' }, dir: 2, talk: [['say', 'Off-duty Guard', 'Between you and me, half of us signed up for the warm coats.']] },
    ] },
  town: { name: 'Thornwick', music: 'town', amb: 'birds', canSave: true, exitTo: ['world', 17, 15, 0], onEnter: 'thornwick', warm: 1, ambient: 'butterfly', ducks: [[13, 3, 11], [14, 18, 26]], houses: { '2,2': { kind: 'inn', roof: 'red' }, '2,8': { kind: 'house', roof: 'green' }, '20,8': { kind: 'gear', roof: 'slate' }, '2,16': { kind: 'house', roof: 'red' }, '19,16': { kind: 'elder', roof: 'blue' } },
    npcs: [
      { id: 'inn', x: 5, y: 6, spr: { hair: '#8a5a2a', cloth: '#a8743f', pants: '#5a3a1c' }, dir: 0, talk: [['say', 'Innkeeper', 'A warm bed and a hot stew. 30 crowns for the lot of you?'], ['inn', 30]] },
      { id: 'items', x: 11, y: 2, spr: { hair: '#c8c8c8', cloth: '#3a8a6a', beard: '#c8c8c8' }, dir: 0, talk: [['say', 'Grocer', 'Potions, feathers, gems that go bang. Take a look.'], ['shop', 'thornItems']] },
      { id: 'gear', x: 20, y: 2, spr: { hair: '#2a1a10', cloth: '#6a6f7a', helm: '#8a8f9a' }, dir: 0, talk: [['say', 'Smith', 'Each blade here fights a different way. Pick the one that fits your hand, not the biggest number.'], ['shop', 'thornGear']] },
      { id: 'quarter', x: 12, y: 5, spr: { hair: '#c84a2a', cloth: '#2a5a3a', cape: '#1a3a2a' }, dir: 0, if: 'ruins_boss', talk: [['say', 'Rebel Quartermaster', 'The Empire\'s on the run to Ironspire. We brought the good stuff. Arm up.'], ['shop', 'camp']] },
      { id: 'fruit', x: 18, y: 2, spr: { hair: '#c8742a', cloth: '#c84a6a', pants: '#5a3a1c' }, dir: 0, talk: [['say', 'Fruit Seller', 'Sunplums from the lake orchards! Last crop before the Empire\'s tithe-men come.'], ['say', 'Fruit Seller', 'Eat one before a fight. Or don\'t. They\'re just plums.']] },
      { id: 'fisher', x: 6, y: 15, still: 1, spr: { hair: '#5a4a3a', cloth: '#4a6a8a', pants: '#3a3048', band: 1, accent: '#c8a040' }, dir: 1, talk: [['if', 'ruins_boss', [['say', 'Fisherman', 'Lake\'s gone clear again. The fish are drifting back down.'], ['say', 'Fisherman', 'Told you. Fish know things.']], [['say', 'Fisherman', 'River\'s running warm this year. Fish keep swimming upstream, away from the lake.'], ['say', 'Fisherman', 'Fish know things.']]]] },
      { id: 'elder', x: 18, y: 14, spr: { hair: '#e8e8e8', cloth: '#6a3a8a', robe: 1, beard: '#e8e8e8' }, dir: 0, talk: 'elder' },
      { id: 'kid', x: 12, y: 18, wander: 2, spr: { hair: '#e8c84a', cloth: '#c84a4a' }, dir: 2, talk: [['if', 'ruins_boss', [['say', 'Kid', 'Is it true you beat a hydra?! With THREE heads?'], ['say', 'Kid', 'I\'m going to be a shardsinger when I grow up. I\'ve been practising humming.']], [['say', 'Kid', 'Mom says the shards are angels. Then why do the Imperial machines scream when they burn them?']]]] },
      { id: 'miner', x: 17, y: 9, wander: 2, spr: { hair: '#5a3a2a', cloth: '#7a6a4a', beard: '#5a3a2a' }, dir: 0, talk: [['say', 'Old Miner', 'Burned things shatter if you freeze \'em quick, and frozen things shatter if you burn \'em. Learned that in the mines.'], ['say', 'Old Miner', 'Wet things and lightning? Stuns \'em cold. Wind spreads whatever\'s on \'em.']] },
      { id: 'bard', x: 16, y: 5, spr: { hair: '#8a2a5a', cloth: '#4a3a8a', cape: '#2a1a5a' }, dir: 2, talk: [['say', 'Bard', 'You hear them too, don\'t you? The shards hum in intervals. Fifths for fire, thirds for frost...'], ['say', 'Bard', 'Sing on the beat and the world listens. Sing off it and... well. It\'s still singing.']] },
      { id: 'vet', x: 9, y: 10, spr: { hair: '#5a5a5a', cloth: '#4a5a6a', helm: '#5a5f6a' }, dir: 3, talk: [['say', 'Veteran', 'Watch the timeline up top in a fight. When a brute starts winding up, hit it with a stun or brace for it.'], ['say', 'Veteran', 'Ward halves the hurt. A Surge or a Stunning Palm breaks the windup entirely.']] },
    ] },
  monastery: { name: 'Monastery of Dawn', music: 'temple', amb: 'bell', canSave: true, exitTo: ['world', 31, 9, 0], onEnter: 'raid', dusk: 1, ambient: 'leaf', houses: { '7,2': { kind: 'hall', roof: 'temple' }, '17,12': { kind: 'dorm', roof: 'temple' } },
    npcs: [
      { id: 'abbot', x: 6, y: 3, spr: { hair: '#e8e8e8', cloth: '#e8d8b0', robe: 1, beard: '#e8e8e8', hairStyle: 'bald' }, dir: 0, if: 'monastery_done', talk: [['say', 'Abbot Hale', 'Gaius chose you. Do not make him regret his patience.'], ['say', 'Abbot Hale', 'If a Path you chose no longer fits, the shrine-keeper can unwind it. Such undoing is costly.']] },
      { id: 'shrine', x: 20, y: 21, spr: { hair: '#2a2a2a', cloth: '#8a3a2a', robe: 1, hairStyle: 'bald' }, dir: 2, if: 'monastery_done', talk: [['say', 'Shrine-keeper', 'I can unwind one Path choice. The rite costs ' + 2000 + ' crowns.'], ['respec']] },
      { id: 'mshop', x: 3, y: 3, spr: { hair: '#2a2a2a', cloth: '#d88a2a', robe: 1, hairStyle: 'bald' }, dir: 0, if: 'monastery_done', talk: [['say', 'Brother Ott', 'We sell what pilgrims need.'], ['shop', 'monk']] },
      { id: 'monk1', x: 7, y: 16, spr: { hair: '#2a2a2a', cloth: '#d88a2a', robe: 1, hairStyle: 'bald' }, dir: 3, if: 'monastery_done', talk: [['say', 'Monk', 'Brann always said the body is a question and the fist is an answer. We never understood him either.']] },
    ] },
  ruins: { name: 'Sunken Ruins', music: 'dungeon', amb: 'drip', glow: 'ruins', zone: 'ruins', rate: [10, 18], exitTo: ['world', 25, 24, 1], onEnter: 'ruinsin',
    chests: { '1,7': { mimic: 1 }, '22,13': { shard: 'nyx' } },
    npcs: [{ id: 'miranpc', x: 12, y: 15, spr: 'mira', dir: 0, still: 1, if: 'mira_on' }],
    objs: [{ x: 1, y: 18, steps: 'lever' }],
    triggers: [{ x: 12, y: 17, once: 'met_mira', steps: 'mira' }, { x: 10, y: 2, once: 'ruins_boss', steps: 'hydra' }, { x: 11, y: 2, once: 'ruins_boss', steps: 'hydra' }, { x: 12, y: 2, once: 'ruins_boss', steps: 'hydra' }], bossArt: [{ x: 11, y: 1, id: 'hcore', unless: 'ruins_boss', w: 3 }, { x: 10, y: 1.2, id: 'pyre', unless: 'ruins_boss', w: 2 }, { x: 12, y: 1.2, id: 'rime', unless: 'ruins_boss', w: 2 }] },
  spire: { name: 'Ironspire', music: 'dungeon', glow: 'spire', zone: 'spire', rate: [10, 18], exitTo: ['world', 8, 27, 1], onEnter: 'spirein',
    chests: { '5,10': { item: 'hipotion', n: 3 }, '4,17': { item: 'starplate', n: 1 }, '15,17': { item: 'aurora', n: 1, gold: 800 } },
    objs: [{ x: 9, y: 9, steps: 'generator' }, { x: 10, y: 9, steps: 'generator' }, { x: 9, y: 10, steps: 'generator' }, { x: 10, y: 10, steps: 'generator' }],
    triggers: [{ x: 9, y: 4, once: 'vorn_done', steps: 'vorn' }, { x: 10, y: 4, once: 'vorn_done', steps: 'vorn' }], bossArt: [{ x: 9.5, y: 2, id: 'vorn', unless: 'vorn_done', w: 2.2 }] },
};
/* building interiors: [map, style, name, exit-to, npcs, chests] */
const INSIDE = (town, style, name, back, npcs, chests, extra) => Object.assign({ name, music: 'town', canSave: false, inside: style, exitTo: [town, back[0], back[1] + 1, 0, true], npcs: npcs || [], chests: chests || {} }, extra || {});
Object.assign(MAPS, {
  frost_inn: INSIDE('frost', 'n', 'The Lantern Inn', [6, 6], [
    { id: 'finn', x: 2, y: 3, spr: { hair: '#6a4a2a', cloth: '#5a4030', pants: '#2a2030', beard: '#6a4a2a' }, dir: 0, talk: [['say', 'Innkeeper', 'Curfew or no curfew, a bed is a bed. 20 crowns.'], ['inn', 20]] },
    { id: 'fdrinker', x: 9, y: 6, spr: { hair: '#3a2a1a', cloth: '#6a5a3a', pants: '#3a3048', band: 1, accent: '#5a5f6a' }, dir: 2, talk: [['say', 'Miner', 'They pay us in scrip now. Scrip! You can\'t drink scrip.'], ['say', 'Miner', 'Well. You can, at the Lantern. Finn takes it at half.']] }]),
  frost_shop: INSIDE('frost', 'n', 'Coldwater Supply', [21, 6], [
    { id: 'fshop', x: 3, y: 3, spr: { hair: '#c8c8c8', cloth: '#3a5a6a', pants: '#2a3044', beard: '#c8c8c8' }, dir: 0, talk: [['say', 'Shopkeep', 'Quick, before the patrol comes round. What do you need?'], ['shop', 'frostItems']] }]),
  frost_house1: INSIDE('frost', 'n', 'A Miner\'s Home', [4, 14], [
    { id: 'fgran', x: 3, y: 4, spr: { hood: '#7a5a4a', cloth: '#5a3a3a', robe: 1 }, dir: 0, talk: [['say', 'Grandfather', 'Before the Empire, we dug for coal and found shards by accident. We put them back.'], ['say', 'Grandfather', 'You don\'t keep a thing that hums. That was the rule. Take what\'s in the chest. I won\'t need it.']] }],
    { '7,4': { item: 'ether', n: 2 } }),
  frost_house2: INSIDE('frost', 'n', 'The Brekk House', [21, 14], [
    { id: 'fmom', x: 5, y: 3, spr: { hair: '#8a3a2a', cloth: '#4a5a3a', pants: '#3a3048' }, dir: 0, talk: [['say', 'Mother', 'My husband\'s on the night seam. They doubled shifts the day the frozen thing was found.'], ['say', 'Mother', 'If you\'re going down there... bring him home, would you?']] }],
    { '1,4': { item: 'potion', n: 3 } }),
  frost_shack: INSIDE('frost', 'n', 'Tool Shack', [21, 19], [], { '1,3': { item: 'remedy', n: 2, gold: 60 } }),
  town_inn: INSIDE('town', 'd', 'The Thorn & Kettle', [5, 5], [
    { id: 'inn', x: 2, y: 3, spr: { hair: '#8a5a2a', cloth: '#a8743f', pants: '#5a3a1c' }, dir: 0, talk: [['say', 'Innkeeper', 'A warm bed and a hot stew. 30 crowns for the lot of you?'], ['inn', 30]] },
    { id: 'tguest', x: 9, y: 6, spr: { hair: '#2a3a6a', cloth: '#8a6a3a', cape: '#5a3a1a' }, dir: 2, talk: [['say', 'Traveler', 'I came up from the lake road. Something big lives in those ruins now. The water\'s gone green.']] }]),
  town_smithy: INSIDE('town', 'd', 'Brannoc\'s Forge', [22, 11], [
    { id: 'gear', x: 2, y: 3, spr: { hair: '#2a1a10', cloth: '#6a6f7a', helm: '#8a8f9a' }, dir: 0, talk: [['say', 'Smith', 'Each blade here fights a different way. Pick the one that fits your hand, not the biggest number.'], ['shop', 'thornGear']] }],
    {}, { legx: { ',': L('stone', 1), C: L('stone', 1), '+': L('stone', 1, { exit: 1 }) } }),
  town_cotA: INSIDE('town', 'd', 'Weaver\'s Cottage', [4, 11], [
    { id: 'weaver', x: 4, y: 4, spr: { hair: '#a8a8a8', cloth: '#5a7a4a', robe: 1 }, dir: 0, talk: [['say', 'Weaver', 'My daughter left for the Monastery to learn the old songs. The Empire burned the songbooks first.'], ['say', 'Weaver', 'The songs, though, they can\'t burn. Here, take this for the road.']] }],
    { '7,2': { item: 'feather', n: 1 } }),
  town_cotB: INSIDE('town', 'd', 'The Millers\' Home', [4, 19], [
    { id: 'miller', x: 5, y: 4, spr: { hair: '#c8a040', cloth: '#a87a4a', pants: '#5a3a1c', beard: '#c8a040' }, dir: 0, talk: [['say', 'Miller', 'Mill turns, river runs, bread rises. Empire or no Empire, folk need bread.'], ['say', 'Miller', 'My boy says the windmill hums at night now. Same note as the shards.']] }],
    { '1,4': { item: 'potion', n: 2, gold: 80 } }),
  town_elder: INSIDE('town', 'd', 'Elder Wynn\'s House', [22, 19], [
    { id: 'elder', x: 4, y: 3, spr: { hair: '#e8e8e8', cloth: '#6a3a8a', robe: 1, beard: '#e8e8e8' }, dir: 0, talk: 'elder' }],
    { '7,2': { item: 'hipotion', n: 2 } }),
});
MAPS.frost.links = { '6,6': ['frost_inn', 6, 7, 1], '21,6': ['frost_shop', 5, 6, 1], '4,14': ['frost_house1', 4, 5, 1], '21,14': ['frost_house2', 4, 5, 1], '21,19': ['frost_shack', 3, 4, 1] };
MAPS.monastery_hall = INSIDE('monastery', 's', 'Hall of Dawn', [12, 6], MAPS.monastery.npcs.filter(n => n.id === 'abbot'), { '1,7': { item: 'ether', n: 2 } });
MAPS.monastery_dorm = INSIDE('monastery', 's', 'Monks\' Quarters', [19, 15], MAPS.monastery.npcs.filter(n => n.id === 'mshop'), { '9,3': { item: 'remedy', n: 2 } }, { legx: { ',': L('ifloor_d', 1), C: L('ifloor_d', 1), '+': L('ifloor_d', 1, { exit: 1 }), r: L('irug', 1) } });
MAPS.monastery.npcs = MAPS.monastery.npcs.filter(n => !['abbot', 'mshop'].includes(n.id)).concat([
  { id: 'bellmonk', x: 20, y: 6, spr: { hair: '#2a2a2a', cloth: '#d88a2a', robe: 1, hairStyle: 'bald' }, dir: 3, if: 'monastery_done', talk: [['if', 'vorn_done', [['say', 'Bell-ringer', 'I rang the bell for an hour when Ironspire fell. My arms will never forgive me.']], [['say', 'Bell-ringer', 'We ring at dusk so the shards know we are still listening.'], ['say', 'Bell-ringer', 'The Empire rings nothing. It only drills.']]]] },
  { id: 'sweeper', x: 6, y: 20, wander: 2, spr: { hair: '#2a2a2a', cloth: '#a85a2a', robe: 1, hairStyle: 'bald' }, dir: 0, if: 'monastery_done', talk: [['say', 'Novice', 'Every autumn I sweep, and every autumn the maples win.'], ['say', 'Novice', 'Abbot says that is the lesson. I think it is just leaves.']] }]);
MAPS.monastery.npcs.push(
  { id: 'rs1', x: 11, y: 17, spr: { hood: '#5a6a84', cloth: '#3a4a62', pants: '#2a3044', boot: '#1e1e2a' }, dir: 0, still: 1, if: 'raid_on' }, { id: 'rs2', x: 14, y: 17, spr: { hood: '#5a6a84', cloth: '#3a4a62', pants: '#2a3044', boot: '#1e1e2a' }, dir: 0, still: 1, if: 'raid_on' }, { id: 'rs3', x: 13, y: 16, spr: { hood: '#5a6a84', cloth: '#3a4a62', pants: '#2a3044', boot: '#1e1e2a' }, dir: 0, still: 1, if: 'raid_on' },
  { id: 'rmonk', x: 13, y: 20, spr: { hair: '#2a2a2a', cloth: '#d88a2a', robe: 1, hairStyle: 'bald' }, dir: 0, still: 1, if: 'raid_on' },
  { id: 'rbrann', x: 12, y: 19, spr: 'brann', dir: 1, still: 1, if: 'raid_on', unless: 'brann_joined' },
  { id: 'rourke', x: 12, y: 16, spr: { hair: '#8a2a2a', cloth: '#6a2a2a', pants: '#2a2030', helm: '#8a8f9a', cape: '#4a1a1a' }, dir: 0, still: 1, if: 'rourke_on' },
  { id: 'abbot2', x: 13, y: 20, spr: { hair: '#e8e8e8', cloth: '#e8d8b0', robe: 1, beard: '#e8e8e8', hairStyle: 'bald' }, dir: 1, still: 1, if: 'abbot_out' });
MAPS.monastery.links = { '12,6': ['monastery_hall', 6, 7, 1], '19,15': ['monastery_dorm', 5, 6, 1] };
MAPS.town.links = { '5,5': ['town_inn', 6, 7, 1], '4,11': ['town_cotA', 4, 5, 1], '22,11': ['town_smithy', 5, 6, 1], '4,19': ['town_cotB', 4, 5, 1], '22,19': ['town_elder', 4, 5, 1] };
MAPS.frost.npcs = MAPS.frost.npcs.filter(n => !['finn', 'fshop'].includes(n.id));
MAPS.town.npcs = MAPS.town.npcs.filter(n => !['inn', 'elder', 'gear'].includes(n.id));
for (const k in MAPS) if (MAPS[k].inside) { const P = MAPS[MAPS[k].exitTo[0]]; MAPS[k].music = P.music; MAPS[k].amb = MAPTILES[k].some(r => /[hF]/.test(r)) ? 'hearth' : null }
for (const k in MAPS) if (MAPS[k].inside) LEG[k] = Object.assign(ILEG(MAPS[k].inside), MAPS[k].legx || {});
for (const k in MAPS) { MAPS[k].id = k; MAPS[k].rows = MAPTILES[k]; MAPS[k].leg = LEG[k] }

const EVENTS = {
  intro: [
    ['music', 'dungeon'], ['banner', 'Frosthollow Mines'],
    ['say', 'Sera', '...Cold. Why is the ice singing?'],
    ['say', '', 'Beneath the ice, a wolf made of light hangs frozen mid-howl.'],
    ['say', 'Sera', 'You\'ve been asleep a long time, haven\'t you?'],
    ['flash'], ['sfx', 'ice'],
    ['say', 'Rimefang', 'Little singer. They dug us up to burn us in their engines. Will you carry me out of the dark?'],
    ['shard', 'rimefang'],
    ['flag', 'troopers'], ['sfx', 'door'], ['wait', 300],
    ['say', 'Trooper', 'There! The miner girl, by the specimen! Take her alive!'],
    ['flag', 'kael_npc'], ['sfx', 'door'],
    ['say', 'Kael', 'Stay behind me. ...Or don\'t. You look like you can handle yourself.'],
    ['join', 'kael'], ['unflag', 'kael_npc'],
    ['tip', 'Battle basics: the bar up top shows who acts next. Tap a command, then tap a target. Try Sera\'s Flame, then Kael\'s Frost or an Ice Gem on the same foe. Fire then Ice makes a SHATTER.'],
    ['battle', 'tut', { noflee: 1 }], ['unflag', 'troopers'],
    ['say', 'Kael', 'Kael. Formerly of the Imperial Guard. Very formerly.'],
    ['say', 'Kael', 'That crystal is a Starshard. The Empire burns them to power its machines.'],
    ['say', 'Sera', 'It spoke to me. It\'s... with us now. I think it wants to fight.'],
    ['say', 'Kael', 'Then let it ride with me. The exit is north, past their drilling rig.'],
    ['tip', 'Tap anywhere to walk. Tap people, chests and glowing crystals to interact. Open Menu to equip Starshards and gear, and to see your goal.'],
    ['flag', 'intro'], ['objective']],
  frostin: [['if', 'frost_seen', [], [['banner', 'Frosthollow'], ['say', 'Kael', 'Frosthollow. The Empire owns this town, and they\'re looking for you.'], ['say', 'Kael', 'Rest if you need it, buy what you can, then take the south road to Thornwick.'], ['flag', 'frost_seen'], ['objective']]]],
  ironmaw: [
    ['say', 'Kael', 'That\'s the rig. Ironmaw. It chews through rock, and anything else.'],
    ['say', 'Kael', 'Watch for it revving the drill. Brace, or make it flinch.'],
    ['battle', 'ironmaw', { boss: 1, noflee: 1 }],
    ['say', 'Sera', 'It\'s over. I can smell the wind.'],
    ['say', 'Kael', 'The exit opens into Frosthollow. Imperial town. We pass through quietly.'],
    ['flag', 'mine_boss'], ['objective']],
  thornwick: [['if', 'thornwick', [], [['banner', 'Thornwick'], ['say', 'Kael', 'Stock up here. Rumor in the mine said the Empire marched on the Monastery of Dawn, east in the hills.'], ['flag', 'thornwick'], ['objective']]]],
  elder: [['if', 'ruins_boss', [['say', 'Elder Wynn', 'The Hydra\'s fall rang across the lake. Vorn has retreated to Ironspire with the great shard.'], ['say', 'Elder Wynn', 'The western bridge is open. End this, child.']],
    [['if', 'monastery_done', [['say', 'Elder Wynn', 'The Sunken Ruins lie south across the lake. The Empire is dredging something enormous from the water.']],
      [['say', 'Elder Wynn', 'A shardsinger. I had thought them only stories.'], ['say', 'Elder Wynn', 'Go to the Monastery of Dawn in the eastern hills. The Empire hunts its titan.']]]]]],
  raid: [['if', 'monastery_done', [], [
    ['flag', 'raid_on'], ['banner', 'Monastery of Dawn'], ['music', 'battle'],
    ['say', 'Monk', 'Help us! They\'re tearing Gaius from the altar!'],
    ['say', 'Brann', 'Two more guests? Good. I was running out of soldiers to fold.'],
    ['join', 'brann'], ['flag', 'brann_joined'],
    ['tip', 'Brann\'s Forms are performed with motion. Jab the phone forward for a palm strike, twist it for a kick. Without sensors, swipe instead.'],
    ['battle', 'raid1', { noflee: 1 }],
    ['say', 'Brann', 'Breathe. More are coming.'], ['heal'],
    ['battle', 'raid2', { noflee: 1 }],
    ['flag', 'rourke_on'], ['say', 'Captain Rourke', 'Deserter Kael. The General will mount your head over the Spire gate.'],
    ['say', 'Kael', 'He can try. He always did prefer other people\'s hands.'],
    ['battle', 'rourke', { boss: 1, noflee: 1 }], ['unflag', 'raid_on'], ['unflag', 'rourke_on'], ['flag', 'abbot_out'],
    ['say', 'Abbot Hale', 'You have our thanks. Gaius has chosen to go with you, child. He has waited a long time for a voice like yours.'],
    ['shard', 'gaius'],
    ['say', 'Brann', 'The Empire\'s dredging the Sunken Ruins, south across the lake. A rockslide blocks the causeway.'],
    ['say', 'Brann', 'I\'ll punch it. Rocks always lose eventually.'],
    ['unflag', 'abbot_out'], ['flag', 'monastery_done'], ['flag', 'rocks_cleared'], ['music', 'temple'], ['objective']]]],
  ruinsin: [['if', 'ruins_seen', [], [['banner', 'Sunken Ruins'], ['flag', 'ruins_seen']]]],
  mira: [
    ['flag', 'mira_on'], ['say', '???', 'Back! Back, you overgrown paperweights! I have a bomb! Probably!'],
    ['say', 'Brann', 'She has a bomb. Probably.'],
    ['battle', 'mira', { noflee: 1 }],
    ['say', 'Mira', 'I had them right where I wanted them. Mira. Tinker, treasure hunter, occasional thief.'],
    ['say', 'Mira', 'There\'s a lever in the west hall that drains these channels. And something\'s glowing behind the east water.'],
    ['say', 'Mira', 'You\'re after the Empire\'s machine? It\'s got a Starshard inside. I\'m in.'],
    ['join', 'mira'], ['unflag', 'mira_on'],
    ['tip', 'Your party now has 4 people but only 3 can fight. Choose who sits out. Benched allies earn half XP. You can switch at save points, in town or on the world map.'],
    ['party'], ['objective']],
  lever: [['if', 'ruins_lever', [['say', '', 'The lever is jammed in place. The channels stay drained.']], [['sfx', 'water'], ['shake'], ['flag', 'ruins_lever'], ['say', '', 'Somewhere, ancient sluices groan open. The east channel drains away.']]]],
  hydra: [
    ['say', 'Imperial Engineer', 'The Hydra Engine is fully operational! Mareth\'s tide is ours!'],
    ['say', 'Mira', 'Three heads, one core. The core\'s shielded while the heads are up. And it\'s drinking the lake...'],
    ['battle', 'hydra', { boss: 1, noflee: 1 }],
    ['say', 'Mareth', 'Free... after so long. Shardsinger, take my tide. Vorn has the Sky Sovereign herself. Valdris. He means to wear her.'],
    ['shard', 'mareth'],
    ['say', 'Kael', 'Vorn. He\'ll fuse with it. He always wanted to be a god.'],
    ['say', 'Brann', 'Then we\'ll find out if gods fold.'],
    ['flag', 'ruins_boss'], ['flag', 'barricade_open'], ['warp', 'world', 25, 24, 1], ['objective']],
  spirein: [['if', 'spire_seen', [], [['banner', 'Ironspire'], ['say', 'Kael', 'I walked these halls for six years. I never once looked up.'], ['flag', 'spire_seen']]]],
  generator: [['if', 'thundris', [['say', '', 'The siphon lies cold and silent.']], [
    ['say', 'Thundris', 'RRRAAAH! Release me! Release me or burn with me!'],
    ['say', 'Sera', 'It\'s a siphon. It\'s draining a storm serpent alive.'],
    ['battle', 'siphon', { boss: 1, noflee: 1 }],
    ['say', 'Thundris', '...A singer. I will lend you my lightning. Strike him with it.'],
    ['shard', 'thundris'], ['flag', 'thundris'], ['objective']]]],
  vorn: [
    ['music', 'final'],
    ['say', 'General Vorn', 'Kael. You brought me a shardsinger. How thoughtful.'],
    ['say', 'Kael', 'I brought you a reckoning, Vorn.'],
    ['say', 'General Vorn', 'Valdris has been singing to me for months. Do you know what she says? Nothing. She is a battery. As are you all.'],
    ['battle', 'vorn', { boss: 1, noflee: 1, music: 'final' }],
    ['say', 'General Vorn', 'Enough. If the sky will not serve me... I will BECOME it!'],
    ['flash'], ['shake'], ['sfx', 'big'],
    ['say', 'Valdris', 'Singer. He holds me, but he cannot hear me. You can. Sing, and I will answer.'],
    ['heal'],
    ['battle', 'vorn2', { boss: 1, noflee: 1, music: 'final' }],
    ['flag', 'vorn_done'], ['ending']],
};
