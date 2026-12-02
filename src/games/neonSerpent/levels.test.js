import { describe, expect, it } from 'vitest'
import { validateEngine } from '../../platform/engine'
import {
  FAST_TICK, LEVEL_COUNT, MAX_DIFFICULTY, MAX_SIZE, MIN_SIZE, SLOW_TICK, buildLevel, engine, evaluateDifficulty, generateLevel,
  getHint, getSolution, paramsFor, stepCell, targetDifficulty, validateLevel,
} from './levels'

const seedFor = l => `snake:L${l}`
const campaign = Array.from({ length: 60 }, (_, i) => i + 1)

describe('engine contract', () => {
  it('implements the shared game-engine interface', () => {
    expect(validateEngine(engine).ok).toBe(true)
    for (const m of ['generateLevel', 'validateLevel', 'evaluateDifficulty', 'getSolution', 'getHint']) expect(typeof engine[m]).toBe('function')
  })
})

describe('deterministic generation', () => {
  it('the same seed and level build exactly the same maze', () => {
    for (const level of [1, 7, 20, 40, 55]) {
      expect(JSON.stringify(buildLevel('abc', { level }))).toBe(JSON.stringify(buildLevel('abc', { level })))
    }
  })
  it('a different seed gives a different maze once there are walls', () => {
    expect(buildLevel('abc', { level: 30 }).walls).not.toEqual(buildLevel('xyz', { level: 30 }).walls)
    expect(buildLevel('abc', { level: 30 }).orbOrder).not.toEqual(buildLevel('xyz', { level: 30 }).orbOrder)
  })
  it('generateLevel caches but returns the same content', () => {
    expect(generateLevel('s', { level: 5 })).toBe(generateLevel('s', { level: 5 }))
    expect(generateLevel('s', { level: 5 })).toEqual(buildLevel('s', { level: 5 }))
  })
})

describe('every level is valid and fully reachable', () => {
  it.each(campaign)('level %i passes validateLevel and the solution reaches every orb', level => {
    const ls = generateLevel(seedFor(level), { level })
    expect(validateLevel(ls)).toEqual({ ok: true, errors: [] })
    const sol = getSolution(ls)
    expect(sol).not.toBeNull()
    expect(sol.orbs).toHaveLength(ls.target - ls.startLen)
    // The route is a real walk: each cell leads to the next by one step (or a portal jump).
    for (let i = 0; i < sol.route.length - 1; i++) {
      const a = sol.route[i], b = sol.route[i + 1]
      expect(['u', 'd', 'l', 'r'].some(d => stepCell(ls, a, d) === b), `${level}:${i}`).toBe(true)
    }
    for (const orb of sol.orbs) expect(sol.route).toContain(orb)
  })

  it('seeds beyond the cap keep producing valid mazes at the capped settings', () => {
    for (let level = LEVEL_COUNT; level <= LEVEL_COUNT + 25; level++) {
      for (const seed of ['a', 'daily:2026-12-02', `x${level}`]) {
        const ls = buildLevel(seed, { level })
        expect(validateLevel(ls), `${seed}:${level}`).toEqual({ ok: true, errors: [] })
        expect(ls.w).toBe(MAX_SIZE)
        expect(ls.tickMs).toBe(FAST_TICK)
        expect(ls.target).toBe(paramsFor(LEVEL_COUNT).target)
        expect(ls.difficulty).toBeLessThanOrEqual(MAX_DIFFICULTY)
      }
    }
  })

  it('the endless course validates', () => {
    const ls = buildLevel('endless', { level: 10, endless: true })
    expect(validateLevel(ls).ok).toBe(true)
    expect(getSolution(ls).orbs).toHaveLength(12)
  })
})

