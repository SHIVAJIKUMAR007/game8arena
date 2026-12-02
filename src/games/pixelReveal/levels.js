// Pixel Reveal levels: seeded generation, validation, difficulty and hints (the shared game-engine contract).
//
// Difficulty follows the shared ramp (platform/engine.js). The ramp's target sets the grid size, from 5×5 at level 1
// to the 15×15 cap at LEVEL_COUNT, never growing by more than one row and column between neighbouring levels. A
// level is either a curated picture of that size (art.js) or a seeded, mirror-symmetric pattern. Either way the line
// solver must fill the whole grid from the clues alone, which proves the answer is unique and needs no guessing.
// Past LEVEL_COUNT every level is 15×15 and new patterns keep coming at the cap.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng, hashString } from '../../platform/rng'
import { ART, artBySize, artColors, artSolution } from './art'
import { EMPTY, FILLED, UNKNOWN, cluesFor, lineClue, nextDeduction, solveGrid } from './solver'

export const MIN_SIZE = 5
export const MAX_SIZE = 15
export const LEVEL_COUNT = 40
export const MAX_DIFFICULTY = 95
export const RAMP = { start: 6, end: MAX_DIFFICULTY, maxLevel: LEVEL_COUNT }

/** The ramp's target for a level, capped. */
export const targetDifficulty = level => clampDifficulty(rampTarget(level, RAMP), MAX_DIFFICULTY)

/** Grid size for a level: 5 at level 1, 15 from LEVEL_COUNT on. */
export function sizeFor(level) {
  const t = (targetDifficulty(level) - RAMP.start) / (RAMP.end - RAMP.start)
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, MIN_SIZE + Math.round(t * (MAX_SIZE - MIN_SIZE))))
}

// Colour schemes for generated patterns, from the centre outward.
const SCHEMES = [
  { name: 'Ember', colors: ['#ffd166', '#f5821f', '#d9442c', '#8c2a1c'] },
  { name: 'Lagoon', colors: ['#c9f2ff', '#17b8c9', '#3e7bfa', '#24407a'] },
  { name: 'Meadow', colors: ['#f2e863', '#8bc34a', '#2f9e5a', '#1f5c3a'] },
  { name: 'Dusk', colors: ['#ffc4e1', '#c74ad6', '#7b4ad6', '#3a2a6a'] },
  { name: 'Berry', colors: ['#ffd1dc', '#ff6fa3', '#d42c3c', '#6a1a3a'] },
  { name: 'Sunset', colors: ['#fff1a8', '#f2c300', '#f5821f', '#c43a5a'] },
]
const SHAPES = ['totem', 'emblem', 'crest', 'mask', 'glyph', 'lantern', 'beetle', 'moth', 'rune', 'crystal']

/** Reflect the left half of a grid onto the right. */
function mirror(s, n) {
  for (let r = 0; r < n; r++) for (let c = 0; c < n >> 1; c++) s[r * n + (n - 1 - c)] = s[r * n + c]
  return s
}

/** One smoothing step: a cell is filled when most of its 3×3 neighbourhood is. Turns noise into shapes. */
function smooth(s, n) {
  const out = s.slice()
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let count = 0
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const y = r + dr, x = c + dc
        if (y >= 0 && y < n && x >= 0 && x < n) count += s[y * n + x]
      }
      out[r * n + c] = count >= 5 ? 1 : count <= 3 ? 0 : s[r * n + c]
    }
  }
  return out
}

/**
 * A seeded, mirror-symmetric pattern that line logic can solve. Where the solver gets stuck, one undecided cell
 * (and its mirror) is flipped and the pattern is checked again, which settles in a few rounds.
 */
export function generatePattern(n, rng) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const density = 0.5 + rng.next() * 0.14
    let s = new Array(n * n).fill(0)
    for (let i = 0; i < s.length; i++) s[i] = rng.next() < density ? 1 : 0
    s = mirror(smooth(mirror(s, n), n), n)
    const fill = s.reduce((t, v) => t + v, 0) / s.length
    if (fill < 0.3 || fill > 0.8) continue
    for (let round = 0; round < 120; round++) {
      const res = solveGrid(cluesFor(s, n), n)
      if (res.solved) return { solution: s, passes: res.passes }
      const open = []
      res.grid.forEach((v, i) => { if (v === UNKNOWN) open.push(i) })
      const i = rng.pick(open)
      const r = Math.floor(i / n), c = i % n
      s[i] = 1 - s[i]
      s[r * n + (n - 1 - c)] = s[i]
    }
  }
  // Practically unreachable; a full frame is always solvable.
  const s = new Array(n * n).fill(0).map((_, i) => {
    const r = Math.floor(i / n), c = i % n
    return r === 0 || c === 0 || r === n - 1 || c === n - 1 ? 1 : 0
  })
  return { solution: s, passes: solveGrid(cluesFor(s, n), n).passes }
}

function patternColors(solution, n, scheme) {
  const mid = (n - 1) / 2
  const maxD = Math.hypot(mid, mid) || 1
  return solution.map((v, i) => {
    if (!v) return null
    const d = Math.hypot(Math.floor(i / n) - mid, (i % n) - mid) / maxD
    return scheme.colors[Math.min(scheme.colors.length - 1, Math.floor(d * scheme.colors.length))]
  })
}

