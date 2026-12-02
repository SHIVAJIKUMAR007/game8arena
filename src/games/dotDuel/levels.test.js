import { describe, expect, it } from 'vitest'
import { validateEngine } from '../../platform/engine'
import {
  engine, evaluateDifficulty, fillFor, generateLevel, getHint, getSolution, LEVEL_COUNT, MAX_DIFFICULTY, MAX_N, MIN_N, sizeFor,
  targetDifficulty, tierFor, TIERS, validateLevel,
} from './levels'
import { createState, geometry, undrawn } from './logic'

const levels = Array.from({ length: 60 }, (_, i) => i + 1)

describe('the difficulty ramp', () => {
  it('starts with a small board against the easy computer', () => {
    const l = generateLevel('dots:L1', { level: 1 })
    expect(l.n).toBe(MIN_N)
    expect(l.tier).toBe('easy')
    expect(l.difficulty).toBeLessThan(10)
  })

  it('never goes down, and board size and computer tier each rise by at most one step per level', () => {
    for (const L of levels.slice(1)) {
      expect(targetDifficulty(L)).toBeGreaterThanOrEqual(targetDifficulty(L - 1))
      expect(sizeFor(L) - sizeFor(L - 1)).toBeGreaterThanOrEqual(0)
      expect(sizeFor(L) - sizeFor(L - 1)).toBeLessThanOrEqual(1)
      const step = TIERS.indexOf(tierFor(L)) - TIERS.indexOf(tierFor(L - 1))
      expect(step).toBeGreaterThanOrEqual(0)
      expect(step).toBeLessThanOrEqual(1)
      expect(fillFor(L)).toBeLessThanOrEqual(fillFor(L - 1))
    }
  })

  it('does not change the board and the computer on the same level', () => {
    for (const L of levels.slice(1)) {
      const sizeUp = sizeFor(L) !== sizeFor(L - 1)
      const tierUp = tierFor(L) !== tierFor(L - 1)
      expect(sizeUp && tierUp, `level ${L}`).toBe(false)
    }
  })

  it('is capped at the 7×7 board against the hard computer, forever', () => {
    for (const L of levels) {
      const l = generateLevel('dots:cap', { level: L })
      expect(l.n).toBeLessThanOrEqual(MAX_N)
      expect(l.difficulty).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(targetDifficulty(L)).toBeLessThanOrEqual(MAX_DIFFICULTY)
      if (L >= LEVEL_COUNT) {
        expect(l.n).toBe(MAX_N)
        expect(l.tier).toBe('hard')
      }
    }
    expect(targetDifficulty(10_000)).toBe(targetDifficulty(LEVEL_COUNT))
  })

  it('keeps making new variations at the cap', () => {
    const boards = new Set(levels.filter(L => L >= LEVEL_COUNT).map(L => generateLevel('dots:cap', { level: L }).pre.join(',')))
    expect(boards.size).toBeGreaterThan(20)
  })
})

describe('deterministic generation', () => {
  it('the same seed and level give the same level, a different seed a different one', () => {
    for (const L of [1, 5, 12, 22, 31]) {
      const a = generateLevel('seed-a', { level: L })
      expect(JSON.stringify(generateLevel('seed-a', { level: L }))).toBe(JSON.stringify(a))
    }
    const seeds = new Set(Array.from({ length: 12 }, (_, i) => generateLevel(`seed-${i}`, { level: 14 }).pre.join(',')))
    expect(seeds.size).toBeGreaterThan(6)
  })

  it('bad level numbers become level 1', () => {
    expect(generateLevel('s', { level: 0 }).level).toBe(1)
    expect(generateLevel('s', { level: 'x' }).level).toBe(1)
    expect(generateLevel('s').level).toBe(1)
  })
})

describe('validateLevel', () => {
  it('accepts every generated level', () => {
    for (const L of levels) {
      const l = generateLevel('dots:valid', { level: L })
      expect(validateLevel(l), `level ${L}`).toEqual({ ok: true, errors: [] })
    }
  })

  it('starting lines never take a box, hand one over or touch a box with more than two sides', () => {
    for (const L of levels) {
      const l = generateLevel('dots:start', { level: L })
      const s = createState(l.n, l.pre)
      expect(Math.max(...s.sides), `level ${L}`).toBeLessThanOrEqual(2)
      expect(new Set(l.pre).size).toBe(l.pre.length)
    }
  })

  it('rejects broken levels without throwing', () => {
    const good = generateLevel('dots:bad', { level: 8 })
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel({ ...good, n: 9 }).ok).toBe(false)
    expect(validateLevel({ ...good, tier: 'impossible' }).ok).toBe(false)
    expect(validateLevel({ ...good, pre: 'no' }).ok).toBe(false)
    expect(validateLevel({ ...good, pre: [0, 0] }).errors.join()).toMatch(/twice/)
    expect(validateLevel({ ...good, pre: [9999] }).errors.join()).toMatch(/not on the board/)
    // three sides around box 0 of a 3×3
    const H = 12
    expect(validateLevel({ ...good, n: 3, pre: [0, 3, H] }).errors.join()).toMatch(/three sides/)
  })
})

describe('difficulty evaluator', () => {
  it('is clamped, tolerant of junk, and rises with board size and computer strength', () => {
    expect(evaluateDifficulty(null)).toBe(0)
    expect(evaluateDifficulty({ n: 'x' })).toBe(0)
    expect(evaluateDifficulty({ n: 99, tier: 'hard', pre: [] })).toBeLessThanOrEqual(MAX_DIFFICULTY)
    const base = { n: 4, tier: 'easy', pre: [] }
    expect(evaluateDifficulty({ ...base, tier: 'hard' })).toBeGreaterThan(evaluateDifficulty(base))
    expect(evaluateDifficulty({ ...base, n: 6 })).toBeGreaterThan(evaluateDifficulty(base))
    expect(evaluateDifficulty({ ...base, pre: [0, 1, 2, 3, 4, 5] })).toBeLessThan(evaluateDifficulty(base))
  })
})

describe('engine contract', () => {
  it('implements the shared interface', () => {
    expect(validateEngine(engine)).toEqual({ ok: true, errors: [] })
  })

  it('getSolution solves small boards exactly and leaves big ones alone', () => {
    const small = generateLevel('dots:sol', { level: 1 })
    const sol = getSolution(small)
    expect(undrawn(createState(small.n, small.pre))).toContain(sol.edge)
    expect(Number.isInteger(sol.value)).toBe(true)
    expect(getSolution(generateLevel('dots:sol', { level: 40 }))).toBeNull()
    expect(getSolution(null)).toBeNull()
  })

  it('getHint names an undrawn line and works on every board size', () => {
    for (const L of [1, 8, 14, 22, 30]) {
      const l = generateLevel('dots:hint', { level: L })
      const h = getHint(l)
      expect(undrawn(createState(l.n, l.pre))).toContain(h.edge)
      expect(h.text.length).toBeGreaterThan(10)
    }
    // with live state, the hint takes a box that is on offer
    const l = generateLevel('dots:hint', { level: 8 })
    const g = geometry(l.n)
    const ready = createState(l.n, [g.boxEdges[0][0], g.boxEdges[0][1], g.boxEdges[0][2]])
    expect(getHint({ ...l, state: ready }).edge).toBe(g.boxEdges[0][3])
    expect(getHint(null)).toBeNull()
  })
})
