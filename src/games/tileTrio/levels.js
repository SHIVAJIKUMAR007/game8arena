// Tile Trio levels: seeded generation, validation, difficulty and hints (the shared game-engine contract).
//
// Generation runs backwards from a solved board. The layout (which cells hold tiles on which layers) is drawn from the
// seed first. Then a random peel order is made: repeatedly take a random uncovered tile until the board is empty.
// Faces are dealt along that order in triples (three tiles of one type), so playing the peel order always clears the
// board and never needs more than a few tray slots. How tightly the triples interleave (`span`: 3, 6 or 9 tiles at a
// time) sets how full the tray gets, which is the game's pressure. validateLevel then proves the level is winnable
// with an independent search, not by trusting the generator.
//
// Difficulty follows the shared ramp (platform/engine.js). The ramp's target sets four things together: number of tile
// types, layer depth, tile count and tray pressure. Each is capped. Past LEVEL_COUNT the numbers stay at the caps and
// only the layout and deal change, so new variations keep coming at the maximum.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng } from '../../platform/rng'
import { MAX_SHUFFLES, TRAY_SIZE, buildCover, freeTiles, replay } from './logic'
import { solve } from './solver'

export const MIN_TYPES = 3
export const MAX_TYPES = 10
export const MIN_DEPTH = 2
export const MAX_DEPTH = 5
export const MIN_TILES = 18
export const MAX_TILES = 72
export const MAX_SPAN = 9
export const LEVEL_COUNT = 50
export const MAX_DIFFICULTY = 95
export const RAMP = { start: 5, end: MAX_DIFFICULTY, maxLevel: LEVEL_COUNT }

/** The ramp's target for a level, capped. */
export const targetDifficulty = level => clampDifficulty(rampTarget(level, RAMP), MAX_DIFFICULTY)

/** The four knobs for a level. Every one is monotonic in the level and capped. */
export function paramsFor(level) {
  const t = Math.min(1, Math.max(0, (targetDifficulty(level) - RAMP.start) / (RAMP.end - RAMP.start)))
  return {
    types: MIN_TYPES + Math.round(t * (MAX_TYPES - MIN_TYPES)),
    depth: MIN_DEPTH + Math.round(t * (MAX_DEPTH - MIN_DEPTH)),
    tiles: MIN_TILES + 3 * Math.round((t * (MAX_TILES - MIN_TILES)) / 3),
    span: 3 * (1 + Math.min(2, Math.floor(t * 2.999))),
  }
}

/** This game's own difficulty: 5 for the easiest level, up to MAX_DIFFICULTY. */
export function evaluateDifficulty(ls) {
  const tiles = Array.isArray(ls?.tiles) ? ls.tiles : []
  if (!tiles.length) return 0
  const types = new Set(tiles.map(t => t.type)).size
  const depth = Math.max(...tiles.map(t => t.z)) + 1
  const span = Number(ls.span) || 3
  const part = (v, lo, hi, w) => (w * (Math.min(hi, Math.max(lo, v)) - lo)) / (hi - lo)
  const score = 5 + part(types, MIN_TYPES, MAX_TYPES, 22) + part(depth, MIN_DEPTH, MAX_DEPTH, 22) +
    part(tiles.length, MIN_TILES, MAX_TILES, 30) + part(span, 3, MAX_SPAN, 16)
  return clampDifficulty(score, MAX_DIFFICULTY)
}

/** Candidate cells for one layer: odd layers sit half a tile off, higher layers pull in from the edges. */
function cells(z, cols, rows) {
  const W = cols * 2, H = rows * 2
  const o = z & 1, s = z >> 1
  const out = []
  for (let y = o + 2 * s; y <= H - 2 - o - 2 * s; y += 2) {
    for (let x = o + 2 * s; x <= W - 2 - o - 2 * s; x += 2) out.push({ x, y, z })
  }
  return out
}

/** Chooses which cells hold tiles, or null when the board is too small for `count` tiles. */
function layout(rng, count, depth, cols, rows) {
  const layers = Array.from({ length: depth }, (_, z) => rng.shuffle(cells(z, cols, rows)))
  const n = layers.map(l => Math.min(l.length, 3))
  let left = count - n.reduce((t, v) => t + v, 0)
  if (left < 0) return null
  const weight = z => Math.pow(0.8, z) * layers[z].length
  while (left > 0) {
    const open = layers.map((l, z) => z).filter(z => n[z] < layers[z].length)
    if (!open.length) return null
    let r = rng.next() * open.reduce((t, z) => t + weight(z), 0)
    let pick = open[open.length - 1]
    for (const z of open) { r -= weight(z); if (r <= 0) { pick = z; break } }
    n[pick]++
    left--
  }
  const spots = layers.flatMap((l, z) => l.slice(0, n[z]))
  spots.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)
  return spots.map((s, id) => ({ id, x: s.x, y: s.y, z: s.z }))
}

/** A random order that empties the board, always taking an uncovered tile. */
function peelOrder(rng, tiles, above) {
  const gone = new Set()
  const order = []
  while (order.length < tiles.length) {
    const id = rng.pick(freeTiles(above, gone))
    gone.add(id)
    order.push(id)
  }
  return order
}

/** Deals types along the peel order, `span` tiles (span / 3 triples) at a time. */
function deal(rng, order, types, span) {
  const triples = order.length / 3
  let deck = rng.shuffle(Array.from({ length: types }, (_, t) => t))
  while (deck.length < triples) deck.push(rng.int(0, types - 1))
  deck = rng.shuffle(deck.slice(0, triples))
  const out = new Array(order.length)
  let d = 0
  for (let k = 0; k < order.length; k += span) {
    const size = Math.min(span, order.length - k)
    const labels = []
    for (let j = 0; j < size / 3; j++) { const t = deck[d++]; labels.push(t, t, t) }
    rng.shuffle(labels)
    for (let j = 0; j < size; j++) out[order[k + j]] = labels[j]
  }
  return out
}

