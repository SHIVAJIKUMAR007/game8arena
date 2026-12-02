import { describe, expect, it } from 'vitest'
import { validateEngine } from '../../platform/engine'
import {
  LEVEL_COUNT, MAX_DIFFICULTY, MAX_SIZE, engine, evaluateDifficulty, generateLevel, getHint, getSolution,
  sizeFor, targetDifficulty, validateLevel,
} from './levels'
import { FILL } from './logic'
import { cluesFor } from './solver'

const lv = n => generateLevel(`pixel:L${n}`, { level: n })
const levels = Array.from({ length: 300 }, (_, i) => lv(i + 1))

describe('Pixel Reveal engine', () => {
  it('implements the shared game-engine contract', () => {
    expect(validateEngine(engine).ok).toBe(true)
  })

  it('same seed and level always give the same puzzle', () => {
    expect(generateLevel('pixel:L7', { level: 7 })).toBe(lv(7))
    const a = generateLevel('other-seed', { level: 30 })
    const again = JSON.parse(JSON.stringify(generateLevel('other-seed', { level: 30 })))
    expect(JSON.parse(JSON.stringify(a))).toEqual(again)
    expect(generateLevel('other-seed-2', { level: 30 }).solution).not.toEqual(a.solution)
  })

  it('level 1 is an easy 5×5 picture', () => {
    const l = lv(1)
    expect(l.n).toBe(5)
    expect(l.kind).toBe('art')
    expect(evaluateDifficulty(l)).toBeLessThan(10)
  })

  it(`grows one size at a time, from 5×5 to the 15×15 cap at level ${LEVEL_COUNT}`, () => {
    for (let L = 2; L <= 300; L++) {
      const step = sizeFor(L) - sizeFor(L - 1)
      expect(step, `level ${L}`).toBeGreaterThanOrEqual(0)
      expect(step, `level ${L}`).toBeLessThanOrEqual(1)
      expect(targetDifficulty(L)).toBeGreaterThanOrEqual(targetDifficulty(L - 1))
    }
    expect(sizeFor(1)).toBe(5)
    expect(sizeFor(LEVEL_COUNT)).toBe(MAX_SIZE)
  })

  it('difficulty rises gradually with no spike between neighbouring levels', () => {
    for (let i = 1; i < levels.length; i++) {
      expect(Math.abs(levels[i].difficulty - levels[i - 1].difficulty), `level ${i + 1}`).toBeLessThanOrEqual(15)
    }
    expect(lv(LEVEL_COUNT).difficulty).toBeGreaterThan(lv(5).difficulty + 50)
  })

  it('never exceeds the cap, and every level has one guess-free answer', () => {
    for (const l of levels) {
      expect(l.n).toBeLessThanOrEqual(MAX_SIZE)
      expect(l.difficulty).toBeLessThanOrEqual(MAX_DIFFICULTY)
      const v = validateLevel(l)
      expect(v.ok, `level ${l.level}: ${v.errors}`).toBe(true)
    }
  })

  it('keeps making new puzzles at the cap', () => {
    const late = levels.slice(LEVEL_COUNT)
    expect(late.every(l => l.n === MAX_SIZE)).toBe(true)
    expect(new Set(late.map(l => l.solution.join(''))).size).toBeGreaterThan(late.length * 0.7)
    expect(late.some(l => l.kind === 'art')).toBe(true)
    expect(late.some(l => l.kind === 'pattern')).toBe(true)
  })

  it('validateLevel rejects broken levels without throwing', () => {
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel({}).ok).toBe(false)
    const l = lv(3)
    expect(validateLevel({ ...l, clues: { ...l.clues, rows: l.clues.rows.map(() => [1]) } }).ok).toBe(false)
    // two cells on a diagonal share their clues with the other diagonal, so this needs a guess
    const s = new Array(25).fill(0)
    s[0] = 1
    s[6] = 1
    expect(validateLevel({ n: 5, solution: s, clues: cluesFor(s, 5), passes: 1 }).errors.join()).toMatch(/guessing/)
    expect(evaluateDifficulty(null)).toBe(0)
  })

  it('getSolution returns the picture, and repeated hints solve any level', () => {
    for (const L of [1, 12, 25, 60]) {
      const l = lv(L)
      expect(getSolution(l)).toEqual(l.solution)
      const marks = new Array(l.n * l.n).fill(0)
      for (let guard = 0; guard < l.n * l.n; guard++) {
        const h = getHint({ ...l, marks })
        if (!h) break
        expect(l.solution[h.cell], `level ${L} hint`).toBe(h.fill ? 1 : 0)
        marks[h.cell] = h.fill ? FILL : 2
      }
      expect(l.solution.every((v, i) => v === 0 || marks[i] === FILL), `level ${L}`).toBe(true)
      expect(getHint({ ...l, marks })).toBeNull()
    }
  })

  it('hints ignore wrong ✕ marks and name their line and clue', () => {
    const l = lv(1)
    const marks = l.solution.map(v => (v === 1 ? 2 : 0)) // every picture square wrongly marked ✕
    const h = getHint({ ...l, marks })
    expect(l.solution[h.cell]).toBe(h.fill ? 1 : 0)
    expect(h.text).toMatch(/^(Row|Column) \d+ \(clue [\d ]+\)/)
  })
})
