// Word Ladder Climb levels: seeded generation, validation, difficulty and hints (the shared game-engine contract).
//
// A level is a start word and a target word with a known shortest path between them. Three things set how hard it is:
// the word length (3 to 5 letters), the shortest path length (3 steps up to MAX_STEPS) and how rare the start and
// target words are (three familiarity bands). The shared ramp (platform/engine.js) gives a target difficulty for
// every level, and the generator picks the settings whose own difficulty score lands closest to it, so neighbouring
// levels never jump. Level 1 is a 3-step ladder between everyday three-letter words. From LEVEL_COUNT on the target
// stays at the cap and every level is a fresh seeded variation at that difficulty.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng } from '../../platform/rng'
import { bandOf, bandsOfLength, changedIndex, distancesFrom, isWord, neighbours, normalize, shortestPath, stepsToward } from './graph'

export const MIN_STEPS = 3
export const MAX_STEPS = 7
export const LEVEL_COUNT = 45
export const MAX_DIFFICULTY = 95
export const RAMP = { start: 0, end: 84, maxLevel: LEVEL_COUNT }

/** Extra steps beyond the shortest path that are free of charge, then one lost life for every GRACE_STEPS more. */
export const GRACE_STEPS = 3
export const MAX_LOSSES = 2

/** Lives a player has lost for taking `steps` steps on a ladder with a shortest path of `par`. 0 to MAX_LOSSES. */
export function lossesFor(steps, par) {
  const extra = Number(steps) - Number(par)
  if (!(extra >= GRACE_STEPS)) return 0
  return Math.min(MAX_LOSSES, Math.floor(extra / GRACE_STEPS))
}

/** The ramp's target difficulty for a level, capped. */
export const targetDifficulty = level => clampDifficulty(rampTarget(level, RAMP), MAX_DIFFICULTY)

// Band pairs for the start and target words: both everyday … both less common, with mixed pairs between.
const BAND_PAIRS = [[1, 1], [1, 2], [2, 2], [2, 3], [3, 3]]
const NOMINAL_BRANCHING = 5 // the branching part of the score averages about this, so settings aim a bit lower

/** Every combination the generator can build, with the difficulty its settings alone are worth. */
export const SETTINGS = []
for (const length of [3, 4, 5]) {
  for (let steps = MIN_STEPS; steps <= MAX_STEPS; steps++) {
    for (const bands of BAND_PAIRS) {
      SETTINGS.push({ length, steps, bands, nominal: 12 * (length - 3) + 10 * (steps - MIN_STEPS) + 10 * ((bands[0] + bands[1]) / 2 - 1) })
    }
  }
}

/**
 * This game's own difficulty score, 0…MAX_DIFFICULTY: word length (up to 24), path length (up to 40), how rare the
 * start and target words are (up to 20) and how few ways out the words on the path have (up to 10).
 * @param {{ start: string, goal: string, solution: string[] }} ls
 */
export function evaluateDifficulty(ls) {
  const path = Array.isArray(ls?.solution) ? ls.solution : []
  const length = String(ls?.start ?? '').length
  if (!path.length || length < 3) return 0
  const steps = path.length - 1
  const lengthPart = 12 * (Math.min(5, Math.max(3, length)) - 3)
  const stepPart = 10 * (Math.min(MAX_STEPS, Math.max(MIN_STEPS, steps)) - MIN_STEPS)
  const rarity = Math.min(3, Math.max(1, (bandOf(ls.start) + bandOf(ls.goal)) / 2 || 1))
  const rarityPart = 10 * (rarity - 1)
  const exits = path.reduce((t, w) => t + neighbours(w).length, 0) / path.length
  const branchPart = 10 * (1 - Math.min(1, exits / 8))
  return clampDifficulty(lengthPart + stepPart + rarityPart + branchPart, MAX_DIFFICULTY)
}

function findPairs(length, steps, [bandA, bandB], rng, want) {
  const starts = rng.shuffle([...(bandsOfLength(length)[bandA - 1] || [])])
  const out = []
  for (const start of starts) {
    const goals = []
    for (const [w, d] of distancesFrom(start)) if (d === steps && bandOf(w) === bandB) goals.push(w)
    if (goals.length) for (const goal of rng.shuffle(goals).slice(0, 2)) out.push([start, goal])
    if (out.length >= want) break
  }
  return out
}