const cache = new Map()

/**
 * Deterministic level for a seed and level number.
 * @param {string|number} seed
 * @param {{ level?: number }} [config]
 */
export function generateLevel(seed, config = {}) {
  const level = Math.max(1, Math.floor(Number(config.level)) || 1)
  const key = `${seed}|${level}`
  if (cache.has(key)) return cache.get(key)

  const rng = createRng(`${seed}:tiles:${level}`)
  const p = paramsFor(level)
  let cols = p.tiles <= 30 ? 4 : p.tiles <= 54 ? 5 : 6
  let rows = p.tiles <= 24 ? 5 : p.tiles <= 42 ? 6 : p.tiles <= 60 ? 7 : 8
  let spots = layout(rng, p.tiles, p.depth, cols, rows)
  while (!spots && (cols < 7 || rows < 9)) {
    cols = Math.min(7, cols + 1)
    rows = Math.min(9, rows + 1)
    spots = layout(rng, p.tiles, p.depth, cols, rows)
  }
  const above = buildCover(spots)
  const order = peelOrder(rng, spots, above)
  const types = deal(rng, order, p.types, p.span)
  const tiles = spots.map(s => Object.freeze({ ...s, type: types[s.id] }))

  const ls = {
    id: key, seed: String(seed), level, cols, rows, tiles, above, span: p.span,
    typeCount: p.types, trayMax: TRAY_SIZE, shuffles: MAX_SHUFFLES, solution: order, target: targetDifficulty(level),
  }
  ls.difficulty = evaluateDifficulty(ls)
  const frozen = Object.freeze(ls)
  if (cache.size > 200) cache.clear()
  cache.set(key, frozen)
  return frozen
}

/**
 * Checks a level: shape, caps, whole triples of every type, and a search that wins from the start.
 * The stored `solution` (the generator's own order) must also replay to a clear board.
 */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object' || !Array.isArray(ls.tiles)) return { ok: false, errors: ['level must have tiles'] }
  const errors = []
  const { tiles } = ls
  const n = tiles.length
  if (n < 3 || n % 3 !== 0) errors.push('tile count must be a positive multiple of 3')
  if (n > MAX_TILES) errors.push('too many tiles')
  if (tiles.some((t, i) => t.id !== i || !Number.isInteger(t.x) || !Number.isInteger(t.y) || !Number.isInteger(t.z) || !Number.isInteger(t.type) || t.type < 0)) {
    errors.push('tiles need ids in order, whole-number cells and a type')
  }
  if (errors.length) return { ok: false, errors }
  const counts = new Map()
  tiles.forEach(t => counts.set(t.type, (counts.get(t.type) || 0) + 1))
  if ([...counts.values()].some(c => c % 3)) errors.push('every type needs a multiple of 3 tiles')
  if (counts.size > MAX_TYPES) errors.push('too many types')
  if (Math.max(...tiles.map(t => t.z)) + 1 > MAX_DEPTH) errors.push('too many layers')
  const keys = new Set(tiles.map(t => `${t.x},${t.y},${t.z}`))
  if (keys.size !== n) errors.push('two tiles share a cell')
  if (!(evaluateDifficulty(ls) <= MAX_DIFFICULTY)) errors.push('difficulty above the cap')
  if (errors.length) return { ok: false, errors }

  const res = solve(ls, { budget: 400000 })
  if (res.status !== 'solved') errors.push(res.status === 'budget' ? 'search could not prove the level winnable' : 'level cannot be won')
  if (Array.isArray(ls.solution)) {
    const above = ls.above || buildCover(tiles)
    const gone = new Set()
    const legal = ls.solution.every(id => {
      const free = !gone.has(id) && above[id]?.every(j => gone.has(j))
      gone.add(id)
      return free
    })
    const r = replay(tiles.map(t => t.type), ls.solution)
    if (!legal || gone.size !== n || r.full >= 0 || r.tray.length) errors.push('stored solution does not clear the board')
  }
  return { ok: errors.length === 0, errors }
}

/** A full winning pick order from the start (ids), or null. */
export function getSolution(ls) {
  if (Array.isArray(ls?.solution)) return ls.solution.slice()
  return solve(ls).order
}

/**
 * The next tile to pick, given the picks made so far (levelState.picks, optional) and the current faces
 * (levelState.tiles). When the position can no longer be won, it says so and points at a tile that at least matches.
 * @returns {{ tile: number|null, winnable: boolean, text: string } | null} null when the board is already clear
 */
export function getHint(ls) {
  if (!ls?.tiles) return null
  const picks = ls.picks || []
  const types = ls.tiles.map(t => t.type)
  const r = replay(types, picks)
  if (r.picked.size === ls.tiles.length) return null
  const res = solve(ls, { picks, types, budget: 60000 })
  if (res.status === 'solved' && res.order.length) {
    const id = res.order[0]
    const held = r.tray.filter(j => types[j] === types[id]).length
    const text = held === 2 ? 'This tile makes a trio.' : held === 1 ? 'This one pairs with a tile already in the tray.' : 'Start with this tile.'
    return { tile: id, winnable: true, text }
  }
  const above = ls.above || buildCover(ls.tiles)
  const free = freeTiles(above, r.picked)
  const mate = free.find(id => r.tray.some(j => types[j] === types[id]))
  return {
    tile: mate ?? null,
    winnable: false,
    text: res.status === 'budget' ? 'No sure path found. Try a shuffle or undo.' : 'This pile can no longer be cleared. Undo a few picks or shuffle.',
  }
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getSolution, getHint }, 'Tile Trio engine')
