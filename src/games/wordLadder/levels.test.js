import { describe, expect, it } from 'vitest'
import { rampTarget, validateEngine } from '../../platform/engine'
import { changedIndex, distance, neighbours } from './graph'
import {
  GRACE_STEPS, LEVEL_COUNT, MAX_DIFFICULTY, MAX_LOSSES, MAX_STEPS, MIN_STEPS, RAMP, SETTINGS, engine, evaluateDifficulty,
  generateLevel, getHint, getSolution, lossesFor, targetDifficulty, validateLevel,
} from './levels'

const lvl = (n, seed = `ladder:L${n}`) => generateLevel(seed, { level: n })
const LEVELS = Array.from({ length: 60 }, (_, i) => i + 1)

describe('engine contract', () => {
  it('implements the shared game-engine interface', () => {
    expect(validateEngine(engine).ok).toBe(true)
    expect(typeof engine.getSolution).toBe('function')
    expect(typeof engine.getHint).toBe('function')
  })
})

describe('deterministic generation', () => {
  it('gives the same level for the same seed and level', () => {
    for (const n of [1, 9, 24, 45, 60]) {
      expect(generateLevel(`s${n}`, { level: n })).toEqual(generateLevel(`s${n}`, { level: n }))
    }
  })
  it('gives different ladders for different seeds, and for the levels past the cap', () => {
    const ladders = new Set(Array.from({ length: 12 }, (_, i) => lvl(50 + i).solution.join('>')))
    expect(ladders.size).toBeGreaterThan(8)
    expect(generateLevel('a', { level: 30 }).solution).not.toEqual(generateLevel('b', { level: 30 }).solution)
  })
  it('treats bad level numbers as level 1', () => {
    expect(generateLevel('x', { level: 'nope' }).level).toBe(1)
    expect(generateLevel('x', { level: -4 }).level).toBe(1)
    expect(generateLevel('x').level).toBe(1)
  })
})

describe('every level is valid and solvable', () => {
  it.each(LEVELS)('level %i', n => {
    const ls = lvl(n)
    const v = validateLevel(ls)
    expect(v.errors).toEqual([])
    expect(ls.par).toBe(distance(ls.start, ls.goal))
    expect(ls.par).toBeGreaterThanOrEqual(MIN_STEPS)
    expect(ls.par).toBeLessThanOrEqual(MAX_STEPS)
  })
  it('also validates for daily and endless style seeds past the cap', () => {
    for (const seed of ['ladder:daily:2026-12-02', 'ladder:daily:2027-01-15', 'ladder:E1abc', 'ladder:E9zz']) {
      for (const n of [24, LEVEL_COUNT, 70, 200]) {
        const ls = generateLevel(seed, { level: n })
        expect(validateLevel(ls).errors, `${seed} ${n}`).toEqual([])
        expect(ls.difficulty).toBeLessThanOrEqual(MAX_DIFFICULTY)
      }
    }
  })
  it('offers a setting for every length, path length and band pair', () => {
    expect(SETTINGS).toHaveLength(75)
    for (const s of SETTINGS) {
      expect(s.nominal).toBeGreaterThanOrEqual(0)
      expect(s.nominal).toBeLessThanOrEqual(RAMP.end)
    }
  })
})

describe('progression', () => {
  it('level 1 is easy: three steps between everyday three-letter words', () => {
    const ls = lvl(1)
    expect(ls.length).toBe(3)
    expect(ls.par).toBe(3)
    expect(ls.bands).toEqual([1, 1])
    expect(ls.difficulty).toBeLessThanOrEqual(12)
  })
  it('the target follows the shared ramp, starts low and is capped', () => {
    expect(targetDifficulty(1)).toBe(RAMP.start)
    expect(targetDifficulty(LEVEL_COUNT)).toBeCloseTo(RAMP.end)
    for (const n of LEVELS) {
      expect(targetDifficulty(n)).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(targetDifficulty(n)).toBeCloseTo(Math.min(MAX_DIFFICULTY, rampTarget(n, RAMP)))
    }
    for (let n = LEVEL_COUNT; n <= 200; n += 17) expect(targetDifficulty(n)).toBeCloseTo(RAMP.end)
  })
  it('the target never falls and never jumps between neighbouring levels', () => {
    const maxStep = (2 * (RAMP.end - RAMP.start)) / (RAMP.maxLevel - 1)
    for (let n = 1; n < 100; n++) {
      const d = targetDifficulty(n + 1) - targetDifficulty(n)
      expect(d).toBeGreaterThanOrEqual(0)
      expect(d).toBeLessThanOrEqual(maxStep + 1e-9)
    }
  })
  it('generated levels land near their target and never exceed the cap', () => {
    for (const n of LEVELS) {
      const ls = lvl(n)
      expect(ls.difficulty).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(Math.abs(ls.difficulty - targetDifficulty(n)), `level ${n}`).toBeLessThanOrEqual(12)
      expect(evaluateDifficulty(ls)).toBe(ls.difficulty)
    }
  })
  it('no unfair spike between consecutive levels, and the curve rises overall', () => {
    for (let n = 1; n < 100; n++) {
      expect(Math.abs(lvl(n + 1).difficulty - lvl(n).difficulty), `level ${n} to ${n + 1}`).toBeLessThanOrEqual(20)
    }
    const avg = (a, b) => LEVELS.slice(a, b).reduce((t, n) => t + lvl(n).difficulty, 0) / (b - a)
    expect(avg(0, 10)).toBeLessThan(avg(15, 25))
    expect(avg(15, 25)).toBeLessThan(avg(35, 45))
  })
  it('word length grows from 3 to 5 and stays within it', () => {
    expect(lvl(2).length).toBe(3)
    expect(lvl(45).length).toBe(5)
    for (const n of LEVELS) expect([3, 4, 5]).toContain(lvl(n).length)
  })
  it('keeps making new variations at the cap without going above it', () => {
    const capped = Array.from({ length: 20 }, (_, i) => lvl(LEVEL_COUNT + i))
    for (const ls of capped) {
      expect(ls.difficulty).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(ls.difficulty).toBeGreaterThan(70)
    }
    expect(new Set(capped.map(ls => ls.solution.join('>'))).size).toBeGreaterThanOrEqual(capped.length - 2)
  })
})

