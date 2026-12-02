import { describe, expect, it } from 'vitest'
import { validateEngine } from '../../platform/engine'
import {
  H, LEVEL_COUNT, MAX_DIFFICULTY, MAX_PATH, MIN_PATH, W, engine, evaluateDifficulty, generateLevel, generatePath, getHint,
  getSolution, paramsFor, rankSites, targetDifficulty, validateLevel,
} from './levels'
import { createRng } from '../../platform/rng'
import { playBot } from './bot'

const lvl = (n, seed = `lane:L${n}`) => generateLevel(seed, { level: n })

describe('engine contract', () => {
  it('implements the shared game-engine interface', () => {
    expect(validateEngine(engine).ok).toBe(true)
    expect(typeof engine.getSolution).toBe('function')
    expect(typeof engine.getHint).toBe('function')
  })
})

describe('deterministic generation', () => {
  it('the same seed and level give the same level, a different seed gives another', () => {
    const a = JSON.parse(JSON.stringify(generateLevel('seed-a', { level: 12 })))
    const again = JSON.parse(JSON.stringify(generateLevel('seed-a', { level: 12 })))
    expect(again).toEqual(a)
    const b = generateLevel('seed-b', { level: 12 })
    expect(b.path).not.toEqual(a.path)
  })
  it('the path generator itself is deterministic', () => {
    expect(generatePath(createRng('x'), 24)).toEqual(generatePath(createRng('x'), 24))
  })
})

describe('paths and validation', () => {
  it.each([1, 2, 5, 10, 20, 30, 40, 41, 60, 100])('level %i is valid, connected edge to edge and never needs the fallback', n => {
    const ls = lvl(n)
    expect(validateLevel(ls), JSON.stringify(validateLevel(ls).errors)).toEqual({ ok: true, errors: [] })
    expect(ls.fallback).toBe(false)
    expect(Math.floor(ls.path[0] / W)).toBe(0)
    expect(Math.floor(ls.path.at(-1) / W)).toBe(H - 1)
  })
  it('many seeds all give valid levels at the cap', () => {
    for (let i = 0; i < 60; i++) {
      const ls = generateLevel(`probe:${i}`, { level: 50 })
      expect(validateLevel(ls).ok, `seed ${i}`).toBe(true)
    }
  })
  it('the serpentine fallback is valid too', () => {
    // Force the fallback by asking for a length the walk cannot make in its budget of one attempt.
    const base = lvl(1)
    for (const target of [20, 26, 31]) {
      const path = generatePath(createRng(`f${target}`), target).path
      expect(validateLevel({ ...base, path }).ok, `target ${target}`).toBe(true)
    }
  })
  it('rejects broken levels without throwing', () => {
    const ok = lvl(3)
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel({}).ok).toBe(false)
    expect(validateLevel({ ...ok, path: [...ok.path.slice(0, 5), ok.path[8], ...ok.path.slice(9)] }).ok).toBe(false)
    expect(validateLevel({ ...ok, path: ok.path.slice(0, 12) }).ok).toBe(false) // does not reach the bottom edge
    expect(validateLevel({ ...ok, startCoins: 100 }).errors.join()).toMatch(/minimum defence/)
    expect(validateLevel({ ...ok, waves: [] }).ok).toBe(false)
    expect(validateLevel({ ...ok, waves: [{ groups: [{ kind: 'ghost', count: 1, hp: 1, gap: 1, delay: 0 }] }] }).ok).toBe(false)
  })
  it('there are plenty of build tiles beside the path', () => {
    for (const n of [1, 40]) expect(rankSites(lvl(n)).filter(s => s.cover >= 3).length).toBeGreaterThanOrEqual(8)
  })
})

