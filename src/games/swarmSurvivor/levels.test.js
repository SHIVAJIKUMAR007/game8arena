import { describe, expect, it } from 'vitest'
import { validateEngine } from '../../platform/engine'
import {
  ENEMIES, HP_MULT_MAX, LEVEL_COUNT, MAX_DIFFICULTY, RATE_MAX, SPEED_MULT_MAX,
  durationFor, engine, startPicksFor, evaluateDifficulty, generateLevel, getHint, levelSeed, targetDifficulty, validateLevel,
} from './levels'

const lv = n => generateLevel(levelSeed(n), { level: n })

describe('Swarm Survivor stages', () => {
  it('implements the shared game-engine contract', () => {
    expect(validateEngine(engine).ok).toBe(true)
  })

  it('same seed and level always give the same stage', () => {
    expect(lv(7)).toEqual(lv(7))
    expect(lv(60)).toEqual(lv(60))
    expect(generateLevel('other', { level: 7 })).not.toEqual(lv(7))
    expect(generateLevel('x', { level: 3, endless: true })).toEqual(generateLevel('x', { level: 3, endless: true }))
  })

  it('level 1 is easy: a 60-second stage of slow, weak crawlers', () => {
    const l = lv(1)
    expect(l.duration).toBe(60)
    expect(Object.keys(l.mix)).toEqual(['crawler'])
    expect(l.boss).toBe(false)
    expect(l.modifier).toBeNull()
    expect(l.hpMult).toBeLessThan(1.2)
    expect(l.speedMult).toBeLessThan(0.86)
    expect(l.spawnRate).toBeLessThan(1.4)
    expect(evaluateDifficulty(l)).toBeLessThan(15)
  })

  it('rises gradually: no big jump between neighbouring levels, boss and modifier levels included', () => {
    let prev = evaluateDifficulty(lv(1))
    for (let n = 2; n <= LEVEL_COUNT + 20; n++) {
      const d = evaluateDifficulty(lv(n))
      expect(Math.abs(d - prev), `level ${n}`).toBeLessThan(9)
      prev = d
    }
    for (let n = 2; n < 80; n++) expect(targetDifficulty(n)).toBeGreaterThanOrEqual(targetDifficulty(n - 1))
    expect(evaluateDifficulty(lv(LEVEL_COUNT))).toBeGreaterThan(evaluateDifficulty(lv(5)) + 40)
  })

  it('stage length grows 5 seconds a level, from 60 to 180', () => {
    expect([1, 2, 10, 25, 26, 100].map(durationFor)).toEqual([60, 65, 105, 180, 180, 180])
  })

  it('gives 1 free upgrade pick per 3 levels at the start of a stage, up to 6, and none in endless', () => {
    expect([1, 3, 4, 7, 10, 19, 40].map(startPicksFor)).toEqual([0, 0, 1, 2, 3, 6, 6])
    expect(lv(10).startPicks).toBe(3)
    expect(generateLevel('x', { level: 10, endless: true }).startPicks).toBe(0)
  })

  it('never goes above the caps over 300 levels, and every stage validates', () => {
    for (let n = 1; n <= 300; n++) {
      const l = lv(n)
      const r = validateLevel(l)
      expect(r.ok, `level ${n}: ${r.errors}`).toBe(true)
      expect(l.difficulty).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(evaluateDifficulty(l)).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(l.hpMult).toBeLessThanOrEqual(HP_MULT_MAX)
      expect(l.speedMult).toBeLessThanOrEqual(SPEED_MULT_MAX)
      expect(l.spawnRate).toBeLessThanOrEqual(RATE_MAX)
      for (let i = 1; i < l.waves.length; i++) expect(l.waves[i].t).toBeGreaterThanOrEqual(l.waves[i - 1].t)
    }
  })

  it('keeps making different stages at the cap', () => {
    const late = Array.from({ length: 60 }, (_, i) => lv(LEVEL_COUNT + 1 + i))
    expect(late.every(l => l.difficulty === MAX_DIFFICULTY)).toBe(true)
    expect(late.every(l => l.modifier)).toBe(true)
    const variety = new Set(late.map(l => `${l.modifier}:${Object.keys(l.mix).sort().join('+')}`))
    expect(variety.size).toBeGreaterThan(15)
    expect(new Set(late.map(l => l.modifier)).size).toBe(4)
  })

  it('puts a boss on every 5th level and nowhere else', () => {
    for (let n = 1; n <= 50; n++) {
      const l = lv(n)
      expect(l.boss, `level ${n}`).toBe(n % 5 === 0)
      if (l.boss) expect(l.bossHp).toBeGreaterThan(0)
    }
  })

  it('introduces enemy types one at a time', () => {
    const types = n => Object.keys(lv(n).mix).sort()
    expect(types(2)).toEqual(['crawler', 'dart'])
    expect(types(4)).toContain('brute')
    expect(types(6)).not.toContain('spitter')
    expect(types(7)).toContain('spitter')
    expect(types(10)).toContain('splitter')
    expect(lv(7).mix.spitter).toBeLessThan(lv(9).mix.spitter) // new types arrive gently
    for (const t of Object.keys(ENEMIES)) expect(ENEMIES[t].from).toBeGreaterThanOrEqual(1)
  })

  it('validateLevel rejects broken stages without throwing', () => {
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel({}).ok).toBe(false)
    const bad = { ...lv(5), hpMult: 9, boss: false, waves: [{ t: 20, type: 'dragon', count: 99 }, { t: 5, type: 'crawler', count: 2 }] }
    const r = validateLevel(bad)
    expect(r.ok).toBe(false)
    expect(r.errors.length).toBeGreaterThanOrEqual(4)
    expect(evaluateDifficulty(null)).toBe(0)
  })

  it('offers a short tactic for every stage', () => {
    for (const n of [1, 2, 5, 7, 13, 30]) expect(getHint(lv(n)), `level ${n}`).toMatch(/\w{4}/)
    expect(getHint(lv(5))).toMatch(/Warden/)
    expect(getHint(null)).toBeNull()
  })
})
