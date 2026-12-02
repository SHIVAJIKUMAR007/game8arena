// Lane Guard levels: seeded generation, validation, difficulty and hints (the shared game-engine contract).
//
// A level is a 7×10 grid with one fixed path from an entrance on the top edge to an exit on the bottom edge,
// plus every wave of enemies, the starting coins and the base's lives. Nothing is random at play time.
//
// Difficulty follows the shared ramp (platform/engine.js). The ramp's target (0…1 once scaled) sets five things,
// all capped at LEVEL_COUNT: a shorter path, more waves, more enemies, tougher enemies and fewer starting
// coins. Every 5th level ends with a boss. Past LEVEL_COUNT the numbers stay at the cap and the seed keeps
// producing new paths and wave mixes.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng } from '../../platform/rng'
import { ENEMIES, MIN_DEFENSE_COST, TOWERS } from './towers'

export const W = 7
export const H = 10
export const LEVEL_COUNT = 40
export const MAX_DIFFICULTY = 90
export const RAMP = { start: 5, end: MAX_DIFFICULTY, maxLevel: LEVEL_COUNT }
export const MIN_PATH = 20 // the shortest path the generator makes (and the hardest)
export const MAX_PATH = 31
const COVER_RANGE = 2.3 // matches the arrow tower, the shortest-ranged tower is 2.0

/** The ramp's target for a level, capped. */
export const targetDifficulty = level => clampDifficulty(rampTarget(level, RAMP), MAX_DIFFICULTY)
const progress = level => (targetDifficulty(level) - RAMP.start) / (RAMP.end - RAMP.start) // 0…1

/** The design numbers for a level. */
export function paramsFor(level) {
  const t = progress(level)
  const L = Math.max(1, Math.floor(Number(level)) || 1)
  return {
    pathTarget: Math.round(MAX_PATH - (MAX_PATH - MIN_PATH) * t),
    waveCount: 6 + Math.round(6 * t),
    countMul: 1 + 0.5 * t,
    hpMul: 1 + 0.9 * t,
    startCoins: Math.round(200 - 40 * t),
    baseMax: t < 0.5 ? 10 : 8,
    boss: L % 5 === 0,
  }
}

const idx = (c, r) => r * W + c

/**
 * A seeded self-avoiding walk from a top-edge cell to a bottom-edge cell whose length is within [lo, hi]. No cell
 * may touch an earlier path cell except its neighbour on the path, so towers always have room between lanes.
 */
function walk(rng, lo, hi, budget) {
  const used = new Uint8Array(W * H)
  const start = idx(rng.int(0, W - 1), 0)
  const path = [start]
  used[start] = 1
  let left = budget
  const DIRS = [[0, 1], [1, 0], [-1, 0], [0, -1]]

  const touchesOther = (c, r, prev) => {
    for (const [dc, dr] of DIRS) {
      const nc = c + dc, nr = r + dr
      if (nc < 0 || nc >= W || nr < 0 || nr >= H) continue
      const n = idx(nc, nr)
      if (n !== prev && used[n]) return true
    }
    return false
  }

  const dfs = () => {
    if (--left < 0) return false
    const cur = path[path.length - 1]
    const c0 = cur % W, r0 = Math.floor(cur / W)
    for (const [dc, dr] of rng.shuffle(DIRS.map(d => d.slice()))) {
      const c = c0 + dc, r = r0 + dr
      if (c < 0 || c >= W || r < 0 || r >= H) continue
      const n = idx(c, r)
      if (used[n] || touchesOther(c, r, cur)) continue
      const len = path.length + 1
      if (r === H - 1) {
        if (len < lo || len > hi) continue
        path.push(n)
        return true
      }
      if (len + (H - 1 - r) > hi) continue
      used[n] = 1
      path.push(n)
      if (dfs()) return true
      path.pop()
      used[n] = 0
    }
    return false
  }
  return dfs() ? path : null
}

/** A guaranteed-valid fallback: a serpentine down the board, with as many lanes as the target length needs. */
function serpentine(rng, target) {
  const lanes = Math.max(2, Math.min(5, Math.round((target - 4) / 7)))
  const rows = [0, 2, 4, 6, 8].slice(0, lanes)
  const path = []
  let left = rng.next() < 0.5
  rows.forEach((r, i) => {
    const cols = Array.from({ length: W }, (_, c) => c)
    if (left) cols.reverse()
    for (const c of cols) path.push(idx(c, r))
    const next = rows[i + 1]
    if (next !== undefined) {
      const c = left ? 0 : W - 1
      for (let rr = r + 1; rr < next; rr++) path.push(idx(c, rr))
    }
    left = !left
  })
  const last = path[path.length - 1]
  for (let r = Math.floor(last / W) + 1; r < H; r++) path.push(idx(last % W, r))
  return path
}

