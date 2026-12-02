import { describe, expect, it } from 'vitest'
import { validateEngine } from '../../platform/engine'
import {
  LEVEL_COUNT, MAX_DEPTH, MAX_DIFFICULTY, MAX_TILES, MAX_TYPES, MIN_TILES, MIN_TYPES, engine, evaluateDifficulty,
  generateLevel, getHint, getSolution, paramsFor, validateLevel,
} from './levels'
import { replay } from './logic'
import { solve } from './solver'

describe('Tile Trio engine contract', () => {
  it('implements the shared game-engine interface', () => {
    expect(validateEngine(engine)).toEqual({ ok: true, errors: [] })
  })

  it('same seed and level always give the same level; other seeds differ', () => {
    const a = JSON.stringify(generateLevel('t:same', { level: 12 }).tiles)
    expect(JSON.stringify(generateLevel('t:same', { level: 12 }).tiles)).toBe(a)
    expect(JSON.stringify(generateLevel('t:other', { level: 12 }).tiles)).not.toBe(a)
  })

  it('level 1 starts easy: 3 types, 18 tiles, 2 layers', () => {
    const l = generateLevel('tiles:L1', { level: 1 })
    expect(paramsFor(1)).toMatchObject({ types: 3, depth: 2, tiles: 18, span: 3 })
    expect(l.tiles).toHaveLength(18)
    expect(Math.max(...l.tiles.map(t => t.z))).toBe(1)
    expect(l.difficulty).toBeLessThan(10)
  })
})

describe('progression', () => {
  const levels = Array.from({ length: 80 }, (_, i) => i + 1)

  it('never gets easier, never jumps far, and never passes the cap', () => {
    let prev = null
    for (const L of levels) {
      const d = generateLevel('tiles:ramp', { level: L }).difficulty
      expect(d).toBeLessThanOrEqual(MAX_DIFFICULTY)
      if (prev !== null) {
        expect(d).toBeGreaterThanOrEqual(prev - 1e-9)
        expect(d - prev, `level ${L}`).toBeLessThanOrEqual(14)
      }
      prev = d
    }
  })

  it('every knob stays inside its cap, and the caps hold after the last ramp level', () => {
    for (const L of levels) {
      const p = paramsFor(L)
      expect(p.types).toBeGreaterThanOrEqual(MIN_TYPES)
      expect(p.types).toBeLessThanOrEqual(MAX_TYPES)
      expect(p.tiles).toBeGreaterThanOrEqual(MIN_TILES)
      expect(p.tiles).toBeLessThanOrEqual(MAX_TILES)
      expect(p.depth).toBeLessThanOrEqual(MAX_DEPTH)
      expect(p.span).toBeLessThanOrEqual(9)
      expect(p.tiles / 3).toBeGreaterThanOrEqual(p.types)
    }
    expect(paramsFor(LEVEL_COUNT)).toEqual(paramsFor(LEVEL_COUNT + 40))
  })

  it('past the cap new variations keep coming at the capped difficulty', () => {
    const a = generateLevel('tiles:cap', { level: LEVEL_COUNT + 5 })
    const b = generateLevel('tiles:cap', { level: LEVEL_COUNT + 6 })
    expect(a.difficulty).toBe(b.difficulty)
    expect(JSON.stringify(a.tiles)).not.toBe(JSON.stringify(b.tiles))
  })

  it('every level 1 to 60 validates (a search proves it can be won)', () => {
    for (let L = 1; L <= 60; L++) {
      const r = validateLevel(generateLevel(`tiles:L${L}`, { level: L }))
      expect(r.errors, `level ${L}`).toEqual([])
    }
  }, 120000)

  it('levels past the cap validate for several seeds', () => {
    for (const seed of ['a', 'b', 'c', 'tiles:daily:2026-01-01']) {
      for (const L of [51, 70, 120]) {
        const r = validateLevel(generateLevel(seed, { level: L }))
        expect(r.errors, `${seed} L${L}`).toEqual([])
      }
    }
  }, 120000)
})

describe('validation', () => {
  const l = generateLevel('tiles:val', { level: 10 })
  it('rejects broken levels', () => {
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel({ ...l, tiles: l.tiles.slice(1) }).ok).toBe(false)
    const bad = l.tiles.map((t, i) => (i === 0 ? { ...t, type: t.type + 1 } : t))
    expect(validateLevel({ ...l, tiles: bad }).errors.join()).toMatch(/multiple of 3/)
    expect(validateLevel({ ...l, tiles: l.tiles.map((t, i) => (i ? t : { ...t, z: 9 })) }).errors.join()).toMatch(/layers/)
  })

  it('the search tells winnable from unwinnable piles', () => {
    const flat = Array.from({ length: 24 }, (_, i) => ({ id: i, x: (i % 6) * 2, y: Math.floor(i / 6) * 2, z: 0, type: i % 8 }))
    expect(solve({ tiles: flat }, { budget: 100000 }).status).toBe('solved')
    // A single tower whose faces cycle through 8 types: the tray must fill with distinct faces.
    const tower = Array.from({ length: 24 }, (_, i) => ({ id: i, x: 0, y: 0, z: 23 - i, type: i % 8 }))
    expect(solve({ tiles: tower }, { budget: 100000 }).status).toBe('dead')
  })
})

describe('solution and hints', () => {
  it('getSolution clears the board', () => {
    for (const L of [1, 8, 25, 50]) {
      const l = generateLevel('tiles:sol', { level: L })
      const r = replay(l.tiles.map(t => t.type), getSolution(l))
      expect(r.full).toBe(-1)
      expect(r.picked.size).toBe(l.tiles.length)
      expect(r.tray).toEqual([])
    }
  })

  it('following the hint every time wins', () => {
    for (const L of [1, 10, 30]) {
      const l = generateLevel('tiles:hint', { level: L })
      const picks = []
      for (let guard = 0; guard < 100; guard++) {
        const h = getHint({ ...l, picks })
        if (!h) break
        expect(h.winnable).toBe(true)
        picks.push(h.tile)
      }
      const r = replay(l.tiles.map(t => t.type), picks)
      expect(r.picked.size).toBe(l.tiles.length)
      expect(r.tray).toEqual([])
    }
  })

  it('evaluateDifficulty clamps odd input', () => {
    expect(evaluateDifficulty(null)).toBe(0)
    expect(evaluateDifficulty({ tiles: [] })).toBe(0)
    expect(evaluateDifficulty({ tiles: Array.from({ length: 900 }, (_, i) => ({ type: i, z: 40 })), span: 99 })).toBeLessThanOrEqual(MAX_DIFFICULTY)
    expect(generateLevel('x', { level: 3 }).tiles.length).toBeLessThanOrEqual(MAX_TILES)
  })
})