describe('evaluateDifficulty', () => {
  it('rises with path length and rarity, and is clamped', () => {
    const base = { start: 'cat', goal: 'dog', solution: ['cat', 'cot', 'dot', 'dog'] }
    const longer = { start: 'cat', goal: 'dog', solution: ['cat', 'cot', 'dot', 'dog', 'dig', 'dug', 'bug', 'bun'] }
    expect(evaluateDifficulty(longer)).toBeGreaterThan(evaluateDifficulty(base))
    expect(evaluateDifficulty({ start: 'cat', goal: 'awl', solution: ['cat', 'cot', 'cow', 'awl'] })).toBeGreaterThan(evaluateDifficulty(base))
    expect(evaluateDifficulty(null)).toBe(0)
    expect(evaluateDifficulty({})).toBe(0)
    expect(evaluateDifficulty({ start: 'crest', goal: 'crash', solution: Array(40).fill('crest') })).toBeLessThanOrEqual(MAX_DIFFICULTY)
  })
  it('five-letter ladders score higher than three-letter ones of the same length', () => {
    const three = { start: 'cat', goal: 'dog', solution: ['cat', 'cot', 'dot', 'dog'] }
    const five = { start: 'stone', goal: 'store', solution: ['stone', 'stove', 'store', 'score'] }
    expect(evaluateDifficulty(five)).toBeGreaterThan(evaluateDifficulty(three))
  })
})

describe('validateLevel rejects broken levels', () => {
  const good = lvl(5)
  it('catches the common faults', () => {
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel({ ...good, start: 'zzz' }).ok).toBe(false)
    expect(validateLevel({ ...good, goal: good.start }).ok).toBe(false)
    expect(validateLevel({ ...good, solution: [good.start, good.goal] }).ok).toBe(false)
    expect(validateLevel({ ...good, solution: [...good.solution, good.goal] }).ok).toBe(false)
    expect(validateLevel({ ...good, solution: undefined }).ok).toBe(false)
    expect(validateLevel({ ...good, par: good.par + 1 }).ok).toBe(false)
    expect(validateLevel({ ...good, goal: 'abcd' }).ok).toBe(false)
  })
  it('flags a path that is valid but not the shortest', () => {
    // Insert a word that changes the same letter as the next step does: every move is legal, but one step is wasted.
    let checked = 0
    for (let n = 5; n <= 40 && checked < 3; n++) {
      const ls = lvl(n)
      const [a, b] = ls.solution
      const side = neighbours(a).find(w => w !== b && changedIndex(a, w) === changedIndex(a, b))
      if (!side) continue
      const padded = [a, side, b, ...ls.solution.slice(2)]
      const v = validateLevel({ ...ls, solution: padded, par: undefined })
      expect(v.ok).toBe(false)
      expect(v.errors.join()).toMatch(/shortest path/)
      checked++
    }
    expect(checked).toBeGreaterThan(0)
  })
})

describe('getSolution and getHint', () => {
  it('returns a copy of the shortest path', () => {
    const ls = lvl(12)
    const s = getSolution(ls)
    expect(s).toEqual(ls.solution)
    s.push('x')
    expect(ls.solution).not.toContain('x')
  })
  it('following hints from the start reaches the target in exactly par steps', () => {
    for (const n of [1, 8, 20, 31, 45, 52]) {
      const ls = lvl(n)
      let cur = ls.start
      let steps = 0
      while (cur !== ls.goal && steps < 20) {
        const h = getHint({ ...ls, current: cur })
        expect(h.from).toBe(cur)
        expect(changedIndex(cur, h.word)).toBe(h.index)
        expect(distance(h.word, ls.goal)).toBe(distance(cur, ls.goal) - 1)
        cur = h.word
        steps++
      }
      expect(cur).toBe(ls.goal)
      expect(steps).toBe(ls.par)
    }
  })
  it('still moves toward the target after a detour', () => {
    for (const n of [4, 20, 38]) {
      const ls = lvl(n)
      const away = neighbours(ls.start).find(w => distance(w, ls.goal) >= ls.par)
      if (!away) continue
      const h = getHint({ ...ls, current: away })
      expect(h.from).toBe(away)
      expect(distance(h.word, ls.goal)).toBe(distance(away, ls.goal) - 1)
    }
  })
  it('has nothing to say at the target or for a broken level', () => {
    const ls = lvl(3)
    expect(getHint({ ...ls, current: ls.goal })).toBeNull()
    expect(getHint(null)).toBeNull()
    expect(getHint({ ...ls, current: 'zzz' })).toBeNull()
  })
})

describe('stars', () => {
  it('par plus the grace steps costs nothing; then a life per GRACE_STEPS, never above the cap', () => {
    expect(GRACE_STEPS).toBe(3)
    expect(lossesFor(4, 4)).toBe(0)
    expect(lossesFor(3, 4)).toBe(0)
    expect(lossesFor(6, 4)).toBe(0)
    expect(lossesFor(7, 4)).toBe(1)
    expect(lossesFor(9, 4)).toBe(1)
    expect(lossesFor(10, 4)).toBe(2)
    expect(lossesFor(500, 4)).toBe(MAX_LOSSES)
    expect(lossesFor(NaN, 4)).toBe(0)
  })
})
