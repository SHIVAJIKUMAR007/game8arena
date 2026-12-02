import { describe, expect, it } from 'vitest'
import { createSim, pathPoint, placeTower, reviveBase, sellTower, startWave, step, towerAt, upgradeTower } from './sim'
import { ENEMIES, MAX_TIER, TOWERS, invested, sellValue, towerStats, upgradeCost } from './towers'

/** A tiny hand-made level: a straight path down column 3, then whatever waves the test wants. */
function straight(waves, extra = {}) {
  const path = Array.from({ length: 10 }, (_, r) => r * 7 + 3)
  return { w: 7, h: 10, path, waves, startCoins: 500, baseMax: 5, ...extra }
}
const wave = (kind, count, hp, gap = 1) => ({ groups: [{ kind, count, hp, gap, delay: 0 }] })
const run = (sim, secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) step(sim, dt) }
const mk = (sim, s, id) => ({ id, kind: 'grunt', hp: 1000, maxHp: 1000, s, ...pathPoint(sim, s), slowF: 1, slowT: 0, dead: false })
const BESIDE_ROW_4 = 2 + 7 * 4 // the tile left of the path at row 4

describe('path and enemies', () => {
  it('pathPoint follows the cell centres and runs straight on past both ends', () => {
    const sim = createSim(straight([wave('grunt', 1, 10)]))
    expect(pathPoint(sim, 0)).toEqual({ x: 3.5, y: 0.5 })
    expect(pathPoint(sim, 2.5)).toEqual({ x: 3.5, y: 3 })
    expect(pathPoint(sim, -0.5).y).toBeCloseTo(0)
    expect(pathPoint(sim, 11).y).toBeCloseTo(11.5)
  })
  it('an enemy that walks off the end leaks and costs the base its leak value', () => {
    const sim = createSim(straight([wave('tank', 1, 999)]))
    startWave(sim)
    run(sim, 30)
    expect(sim.base).toBe(5 - ENEMIES.tank.leak)
    expect(sim.leaks).toBe(1)
    expect(sim.events.some(e => e.type === 'leak')).toBe(true)
  })
  it('the base falling ends the run in "down", and reviveBase restores it and replays the wave', () => {
    const sim = createSim(straight([wave('grunt', 6, 999, 0.5), wave('grunt', 1, 5)], { baseMax: 3 }))
    startWave(sim)
    run(sim, 30)
    expect(sim.phase).toBe('down')
    expect(sim.events.filter(e => e.type === 'down')).toHaveLength(1)
    step(sim, 1)
    expect(sim.events.filter(e => e.type === 'down')).toHaveLength(1) // frozen
    expect(reviveBase(sim)).toBe(true)
    expect(sim).toMatchObject({ phase: 'prep', base: 3, wave: 0 })
    expect(sim.enemies).toHaveLength(0)
    expect(reviveBase(sim)).toBe(false)
  })
})

describe('economy: building, selling and upgrading', () => {
  it('building spends coins and only works on open, non-path tiles', () => {
    const sim = createSim(straight([wave('grunt', 1, 10)]))
    expect(placeTower(sim, 2, 'arrow')).toMatchObject({ ok: true })
    expect(sim.coins).toBe(500 - TOWERS.arrow.cost)
    expect(placeTower(sim, 2, 'cannon')).toEqual({ ok: false, reason: 'occupied' })
    expect(placeTower(sim, 3, 'arrow')).toEqual({ ok: false, reason: 'path' })
    expect(placeTower(sim, 999, 'arrow')).toEqual({ ok: false, reason: 'cell' })
    expect(placeTower(sim, 4, 'laser')).toEqual({ ok: false, reason: 'kind' })
    sim.coins = 10
    expect(placeTower(sim, 4, 'arrow')).toEqual({ ok: false, reason: 'coins' })
  })
  it('upgrades cost more each tier, stop at the top, and only happen between waves', () => {
    const sim = createSim(straight([wave('grunt', 2, 1000)]))
    placeTower(sim, 2, 'arrow')
    const c1 = upgradeCost('arrow', 1), c2 = upgradeCost('arrow', 2)
    expect(c2).toBeGreaterThan(c1)
    expect(upgradeCost('arrow', MAX_TIER)).toBeNull()
    const before = sim.coins
    expect(upgradeTower(sim, 2)).toMatchObject({ ok: true })
    expect(sim.coins).toBe(before - c1)
    expect(towerAt(sim, 2).tier).toBe(2)
    expect(upgradeTower(sim, 2)).toMatchObject({ ok: true })
    expect(upgradeTower(sim, 2)).toEqual({ ok: false, reason: 'max' })
    expect(upgradeTower(sim, 5)).toEqual({ ok: false, reason: 'empty' })
    startWave(sim)
    expect(upgradeTower(sim, 2)).toEqual({ ok: false, reason: 'busy' })
    const top = towerStats('arrow', 3), base = towerStats('arrow', 1)
    expect(top.damage).toBeGreaterThan(base.damage)
    expect(top.range).toBeGreaterThan(base.range)
    expect(top.cooldown).toBeLessThan(base.cooldown)
  })
  it('selling refunds 70% of everything spent, any time', () => {
    const sim = createSim(straight([wave('grunt', 1, 10)]))
    placeTower(sim, 2, 'cannon')
    upgradeTower(sim, 2)
    const spent = invested('cannon', 2)
    expect(spent).toBe(TOWERS.cannon.cost + upgradeCost('cannon', 1))
    const before = sim.coins
    expect(sellTower(sim, 2)).toEqual({ ok: true, refund: sellValue('cannon', 2) })
    expect(sim.coins).toBe(before + Math.round(spent * 0.7))
    expect(towerAt(sim, 2)).toBeNull()
    expect(sellTower(sim, 2)).toEqual({ ok: false, reason: 'empty' })
  })
  it('kills pay their reward and clearing a wave pays a bonus, and the last wave wins', () => {
    const sim = createSim(straight([wave('grunt', 1, 5)]))
    placeTower(sim, 2, 'arrow')
    const coins = sim.coins
    startWave(sim)
    run(sim, 10)
    expect(sim.kills).toBe(1)
    expect(sim.phase).toBe('won')
    expect(sim.coins).toBe(coins + ENEMIES.grunt.reward + 15 + 3)
    expect(sim.events.some(e => e.type === 'win')).toBe(true)
    expect(placeTower(sim, 4, 'arrow').reason).toBe('over')
  })
})

