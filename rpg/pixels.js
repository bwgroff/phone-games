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
