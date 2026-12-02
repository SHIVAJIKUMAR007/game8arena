// Lane Guard simulation: pure functions over a plain state object, no React, no DOM, no randomness (a level
// already holds every wave), so the same level and the same player actions always play out the same way.
//
// World units are grid cells; a cell's centre is (col + 0.5, row + 0.5). Enemies walk along the path by a
// distance `s` measured in cells from the centre of the first path cell (they spawn at s = -0.5, just above
// the top edge, and leak at s = length - 0.5, just below the bottom edge).
//
// Phases: 'prep' (build, upgrade, then call the wave) → 'wave' → 'prep' … → 'won'.
// 'down' is set when the base falls; the board spends a shell life and calls reviveBase(), or the run is over.
import { ENEMIES, TOWERS, MAX_TIER, sellValue, towerStats, upgradeCost } from './towers'

export const WAVE_BONUS_BASE = 15
export const WAVE_BONUS_PER_WAVE = 3

/** @param {Object} level from levels.js generateLevel */
export function createSim(level) {
  return {
    level,
    w: level.w,
    h: level.h,
    path: level.path,
    pathSet: new Set(level.path),
    t: 0,
    phase: 'prep',
    wave: 0, // waves fully cleared so far
    waveT: 0,
    queue: [],
    enemies: [],
    towers: [],
    coins: level.startCoins,
    base: level.baseMax,
    baseMax: level.baseMax,
    kills: 0,
    leaks: 0,
    nextId: 1,
    events: [],
  }
}

export const cellXY = (sim, cell) => ({ c: cell % sim.w, r: Math.floor(cell / sim.w) })
export const towerAt = (sim, cell) => sim.towers.find(t => t.cell === cell) || null

/** Point on the path at distance s (cells) from the first cell's centre; before the start and past the end it runs straight down. */
export function pathPoint(sim, s) {
  const p = sim.path
  const at = i => ({ x: (p[i] % sim.w) + 0.5, y: Math.floor(p[i] / sim.w) + 0.5 })
  if (s <= 0) { const a = at(0); return { x: a.x, y: a.y + s } }
  if (s >= p.length - 1) { const a = at(p.length - 1); return { x: a.x, y: a.y + (s - (p.length - 1)) } }
  const i = Math.floor(s)
  const f = s - i
  const a = at(i), b = at(i + 1)
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
}

const emit = (sim, ev) => sim.events.push(ev)
const closed = sim => sim.phase === 'won' || sim.phase === 'down'

/** Tower actions return { ok: true, … } or { ok: false, reason }. */
export function placeTower(sim, cell, kind) {
  if (closed(sim)) return { ok: false, reason: 'over' }
  if (!TOWERS[kind]) return { ok: false, reason: 'kind' }
  if (!Number.isInteger(cell) || cell < 0 || cell >= sim.w * sim.h) return { ok: false, reason: 'cell' }
  if (sim.pathSet.has(cell)) return { ok: false, reason: 'path' }
  if (towerAt(sim, cell)) return { ok: false, reason: 'occupied' }
  const cost = TOWERS[kind].cost
  if (sim.coins < cost) return { ok: false, reason: 'coins' }
  sim.coins -= cost
  const tower = { id: sim.nextId++, cell, kind, tier: 1, cd: 0.15 }
  sim.towers.push(tower)
  emit(sim, { type: 'build', cell, kind })
  return { ok: true, tower, cost }
}

/** Upgrades only happen between waves. */
export function upgradeTower(sim, cell) {
  const tower = towerAt(sim, cell)
  if (!tower) return { ok: false, reason: 'empty' }
  if (sim.phase !== 'prep') return { ok: false, reason: 'busy' }
  const cost = upgradeCost(tower.kind, tower.tier)
  if (cost == null) return { ok: false, reason: 'max' }
  if (sim.coins < cost) return { ok: false, reason: 'coins' }
  sim.coins -= cost
  tower.tier += 1
  emit(sim, { type: 'upgrade', cell, kind: tower.kind, tier: tower.tier })
  return { ok: true, tower, cost }
}

/** Selling is allowed at any time and refunds 70% of everything spent on the tower. */
export function sellTower(sim, cell) {
  const i = sim.towers.findIndex(t => t.cell === cell)
  if (i < 0 || closed(sim)) return { ok: false, reason: i < 0 ? 'empty' : 'over' }
  const [tower] = sim.towers.splice(i, 1)
  const refund = sellValue(tower.kind, tower.tier)
  sim.coins += refund
  emit(sim, { type: 'sell', cell, kind: tower.kind })
  return { ok: true, refund }
}

/** Calls the next wave. Returns false when it is not time to. */
export function startWave(sim) {
  if (sim.phase !== 'prep') return false
  const wave = sim.level.waves[sim.wave]
  if (!wave) return false
  const queue = []
  for (const g of wave.groups) {
    for (let i = 0; i < g.count; i++) queue.push({ at: g.delay + i * g.gap, kind: g.kind, hp: g.hp })
  }
  queue.sort((a, b) => a.at - b.at)
  sim.queue = queue
  sim.waveT = 0
  sim.phase = 'wave'
  emit(sim, { type: 'waveStart', wave: sim.wave + 1, boss: wave.groups.some(g => g.kind === 'boss') })
  return true
}

