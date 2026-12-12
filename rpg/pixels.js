/* Skyshard hand-pixelled art. Each sprite is a grid of palette letters, drawn by hand, light from the top-left.
   '.' is transparent. Palette swaps (e.g. red roof -> blue roof) remap letters. */
const PIX = (() => {
  const PAL = {
    a: '#183818', b: '#285a24', c: '#3c7c30', d: '#56a040', e: '#7cc254', f: '#b0e070',            // greens
    g: '#2a1608', h: '#4a2a12', i: '#6e4420', j: '#9a6430', k: '#c48a4a', l: '#e8b878',            // woods / earth
    m: '#1e1e2a', n: '#3a3a4c', o: '#5a5a70', p: '#7e7e94', q: '#a8a8bc', r: '#d4d4e4',            // stone
    s: '#3a0e10', t: '#6a1a1c', u: '#9a2c24', v: '#c4442e', w: '#e47048',                          // roof reds
    x: '#10203a', y: '#1e3c6a', z: '#2e5c9a', A: '#4a86c8', B: '#7ab8ec', C: '#c4e8ff',            // blues / glass
    D: '#fff0b0', E: '#ffd040', F: '#e8a020', G: '#ffffff', H: '#dfe8f8', I: '#ff8ab0', J: '#c84a7a', // light, snow, flowers
    K: '#f0e4c8', L: '#c8b898', M: '#9a8a6a', N: '#120c18',                                        // plaster, outline
    O: '#161a28', P: '#222a3e', Q: '#2e3852', R: '#3c4866', S: '#4e5c7c', T: '#6a7a96', U: '#8e9eb8', V: '#b4c4d8', W: '#dce6f2', // night slate & snow
    X: '#24180f', Y: '#3e2a1a', Z: '#5c4028', 0: '#80603c',                                        // night wood
    1: '#fae8b8', 2: '#e4c488', 3: '#b48c58', 4: '#2c2214',                                        // lit windows
    5: '#6e5426', 6: '#a88438', 7: '#dcb860', 8: '#0c0a10', 9: '#7a6e94',                          // brass, coal, grate
  };
  const SWAP = { blue: { s: 'x', t: 'y', u: 'z', v: 'A', w: 'B' }, green: { s: 'a', t: 'b', u: 'c', v: 'd', w: 'e' },
    snow: { l: 'G', k: 'H', j: 'q', i: 'p', h: 'o' }, slate: { s: 'm', t: 'n', u: 'o', v: 'p', w: 'q' } };
  const ART = {};
  const def = (name, rows) => { const w = Math.max(...rows.map(r => r.length)); ART[name] = rows.map(r => r.padEnd(w, '.')) };

  /* ---------- roofs (16x16 tiles) ---------- */
  const shingle = ['wwwvwwwvwwwvwwwv', 'vvvuvvvuvvvuvvvu', 'vvvuvvvuvvvuvvvu', 'tttttttttttttttt', 'wvwwwvwwwvwwwvww', 'uvvvuvvvuvvvuvvv', 'uvvvuvvvuvvvuvvv', 'tttttttttttttttt'];
  def('roof', [...shingle, ...shingle]);
  def('ridge', ['NNNNNNNNNNNNNNNN', 'twwwwwwwwwwwwwwt', 'uvvvvvvvvvvvvvvu', 'tttttttttttttttt', ...shingle, ...shingle.slice(0, 4)]);
  def('eave', [...shingle, 'wvwwwvwwwvwwwvww', 'uvvvuvvvuvvvuvvv', 'tttttttttttttttt', 'kkkkkkkkkkkkkkkk', 'jjjjjjjjjjjjjjjj', 'hhhhhhhhhhhhhhhh', 'NNNNNNNNNNNNNNNN', 'gggggggggggggggg']);
  /* ---------- timber-framed walls ---------- */
  const plaster = r => 'j' + r + 'Lh';
  def('wall', ['iiiiiiiiiiiiiiih', plaster('KKKKKKKKKKKKK'), plaster('KKKKKLKKKKKKK'), plaster('KKKKKKKKKKKKK'), plaster('KKKKKKKKKKLKK'), plaster('KKKKKKKKKKKKK'), plaster('KKLKKKKKKKKKK'), plaster('KKKKKKKKKKKKK'),
    'iiiiiiiiiiiiiiih', plaster('KKKKKKKKKKKKK'), plaster('KKKKKKKLKKKKK'), plaster('KKKKKKKKKKKKK'), plaster('KKKKKKKKKKKKK'), 'jLLLLLLLLLLLLLLh', 'pqqqqqqqqqqqqqqp', 'noooooooooooooon']);
  def('wallup', ['gggggggggggggggg', 'hhhhhhhhhhhhhhhh', plaster('KKKKKKKKKKKKK'), plaster('KKKKKLKKKKKKK'), plaster('KKKKKKKKKKKKK'), plaster('KKKKKKKKKKLKK'), plaster('KKKKKKKKKKKKK'), plaster('KKLKKKKKKKKKK'),
    'iiiiiiiiiiiiiiih', plaster('KKKKKKKKKKKKK'), plaster('KKKKKKKLKKKKK'), plaster('KKKKKKKKKKKKK'), plaster('KKKKKKKKKKKKK'), plaster('KKKKKKKKKKKKK'), plaster('KKKKLKKKKKKKK'), 'iiiiiiiiiiiiiiih']);
  def('window', ['gggggggggggggggg', 'hhhhhhhhhhhhhhhh', 'jKKKKKKKKKKKKKLh', 'jKKNNNNNNNNNNKLh', 'jKKNCBAzNBAzzNLh', 'jKKNBAzzNAzzyNLh', 'jKKNAzzyNzzyyNLh', 'jKKNNNNNNNNNNNLh',
    'jKKNBAzzNAzzyNLh', 'jKKNAzzyNzzyyNLh', 'jKKNNNNNNNNNNNLh', 'jKkkkkkkkkkkkkkh', 'jKIeJIeIJeIeJeLh', 'jKjjjjjjjjjjjjLh', 'jKKKKKKKKKKKKKLh', 'iiiiiiiiiiiiiiih']);
  const plank = 'kjjikjjikj', knob = 'kjjikjjEkj';
  def('door', ['iiiiiiiiiiiiiiih', 'jKNNNNNNNNNNNNLh', ...Array.from({ length: 12 }, (_, i) => 'jKN' + (i === 6 ? knob : plank) + 'NLh'), 'pqqqqqqqqqqqqqqp', 'noooooooooooooon']);
  def('chimney', ['NNNNNNNNNN', 'NrqqqqqpoN', 'NNNNNNNNNN', '.NqqppooN.', '.NqpponnN.', '.NNNNNNNN.', '.NqppoonN.', '.NpponnmN.', '.NNNNNNNN.', '.NqppoonN.', '.NpponnmN.', '.NNNNNNNN.']);
  def('sign', ['..NN....NN..', '..Nh....hN..', 'NNNNNNNNNNNN', 'NllllllllllN', 'NlkkkkkkkkjN', 'NlkkkkkkkkjN', 'NlkkkkkkkkjN', 'NjjjjjjjjjhN', 'NNNNNNNNNNNN']);

  /* ---------- trees & plants ---------- */
  def('tree', [
    '........NNNNNNN.........', '......NNbcccccbNN.......', '.....NbccddddddcbN......', '....NbcddeeeeddddbN.....', '...NbcddeeffeedddcbNN...', '...NbcdeeffffeeddccbbN..',
    '..NbccdeeffeeedddccdcbN.', '..NbcdddeeeedddcddeedcN.', '.NbccddddddddccdeeffecbN', '.NbcddcccdddcccdeeffedbN', '.NbcdddeedccccdddeeeddbN', 'NbccddeeffecbbcddddddcbN',
    'NbcdddeeffedcbccddddccbN', 'NbcddddeeedddccbcddcccbN', 'NbccdddddddccbbbbcccccbN', '.NbcccddddccbbbbbbcccbbN', '.NbbccccccbbbbabbbbbbaN.', '..NabbbbbbbbaaaaabbbaaN.',
    '...NNaaabbaaNNNNaaaaNN..', '.....NNNNNhijjNNNNN.....', '..........hijj..........', '..........hijj..........', '..........hiij..........', '.........hhiijj.........', '........NhhhiijjN.......', '.........NNNNNNN........']);
  def('smalltree', ['....NNNN....', '..NNbccbNN..', '.NbcddddcbN.', 'NbcdeeedddbN', 'NbdeffeddcbN', 'NbcdeeddcdbN', 'NbccddccddbN', 'NbbcccbbccbN', '.NbbbbbbbaN.', '..NNabaaNN..', '....NijN....', '....NijN....', '....NNNN....']);
  def('bush', ['....NNNNNN......', '..NNbcccccbNN...', '.NbccddddddcbN..', 'NbcddeIeeddccbN.', 'NbcdeeffedddcbbN', 'NbcddeeedJdddcbN', 'NbccdddddcdeedbN', 'NbbccdIcccdeeccN', '.NbbcccccccccbN.', '..NNabbbbbbaNN..', '....NNNNNNNN....']);
  def('flowerbed', ['jjjjjjjjjjjjjjjj', 'kddIdeJdeIddeJdk', 'kdIJIdeJeIJIdedk', 'kcdIdecddIdcdeck', 'kdedJeIdeeJdIedk', 'kcdeJIJdcdeJIJck', 'kdcdeJdcdcdeJdck', 'jiiiiiiiiiiiiiih']);

  /* ---------- props ---------- */
  def('barrel', ['...NNNNNNNN...', '..NkllllllkN..', '.NjkkkkkkkkjN.', '.NhjjjjjjjjhN.', 'NopqqqqqqqqpoN', 'NhjklkjjjjihhN', 'NhjklkjjjjihhN', 'NhjklkjjjjihhN', 'NhjklkjjjjihhN',
    'NopqqqqqqqqpoN', 'NhjklkjjjjihhN', 'NhjkkjjjjjihhN', '.NhjjjjjjjhhN.', '.NopppppppooN.', '..NNhhhhhhNN..', '...NNNNNNNN...']);
  def('crate', ['NNNNNNNNNNNNNN', 'NllllllllllljN', 'NlkkkkkkkkkkiN', 'NlkjjjjjjjlkiN', 'NlkjjjjjjlkjiN', 'NlkjjjjjlkjjiN', 'NlkhhhhlkhhhiN', 'NlkjjjlkjjjjiN', 'NlkjjlkjjjjjiN',
    'NlkjlkjjjjjjiN', 'NlklkjjjjjjjiN', 'NlkiiiiiiiiiiN', 'NjiiiiiiiiiihN', 'NNNNNNNNNNNNNN']);
  def('lamp', ['....NN....', '...NonN...', '.NNNNNNNN.', '.NnoooopN.', '.NoGDDEoN.', '.NoDDEEoN.', '.NoDEEFoN.', '.NnoooopN.', '..NNNNNN..', ...Array.from({ length: 12 }, () => '....NoN...'), '...NnooN..', '..NnooopN.', '..NNNNNNN.']);
  def('stall', ['NNNNNNNNNNNNNNNN', 'NvvGGvvGGvvGGvvN', 'uvvGGvvGGvvGGvvu', 'uvvHGvvHGvvHGvvu', 'tuuHHuuHHuuHHuut', 'NtNNtNNtNNtNNtNN', '.N..N..N..N..N..',
    'hiiiiiiiiiiiiiih', 'hNNNNNNNNNNNNNNh', 'hNEEuuAAeeEEuuNh', 'hNFEvuBAdeFEvuNh', 'hjjjjjjjjjjjjjjh', 'hNNNNNNNNNNNNNNh', 'hNkkllJIkkllJINh', 'hNjkklIJjkklIJNh', 'hjjjjjjjjjjjjjjh', 'hiiiiiiiiiiiiiih', 'NhhhhhhhhhhhhhhN']);
  def('counter', ['NNNNNNNNNNNNNNNN', 'lllllllllllllllk', 'kkkkkkkkkkkkkkkj', 'NNNNNNNNNNNNNNNN', 'jijjjijjjijjjijh', 'jijjjijjjijjjijh', 'jijjjijjjijjjijh', 'hhhhhhhhhhhhhhhh', 'NNNNNNNNNNNNNNNN']);
  def('well', ['.NNNNNNNNNNNNNN.', '.NuvvvvvvvvvvuN.', 'NtuuuuuuuuuuuutN', '.NN.N......N.NN.', '..Nj........jN..', '..Nj...NN...jN..', '..Nj...Nh...jN..', '.NNNNNNNNNNNNNN.', 'NqqqqqqqqqqqqqpN', 'NpNNNNNNNNNNNNoN', 'NpNyzzAzzzzzyNoN', 'NpNyzBAzzzyyyNoN', 'NpNNNNNNNNNNNNoN', 'NoppppppppppppoN', '.NNNNNNNNNNNNNN.']);
  def('fence', ['................', '.NN........NN...', 'NklN......NklN..', 'NNNNNNNNNNNNNNNN', 'NlllllllllllllkN', 'NjjjjjjjjjjjjjhN', 'NNNNNNNNNNNNNNNN', 'NkjN......NkjN..', 'NNNNNNNNNNNNNNNN', 'NlllllllllllllkN', 'NjjjjjjjjjjjjjhN', 'NNNNNNNNNNNNNNNN', 'NkjN......NkjN..', 'NkjN......NkjN..', 'NNNN......NNNN..']);

  /* ---------- terrain tiles (16x16) ---------- */
  def('cliff', ['lkkkkjNlkkkkkjNl', 'kjjjjiNkjjjjjiNk', 'kjjjiiNkjjjjiiNk', 'jiiiihNjiiiiihNj', 'NNNNNNNNNNNNNNNN', 'kkjNlkkkkkjNlkkk', 'jjiNkjjjjjiNkjjj', 'jiiNkjjjjiiNkjji', 'iihNjiiiiihNjiih', 'NNNNNNNNNNNNNNNN',
    'lkkkkkjNlkkkkjNl', 'kjjjjjiNkjjjjiNk', 'kjjjjiiNkjjjiiNk', 'jiiiiihNjiiiihNj', 'hhhhhhhNhhhhhhNh', 'NNNNNNNNNNNNNNNN']);
  def('stairs', ['NrqqqqqqqqqqqqpN', 'NppppppppppppppN', 'NooooooooooooonN', 'NnnnnnnnnnnnnnmN', 'NrqqqqqqqqqqqqpN', 'NppppppppppppppN', 'NooooooooooooonN', 'NnnnnnnnnnnnnnmN',
    'NrqqqqqqqqqqqqpN', 'NppppppppppppppN', 'NooooooooooooonN', 'NnnnnnnnnnnnnnmN', 'NrqqqqqqqqqqqqpN', 'NppppppppppppppN', 'NooooooooooooonN', 'NnnnnnnnnnnnnnmN']);
  /* ---------- world map ---------- */
  def('mountain', ['...........NN...........', '..........NlkN..........', '.........NlkkjN.........', '........NlkkjjiN........', '........NlkjjjihN.......', '.......NlkkjjiihN.......', '......NlkkjjjiihhN......',
    '......NlkjjNjiihhN......', '.....NlkkjNNjiihhhN.....', '....NlkkjjNijiihhhN.....', '....NlkjjjNiijiihhhN....', '...NlkkjjjNiijjiihhN....', '...NlkjjjNNiiijiihhhN...', '..NlkkjjjNiiiijjiihhN...',
    '..NlkjjjjNiiiiijiihhhN..', '.NlkkjjjNNiiiiijjiihhN..', '.NlkjjjjNiiiiiiijiihhhN.', 'NlkkjjjjNiiiiiiijjiihhN.', 'NlkjjjjNNiiiiiiiijiihhhN', 'NkjjjjjNiiiiiiiiijjiihhN', 'NNNNNNNNNNNNNNNNNNNNNNNN']);
  def('mountain2', ['......NN.........NN.....', '.....NlkN.......NlkN....', '....NlkkjN.....NlkjiN...', '....NlkjjiN...NlkjjihN..', '...NlkkjjiN...NlkjjihN..', '...NlkjjNiihN.NlkjNiihN.', '..NlkkjNjiihNNlkkjNiihhN',
    '..NlkjjNijiihNlkjjNiiihN', '.NlkkjNNiijiihlkjNNiiihN', '.NlkjjNiiijiihkjjNiiiihN', 'NlkkjjNiiiijiihjjNiiiihN', 'NlkjjjNiiiiijiihjNiiiihN', 'NkjjjNNiiiiiijiihNiiiihN', 'NNNNNNNNNNNNNNNNNNNNNNNN']);
  /* ---------- Frosthollow (night, Narshe-like): textures built from hand rules ---------- */
  const grid = (w, h, fn) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => fn(x, y)).join(''));
  const hatch = (x, y) => ['W', 'V', 'U', 'V', 'U', 'T'][((x - y) % 6 + 6) % 6];
  const roofPx = (x, y) => x === 15 ? 'S' : x === 14 ? (y % 3 === 0 ? 'W' : 'T') : x === 0 ? 'V' : hatch(x, y);
  def('nroof', grid(16, 16, roofPx));
  def('nridge', grid(16, 16, (x, y) => y === 0 ? 'O' : y === 1 ? 'R' : y === 2 ? 'W' : y === 3 ? 'V' : roofPx(x, y)));
  def('neave', grid(16, 16, (x, y) => y < 10 ? roofPx(x, y) : y === 10 ? 'W' : y === 11 ? 'V' : y === 12 ? 'S' : y === 13 ? ([1, 4, 5, 9, 12, 13].includes(x) ? 'W' : 'Y') : y === 14 ? ([4, 12].includes(x) ? 'V' : 'X') : 'O'));
  const plankPx = (x, y) => y === 0 || y === 15 ? 'X' : x % 4 === 3 ? 'X' : x % 4 === 0 ? 'Z' : (y + x * 3) % 11 === 0 ? 'X' : 'Y';
  def('nwall', grid(16, 16, (x, y) => y === 8 ? 'X' : (y === 9 && x % 4 === 1) ? '0' : plankPx(x, y)));
  const lit = (x, y, x0, y0, w, h) => { const X = x - x0, Y = y - y0; if (X < 0 || Y < 0 || X >= w || Y >= h) return null; if (X === 0 || Y === 0 || X === w - 1 || Y === h - 1) return '4'; if (X === (w >> 1)) return '4'; return Y < 3 ? '1' : Y < h - 3 ? '2' : '3' };
  def('nwin', grid(16, 16, (x, y) => lit(x, y, 2, 2, 12, 11) || plankPx(x, y)));
  def('nband', grid(16, 16, (x, y) => y >= 3 && y <= 10 ? (y === 3 || y === 10 ? '4' : x % 4 === 3 ? '4' : y < 6 ? '1' : y < 9 ? '2' : '3') : plankPx(x, y)));
  def('ndoor', grid(16, 16, (x, y) => (x < 3 || x > 12) ? plankPx(x, y) : y < 1 ? 'X' : (x === 3 || x === 12) ? 'O' : y < 5 ? (y === 1 || y === 4 || x === 7 || x === 8 ? '4' : y === 2 ? '1' : '2') : x === 10 && y === 10 ? '7' : ((x - 4) % 3 === 2 ? 'X' : 'Y')));
  // irregular cobbles: staggered stones with lit tops and dark joints
  { const rows = []; let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const cells = Array.from({ length: 16 }, () => Array(16).fill('Q'));
    for (let by = 0; by < 16; by += 4) { let x = by % 8 ? -2 : 0; while (x < 16) { const w = 3 + (rnd() * 3 | 0), tone = rnd() < .3 ? 'R' : 'Q';
      for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < w; xx++) { const X = x + xx, Y = by + yy; if (X < 0 || X > 15) continue; cells[Y][X] = yy === 3 || xx === w - 1 ? 'P' : yy === 0 ? (tone === 'R' ? 'S' : 'R') : tone } x += w } }
    def('ncobble', cells.map(r => r.join(''))) }
  def('ngrate', grid(16, 16, (x, y) => y === 0 || y === 15 ? 'P' : y === 1 ? 'T' : y === 14 ? 'O' : (y === 7 || y === 8) ? (y === 7 ? 'T' : 'P') : ['O', '9', 'T', 'P'][x % 4]));
  def('nsnow', grid(16, 16, (x, y) => ((x * 7 + y * 13) % 17 === 0) ? 'U' : ((x * 3 + y * 5) % 11 === 0) ? 'V' : 'W'));
  def('ncliff', grid(16, 16, (x, y) => { const by = Math.floor(y / 5), off = by % 2 ? 4 : 0, bx = (x + off) % 8; if (y % 5 === 4) return 'O'; if (bx === 7) return 'P'; if (y % 5 === 0) return bx < 3 ? 'S' : 'R'; return (x + y) % 9 === 0 ? 'R' : 'Q' }));
  def('ncoal', ['....8888......', '..88R8888.....', '.888888R888...', '88R88888888R8.', '8888888R888888', '.8888R88888888', '..O8888888888O']);
  def('nbarrel', ['...WWWWWWWW...', '..WWVWWWWVWW..', '.NVVVVVVVVVVN.', '.NZZZZZZZZZZN.', 'NopqqqqqqqqpoN', 'NY0ZZYYYYYYXXN', 'NY0ZYYYYYYYXXN', 'NY0ZYYYYYYYXXN', 'NopqqqqqqqqpoN', 'NY0ZYYYYYYYXXN', 'NY0ZYYYYYYXXXN', '.NYYYYYYYYXXN.', '.NopppppppooN.', '..NNXXXXXXNN..', '...NNNNNNNN...']);
  def('nface', ['TUUTSTUUUTSSTUUT', 'STTSRSTTTSRRSTTS', 'RSSRQRSSSRQQRSSR', 'QRRQPQRRRQPPQRRQ', 'PQQPOPQQQPOOPQQP', 'OOOOOOOOOOOOOOOO', 'UTSTUUUTSTUUTSUU', 'TSRSTTTSRSTTSRTT', 'SRQRSSSRQRSSRQSS', 'RQPQRRRQPQRRQPRR', 'QPOPQQQPOPQQPOQQ', 'OOOOOOOOOOOOOOOO', 'TUUUTSTUUTSTUUUT', 'STTTSRSTTSRSTTTS', 'QRRRQPQRRQPQRRRQ', 'OPPPOOOPPOOOPPPO']);
  def('nrail', grid(16, 16, (x, y) => { if (x === 3 || x === 12) return 'U'; if (x === 4 || x === 13) return 'R'; if (y % 4 === 1 && x > 1 && x < 15) return (x === 2 || x === 14) ? 'X' : 'Z'; if (y % 4 === 2 && x > 1 && x < 15) return 'Y'; return ART.ncobble[y][x] }));
  def('nstair', grid(16, 16, (x, y) => { const r = y % 4; return x === 0 || x === 15 ? 'X' : r === 0 ? '0' : r === 1 ? 'Z' : r === 2 ? 'Y' : 'X' }));
  def('ncrate', ['..WWWWWWWWWW..', '.WWVWWWWWVWWW.', 'NVVVVVVVVVVVVN', 'NllllllllllljN', 'NlkkkkkkkkkkiN', 'NlkjjjjjjjlkiN', 'NlkjjjjjjlkjiN', 'NlkhhhhhlkhhiN', 'NlkjjjjlkjjjiN', 'NlkjjjlkjjjjiN', 'NlkjjlkjjjjjiN', 'NlkiiiiiiiiiiN', 'NjiiiiiiiiiihN', 'NNNNNNNNNNNNNN']);
  def('cart', ['....................', '.WWWWVWWWWWWVWWWWW..', 'NVVVVVVVVVVVVVVVVVN.', 'NoqqqqqqqqqqqqqqqpN.', 'NoppppppppppppppppnN', 'NnZZZ0ZZZZZZ0ZZZZnN.', 'NnYYYZYYYYYYZYYYYnN.', 'NnYYYZYYYYYYZYYYYnN.', 'NnnnnnnnnnnnnnnnnnN.', '.NNN8NNNNNNNN8NNNN..', '..NQ8QN....NQ8QN....', '...NNN......NNN.....']);
  def('pipe', ['....NNNN....', '...NqqpnN...', '...NqppnN...', 'NNNNqppnNNNN', 'N76NqppnN65N', 'N65NqppnN54N', 'NNNNqppnNNNN', '...NqppnN...', '...NqppnN...', '..NNNNNNNN..', '..N7766554N.', '..N6655443N.', '..NNNNNNNN..', '...NqppnN...', '...NqppnN...', '..NNNNNNNN..']);
  const out = {}; // cache
  function canvasFor(name, swap) {
    const k = name + (swap || ''); if (out[k]) return out[k];
    const rows = ART[name]; if (!rows) return null;
    const sw = swap ? SWAP[swap] : null, W = rows[0].length, H = rows.length, [c, x] = GFX.canvas(W, H);
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { let ch = rows[y][X]; if (ch === '.') continue; if (sw && sw[ch]) ch = sw[ch]; x.fillStyle = PAL[ch] || '#f0f'; x.fillRect(X, y, 1, 1) }
    return out[k] = c;
  }
  return { get: canvasFor, has: n => !!ART[n], ART };
})();