describe('progression curve', () => {
  it('level 1 is easy: an open slow field with no portals or hazards', () => {
    const ls = generateLevel(seedFor(1), { level: 1 })
    expect(ls.w).toBe(MIN_SIZE)
    expect(ls.tickMs).toBe(SLOW_TICK)
    expect(ls.wallCount).toBe(0)
    expect(ls.hazards).toHaveLength(0)
    expect(ls.portals).toHaveLength(0)
    expect(ls.difficulty).toBeLessThan(5)
  })

  it('difficulty rises gradually, never spikes between neighbouring levels and never exceeds the cap', () => {
    let prev = null
    for (const level of campaign) {
      const d = generateLevel(seedFor(level), { level }).difficulty
      expect(d).toBeGreaterThanOrEqual(0)
      expect(d).toBeLessThanOrEqual(MAX_DIFFICULTY)
      if (prev !== null) expect(Math.abs(d - prev), `level ${level}`).toBeLessThanOrEqual(12)
      prev = d
    }
    // The ramp itself is monotonic and flat at the cap.
    for (let l = 1; l < 80; l++) expect(targetDifficulty(l + 1)).toBeGreaterThanOrEqual(targetDifficulty(l))
    expect(targetDifficulty(LEVEL_COUNT)).toBe(MAX_DIFFICULTY)
    expect(targetDifficulty(500)).toBe(MAX_DIFFICULTY)
  })

  it('speed, size, target, hazards and portals only ever grow, and stay within their limits', () => {
    let p = paramsFor(1)
    for (let l = 2; l <= 80; l++) {
      const q = paramsFor(l)
      expect(q.tickMs).toBeLessThanOrEqual(p.tickMs)
      for (const k of ['size', 'target', 'hazards', 'portalPairs', 'density']) expect(q[k], `${k}@${l}`).toBeGreaterThanOrEqual(p[k])
      expect(q.size).toBeLessThanOrEqual(MAX_SIZE)
      expect(q.tickMs).toBeGreaterThanOrEqual(FAST_TICK)
      expect(q.hazards).toBeLessThanOrEqual(3)
      expect(q.portalPairs).toBeLessThanOrEqual(2)
      p = q
    }
  })

  it('introduces portals and hazards on the levels the tutorial promises', () => {
    const firstPortal = campaign.find(l => paramsFor(l).portalPairs > 0)
    const firstHazard = campaign.find(l => paramsFor(l).hazards > 0)
    expect([firstPortal, firstHazard]).toEqual([8, 6])
  })

  it('evaluateDifficulty clamps and survives junk', () => {
    expect(evaluateDifficulty(null)).toBe(0)
    expect(evaluateDifficulty({ tickMs: -999, density: 99, hazards: new Array(50), portals: new Array(50), target: 9999 })).toBeLessThanOrEqual(MAX_DIFFICULTY)
  })
})

describe('validateLevel rejects broken levels', () => {
  const base = () => structuredClone(buildLevel('v', { level: 40 }))
  it('non-objects', () => {
    expect(validateLevel(null).ok).toBe(false)
    expect(validateLevel('x').ok).toBe(false)
  })
  it('a wall on the spawn', () => {
    const ls = base()
    ls.walls[ls.spawn.head] = 1
    expect(validateLevel(ls).ok).toBe(false)
  })
  it('a maze split in two', () => {
    const ls = base()
    for (let y = 0; y < ls.h; y++) ls.walls[y * ls.w + ls.w - 3] = 1
    expect(validateLevel(ls).errors.join()).toMatch(/connected|orb|open/)
  })
  it('unpaired portals', () => {
    const ls = base()
    expect(ls.portals.length).toBeGreaterThan(0)
    delete ls.portalMap[ls.portals[0][0]]
    expect(validateLevel(ls).errors.join()).toMatch(/portal/)
  })
  it('a hazard lane through a wall', () => {
    const ls = base()
    expect(ls.hazards.length).toBeGreaterThan(0)
    ls.walls[ls.hazards[0].path[1]] = 1
    expect(validateLevel(ls).ok).toBe(false)
  })
  it('a target the board cannot hold', () => {
    const ls = base()
    ls.target = 500
    expect(validateLevel(ls).ok).toBe(false)
  })
})

describe('getHint', () => {
  it('points at the first orb from the spawn, never reversing', () => {
    const ls = generateLevel(seedFor(1), { level: 1 })
    const h = getHint(ls)
    expect(['u', 'd', 'l', 'r']).toContain(h.dir)
    expect(h.dir).not.toBe('l')
    expect(h.path.at(-1)).toBe(ls.orbOrder[0])
  })
  it('routes around the snake and hazards, and falls back to any safe move', () => {
    const ls = generateLevel(seedFor(1), { level: 1 })
    const head = ls.spawn.head
    const live = { snake: [head, ...ls.spawn.body], dir: 'r', orb: head + 3, hazards: [head + 1] }
    const h = getHint(ls, live)
    expect(h.path).not.toContain(head + 1)
    expect(getHint(ls, { ...live, orb: -5, hazards: [] })).toMatchObject({ path: [] })
  })
})
