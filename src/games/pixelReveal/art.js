// Pixel Reveal: the curated pictures.
//
// Each picture is a square bitmap. '.' is an empty cell; any other letter is a filled cell, and the letter picks its
// colour from the picture's palette when the picture is revealed. While you solve, every filled cell looks the same,
// so colour never gives the answer away. Only pictures that line logic can solve on their own are used (levels.js
// checks this), so a picture that needs guessing is skipped.

export const ART = [
  // ───── 5 × 5 ─────
  {
    id: 'heart', name: 'Heart', palette: { r: '#e5484d', p: '#ff8fa3' },
    rows: ['.r.r.', 'rprrr', 'rrrrr', '.rrr.', '..r..'],
  },
  {
    id: 'cup', name: 'Teacup', palette: { b: '#3e7bfa', w: '#cfe0ff' },
    rows: ['bbbb.', 'bwwbb', 'bwwbb', 'bbbb.', '.bb..'],
  },
  {
    id: 'house', name: 'Little house', palette: { r: '#d9442c', w: '#a8693a', y: '#f2c300' },
    rows: ['..r..', '.rrr.', 'rrrrr', '.w.w.', '.wyw.'],
  },
  {
    id: 'fish', name: 'Goldfish', palette: { o: '#f5821f', y: '#f2c300' },
    rows: ['.....', '.oo.y', 'ooooy', '.oo.y', '.....'],
  },
  {
    id: 'pine', name: 'Pine tree', palette: { g: '#2f9e5a', b: '#8a5a32' },
    rows: ['..g..', '.ggg.', 'ggggg', '..b..', '.bbb.'],
  },
  {
    id: 'smile', name: 'Smiley', palette: { y: '#f2b800', d: '#7a4a12' },
    rows: ['.yyy.', 'yd.dy', 'yyyyy', 'yd.dy', '.ddd.'],
  },
  {
    id: 'bolt', name: 'Lightning bolt', palette: { y: '#f2c300' },
    rows: ['..yy.', '.yy..', 'yyyyy', '..yy.', '.yy..'],
  },

  // ───── 7 × 7 ─────
  {
    id: 'mushroom', name: 'Mushroom', palette: { r: '#e5484d', w: '#fff4e0', s: '#e9cfa6' },
    rows: ['..rrr..', '.rrwrr.', 'rrwrrwr', 'rrrrrrr', '..sss..', '..sss..', '.sssss.'],
  },
  {
    id: 'boat', name: 'Sailboat', palette: { w: '#f4f4f4', m: '#8a5a32', b: '#3e7bfa', s: '#17b8c9' },
    rows: ['...w...', '...ww..', '...www.', '...m...', 'bbbbbbb', '.bbbbb.', 's.s.s.s'],
  },
  {
    id: 'cat', name: 'Cat face', palette: { o: '#f5821f', g: '#2f9e5a', k: '#7a3b12' },
    rows: ['o.....o', 'oo...oo', 'ooooooo', 'og.o.go', 'ooooooo', 'oook.oo', 'ooooooo'],
  },
  {
    id: 'xmas', name: 'Fir tree', palette: { g: '#2f9e5a', y: '#f2c300', b: '#8a5a32' },
    rows: ['...y...', '..ggg..', '.ggggg.', '..ggg..', '.ggggg.', 'ggggggg', '...b...'],
  },
  {
    id: 'star', name: 'Star', palette: { y: '#f2c300', o: '#f5a31f' },
    rows: ['...y...', '...y...', 'yyyoyyy', '.yyoyy.', '..yyy..', '.yy.yy.', 'yy...yy'],
  },
  {
    id: 'cherry', name: 'Cherries', palette: { g: '#2f9e5a', r: '#d42c3c' },
    rows: ['...gg..', '...g...', '..g.g..', '.g...g.', 'rr..rr.', 'rrr.rrr', '.r...r.'],
  },

  // ───── 8 × 8 ─────
  {
    id: 'ghost', name: 'Friendly ghost', palette: { p: '#9d7bff', w: '#ffffff' },
    rows: ['..pppp..', '.pppppp.', 'ppwppwpp', 'ppwppwpp', 'pppppppp', 'pppppppp', 'pppppppp', 'pp.pp.pp'],
  },
  {
    id: 'frog', name: 'Frog', palette: { g: '#4caf50', w: '#ffffff', k: '#1f4d22' },
    rows: ['.ww..ww.', 'wkwggwkw', 'gggggggg', 'gggggggg', 'gk....kg', '.gkkkkg.', '..gggg..', '.gg..gg.'],
  },
  {
    id: 'anchor', name: 'Anchor', palette: { n: '#2b4c8c' },
    rows: ['...nn...', '..n..n..', '...nn...', '.nnnnnn.', '...nn...', 'n..nn..n', 'nn.nn.nn', '..nnnn..'],
  },

  // ───── 10 × 10 ─────
  {
    id: 'apple', name: 'Apple', palette: { r: '#d42c3c', g: '#2f9e5a', b: '#7a4a12', w: '#ff8a8a' },
    rows: [
      '.....b....', '....bggg..', '..rrbrrr..', '.rrrrrrrr.', 'rrwrrrrrrr',
      'rwrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '.rrrrrrrr.', '..rrr.rr..',
    ],
  },
  {
    id: 'umbrella', name: 'Umbrella', palette: { r: '#e5484d', y: '#f2c300', b: '#6b4b2a' },
    rows: [
      '...rrrr...', '.rryyyyrr.', 'rrryyyyrrr', 'rrryyyyrrr', 'rrrrrrrrrr',
      '....b.....', '....b.....', '....b.....', 'b...b.....', '.bbb......',
    ],
  },
  {
    id: 'rocket', name: 'Rocket', palette: { r: '#e5484d', w: '#e8edf5', b: '#3e7bfa', f: '#f5a31f' },
    rows: [
      '....rr....', '...rwwr...', '...wwww...', '...wbbw...', '...wbbw...',
      '...wwww...', '..rwwwwr..', '.rrwwwwrr.', '.rr.ff.rr.', '....ff....',
    ],
  },
  {
    id: 'mug', name: 'Coffee mug', palette: { b: '#8a5a32', c: '#d9c2a3', s: '#c9d3e0' },
    rows: [
      '..s..s....', '...s..s...', '..s..s....', 'cccccccc..', 'cbbbbbbccc',
      'cbbbbbbc.c', 'cbbbbbbc.c', 'cbbbbbbccc', 'cbbbbbbc..', '.cccccc...',
    ],
  },
  {
    id: 'butterfly', name: 'Butterfly', palette: { p: '#c74ad6', o: '#f5821f', k: '#3a2a4a' },
    rows: [
      '.k......k.', '..k....k..', 'ppp.kk.ppp', 'pooppppoop', 'pooppppoop',
      '.ppp.kppp.', '..pppppp..', '.ppo.koppp', '.pp..k..pp', '....kk....',
    ],
  },
  {
    id: 'sailfish', name: 'Tropical fish', palette: { b: '#17b8c9', y: '#f2c300', k: '#123' },
    rows: [
      '..........', '...yy.....', '..bbbb...y', '.bbkbbb.yy', 'bbbbbbbyyy',
      'bbbbbbbyyy', '.bbbbbb.yy', '..bbbb...y', '...yy.....', '..........',
    ],
  },

  // ───── 12 × 12 ─────
  {
    id: 'owl', name: 'Owl', palette: { b: '#8a5a32', w: '#f4e7d0', k: '#2a1a0a', o: '#f5a31f' },
    rows: [
      '.b........b.', '.bb......bb.', '.bbbbbbbbbb.', 'bbwwwbbwwwbb', 'bwwkwwwwkwwb', 'bwwwwbbwwwwb',
      'bbwwbobwwbbb', 'bbbbbobbbbbb', 'bbwbwbbwbwbb', 'bbbwbwwbwbbb', '.bbbbbbbbbb.', '..oo....oo..',
    ],
  },
  {
    id: 'lighthouse', name: 'Lighthouse', palette: { r: '#d9442c', w: '#f4f4f4', y: '#f2c300', b: '#3e7bfa' },
    rows: [
      '.....rr.....', '....rrrr....', 'yyy.wyyw.yyy', '....rrrr....', '....wwww....', '....rrrr....',
      '...wwwwww...', '...rrrrrr...', '...wwwwww...', '..rrrrrrrr..', 'bbbbbbbbbbbb', 'b.bb.bb.bb.b',
    ],
  },
  {
    id: 'turtle', name: 'Turtle', palette: { g: '#2f9e5a', l: '#8bc34a', k: '#1f4d22' },
    rows: [
      '............', '....gggg....', '...gglggg...', '..gglllggg..', '.ggllgllggkk', '.gllgggllgkk',
      '.ggggggggggk', 'llllllllll..', '.ll....ll...', '.ll....ll...', '............', '............',
    ],
  },

  // ───── 15 × 15 ─────
  {
    id: 'castle', name: 'Castle', palette: { s: '#9aa3b5', d: '#5c6478', r: '#d9442c', b: '#6b4b2a' },
    rows: [
      '..r.........r..', '..rr........rr.', '..r....r.....r.', '.sss..rr...sss.', '.sss...r...sss.',
      '.sss.s.s.s.sss.', '.sssssssssssss.', '.sdsssssssssds.', '.sssssdddsssss.', '.sssssdddsssss.',
      '.sdsssdbdsssds.', '.sssssdbdsssss.', '.sssssdbdsssss.', 'sssssssssssssss', 'sssssssssssssss',
    ],
  },
  {
    id: 'cactus', name: 'Cactus', palette: { g: '#2f9e5a', p: '#ff6fa3', t: '#c46a3a' },
    rows: [
      '......pp.......', '.....gggg......', '.....gggg......', '.g...gggg......', 'ggg..gggg...g..',
      'ggg..gggg..ggg.', 'ggg..gggg..ggg.', 'gggggggggg.ggg.', '.ggggggggggggg.', '.....gggggggg..',
      '.....gggg......', '.....gggg......', '...ttttttttt...', '....ttttttt....', '.....ttttt.....',
    ],
  },
  {
    id: 'whale', name: 'Whale', palette: { b: '#3e7bfa', w: '#cfe0ff', s: '#8fd3ff', k: '#123' },
    rows: [
      '...s.s.........', '....s..........', '...sss.........', '....s..........', '..bbbbbbb......',
      '.bbbbbbbbbb..bb', 'bbbkbbbbbbbbbb.', 'bbbbbbbbbbbbbb.', 'wwwwwwwbbbbbb..', '.wwwwwwwbbbb...',
      '..wwwwwwbb.....', '...............', 's.s.s.s.s.s.s.s', '.s.s.s.s.s.s.s.', '...............',
    ],
  },
  {
    id: 'balloon', name: 'Hot air balloon', palette: { r: '#e5484d', y: '#f2c300', b: '#3e7bfa', k: '#8a5a32' },
    rows: [
      '....rrrrrrr....', '...rryyyyyrr...', '..rryybbbyyrr..', '.rryybbbbbyyrr.', '.rryybbbbbyyrr.',
      'rryybbbbbbbyyrr', 'rryybbbbbbbyyrr', '.rryybbbbbyyrr.', '..rryybbbyyrr..', '...rryybyyrr...',
      '....k.....k....', '....k.....k....', '.....kkkkk.....', '.....kkkkk.....', '...............',
    ],
  },
]

export const artBySize = n => ART.filter(a => a.rows.length === n)

/** 0/1 solution for a picture, index r * n + c. */
export const artSolution = art => art.rows.flatMap(row => [...row].map(ch => (ch === '.' ? 0 : 1)))

/** Reveal colour of every cell (null for empty ones). */
export const artColors = art => art.rows.flatMap(row => [...row].map(ch => (ch === '.' ? null : art.palette[ch] || '#555')))
