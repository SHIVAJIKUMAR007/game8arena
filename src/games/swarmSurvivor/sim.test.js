import { describe, expect, it } from 'vitest'
import { generateLevel, levelSeed } from './levels'
import { MAX_BULLETS, MAX_ENEMIES, MAX_GEMS, choose, createSim, nearestEnemy, revive, step } from './sim'
import { BASE_HERO, UPGRADES, applyUpgrade, offerUpgrades, xpToNext } from './upgrades'
import { createRng } from '../../platform/rng'

const DT = 1 / 60
const stage = (n = 1, extra = {}) => ({ ...generateLevel(levelSeed(n), { level: n }), ...extra })
/** A quiet stage: no trickle and no waves, so tests place every enemy themselves. */
const quiet = (extra = {}) => stage(1, { spawnRate: 0.0001, waves: [], ...extra })
const run = (s, seconds, input) => { for (let i = 0; i < seconds * 60; i++) step(s, DT, input) }

function addEnemy(s, x, y, hp = 3) {
  const e = { id: s.nextId++, type: 'crawler', x, y, r: 11, hp, maxHp: hp, speed: 0, dmg: 8, xp: 1, elite: false, boss: false, flash: 0, bladeCd: 0, shootCd: 9, mode: 'walk', modeT: 0, burstCd: 9, chargeCd: 9, vx: 0, vy: 0, wob: 0 }
  s.enemies.push(e)
  return e
}

