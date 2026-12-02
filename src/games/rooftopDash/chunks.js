// Hand-authored stretches of rooftop. A level is a seeded string of these chunks.
//
// A chunk is a list of roofs. Each roof is [gap, length, rise, items]:
//   gap     'S' | 'M' | 'L' the gap before this roof: short (a single jump), medium (a full single jump) or long
//           (needs the double jump on later levels). A trailing '*' hangs a coin arc over the gap.
//           The real width comes from the level's speed and difficulty (levels.js), always inside the jump's reach.
//   length  roof length in metres at the reference speed; faster levels stretch roofs a little
//   rise    height change from the previous roof, in metres (negative = drop down)
//   items   ['low' | 'high' | 'drone', at]  an obstacle `at` metres along the roof
//           ['c', at, count, lift?]         a row of coins, `lift` metres above the roof (default 0.7)
// Positions are authored loosely; the generator pushes obstacles apart where a faster speed needs more room, and the
// validator checks the result.
//
// tier 0 → 4 is how demanding the chunk is. Level 1 only uses tier 0.

export const CHUNKS = [
  // ── tier 0: short hops, single crates
  { id: 'easy-hops', tier: 0, tip: 'Short gaps: one tap clears them. Tap just before the edge.', roofs: [['S', 14, 0, [['c', 3, 5]]], ['S', 12, 0, []]] },
  { id: 'first-crate', tier: 0, tip: 'Crates are knee high. A single jump clears them.', roofs: [['S', 16, 0, [['low', 7], ['c', 11, 3]]]] },
  { id: 'coin-hop', tier: 0, tip: 'Coins over a gap follow the arc of a normal jump.', roofs: [['S*', 12, 0, [['c', 4, 4]]], ['S', 10, 0, []]] },
  { id: 'step-up', tier: 0, tip: 'A higher roof is still in reach of one jump. Jump a little earlier.', roofs: [['S', 12, 0.5, [['low', 6]]], ['S', 12, -0.5, [['c', 3, 4]]]] },
  { id: 'long-roof', tier: 0, tip: 'Two crates in a row: land, then jump again.', roofs: [['S', 22, 0, [['low', 5], ['c', 9, 3, 2], ['low', 15]]]] },
  { id: 'drop-down', tier: 0, tip: 'Dropping to a lower roof gives you extra air time.', roofs: [['S', 10, -1, [['c', 2, 3]]], ['S', 12, 0, [['low', 6]]]] },

  // ── tier 1: drones, medium gaps, steps
  { id: 'duck', tier: 1, tip: 'Drones hover at head height. Swipe down to slide under them.', roofs: [['M', 16, 0, [['drone', 6], ['c', 6, 3, 0.4]]]] },
  { id: 'gap-crate', tier: 1, tip: 'After a wide gap, a crate waits. Land, then jump straight away.', roofs: [['M*', 14, 0, [['low', 7]]], ['S', 10, 0, []]] },
  { id: 'stairs', tier: 1, tip: 'Climbing roofs: jump early on each step up.', roofs: [['S', 9, 0.6, []], ['S', 9, 0.6, [['c', 3, 3]]], ['M', 12, -1.2, [['low', 6]]]] },
  { id: 'drone-hop', tier: 1, tip: 'Slide under the drone, then get up in time to jump the crate.', roofs: [['S', 18, 0, [['drone', 5], ['low', 13]]]] },
  { id: 'wide-gap', tier: 1, tip: 'Medium gaps need a full jump from close to the edge.', roofs: [['M*', 12, 0, [['c', 4, 4]]], ['M', 12, 0, []]] },

  // ── tier 2: long gaps, tall stacks
  { id: 'big-leap', tier: 2, tip: 'Long gaps need the double jump: tap again at the top of the first jump.', roofs: [['L*', 14, 0, [['c', 5, 4]]]] },
  { id: 'tall-crates', tier: 2, tip: 'Tall stacks need the double jump. Jump close to them.', roofs: [['S', 18, 0, [['high', 8]]]] },
  { id: 'drone-pair', tier: 2, tip: 'Two drones: slide, stand up, slide again.', roofs: [['M', 22, 0, [['drone', 5], ['drone', 14]]]] },
  { id: 'climb', tier: 2, tip: 'A high roof across a gap: use both jumps.', roofs: [['M', 12, 1, [['low', 7]]], ['S', 12, 0.5, []]] },
  { id: 'leap-duck', tier: 2, tip: 'A drone guards the landing after a long jump. Swipe down as you land.', roofs: [['L', 18, 0, [['drone', 8]]]] },

  // ── tier 3: back-to-back gaps, mixed obstacles
  { id: 'double-gaps', tier: 3, tip: 'Three gaps in a row. Find a rhythm and keep the double jump for the long one.', roofs: [['M', 8, 0, []], ['L*', 10, 0, []], ['M', 10, 0, []]] },
  { id: 'mixed', tier: 3, tip: 'Crate, drone, stack: jump, slide, double jump.', roofs: [['M', 24, 0, [['low', 5], ['drone', 12], ['high', 19]]]] },
  { id: 'drop-duck', tier: 3, tip: 'A big drop with a drone below. Swipe down in the air to land and slide.', roofs: [['L', 14, -1.5, [['drone', 6]]]] },
  { id: 'high-step', tier: 3, tip: 'A higher roof with a stack on it: double jump onto the roof, then again over the stack.', roofs: [['M', 12, 1, [['high', 6]]]] },
  { id: 'coin-run', tier: 3, tip: 'The high coins are a jump away. Grab them, then clear the crate.', roofs: [['L*', 16, 0, [['c', 3, 4, 2.2], ['low', 9]]]] },

  // ── tier 4: gauntlets
  { id: 'gauntlet', tier: 4, tip: 'The gauntlet: crate, drone, crate, stack. Watch the next obstacle, not the runner.', roofs: [['M', 28, 0, [['low', 5], ['drone', 11], ['low', 17], ['high', 23]]]] },
  { id: 'island-hop', tier: 4, tip: 'Small islands and long gaps. Double jump every time and land early.', roofs: [['L', 7, 0, []], ['L', 7, 0.5, []], ['L', 10, -0.5, []]] },
  { id: 'drone-alley', tier: 4, tip: 'A drone right after a long gap, then another. Slide, rise, slide.', roofs: [['L', 18, 0, [['drone', 6], ['drone', 13]]], ['M', 10, 0, []]] },
  { id: 'up-and-over', tier: 4, tip: 'Up onto a stack, then down to a drone. Double jump, then slide as you land.', roofs: [['L', 14, 1, [['high', 7]]], ['M', 10, -1, [['drone', 5]]]] },
]

export const TIERS = 5
export const byTier = Array.from({ length: TIERS }, (_, t) => CHUNKS.filter(c => c.tier === t))