function damage(sim, e, amount) {
  if (e.dead) return
  e.hp -= amount
  emit(sim, { type: 'hit', x: e.x, y: e.y })
  if (e.hp <= 0) {
    e.dead = true
    sim.coins += ENEMIES[e.kind].reward
    sim.kills += 1
    emit(sim, { type: 'kill', x: e.x, y: e.y, kind: e.kind })
  }
}

function fire(sim, tower, stats, target) {
  const c = (tower.cell % sim.w) + 0.5, r = Math.floor(tower.cell / sim.w) + 0.5
  if (tower.kind === 'arrow') {
    damage(sim, target, stats.damage)
    emit(sim, { type: 'shot', kind: 'arrow', x: c, y: r, tx: target.x, ty: target.y })
  } else if (tower.kind === 'cannon') {
    const { x, y } = target
    for (const e of sim.enemies) {
      if (e.dead) continue
      const d = Math.hypot(e.x - x, e.y - y)
      if (d <= stats.splash) damage(sim, e, e === target ? stats.damage : stats.damage * 0.7)
    }
    emit(sim, { type: 'shot', kind: 'cannon', x: c, y: r, tx: x, ty: y, splash: stats.splash })
  } else {
    for (const e of sim.enemies) {
      if (e.dead || Math.hypot(e.x - c, e.y - r) > stats.range) continue
      e.slowF = Math.min(e.slowF, stats.slow)
      e.slowT = stats.slowTime
      damage(sim, e, stats.damage)
    }
    emit(sim, { type: 'shot', kind: 'frost', x: c, y: r, tx: c, ty: r, range: stats.range })
  }
}

/** Advances the simulation by dt seconds. */
export function step(sim, dt) {
  if (closed(sim) || !(dt > 0)) return
  sim.t += dt

  if (sim.phase === 'wave') {
    sim.waveT += dt
    while (sim.queue.length && sim.queue[0].at <= sim.waveT) {
      const q = sim.queue.shift()
      const p = pathPoint(sim, -0.5)
      sim.enemies.push({ id: sim.nextId++, kind: q.kind, hp: q.hp, maxHp: q.hp, s: -0.5, x: p.x, y: p.y, slowF: 1, slowT: 0, dead: false })
      if (q.kind === 'boss') emit(sim, { type: 'boss' })
    }
  }

  // Walk.
  const end = sim.path.length - 0.5
  for (const e of sim.enemies) {
    if (e.slowT > 0) {
      e.slowT -= dt
      if (e.slowT <= 0) e.slowF = 1
    }
    e.s += ENEMIES[e.kind].speed * e.slowF * dt
    const p = pathPoint(sim, e.s)
    e.x = p.x
    e.y = p.y
  }

  // Towers pick the enemy furthest along the path.
  for (const tower of sim.towers) {
    tower.cd -= dt
    if (tower.cd > 0) continue
    const stats = towerStats(tower.kind, tower.tier)
    const c = (tower.cell % sim.w) + 0.5, r = Math.floor(tower.cell / sim.w) + 0.5
    let target = null
    for (const e of sim.enemies) {
      if (e.dead || e.s < -0.25 || Math.hypot(e.x - c, e.y - r) > stats.range) continue
      if (!target || e.s > target.s) target = e
    }
    if (!target) { tower.cd = 0; continue }
    fire(sim, tower, stats, target)
    tower.cd = stats.cooldown
  }

  // Leaks, then clear the dead.
  const alive = []
  for (const e of sim.enemies) {
    if (e.dead) continue
    if (e.s >= end) {
      const cost = ENEMIES[e.kind].leak
      sim.base = Math.max(0, sim.base - cost)
      sim.leaks += 1
      emit(sim, { type: 'leak', kind: e.kind, cost, base: sim.base })
      continue
    }
    alive.push(e)
  }
  sim.enemies = alive

  if (sim.base <= 0) {
    sim.phase = 'down'
    emit(sim, { type: 'down' })
    return
  }

  if (sim.phase === 'wave' && !sim.queue.length && !sim.enemies.length) {
    sim.wave += 1
    const bonus = WAVE_BONUS_BASE + WAVE_BONUS_PER_WAVE * sim.wave
    sim.coins += bonus
    emit(sim, { type: 'waveClear', wave: sim.wave, bonus })
    if (sim.wave >= sim.level.waves.length) {
      sim.phase = 'won'
      emit(sim, { type: 'win' })
    } else {
      sim.phase = 'prep'
    }
  }
}

/** After the base fell and a life was spent: clear the lane, restore the base, and replay the wave. Towers and coins stay. */
export function reviveBase(sim) {
  if (sim.phase !== 'down') return false
  sim.enemies = []
  sim.queue = []
  sim.base = sim.baseMax
  sim.phase = 'prep'
  emit(sim, { type: 'revive' })
  return true
}

export const MAX_TOWER_TIER = MAX_TIER