/**
 * The path for a seed: its length lands within a cell or two of `target` (shorter = harder).
 * @returns {{ path: number[], fallback: boolean }}
 */
export function generatePath(rng, target) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const slack = 1 + Math.floor(attempt / 15)
    const path = walk(rng, Math.max(H, target - slack), target + slack, 2500)
    if (path) return { path, fallback: false }
  }
  return { path: serpentine(rng, target), fallback: true }
}

const group = (kind, count, delay, hpMul) => ({ kind, count, delay, gap: ENEMIES[kind].gap, hp: Math.round(ENEMIES[kind].hp * hpMul) })

function buildWaves(p, rng) {
  const waves = []
  for (let w = 1; w <= p.waveCount; w++) {
    const hpMul = p.hpMul * (1 + 0.09 * (w - 1))
    const groups = [group('grunt', Math.round((4 + 1.3 * w) * p.countMul), 0, hpMul)]
    if (w >= 3) groups.push(group('runner', Math.round((1.5 + 0.5 * w) * p.countMul), 4 + rng.int(0, 2), hpMul))
    if (w >= 5) groups.push(group('tank', Math.max(1, Math.round(((w - 3) / 2) * p.countMul * 0.8)), 8 + rng.int(0, 2), hpMul))
    if (p.boss && w === p.waveCount) groups.push(group('boss', 1, 10, hpMul))
    waves.push({ groups })
  }
  return waves
}

/** Total enemy hit points in a level's waves. */
export const totalHp = ls => ls.waves.reduce((t, w) => t + (w.groups || []).reduce((s, g) => s + (Number(g.count) || 0) * (Number(g.hp) || 0), 0), 0)
/** Everything a player can earn: starting coins, kill rewards and wave bonuses. */
export const totalIncome = ls => ls.startCoins
  + ls.waves.reduce((t, w, i) => t + 15 + 3 * (i + 1) + (w.groups || []).reduce((s, g) => s + (Number(g.count) || 0) * (ENEMIES[g.kind]?.reward || 0), 0), 0)

const norm = (v, lo, hi) => Math.min(1, Math.max(0, (v - lo) / (hi - lo)))

/**
 * This game's own difficulty, 0…MAX_DIFFICULTY, from what is actually in the level: how short the path is, how
 * much enemy health there is per coin the player can earn, how many waves, and how tight the starting coins are.
 */
export function evaluateDifficulty(ls) {
  const len = Array.isArray(ls?.path) ? ls.path.length : 0
  if (!len || !Array.isArray(ls.waves) || !ls.waves.length) return 0
  const pathScore = 1 - norm(len, MIN_PATH, MAX_PATH)
  const hpScore = norm(totalHp(ls) / totalIncome(ls), 2.5, 15)
  const waveScore = norm(ls.waves.length, 6, 12)
  const coinScore = 1 - norm(ls.startCoins, 160, 200)
  return clampDifficulty(100 * (0.2 * pathScore + 0.5 * hpScore + 0.15 * waveScore + 0.15 * coinScore), MAX_DIFFICULTY)
}

const cache = new Map()

/**
 * Deterministic level for a seed and level number.
 * @param {string|number} seed
 * @param {{ level?: number }} [config]
 */
export function generateLevel(seed, config = {}) {
  const level = Math.max(1, Math.floor(Number(config.level)) || 1)
  const key = `${seed}|${level}`
  if (cache.has(key)) return cache.get(key)
  const rng = createRng(`${seed}:lane:${level}`)
  const p = paramsFor(level)
  const { path, fallback } = generatePath(rng, p.pathTarget)
  const ls = {
    id: key, seed: String(seed), level, w: W, h: H, path, fallback,
    waves: buildWaves(p, rng), startCoins: p.startCoins, baseMax: p.baseMax, boss: p.boss,
    target: targetDifficulty(level),
  }
  ls.difficulty = evaluateDifficulty(ls)
  const frozen = Object.freeze(ls)
  if (cache.size > 200) cache.clear()
  cache.set(key, frozen)
  return frozen
}

const near = (a, b) => Math.abs((a % W) - (b % W)) + Math.abs(Math.floor(a / W) - Math.floor(b / W)) === 1

