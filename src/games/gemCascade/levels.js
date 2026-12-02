// Gem Cascade levels: seeded generation, validation, the game's own difficulty evaluator and hints.
//
// Difficulty follows the shared ramp (platform/engine.js): level 1 sits at 6 out of 100 and the target rises
// smoothly to MAX_DIFFICULTY at level MAX_LEVEL, then stays there while the seed keeps changing the layout, the
// goal and the colours. A level's difficulty is built from three parts:
//   colours          4 up to 5 (target 40+) and 6 (target 70+)                          weight 30
//   obstacles        none until target 15, then up to 35% of the board in ice and stone  weight 30
//   move pressure    goal size against the move budget                                   weight 40
// Colours come in steps, so the move budget absorbs each step: on the level that adds a colour, the budget grows,
// and the evaluated difficulty keeps tracking the smooth target with no jump between neighbouring levels.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng } from '../../platform/rng'
import { COLOR_NAMES, MAX_COLORS, bestMove, cloneCells, colOf, fillColors, findMoves, hasMatch, rowOf } from './logic'

export const N = 8
export const MAX_LEVEL = 40
export const MAX_DIFFICULTY = 90
export const MAX_DENSITY = 0.35
export const RAMP = { start: 6, end: MAX_DIFFICULTY, maxLevel: MAX_LEVEL }
const MAX_STONES = 12

/** Gems of the goal type a typical move earns, used to size the move budget. */
export const rateFor = (goal, colors) => (goal.type === 'collect' ? 3.2 / colors : goal.type === 'ice' ? 0.5 : 0.45)
const norm = (v, lo, hi) => Math.min(1, Math.max(0, (v - lo) / (hi - lo)))

export const targetDifficulty = level => clampDifficulty(rampTarget(level, RAMP), MAX_DIFFICULTY)

/** Colours for a target difficulty. */
export const colorsFor = d => (d < 40 ? 4 : d < 70 ? 5 : 6)

/**
 * @param {string|number} seed
 * @param {{ level?: number }} [config]
 */
export function generateLevel(seed, config = {}) {
  const level = Math.max(1, Math.floor(Number(config.level)) || 1)
  const key = `${seed}|${level}`
  const rng = createRng(key)
  const d = targetDifficulty(level)
  const t = (d - RAMP.start) / (MAX_DIFFICULTY - RAMP.start)
  const colors = colorsFor(d)
  const cn = (colors - 4) / 2
  const dn = norm(d, 15, 90)
  const n = N

  // Obstacles: an even count, placed on the left half and mirrored, so layouts look designed.
  let obstacles = 2 * Math.round((MAX_DENSITY * dn * n * n) / 2)
  let type = 'collect'
  if (level > 3 && obstacles >= 8) type = rng.pick(['collect', 'ice', 'ice', 'stone'])
  if (type === 'stone' && d < 35) type = 'ice'
  const stoneShare = d < 35 ? 0 : type === 'stone' ? 0.7 : type === 'ice' ? 0.25 : 0.25 + rng.next() * 0.3
  let stones = Math.min(MAX_STONES, 2 * Math.round((obstacles * stoneShare) / 2))
  const ice = obstacles - stones

  const cells = Array.from({ length: n * n }, () => ({ gem: null, ice: false, stone: false }))
  const half = []
  for (let r = 0; r < n; r++) for (let c = 0; c < n / 2; c++) half.push(r * n + c)
  rng.shuffle(half)
  const mirror = i => rowOf(n, i) * n + (n - 1 - colOf(n, i))
  half.slice(0, stones / 2).forEach(i => { cells[i].stone = true; cells[mirror(i)].stone = true })
  half.slice(stones / 2, (stones + ice) / 2).forEach(i => { cells[i].ice = true; cells[mirror(i)].ice = true })
  obstacles = stones + ice

  // Goal and move budget: the budget is solved from the target, so the evaluator lands on it.
  let goal
  if (type === 'ice') goal = { type, need: Math.min(ice, Math.round(4 + 10 * t)) }
  else if (type === 'stone') goal = { type, need: Math.min(stones, Math.round(3 + 9 * t)) }
  else goal = { type, color: level === 1 ? 0 : rng.int(0, colors - 1), need: Math.round(12 + 8 * t) }
  const density = obstacles / (n * n) / MAX_DENSITY
  const pn = Math.min(1, Math.max(0, (d - 30 * cn - 30 * Math.min(1, density)) / 40))
  const pressure = 0.55 + 0.45 * pn
  const moves = Math.max(8, Math.round(goal.need / (rateFor(goal, colors) * pressure)))

  // Fill: no match on the board and at least one legal swap. Retries are seeded too.
  const targets = cells.map((c, i) => (c.stone ? -1 : i)).filter(i => i >= 0)
  let nextId = 0
  for (let attempt = 0; attempt < 200; attempt++) {
    targets.forEach(i => { cells[i].gem = null })
    nextId = fillColors(cells, n, targets, colors, createRng(`${key}|fill${attempt}`), 0)
    if (!hasMatch(cells, n) && findMoves(cells, n).length) break
  }

  return {
    id: key,
    seed: key,
    level,
    n,
    colors,
    cells,
    goal,
    moves,
    difficulty: d,
    nextId,
    refills: 0,
    shuffles: 0,
  }
}