describe('progression', () => {
  const ladder = Array.from({ length: 80 }, (_, i) => i + 1)
  it('level 1 starts easy and the target ramp is smooth and capped', () => {
    expect(lvl(1).difficulty).toBeLessThan(10)
    let prev = targetDifficulty(1)
    for (const n of ladder.slice(1)) {
      const t = targetDifficulty(n)
      expect(t).toBeGreaterThanOrEqual(prev)
      expect(t - prev).toBeLessThanOrEqual(5)
      expect(t).toBeLessThanOrEqual(MAX_DIFFICULTY)
      prev = t
    }
    expect(targetDifficulty(LEVEL_COUNT)).toBe(MAX_DIFFICULTY)
    expect(targetDifficulty(LEVEL_COUNT + 50)).toBe(MAX_DIFFICULTY)
  })
  it('measured difficulty never exceeds the cap and has no sudden spikes between consecutive levels', () => {
    let prev = lvl(1).difficulty
    for (const n of ladder.slice(1)) {
      const d = lvl(n).difficulty
      expect(d).toBeLessThanOrEqual(MAX_DIFFICULTY)
      expect(Math.abs(d - prev), `level ${n - 1} to ${n}`).toBeLessThanOrEqual(14)
      prev = d
    }
  })
  it('the design numbers move gently and stop at the cap', () => {
    let prev = paramsFor(1)
    expect(prev.pathTarget).toBe(MAX_PATH)
    for (const n of ladder.slice(1)) {
      const p = paramsFor(n)
      expect(p.pathTarget).toBeLessThanOrEqual(prev.pathTarget)
      expect(prev.pathTarget - p.pathTarget).toBeLessThanOrEqual(1)
      expect(p.waveCount - prev.waveCount).toBeLessThanOrEqual(1)
      expect(p.startCoins).toBeLessThanOrEqual(prev.startCoins)
      prev = p
    }
    expect(paramsFor(LEVEL_COUNT)).toMatchObject({ pathTarget: MIN_PATH, waveCount: 12 })
    expect(paramsFor(500)).toMatchObject({ pathTarget: MIN_PATH, waveCount: 12, startCoins: paramsFor(LEVEL_COUNT).startCoins })
  })
  it('every 5th level ends with a boss, and past the cap new levels keep making new variations', () => {
    expect(lvl(5).waves.at(-1).groups.some(g => g.kind === 'boss')).toBe(true)
    expect(lvl(4).waves.some(w => w.groups.some(g => g.kind === 'boss'))).toBe(false)
    const paths = new Set([50, 51, 52, 53, 54, 55].map(n => lvl(n).path.join()))
    expect(paths.size).toBeGreaterThan(1)
  })
  it('evaluateDifficulty clamps and survives junk', () => {
    expect(evaluateDifficulty(null)).toBe(0)
    expect(evaluateDifficulty({})).toBe(0)
    const huge = { ...lvl(40), startCoins: 1, waves: lvl(40).waves.map(w => ({ groups: w.groups.map(g => ({ ...g, hp: g.hp * 100 })) })) }
    expect(evaluateDifficulty(huge)).toBeLessThanOrEqual(MAX_DIFFICULTY)
  })
})

describe('winnable', () => {
  it('a plain greedy defender wins every level from 1 to 45', () => {
    for (let n = 1; n <= 45; n++) expect(playBot(lvl(n)).won, `level ${n}`).toBe(true)
  })
  it('and levels past the cap with other seeds', () => {
    for (let i = 0; i < 12; i++) {
      expect(playBot(generateLevel(`beyond:${i}`, { level: 40 + i * 7 })).won, `seed ${i}`).toBe(true)
    }
  })
})

describe('solution and hint', () => {
  it('suggest buildable tiles on good ground, and the hint moves on once a tile is taken', () => {
    const ls = lvl(8)
    const plan = getSolution(ls)
    expect(plan.length).toBeGreaterThan(3)
    expect(plan.every(p => !ls.path.includes(p.cell))).toBe(true)
    const h1 = getHint(ls)
    expect(h1.cell).toBe(plan[0].cell)
    expect(h1.text).toMatch(/column \d+, row \d+/)
    expect(getHint({ ...ls, towers: [h1.cell] }).cell).not.toBe(h1.cell)
    expect(getHint(null)).toBeNull()
  })
})