/** Cells (path excluded) ranked by how many path cells a tower there could reach, best first. */
export function rankSites(ls) {
  const onPath = new Set(ls.path)
  const sites = []
  for (let cell = 0; cell < ls.w * ls.h; cell++) {
    if (onPath.has(cell)) continue
    const c = cell % ls.w, r = Math.floor(cell / ls.w)
    let cover = 0
    for (const p of ls.path) if (Math.hypot((p % ls.w) - c, Math.floor(p / ls.w) - r) <= COVER_RANGE) cover++
    if (cover > 0) sites.push({ cell, cover })
  }
  return sites.sort((a, b) => b.cover - a.cover || a.cell - b.cell)
}

/** Checks a level: grid, a connected non-touching path edge to edge, towers that can reach it, and enough coins. */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object') return { ok: false, errors: ['level must be an object'] }
  const errors = []
  const { path, waves } = ls
  if (ls.w !== W || ls.h !== H) errors.push(`grid must be ${W}×${H}`)
  if (!Array.isArray(path) || path.length < H) errors.push('path is too short to cross the board')
  if (!Array.isArray(waves) || !waves.length) errors.push('level has no waves')
  if (errors.length) return { ok: false, errors }

  if (path.some(c => !Number.isInteger(c) || c < 0 || c >= W * H)) errors.push('path leaves the grid')
  else {
    if (new Set(path).size !== path.length) errors.push('path crosses itself')
    if (Math.floor(path[0] / W) !== 0) errors.push('path must enter from the top edge')
    if (Math.floor(path[path.length - 1] / W) !== H - 1) errors.push('path must exit at the bottom edge')
    for (let i = 1; i < path.length; i++) if (!near(path[i - 1], path[i])) { errors.push('path is not connected'); break }
    outer: for (let i = 0; i < path.length; i++) {
      for (let j = i + 2; j < path.length; j++) if (near(path[i], path[j])) { errors.push('path touches itself'); break outer }
    }
    if (path.length > MAX_PATH + 3) errors.push('path is longer than the design cap')
    if (path.length < MIN_PATH - 4) errors.push('path is shorter than the design floor')
  }
  if (!Number.isFinite(ls.startCoins) || ls.startCoins < MIN_DEFENSE_COST) errors.push(`starting coins must cover a minimum defence (${MIN_DEFENSE_COST})`)
  if (!(ls.baseMax >= 1)) errors.push('base needs at least one life')
  if (!errors.length && rankSites(ls).filter(s => s.cover >= 3).length < 8) errors.push('too few build tiles beside the path')
  for (const wave of waves) {
    for (const g of wave.groups || []) {
      if (!ENEMIES[g.kind] || !(g.count >= 1) || !(g.hp > 0) || !(g.gap > 0) || !(g.delay >= 0)) { errors.push('a wave group is malformed'); break }
    }
  }
  if (!(evaluateDifficulty(ls) <= MAX_DIFFICULTY)) errors.push('difficulty above the cap')
  return { ok: errors.length === 0, errors }
}

/**
 * A recommended defence: the best tiles, each with a tower kind, in the order to build them. A starting plan,
 * not a guaranteed win; the validator's headless bot (bot.js) plays a version of it.
 */
export function getSolution(ls) {
  if (!ls?.path) return null
  const order = ['arrow', 'cannon', 'frost', 'arrow', 'cannon', 'arrow', 'frost', 'cannon']
  const picked = []
  for (const s of rankSites(ls)) {
    if (picked.some(p => near(p.cell, s.cell) && p.cover === s.cover)) continue
    picked.push({ cell: s.cell, cover: s.cover, kind: order[picked.length % order.length] })
    if (picked.length >= 8) break
  }
  return picked
}

/**
 * The best open tile to build on next, given the tiles already built (levelState.towers: array of cells), and a
 * suitable tower for it. Null when the board is full.
 */
export function getHint(ls) {
  if (!ls?.path) return null
  const taken = new Set(ls.towers || [])
  const plan = getSolution(ls)
  const step = plan.find(p => !taken.has(p.cell))
  if (!step) return null
  const info = TOWERS[step.kind]
  const col = (step.cell % ls.w) + 1, row = Math.floor(step.cell / ls.w) + 1
  return { cell: step.cell, kind: step.kind, text: `Try a ${info.name} at column ${col}, row ${row}: it can reach ${step.cover} path tiles.` }
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getSolution, getHint }, 'Lane Guard engine')
