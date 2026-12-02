import { describe, expect, it } from 'vitest'
import { validateEngine } from '../../platform/engine'
import { CHUNKS, TIERS, byTier } from './chunks'
import {
  LEVEL_CAP, MAX_DIFFICULTY, MAX_SPEED, MIN_SPEED, engine, evaluateDifficulty, extendCourse, generateLevel, getHint,
  targetDifficulty, validateLevel,
} from './levels'
import { airTime, clearSpan, reach } from './physics'

const lv = n => generateLevel(`rooftop:L${n}`, { level: n })

describe('physics helpers', () => {
  it('the double jump reaches further and higher than a single jump', () => {
    expect(airTime(0, false)).toBeGreaterThan(0.55)
    expect(airTime(0, true)).toBeGreaterThan(airTime(0, false) * 1.4)
    expect(reach(10, 1)).toBeLessThan(reach(10, 0))
    expect(reach(10, -1)).toBeGreaterThan(reach(10, 0))
    expect(reach(10, 5)).toBe(0) // out of reach
    expect(clearSpan(10, 2.3)).toBeGreaterThan(2)
    expect(clearSpan(10, 1)).toBeGreaterThan(clearSpan(10, 2.3))
  })
})

describe('chunk library', () => {
  it('has enough chunks in every tier for variety', () => {
    expect(CHUNKS.length).toBeGreaterThanOrEqual(20)
    for (let t = 0; t < TIERS; t++) expect(byTier[t].length, `tier ${t}`).toBeGreaterThanOrEqual(3)
    expect(new Set(CHUNKS.map(c => c.id)).size).toBe(CHUNKS.length)
  })
})

describe('campaign levels', () => {
  it('implements the shared game-engine contract', () => {
    expect(validateEngine(engine).ok).toBe(true)
  })

  it('same seed and config give the same course', () => {
    expect(lv(7)).toEqual(lv(7))
    expect(lv(44)).toEqual(lv(44))
    expect(generateLevel('other', { level: 7 })).not.toEqual(lv(7))
  })

  it('level 1 is easy: slow, short, tier-0 chunks only, short gaps', () => {
    const l = lv(1)
    expect(l.speed).toBeLessThan(7.5)
    expect(l.chunks).toHaveLength(6)
    expect(l.chunks.every(c => c.tier === 0)).toBe(true)
    for (let i = 1; i < l.roofs.length; i++) expect(l.roofs[i].x0 - l.roofs[i - 1].x1).toBeLessThan(3)
    expect(evaluateDifficulty(l)).toBeLessThan(15)
  })

  it('rises gradually, with no spike between neighbouring levels', () => {
    let prev = evaluateDifficulty(lv(1))
    for (let n = 2; n <= LEVEL_CAP + 10; n++) {
      const d = evaluateDifficulty(lv(n))
      expect(Math.abs(d - prev), `level ${n}`).toBeLessThan(10)
      prev = d
    }
    expect(evaluateDifficulty(lv(LEVEL_CAP))).toBeGreaterThan(evaluateDifficulty(lv(1)) + 50)
    for (let n = 2; n < 100; n++) expect(targetDifficulty(n)).toBeGreaterThanOrEqual(targetDifficulty(n - 1))
  })

  it('every level validates, never passes the cap, and keeps varying after it', () => {
    const late = []
    for (let n = 1; n <= 300; n++) {
      const l = lv(n)
      const v = validateLevel(l)
      expect(v.ok, `level ${n}: ${v.errors.slice(0, 3).join('; ')}`).toBe(true)
      expect(l.difficulty).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(evaluateDifficulty(l)).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(l.speed).toBeLessThanOrEqual(MAX_SPEED)
      expect(l.speed).toBeGreaterThanOrEqual(MIN_SPEED)
      if (n > LEVEL_CAP) late.push(l)
    }
    expect(late.every(l => l.difficulty === MAX_DIFFICULTY && l.speed === MAX_SPEED)).toBe(true)
    expect(new Set(late.map(l => l.chunks.map(c => c.id).join(','))).size).toBe(late.length)
    expect(new Set(late.map(l => l.theme)).size).toBeGreaterThan(1)
  })

  it('has a checkpoint every few chunks and a finish line on the last roof', () => {
    const l = lv(20)
    expect(l.checkpoints.length).toBeGreaterThanOrEqual(1 + Math.floor((l.chunks.length - 1) / 3))
    expect(l.finishX).toBeGreaterThan(l.roofs.at(-1).x0)
  })

  it('rejects a gap no jump can cross, and broken input, without throwing', () => {
    const l = lv(12)
    const i = 3
    const stretched = { ...l, roofs: l.roofs.map((r, k) => (k >= i ? { ...r, x0: r.x0 + 30, x1: r.x1 + 30 } : r)) }
    const v = validateLevel(stretched)
    expect(v.ok).toBe(false)
    expect(v.errors.join(' ')).toMatch(/cannot be reached/)
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel({ roofs: [] }).ok).toBe(false)
    expect(evaluateDifficulty(null)).toBe(0)
  })

  it('rejects an obstacle too close to the landing and a drone too low to slide under', () => {
    const l = lv(15)
    const o = l.obstacles[0]
    const roof = l.roofs.find(r => o.x >= r.x0 && o.x <= r.x1)
    const crowded = { ...l, obstacles: [{ ...o, x: roof.x0 + 0.2 }, ...l.obstacles.slice(1)] }
    expect(validateLevel(crowded).ok).toBe(false)
    const lowDrone = { ...l, obstacles: [{ type: 'drone', x: roof.x0 + 6, w: 1.4, y0: roof.h + 0.3, y1: roof.h + 1.1 }] }
    expect(validateLevel(lowDrone).errors.join(' ')).toMatch(/too low/)
  })

  it('gives a tip about the hardest chunk', () => {
    expect(getHint(lv(25))).toBeTruthy()
    expect(getHint(null)).toBeNull()
  })
})

describe('endless courses', () => {
  it('grow deterministically, ramp speed with distance, and stay valid at the cap', () => {
    const a = extendCourse(generateLevel('run', { mode: 'endless' }), 80)
    const b = extendCourse(generateLevel('run', { mode: 'endless' }), 80)
    expect(a).toEqual(b)
    expect(a.endless).toBe(true)
    expect(a.finishX).toBeNull()
    expect(a.roofs[1].speed).toBeLessThan(7.5)
    expect(a.roofs.at(-1).speed).toBe(MAX_SPEED)
    const v = validateLevel(a)
    expect(v.ok, v.errors.slice(0, 3).join('; ')).toBe(true)
    for (let i = 1; i < a.roofs.length; i++) expect(a.roofs[i].speed).toBeGreaterThanOrEqual(a.roofs[i - 1].speed)
  })

  it('the daily course is the same for everyone on the same seed', () => {
    expect(generateLevel('rooftop:2026-12-02', { mode: 'daily' })).toEqual(generateLevel('rooftop:2026-12-02', { mode: 'daily' }))
  })
})