const make = (seed, level, start, goal, target) => {
  const solution = shortestPath(start, goal)
  const ls = {
    id: `${seed}|${level}`, seed: String(seed), level, length: start.length, start, goal, solution, par: solution.length - 1,
    bands: [bandOf(start), bandOf(goal)], target,
  }
  ls.difficulty = evaluateDifficulty(ls)
  return ls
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

  const rng = createRng(`${seed}:ladder:${level}`)
  const target = targetDifficulty(level)
  const aim = Math.max(0, target - NOMINAL_BRANCHING)
  const gap = Math.min(...SETTINGS.map(s => Math.abs(s.nominal - aim)))
  const chosen = rng.pick(SETTINGS.filter(s => Math.abs(s.nominal - aim) <= gap + 2.5))
  const order = rng.next() < 0.5 ? chosen.bands : [chosen.bands[1], chosen.bands[0]]

  let pairs = findPairs(chosen.length, chosen.steps, order, rng, 14)
  // Practically unreachable fallbacks: relax the bands, then shorten the path, so a level always exists.
  for (let steps = chosen.steps; !pairs.length && steps >= 1; steps--) {
    pairs = findPairs(chosen.length, steps, order, rng, 14)
    if (!pairs.length) pairs = findPairs(chosen.length, steps, [1, 1], rng, 14)
  }
  let best = null
  for (const [start, goal] of pairs) {
    const ls = make(seed, level, start, goal, target)
    if (!best || Math.abs(ls.difficulty - target) < Math.abs(best.difficulty - target)) best = ls
  }
  const frozen = Object.freeze(best)
  if (cache.size > 200) cache.clear()
  cache.set(key, frozen)
  return frozen
}

/** Checks a level: words, a real shortest path, a length within the cap and a difficulty within the cap. */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object') return { ok: false, errors: ['level must be an object'] }
  const errors = []
  const { start, goal, solution } = ls
  if (typeof start !== 'string' || typeof goal !== 'string') return { ok: false, errors: ['start and target must be words'] }
  if (start.length < 3 || start.length > 5 || goal.length !== start.length) errors.push('start and target must have the same length, 3 to 5 letters')
  if (!isWord(start)) errors.push('start is not a valid word')
  if (!isWord(goal)) errors.push('target is not a valid word')
  if (bandOf(start) > 3 || bandOf(goal) > 3) errors.push('start and target must be everyday to fair words')
  if (start === goal) errors.push('start and target must differ')
  if (!Array.isArray(solution) || solution.length < 2) {
    errors.push('missing solution path')
    return { ok: false, errors }
  }
  if (solution[0] !== start || solution[solution.length - 1] !== goal) errors.push('solution must run from start to target')
  for (let i = 1; i < solution.length; i++) {
    if (!isWord(solution[i])) errors.push(`${solution[i]} is not a valid word`)
    if (changedIndex(solution[i - 1], solution[i]) < 0) errors.push(`${solution[i - 1]} to ${solution[i]} must change exactly one letter`)
  }
  const steps = solution.length - 1
  const real = distancesFrom(start).get(goal)
  if (real === undefined) errors.push('target cannot be reached from start')
  else if (real !== steps) errors.push(`solution has ${steps} steps but the shortest path has ${real}`)
  if (ls.par !== undefined && ls.par !== steps) errors.push('par does not match the solution')
  if (steps > MAX_STEPS) errors.push(`path is longer than ${MAX_STEPS} steps`)
  if (!(evaluateDifficulty(ls) <= MAX_DIFFICULTY)) errors.push('difficulty above the cap')
  return { ok: errors.length === 0, errors }
}

/** A shortest path from start to target, both included. */
export const getSolution = ls => (Array.isArray(ls?.solution) ? ls.solution.slice() : shortestPath(ls?.start, ls?.goal))

/**
 * The next word on a shortest path to the target from the player's current word (`levelState.current`, the start by
 * default), even after a detour. Null once the target is reached.
 * @returns {{ word: string, from: string, index: number, remaining: number, text: string } | null}
 */
export function getHint(ls) {
  if (!ls?.goal) return null
  const from = normalize(ls.current ?? ls.start)
  const goal = normalize(ls.goal)
  if (from === goal) return null
  const options = stepsToward(from, goal)
  if (!options.length) return null
  const planned = Array.isArray(ls.solution) ? ls.solution[ls.solution.indexOf(from) + 1] : undefined
  const word = options.includes(planned) ? planned : options[0]
  const index = changedIndex(from, word)
  const remaining = distancesFrom(goal).get(from)
  return {
    word, from, index, remaining,
    text: `Change letter ${index + 1} of ${from.toUpperCase()} to make ${word.toUpperCase()}. ${remaining - 1 ? `${remaining - 1} more after that.` : 'That reaches the target.'}`,
  }
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getSolution, getHint }, 'Word Ladder Climb engine')