describe('Swarm Survivor simulation', () => {
  it('auto-aim picks the nearest enemy and the shot kills it', () => {
    const s = createSim(quiet())
    const h = s.hero
    const far = addEnemy(s, h.x + 300, h.y)
    const near = addEnemy(s, h.x - 120, h.y)
    expect(nearestEnemy(s, h.x, h.y)).toBe(near)
    run(s, 1)
    expect(s.enemies).not.toContain(near)
    expect(s.enemies).toContain(far)
    expect(s.kills).toBe(1)
  })

  it('a kill drops an XP gem that the hero can collect', () => {
    const s = createSim(quiet())
    addEnemy(s, s.hero.x + 40, s.hero.y)
    run(s, 0.5)
    expect(s.kills).toBe(1)
    run(s, 1)
    expect(s.gems).toHaveLength(0)
    expect(s.hero.xp).toBe(1)
  })

  it('filling the XP bar opens a choice of 3 upgrades and stops the clock until one is picked', () => {
    const s = createSim(quiet())
    s.hero.xp = xpToNext(1) - 1
    addEnemy(s, s.hero.x + 40, s.hero.y)
    run(s, 2)
    expect(s.hero.level).toBe(2)
    expect(s.choice).toHaveLength(3)
    expect(new Set(s.choice).size).toBe(3)
    const t = s.t
    run(s, 1)
    expect(s.t).toBe(t) // frozen while choosing
    const before = { ...s.hero }
    const id = choose(s, 0)
    expect(id).toBeTruthy()
    expect(s.choice).toBeNull()
    expect(s.ranks[id]).toBe(1)
    expect(JSON.stringify(s.hero)).not.toBe(JSON.stringify(before))
  })

  it('upgrades change the hero and stop at their maximum rank', () => {
    const h = { ...BASE_HERO, hp: 100 }
    const ranks = {}
    expect(applyUpgrade(h, ranks, 'multishot')).toBe(true)
    expect(h.projectiles).toBe(2)
    applyUpgrade(h, ranks, 'vigor')
    expect(h.maxHp).toBe(125)
    applyUpgrade(h, ranks, 'blades')
    expect(h.blades).toBe(1)
    for (let i = 0; i < 10; i++) applyUpgrade(h, ranks, 'pierce')
    expect(h.pierce).toBe(3)
    expect(applyUpgrade(h, ranks, 'nope')).toBe(false)
    const maxed = Object.fromEntries(UPGRADES.map(u => [u.id, u.max]))
    expect(offerUpgrades(maxed, createRng('x'))).toEqual(['patch'])
  })

  it('orbit blades cut enemies that come close', () => {
    const s = createSim(quiet())
    s.hero.blades = 2
    s.hero.fireRate = 0.0001
    s.hero.fireCd = 999
    const e = addEnemy(s, s.hero.x + 66, s.hero.y, 30)
    run(s, 2)
    expect(e.hp).toBeLessThan(30)
  })

  it('reports a death at 0 HP and a revive clears nearby enemies and grants protection', () => {
    const s = createSim(quiet())
    s.hero.hp = 5
    s.hero.fireCd = 999
    addEnemy(s, s.hero.x + 10, s.hero.y, 50)
    step(s, DT)
    expect(s.down).toBe(true)
    expect(s.events.some(e => e.type === 'down')).toBe(true)
    const t = s.t
    step(s, DT)
    expect(s.t).toBe(t)
    revive(s)
    expect(s.down).toBe(false)
    expect(s.hero.hp).toBe(s.hero.maxHp)
    expect(s.hero.invuln).toBe(2)
    expect(s.enemies).toHaveLength(0)
  })

  it('a stage without a boss is won when the timer runs out', () => {
    const s = createSim(quiet())
    s.hero.invuln = 1e9
    run(s, 61)
    expect(s.won).toBe(true)
    expect(s.events.some(e => e.type === 'win')).toBe(true)
  })

  it('a boss stage spawns the Warden at the end of the timer and is won by beating it', () => {
    const st = stage(5, { spawnRate: 0.0001, waves: [], startPicks: 0 })
    const s = createSim(st)
    s.hero.invuln = 1e9
    run(s, st.duration + 0.1)
    expect(s.won).toBe(false)
    expect(s.boss).toBeTruthy()
    s.boss.hp = 0.1
    s.hero.damage = 100
    s.hero.fireCd = 0
    run(s, 3)
    expect(s.boss).toBeNull()
    expect(s.won).toBe(true)
  })

  it('later stages open with free upgrade picks before the clock starts', () => {
    const s = createSim(stage(10, { spawnRate: 0.0001, waves: [] }))
    expect(s.choice).toHaveLength(3)
    expect(s.pendingLevelUps).toBe(3)
    run(s, 1)
    expect(s.t).toBe(0)
    for (let i = 0; i < 3; i++) choose(s, 0)
    expect(s.choice).toBeNull()
    expect(Object.values(s.ranks).reduce((a, b) => a + b, 0)).toBe(3)
    run(s, 1)
    expect(s.t).toBeGreaterThan(0.9)
  })

  it('caps live enemies, projectiles and gems', () => {
    const s = createSim(stage(25, { spawnRate: 5 }))
    s.hero.invuln = 1e9
    s.hero.projectiles = 40
    s.hero.fireRate = 30
    for (let i = 0; i < 60 * 40; i++) {
      step(s, DT)
      s.hero.invuln = 1e9
      if (s.choice) choose(s, 0)
      expect(s.enemies.length).toBeLessThanOrEqual(MAX_ENEMIES)
      expect(s.bullets.length).toBeLessThanOrEqual(MAX_BULLETS)
      expect(s.gems.length).toBeLessThanOrEqual(MAX_GEMS)
    }
    expect(s.kills).toBeGreaterThan(50)
  })

  it('is deterministic for the same stage and inputs', () => {
    const a = createSim(stage(9)), b = createSim(stage(9))
    for (const s of [a, b]) {
      s.hero.invuln = 1e9
      for (let i = 0; i < 60 * 20; i++) { step(s, DT, { x: Math.sin(i / 50), y: 0.3 }); if (s.choice) choose(s, 1) }
    }
    expect(a.kills).toBe(b.kills)
    expect(a.hero.x).toBeCloseTo(b.hero.x, 6)
    expect(a.enemies.length).toBe(b.enemies.length)
  })

  it('endless runs get tougher over time and bring a boss every 100 seconds', () => {
    const s = createSim(generateLevel('swarm:E1', { level: 1, endless: true }))
    const first = s.params.hpMult
    s.hero.invuln = 1e9
    for (let i = 0; i < 60 * 101; i++) {
      step(s, DT)
      s.hero.invuln = 1e9
      if (s.choice) choose(s, 0)
    }
    expect(s.params.hpMult).toBeGreaterThan(first)
    expect(s.bossSpawned).toBe(true)
    expect(s.won).toBe(false)
  })
})
