// Word Ladder's word graph: which words exist, how common they are, and which words are one letter apart.
// Pure functions only, so levels, hints and tests can all use the same graph.
//
// Words of length 3 and 4 come from words.js. Length 5 reuses Word Guess's dictionary, whose answer lists give the
// bands and whose extra-guess list adds more steps a player may use (but never as a start or target word).
import { COMMON, EXTRA_GUESSES, FAIR, FAMILIAR } from '../wordGuess/dictionary'
import { FOUR_LETTER, THREE_LETTER } from './words'

export const LENGTHS = [3, 4, 5]
/** Band given to words that are valid steps but never start or target words. */
export const EXTRA_BAND = 4

const unique = (bands, extra = []) => {
  const seen = new Set()
  const out = bands.map(list => list.filter(w => (seen.has(w) ? false : (seen.add(w), true))))
  return { bands: out, extra: extra.filter(w => !seen.has(w) && (seen.add(w), true)) }
}

const SOURCES = {
  3: unique(THREE_LETTER),
  4: unique(FOUR_LETTER),
  5: unique([COMMON, FAMILIAR, FAIR], EXTRA_GUESSES.filter(w => w.length === 5)),
}

const lexicons = new Map()

function lexicon(length) {
  const n = Number(length)
  if (!SOURCES[n]) return null
  if (lexicons.has(n)) return lexicons.get(n)
  const { bands, extra } = SOURCES[n]
  const band = new Map()
  bands.forEach((list, i) => list.forEach(w => band.set(w, i + 1)))
  extra.forEach(w => band.set(w, EXTRA_BAND))
  const buckets = new Map() // "c_t" -> words that match with one letter hidden
  for (const w of band.keys()) {
    for (let i = 0; i < n; i++) {
      const key = `${w.slice(0, i)}_${w.slice(i + 1)}`
      const list = buckets.get(key)
      if (list) list.push(w)
      else buckets.set(key, [w])
    }
  }
  const lex = { length: n, bands, band, buckets, neighbours: new Map(), words: [...band.keys()] }
  lexicons.set(n, lex)
  return lex
}

export const normalize = word => String(word ?? '').trim().toLowerCase()

/** 1 (everyday) … 3 (less common) for start and target words, 4 for extra steps, 0 when it is not a word. */
export function bandOf(word) {
  const w = normalize(word)
  return lexicon(w.length)?.band.get(w) ?? 0
}
export const isWord = word => bandOf(word) > 0

/** Every valid word of a length. */
export const wordsOfLength = n => lexicon(n)?.words ?? []
/** Words a level may start or end on, per band (index 0 = band 1). */
export const bandsOfLength = n => lexicon(n)?.bands ?? []

/** Words exactly one letter away from `word` (same length, one letter changed), in alphabetical order. */
export function neighbours(word) {
  const w = normalize(word)
  const lex = lexicon(w.length)
  if (!lex || !lex.band.has(w)) return []
  const known = lex.neighbours.get(w)
  if (known) return known.slice()
  const out = new Set()
  for (let i = 0; i < w.length; i++) {
    for (const v of lex.buckets.get(`${w.slice(0, i)}_${w.slice(i + 1)}`) || []) if (v !== w) out.add(v)
  }
  const sorted = [...out].sort()
  lex.neighbours.set(w, sorted)
  return sorted.slice()
}

/** Index of the single letter that differs, or -1 when the words differ in zero or several places or lengths. */
export function changedIndex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return -1
  let at = -1
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue
    if (at >= 0) return -1
    at = i
  }
  return at
}

const distCache = new Map()

/** Breadth-first search: Map(word → fewest steps from `start`) for every word that can be reached. */
export function distancesFrom(start) {
  const s = normalize(start)
  if (distCache.has(s)) return distCache.get(s)
  const dist = new Map()
  if (isWord(s)) {
    dist.set(s, 0)
    const queue = [s]
    for (let head = 0; head < queue.length; head++) {
      const w = queue[head]
      for (const v of neighbours(w)) {
        if (!dist.has(v)) {
          dist.set(v, dist.get(w) + 1)
          queue.push(v)
        }
      }
    }
  }
  if (distCache.size > 400) distCache.clear()
  distCache.set(s, dist)
  return dist
}

/** Fewest steps between two words, or -1 when there is no path. */
export const distance = (a, b) => distancesFrom(a).get(normalize(b)) ?? -1

/**
 * A shortest path from `from` to `to`, both included, or null. Ties are broken alphabetically so it is always the
 * same path for the same pair.
 */
export function shortestPath(from, to) {
  const a = normalize(from), b = normalize(to)
  const toGoal = distancesFrom(b)
  if (!toGoal.has(a)) return null
  const path = [a]
  while (path[path.length - 1] !== b) {
    const here = path[path.length - 1]
    path.push(stepsToward(here, b)[0])
  }
  return path
}

/** Neighbours of `word` that are one step closer to `target`, everyday words first, then alphabetical. */
export function stepsToward(word, target) {
  const w = normalize(word)
  const toGoal = distancesFrom(target)
  const d = toGoal.get(w)
  if (d === undefined || d === 0) return []
  return neighbours(w).filter(v => toGoal.get(v) === d - 1).sort((x, y) => bandOf(x) - bandOf(y) || (x < y ? -1 : 1))
}