describe('combat rules', () => {
  const lone = (kind, hp, count = 1, gap = 1) => {
    const sim = createSim(straight([wave('grunt', count, hp, gap), wave('grunt', 1, hp)]))
    placeTower(sim, BESIDE_ROW_4, kind)
    return sim
  }
  it('towers shoot the enemy furthest along the path', () => {
    const sim = createSim(straight([wave('grunt', 1, 1e6)]))
    placeTower(sim, BESIDE_ROW_4, 'arrow')
    sim.enemies = [mk(sim, 3.6, 1), mk(sim, 4.2, 2), mk(sim, 3.9, 3)]
    sim.phase = 'wave'
    sim.queue = [{ at: 1e9, kind: 'grunt', hp: 1 }] // keep the wave open
    step(sim, 0.2)
    const hurt = sim.enemies.filter(e => e.hp < 1000)
    expect(hurt.map(e => e.id)).toEqual([2])
  })
  it('arrow towers fire faster than cannons', () => {
    const a = lone('arrow', 1e6); startWave(a); run(a, 6)
    const c = lone('cannon', 1e6); startWave(c); run(c, 6)
    const shots = s => s.events.filter(e => e.type === 'shot').length
    expect(shots(a)).toBeGreaterThan(shots(c) * 2)
  })
  it('a cannon shell splashes enemies near the target but not far ones', () => {
    const sim = createSim(straight([wave('grunt', 1, 1e6)]))
    placeTower(sim, BESIDE_ROW_4, 'cannon')
    sim.enemies = [mk(sim, 4, 1), mk(sim, 3.5, 2), mk(sim, 1.2, 3)]
    sim.phase = 'wave'
    sim.queue = [{ at: 1e9, kind: 'grunt', hp: 1 }]
    step(sim, 0.2)
    const [front, near, far] = sim.enemies
    expect(front.hp).toBeLessThan(1000)
    expect(near.hp).toBeLessThan(1000)
    expect(near.hp).toBeGreaterThan(front.hp) // splash does less than a direct hit
    expect(far.hp).toBe(1000)
  })
  it('frost slows every enemy in range, and the slow wears off', () => {
    const sim = createSim(straight([wave('grunt', 1, 1e6)]))
    placeTower(sim, BESIDE_ROW_4, 'frost')
    sim.enemies = [mk(sim, 3.5, 1), mk(sim, 4.5, 2), mk(sim, 8.5, 3)]
    sim.phase = 'wave'
    sim.queue = [{ at: 1e9, kind: 'grunt', hp: 1 }]
    step(sim, 0.2)
    const [a, b, far] = sim.enemies
    expect(a.slowF).toBe(TOWERS.frost.slow)
    expect(b.slowF).toBe(TOWERS.frost.slow)
    expect(far.slowF).toBe(1)
    sim.towers.length = 0
    const s0 = a.s
    step(sim, 0.1)
    expect(a.s - s0).toBeLessThan(ENEMIES.grunt.speed * 0.1 * 0.9)
    run(sim, 2)
    expect(a.slowF).toBe(1)
  })
  it('does not step on bad dt', () => {
    const sim = createSim(straight([wave('grunt', 1, 5)]))
    step(sim, NaN); step(sim, -1); step(sim, 0)
    expect(sim.t).toBe(0)
  })
  it('the same level and the same actions always play out the same way', () => {
    const play = () => {
      const sim = createSim(straight([wave('grunt', 8, 60, 0.5), wave('runner', 4, 30)]))
      placeTower(sim, 2, 'arrow'); placeTower(sim, 4 + 7 * 3, 'cannon')
      startWave(sim); run(sim, 60)
      return [sim.coins, sim.kills, sim.base, sim.leaks, sim.t.toFixed(3)]
    }
    expect(play()).toEqual(play())
  })
})
