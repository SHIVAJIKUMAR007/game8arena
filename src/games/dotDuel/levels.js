// Dot Duel levels: seeded generation, validation, difficulty and hints (the shared game-engine contract).
//
// Difficulty follows the shared ramp (platform/engine.js). The ramp's target sets three things together:
//   - the board, from 2×2 boxes at level 1 to the 7×7 cap (never more than one row and column per level),
//   - the computer, easy then medium then hard,
//   - how many lines are already drawn, a third of the board at the start and a few at the cap.
// From LEVEL_COUNT on every level is 7×7 against the hard computer, with new seeded starting lines each time, so
// the game keeps producing fresh levels at the cap and never goes beyond it.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng } from '../../platform/rng'
import { exactValue, exactMoves, SEARCH_LIMIT, suggestMove } from './ai'
import { createState, edgeCount, geometry } from './logic'

export const MIN_N = 2
export const MAX_N = 7
export const LEVEL_COUNT = 30
export const MAX_DIFFICULTY = 95
export const RAMP = { start: 5, end: 90, maxLevel: LEVEL_COUNT }
export const TIERS = ['easy', 'medium', 'hard']
const FILL_START = 0.3
const FILL_END = 0.08
/** A starting position must not be lost for the player who moves first by more than this many boxes with perfect play. */
export const FAIR_MIN = -1

/** The ramp's target for a level, capped. */
export const targetDifficulty = level => clampDifficulty(rampTarget(level, RAMP), MAX_DIFFICULTY)

/** 0 at level 1 up to 1 at the cap. */
const progressOf = level => (targetDifficulty(level) - RAMP.start) / (RAMP.end - RAMP.start)

/** Boxes per side for a level: 2 at level 1, 7 from LEVEL_COUNT on. */
export const sizeFor = level => Math.min(MAX_N, Math.max(MIN_N, MIN_N + Math.round(progressOf(level) * (MAX_N - MIN_N))))

/** Computer tier for a level. */
export function tierFor(level) {
  const t = progressOf(level)
  return t < 0.34 ? 'easy' : t < 0.6 ? 'medium' : 'hard'
}

/** Share of the lines that start already drawn. */
export const fillFor = level => FILL_START + (FILL_END - FILL_START) * progressOf(level)

/** This game's own difficulty: board size, computer strength and how few lines are pre-drawn. 0…MAX_DIFFICULTY. */
export function evaluateDifficulty(ls) {
  const n = Number(ls?.n)
  if (!Number.isFinite(n) || n < 1) return 0
  const size = 62 * ((Math.min(MAX_N, Math.max(MIN_N, n)) - MIN_N) / (MAX_N - MIN_N))
  const tier = 24 * (Math.max(0, TIERS.indexOf(ls.tier)) / (TIERS.length - 1))
  const E = edgeCount(Math.round(n))
  const fill = Math.min(1, (Array.isArray(ls.pre) ? ls.pre.length : 0) / E)
  const open = 10 * Math.min(1, Math.max(0, 1 - fill / FILL_START))
  return clampDifficulty(size + tier + open, MAX_DIFFICULTY)
}

/** Highest number of sides a box may start with, so a starting line never takes a box or hands one over. */
const START_SIDES = 2

/** Seeded starting lines: no box gets more than START_SIDES sides. */
function pickLines(n, count, rng) {
  const g = geometry(n)
  const sides = new Array(n * n).fill(0)
  const pre = []
  for (const e of rng.shuffle(Array.from({ length: g.E }, (_, i) => i))) {
    if (pre.length >= count) break
    if (g.edgeBoxes[e].some(b => sides[b] >= START_SIDES)) continue
    pre.push(e)
    for (const b of g.edgeBoxes[e]) sides[b]++
  }
  return pre.sort((a, b) => a - b)
}

/** Fair when the player who moves first is not lost by more than FAIR_MIN with perfect play. Large boards are not solved. */
export function isFair(n, pre) {
  const v = exactValue(createState(n, pre), Math.min(SEARCH_LIMIT, 14))
  return v === null || v >= FAIR_MIN
}

const cache = new Map()

/**
 * Deterministic level for a seed and level number.
 * @param {string|number} seed
 * @param {{ level?: number }} [config]
 * @returns {{ id: string, seed: string, level: number, n: number, tier: string, pre: number[], target: number, difficulty: number }}
 */
export function generateLevel(seed, config = {}) {
  const level = Math.max(1, Math.floor(Number(config.level)) || 1)
  const key = `${seed}|${level}`
  if (cache.has(key)) return cache.get(key)

  const rng = createRng(`${seed}:dots:${level}`)
  const n = sizeFor(level)
  const E = edgeCount(n)
  const want = Math.round(E * fillFor(level))
  let pre = []
  for (let attempt = 0; attempt < 24; attempt++) {
    const count = Math.max(0, want - Math.floor(attempt / 6)) // after a few misses, ask for fewer lines
    const lines = pickLines(n, count, rng)
    if (isFair(n, lines)) { pre = lines; break }
  }

  const ls = { id: key, seed: String(seed), level, n, tier: tierFor(level), pre, target: targetDifficulty(level) }
  ls.difficulty = evaluateDifficulty(ls)
  const frozen = Object.freeze(ls)
  if (cache.size > 200) cache.clear()
  cache.set(key, frozen)
  return frozen
}

/** Checks a level: board size, tier, starting lines that take or offer nothing, fairness, and the difficulty cap. */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object') return { ok: false, errors: ['level must be an object'] }
  const errors = []
  const { n, tier, pre } = ls
  if (!Number.isInteger(n) || n < MIN_N || n > MAX_N) errors.push(`size must be ${MIN_N} to ${MAX_N}`)
  if (!TIERS.includes(tier)) errors.push('tier must be easy, medium or hard')
  if (!Array.isArray(pre)) errors.push('pre must be a list of lines')
  if (errors.length) return { ok: false, errors }
  const g = geometry(n)
  const sides = new Array(n * n).fill(0)
  const seen = new Set()
  for (const e of pre) {
    if (!Number.isInteger(e) || e < 0 || e >= g.E) { errors.push(`line ${e} is not on the board`); continue }
    if (seen.has(e)) { errors.push(`line ${e} is listed twice`); continue }
    seen.add(e)
    for (const b of g.edgeBoxes[e]) sides[b]++
  }
  if (sides.some(v => v > START_SIDES)) errors.push('a starting line leaves a box with three sides')
  if (!errors.length && !isFair(n, pre)) errors.push('the starting position is lost for the first player')
  if (!(evaluateDifficulty(ls) <= MAX_DIFFICULTY)) errors.push('difficulty above the cap')
  return { ok: errors.length === 0, errors }
}

/**
 * The best first move of a level for the player who starts, with its exact value, or null when the board is too
 * big to solve. `value` is boxes gained minus boxes lost with perfect play from both sides.
 */
export function getSolution(ls) {
  if (!ls || !Number.isInteger(ls.n)) return null
  const moves = exactMoves(createState(ls.n, ls.pre || []))
  return moves ? { edge: moves[0].edge, value: moves[0].value } : null
}

/**
 * Advice for the current position. `levelState.state` is the live game state (the Board passes it in); without it
 * the hint is for the starting position.
 * @returns {{ edge: number, text: string } | null}
 */
export function getHint(ls) {
  if (!ls) return null
  const state = ls.state || createState(ls.n, ls.pre || [])
  return suggestMove(state)
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getSolution, getHint }, 'Dot Duel engine')