/** This game's own difficulty: mostly grid size, plus how many solver sweeps the clues need. 0…MAX_DIFFICULTY. */
export function evaluateDifficulty(ls) {
  const n = Number(ls?.n)
  if (!Number.isFinite(n) || n < 1) return 0
  const size = (80 * (Math.min(MAX_SIZE, n) - MIN_SIZE)) / (MAX_SIZE - MIN_SIZE)
  const logic = Math.min(15, Math.max(0, (Number(ls.passes) || 1) - 1) * 2.5)
  return clampDifficulty(size + logic, MAX_DIFFICULTY)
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

  const rng = createRng(`${seed}:pixel:${level}`)
  const n = sizeFor(level)
  const target = targetDifficulty(level)
  const pictures = artBySize(n)
  const useArt = pictures.length > 0 && rng.next() < (level <= LEVEL_COUNT ? 0.8 : 0.3)

  let base
  if (useArt) {
    const art = pictures[(hashString(String(seed)) + level) % pictures.length]
    const solution = artSolution(art)
    base = { kind: 'art', artId: art.id, name: art.name, solution, colors: artColors(art), passes: solveGrid(cluesFor(solution, n), n).passes }
  } else {
    const scheme = rng.pick(SCHEMES)
    const { solution, passes } = generatePattern(n, rng)
    base = { kind: 'pattern', artId: null, name: `${scheme.name} ${rng.pick(SHAPES)}`, solution, colors: patternColors(solution, n, scheme), passes }
  }

  const ls = { id: key, seed: String(seed), level, n, ...base, clues: cluesFor(base.solution, n), target }
  ls.difficulty = evaluateDifficulty(ls)
  const frozen = Object.freeze(ls)
  if (cache.size > 200) cache.clear()
  cache.set(key, frozen)
  return frozen
}

const sameClue = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])

/** Checks a level: shape, clues that match the picture, a size within the cap, and a unique, guess-free answer. */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object') return { ok: false, errors: ['level must be an object'] }
  const errors = []
  const { n, solution, clues } = ls
  if (!Number.isInteger(n) || n < MIN_SIZE || n > MAX_SIZE) errors.push(`size must be ${MIN_SIZE} to ${MAX_SIZE}`)
  if (!Array.isArray(solution) || solution.length !== n * n || solution.some(v => v !== 0 && v !== 1)) errors.push('solution must be n×n cells of 0 or 1')
  if (!clues || !Array.isArray(clues.rows) || !Array.isArray(clues.cols)) errors.push('missing clues')
  if (errors.length) return { ok: false, errors }
  if (!solution.includes(1)) errors.push('picture is empty')
  const real = cluesFor(solution, n)
  if (!real.rows.every((c, i) => sameClue(c, clues.rows[i] || [])) || !real.cols.every((c, i) => sameClue(c, clues.cols[i] || []))) {
    errors.push('clues do not match the picture')
  } else {
    const res = solveGrid(clues, n)
    if (!res.solved) errors.push('clues need guessing: line logic cannot finish the grid')
    else if (res.grid.some((v, i) => (v === FILLED ? 1 : 0) !== solution[i])) errors.push('clues lead to a different picture')
  }
  if (!(evaluateDifficulty(ls) <= MAX_DIFFICULTY)) errors.push('difficulty above the cap')
  return { ok: errors.length === 0, errors }
}

/** The finished picture: 0/1 per cell. */
export const getSolution = ls => (ls?.solution ? ls.solution.slice() : null)

/** What the player's marks tell the solver. Wrong ✕ marks are ignored so a hint is never built on a mistake. */
export function knownFromMarks(ls, marks) {
  return ls.solution.map((v, i) => {
    const m = marks?.[i]
    if (m === 1 && v === 1) return FILLED
    if ((m === 2 || m === 3) && v === 0) return EMPTY
    return UNKNOWN
  })
}

/**
 * One cell the clues prove, given the player's marks (levelState.marks, optional), and the line that proves it.
 * @returns {{ cell: number, fill: boolean, line: { type: 'row'|'col', index: number }, text: string } | null}
 */
export function getHint(ls) {
  if (!ls?.solution) return null
  const known = knownFromMarks(ls, ls.marks)
  if (known.every((v, i) => ls.solution[i] === 0 || v === FILLED)) return null // solved
  let d = nextDeduction(ls.clues, ls.n, known)
  if (!d) {
    const cell = ls.solution.findIndex((v, i) => v === 1 && known[i] !== FILLED)
    d = { cell, value: FILLED, line: { type: 'row', index: Math.floor(cell / ls.n) } }
  }
  const clue = d.line.type === 'row' ? ls.clues.rows[d.line.index] : ls.clues.cols[d.line.index]
  const where = `${d.line.type === 'row' ? 'Row' : 'Column'} ${d.line.index + 1}`
  const fill = d.value === FILLED
  return {
    cell: d.cell,
    fill,
    line: d.line,
    text: `${where} (clue ${clue.length ? clue.join(' ') : '0'}) can only fit one way here, so this square is ${fill ? 'filled' : 'empty'}.`,
  }
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getSolution, getHint }, 'Pixel Reveal engine')

export { ART, lineClue }