/** Checks a level against the rules: safe to call on anything, never throws. */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object' || !Array.isArray(ls.cells)) return { ok: false, errors: ['level must be an object with cells'] }
  const errors = []
  const { n, cells, colors, goal } = ls
  if (!Number.isInteger(n) || cells.length !== n * n) errors.push('cells must be n × n')
  if (!(colors >= 4 && colors <= MAX_COLORS)) errors.push('colours must be 4 to 6')
  if (!(ls.moves > 0)) errors.push('move budget must be positive')
  if (errors.length) return { ok: false, errors }
  const stones = cells.filter(c => c.stone).length
  const ice = cells.filter(c => c.ice).length
  if ((stones + ice) / (n * n) > MAX_DENSITY + 1e-9) errors.push('obstacles above 35%')
  if (cells.some(c => !c.stone && !c.gem)) errors.push('every open cell needs a gem')
  if (cells.some(c => c.stone && c.gem)) errors.push('stones hold no gem')
  if (cells.some(c => c.gem && (c.gem.color >= colors || c.gem.color < -1))) errors.push('gem colour out of range')
  if (hasMatch(cells, n)) errors.push('the board starts with a match')
  if (!findMoves(cells, n).length) errors.push('no legal swap')
  if (!goal || !['collect', 'ice', 'stone'].includes(goal.type) || !(goal.need > 0)) errors.push('goal must be collect, ice or stone with a positive count')
  else if (goal.type === 'ice' && goal.need > ice) errors.push('not enough ice for the goal')
  else if (goal.type === 'stone' && goal.need > stones) errors.push('not enough stone for the goal')
  else if (goal.type === 'collect' && !(goal.color >= 0 && goal.color < colors)) errors.push('goal colour not on the board')
  if (evaluateDifficulty(ls) > MAX_DIFFICULTY) errors.push('difficulty above the cap')
  return { ok: errors.length === 0, errors }
}

/** This game's difficulty evaluator, read from the level itself (0..MAX_DIFFICULTY). */
export function evaluateDifficulty(ls) {
  if (!ls || !Array.isArray(ls.cells) || !ls.goal || !(ls.moves > 0)) return 0
  const cn = norm(ls.colors, 4, 6)
  const obstacles = ls.cells.filter(c => c.stone || c.ice).length
  const dn = norm(obstacles / ls.cells.length, 0, MAX_DENSITY)
  const pressure = ls.goal.need / (ls.moves * rateFor(ls.goal, ls.colors))
  const pn = norm(pressure, 0.55, 1)
  return clampDifficulty(30 * cn + 30 * dn + 40 * pn, MAX_DIFFICULTY)
}

/** A legal swap to try: { from, to }, or null. Works on a fresh level or a game in progress. */
export function getHint(ls) {
  if (!ls || !Array.isArray(ls.cells) || !ls.goal) return null
  const move = bestMove({ movesLeft: 1, done: 0, refills: 0, nextId: 1e6, shuffles: 0, ...ls, cells: cloneCells(ls.cells) })
  return move ? { from: move[0], to: move[1] } : null
}

/** Goal text for the HUD and screen readers. */
export function describeGoal(goal) {
  if (goal.type === 'collect') return `Collect ${goal.need} ${COLOR_NAMES[goal.color]}`
  if (goal.type === 'ice') return `Break ${goal.need} ice`
  return `Break ${goal.need} stone`
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getHint }, 'Gem Cascade engine')
