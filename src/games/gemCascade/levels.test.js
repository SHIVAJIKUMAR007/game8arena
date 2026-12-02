import { describe, expect, it } from 'vitest'
import { validateEngine } from '../../platform/engine'
import { applySwap, startGame } from './logic'
import { MAX_DENSITY, MAX_DIFFICULTY, MAX_LEVEL, engine, evaluateDifficulty, generateLevel, getHint, targetDifficulty, validateLevel } from './levels'

const lv = n => generateLevel(`gems:L${n}`, { level: n })

describe('Gem Cascade levels', () => {
  it('implements the shared game-engine contract', () => {
    expect(validateEngine(engine).ok).toBe(true)
  })

  it('same seed and config always give the same level', () => {
    expect(lv(9)).toEqual(lv(9))
    expect(lv(77)).toEqual(lv(77))
    expect(generateLevel('other', { level: 9 })).not.toEqual(lv(9))
  })

  it('level 1 is easy: four colours, no obstacles, collect red with a roomy budget', () => {
    const l = lv(1)
    expect(l.colors).toBe(4)
    expect(l.cells.some(c => c.ice || c.stone)).toBe(false)
    expect(l.goal).toEqual({ type: 'collect', color: 0, need: 12 })
    expect(l.moves).toBeGreaterThanOrEqual(20)
    expect(evaluateDifficulty(l)).toBeLessThan(10)
  })

  it('rises gradually, with no spike between neighbouring levels', () => {
    let prev = evaluateDifficulty(lv(1))
    for (let n = 2; n <= MAX_LEVEL + 10; n++) {
      const d = evaluateDifficulty(lv(n))
      expect(Math.abs(d - prev), `level ${n}`).toBeLessThan(8)
      prev = d
    }
    expect(evaluateDifficulty(lv(MAX_LEVEL))).toBeGreaterThan(evaluateDifficulty(lv(5)) + 50)
    for (let n = 2; n < 100; n++) expect(targetDifficulty(n)).toBeGreaterThanOrEqual(targetDifficulty(n - 1))
  })

  it('never exceeds its caps, every level validates, and new variations keep coming at the cap', () => {
    const late = []
    for (let n = 1; n <= 300; n++) {
      const l = lv(n)
      const v = validateLevel(l)
      expect(v.ok, `level ${n}: ${v.errors}`).toBe(true)
      expect(l.colors).toBeLessThanOrEqual(6)
      expect(l.cells.filter(c => c.ice || c.stone).length / 64).toBeLessThanOrEqual(MAX_DENSITY)
      expect(evaluateDifficulty(l)).toBeLessThanOrEqual(MAX_DIFFICULTY)
      if (n > MAX_LEVEL) late.push(l)
    }
    expect(late.every(l => l.difficulty === MAX_DIFFICULTY && l.colors === 6)).toBe(true)
    const variety = new Set(late.map(l => `${l.goal.type}:${l.goal.color}:${l.cells.map(c => (c.stone ? 's' : c.ice ? 'i' : '.')).join('')}`))
    expect(variety.size).toBeGreaterThan(200)
    expect(new Set(late.map(l => l.goal.type)).size).toBe(3)
  })

  it('brings in ice before stone', () => {
    const firstWith = pred => Array.from({ length: 60 }, (_, i) => i + 1).find(n => lv(n).cells.some(pred))
    expect(firstWith(c => c.ice)).toBeLessThan(firstWith(c => c.stone))
    expect(firstWith(c => c.ice)).toBeGreaterThan(2)
  })

  it('the hint is always a legal swap that makes progress on the board', () => {
    for (const n of [1, 7, 20, 45]) {
      const l = lv(n)
      const h = getHint(l)
      expect(h, `level ${n}`).toBeTruthy()
      expect(applySwap(startGame(l), h.from, h.to).ok).toBe(true)
    }
    expect(getHint(null)).toBeNull()
  })

  it('validateLevel rejects broken levels without throwing', () => {
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel({}).ok).toBe(false)
    const l = lv(3)
    const bad = { ...l, goal: { type: 'ice', need: 50 }, cells: l.cells.map((c, i) => (i === 0 ? { ...c, stone: false, gem: null } : c)) }
    const r = validateLevel(bad)
    expect(r.ok).toBe(false)
    expect(r.errors.length).toBeGreaterThan(1)
    expect(evaluateDifficulty(null)).toBe(0)
  })
})
