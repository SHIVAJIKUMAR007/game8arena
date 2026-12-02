// A simple, deterministic defender used to prove levels are winnable (tests) and nothing else. It builds on the
// best-covered tiles in a fixed order, upgrades when it can't build, and calls each wave the moment it is ready.
// It is deliberately unclever: a player who thinks about tower mix and placement does better.
import { createSim, placeTower, sellTower, startWave, step, towerAt, upgradeTower } from './sim'
import { rankSites } from './levels'
import { TOWERS, upgradeCost } from './towers'

const ORDER = ['arrow', 'cannon', 'frost', 'arrow', 'arrow', 'cannon', 'frost', 'cannon']
const MAX_TOWERS = 20

function spend(sim, sites, state) {
  for (let guard = 0; guard < 60; guard++) {
    const want = 3 + 2 * sim.wave
    const kind = ORDER[state.built % ORDER.length]
    const free = sites.find(s => !towerAt(sim, s.cell))
    if (sim.towers.length < Math.min(want, MAX_TOWERS) && free && sim.coins >= TOWERS[kind].cost) {
      if (placeTower(sim, free.cell, kind).ok) { state.built++; continue }
    }
    const up = sim.towers
      .map(t => ({ t, cost: upgradeCost(t.kind, t.tier) }))
      .filter(u => u.cost != null && u.cost <= sim.coins)
      .sort((a, b) => a.t.tier - b.t.tier || a.cost - b.cost)[0]
    if (up && upgradeTower(sim, up.t.cell).ok) continue
    if (sim.towers.length < MAX_TOWERS && free && sim.coins >= TOWERS[kind].cost) {
      if (placeTower(sim, free.cell, kind).ok) { state.built++; continue }
    }
    break
  }
}

/**
 * Plays a whole level headlessly.
 * @returns {{ won: boolean, base: number, wave: number, leaks: number, coins: number, sim: Object }}
 */
export function playBot(level, { dt = 1 / 30, maxSeconds = 4000 } = {}) {
  const sim = createSim(level)
  const sites = rankSites(level)
  const state = { built: 0 }
  while (sim.phase !== 'won' && sim.phase !== 'down' && sim.t < maxSeconds) {
    if (sim.phase === 'prep') {
      spend(sim, sites, state)
      startWave(sim)
    }
    step(sim, dt)
  }
  return { won: sim.phase === 'won', base: sim.base, wave: sim.wave, leaks: sim.leaks, coins: sim.coins, sim }
}

export { sellTower }
