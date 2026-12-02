// Neon Serpent levels: seeded maze generation, validation, difficulty, solution and hints (the shared game-engine
// contract, see platform/engine.js).
//
// Difficulty follows the shared ramp. The ramp's target sets how fast the snake moves, how many walls the maze has,
// how many patrolling hazards and portal pairs it holds, and how long the snake has to grow. Level 1 is an open
// 11×11 field at the slowest speed with no hazards. Everything is capped at LEVEL_COUNT, and past it every level
// is a new seeded maze at exactly the capped settings.
//
// Cells are numbers: index = y * w + x. Directions are 'u' | 'd' | 'l' | 'r'.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng } from '../../platform/rng'

export const LEVEL_COUNT = 40
export const MAX_DIFFICULTY = 90
export const RAMP = { start: 8, end: MAX_DIFFICULTY, maxLevel: LEVEL_COUNT }

export const START_LEN = 3
export const MIN_SIZE = 11
export const MAX_SIZE = 17
export const SLOW_TICK = 200 // ms per cell at level 1
export const FAST_TICK = 105 // ms per cell at the cap
export const MAX_DENSITY = 0.16
export const MIN_TARGET = 6
export const MAX_TARGET = 30
export const ENDLESS_LEVEL = 10 // the maze settings an endless run starts from
export const ENDLESS_TARGET = 9999

export const VEC = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }
export const OPPOSITE = { u: 'd', d: 'u', l: 'r', r: 'l' }
export const DIR_NAMES = { u: 'up', d: 'down', l: 'left', r: 'right' }

const clamp01 = v => Math.min(1, Math.max(0, v))

/** The ramp's target for a level, capped. */
export const targetDifficulty = level => clampDifficulty(rampTarget(level, RAMP), MAX_DIFFICULTY)

/** Where a level sits on the ramp, 0 (level 1) … 1 (the cap). */
export const rampPosition = level => clamp01((targetDifficulty(level) - RAMP.start) / (RAMP.end - RAMP.start))

/** The settings for a level, before any maze is drawn. */
export function paramsFor(level) {
  const t = rampPosition(level)
  return {
    size: MIN_SIZE + Math.round(t * (MAX_SIZE - MIN_SIZE)),
    tickMs: Math.round(SLOW_TICK - t * (SLOW_TICK - FAST_TICK)),
    density: Math.round(t * MAX_DENSITY * 100) / 100,
    hazards: level < 5 ? 0 : Math.min(3, Math.floor(t * 5 + 0.6)),
    portalPairs: t >= 0.55 ? 2 : t >= 0.12 ? 1 : 0,
    hazardEvery: t < 0.6 ? 3 : 2, // a hazard moves once every this many snake steps
    target: Math.round(MIN_TARGET + t * (MAX_TARGET - MIN_TARGET)),
  }
}

/** Cell the snake enters from `idx` heading `dir`: −1 for a wall or the edge, the partner cell when it is a portal. */
export function stepCell(ls, idx, dir) {
  const [dx, dy] = VEC[dir]
  const x = (idx % ls.w) + dx
  const y = Math.floor(idx / ls.w) + dy
  if (x < 0 || y < 0 || x >= ls.w || y >= ls.h) return -1
  const ni = y * ls.w + x
  if (ls.walls[ni]) return -1
  return ls.portalMap[ni] ?? ni
}

const neighbours = (w, h, idx) => {
  const x = idx % w, y = Math.floor(idx / w)
  const out = []
  if (y > 0) out.push(idx - w)
  if (y < h - 1) out.push(idx + w)
  if (x > 0) out.push(idx - 1)
  if (x < w - 1) out.push(idx + 1)
  return out
}

/** Open cells reachable from `from` by plain steps (portals ignored). */
function flood(w, h, walls, from) {
  const seen = new Set([from])
  const stack = [from]
  while (stack.length) {
    const c = stack.pop()
    for (const n of neighbours(w, h, c)) if (!walls[n] && !seen.has(n)) { seen.add(n); stack.push(n) }
  }
  return seen
}

/** A maze is healthy when every open cell connects to every other and none is a dead end. */
function healthy(w, h, walls, from) {
  const open = walls.reduce((t, v) => t + (v ? 0 : 1), 0)
  if (flood(w, h, walls, from).size !== open) return false
  for (let i = 0; i < walls.length; i++) {
    if (walls[i]) continue
    let free = 0
    for (const n of neighbours(w, h, i)) if (!walls[n]) free++
    if (free < 2) return false
  }
  return true
}

const manhattan = (w, a, b) => Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w))

/** The cells the snake starts on and the room it needs in front of and beside it. */
function spawnFor(n) {
  const y = Math.floor(n / 2)
  const head = y * n + 4
  const body = Array.from({ length: START_LEN - 1 }, (_, i) => head - 1 - i)
  const reserved = new Set()
  for (let x = 1; x <= 9; x++) reserved.add(y * n + x)
  for (let x = 1; x <= 6; x++) { reserved.add((y - 1) * n + x); reserved.add((y + 1) * n + x) }
  return { spawn: { head, body, dir: 'r' }, reserved }
}

/**
 * Builds a level with no caching. The same seed and level always give the same result.
 * @param {string|number} seed
 * @param {{ level?: number, endless?: boolean }} [config]
 */
export function buildLevel(seed, config = {}) {
  const level = Math.max(1, Math.floor(Number(config.level)) || 1)
  const endless = Boolean(config.endless)
  const p = paramsFor(level)
  const n = p.size
  const rng = createRng(`${seed}:snake:${level}`)
  const { spawn, reserved } = spawnFor(n)

  // Walls: bars and blocks dropped on the field, each one kept only if the maze stays connected with no dead ends.
  const walls = new Array(n * n).fill(0)
  const goal = Math.floor(p.density * n * n)
  let wallCount = 0
  for (let tries = 0; wallCount < goal && tries < 700; tries++) {
    const kind = rng.int(0, 2)
    const len = rng.int(2, 4)
    const x0 = rng.int(0, n - 1), y0 = rng.int(0, n - 1)
    const cells = []
    if (kind === 0) for (let i = 0; i < len; i++) cells.push([x0 + i, y0])
    else if (kind === 1) for (let i = 0; i < len; i++) cells.push([x0, y0 + i])
    else cells.push([x0, y0], [x0 + 1, y0], [x0, y0 + 1], [x0 + 1, y0 + 1])
    if (wallCount + cells.length > goal + 2) continue
    if (cells.some(([x, y]) => x < 0 || y < 0 || x >= n || y >= n || walls[y * n + x] || reserved.has(y * n + x))) continue
    for (const [x, y] of cells) walls[y * n + x] = 1
    if (healthy(n, n, walls, spawn.head)) wallCount += cells.length
    else for (const [x, y] of cells) walls[y * n + x] = 0
  }

  const open = i => !walls[i]
  const openNeighbours = i => neighbours(n, n, i).filter(open).length
  const far = i => manhattan(n, i, spawn.head) >= 6
  const taken = new Set() // portal cells and hazard lanes, kept apart from each other

  // Portals: pairs of open junction cells at least 6 apart.
  const portalMap = {}
  const portals = []
  const junctions = Array.from({ length: n * n }, (_, i) => i).filter(i => open(i) && !reserved.has(i) && far(i) && openNeighbours(i) >= 3)
  for (let pair = 0; pair < p.portalPairs; pair++) {
    const pool = junctions.filter(i => !taken.has(i))
    if (!pool.length) break
    const a = rng.pick(pool)
    const partners = pool.filter(i => manhattan(n, a, i) >= 6)
    if (!partners.length) continue
    const b = rng.pick(partners)
    portals.push([a, b])
    portalMap[a] = b
    portalMap[b] = a
    for (const c of [a, b, ...neighbours(n, n, a), ...neighbours(n, n, b)]) taken.add(c)
  }

  // Hazards: a patrol lane of 3–5 open cells in a straight line; the hazard walks it and turns around at the ends.
  const hazards = []
  for (let tries = 0; hazards.length < p.hazards && tries < 200; tries++) {
    const horizontal = rng.next() < 0.5
    const len = rng.int(3, 5)
    const x0 = rng.int(0, n - 1), y0 = rng.int(0, n - 1)
    const path = Array.from({ length: len }, (_, i) => (horizontal ? y0 * n + x0 + i : (y0 + i) * n + x0))
    const inside = horizontal ? x0 + len <= n : y0 + len <= n
    if (!inside || path.some(c => !open(c) || reserved.has(c) || !far(c) || taken.has(c))) continue
    hazards.push({ path, every: p.hazardEvery })
    for (const c of path) taken.add(c)
  }

  // Orbs appear in this seeded order (skipping any cell the snake is on). Every cell is open and connected.
  const lane = new Set(hazards.flatMap(h => h.path))
  const orbOrder = rng.shuffle(
    Array.from({ length: n * n }, (_, i) => i).filter(i => open(i) && !reserved.has(i) && !portalMap[i] && !lane.has(i)),
  )

  const ls = {
    id: `${seed}|${level}${endless ? '|e' : ''}`,
    seed: String(seed),
    level,
    endless,
    w: n,
    h: n,
    walls,
    wallCount,
    density: Math.round((wallCount / (n * n)) * 1000) / 1000,
    spawn,
    startLen: START_LEN,
    target: endless ? ENDLESS_TARGET : p.target,
    tickMs: p.tickMs,
    portals,
    portalMap,
    hazards,
    orbOrder,
  }
  ls.difficulty = evaluateDifficulty(ls)
  return Object.freeze(ls)
}

const cache = new Map()

/** Cached buildLevel. Levels are frozen, so sharing one is safe. */
export function generateLevel(seed, config = {}) {
  const key = `${seed}|${Math.floor(Number(config.level)) || 1}|${config.endless ? 'e' : ''}`
  if (cache.has(key)) return cache.get(key)
  const ls = buildLevel(seed, config)
  if (cache.size > 200) cache.clear()
  cache.set(key, ls)
  return ls
}

/** This game's own difficulty: speed, wall density, hazards, portals and the length to reach. 0…MAX_DIFFICULTY. */
export function evaluateDifficulty(ls) {
  if (!ls || typeof ls !== 'object') return 0
  const speed = clamp01((SLOW_TICK - (Number(ls.tickMs) || SLOW_TICK)) / (SLOW_TICK - FAST_TICK))
  const walls = clamp01((Number(ls.density) || 0) / MAX_DENSITY)
  const hazards = clamp01((ls.hazards?.length || 0) / 3)
  const portals = clamp01((ls.portals?.length || 0) / 2)
  const length = clamp01(((Number(ls.target) || MIN_TARGET) - MIN_TARGET) / (MAX_TARGET - MIN_TARGET))
  return clampDifficulty((35 * speed + 25 * walls + 20 * hazards + 5 * portals + 15 * length) * 0.9, MAX_DIFFICULTY)
}

/** Checks a level: shape, spawn room, a connected maze, paired portals, hazard lanes on open cells and a reachable target. */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object') return { ok: false, errors: ['level must be an object'] }
  const errors = []
  const { w, h, walls, spawn } = ls
  if (!Number.isInteger(w) || w !== ls.h || w < MIN_SIZE || w > MAX_SIZE) errors.push(`size must be square, ${MIN_SIZE} to ${MAX_SIZE}`)
  if (!Array.isArray(walls) || walls.length !== w * h || walls.some(v => v !== 0 && v !== 1)) errors.push('walls must be w×h cells of 0 or 1')
  if (!spawn || !Array.isArray(spawn.body) || !(spawn.dir in VEC)) errors.push('missing spawn')
  if (errors.length) return { ok: false, errors }

  const cellOk = c => Number.isInteger(c) && c >= 0 && c < w * h
  const snakeCells = [spawn.head, ...spawn.body]
  if (snakeCells.length !== ls.startLen || !snakeCells.every(c => cellOk(c) && !walls[c])) errors.push('the snake must start on open cells')
  else {
    // Three clear cells ahead of the head, so the first move is never a crash.
    let c = spawn.head
    for (let i = 0; i < 3; i++) {
      c = stepCell({ ...ls, portalMap: {} }, c, spawn.dir)
      if (c < 0) { errors.push('spawn needs three open cells ahead'); break }
    }
  }

  const open = walls.reduce((t, v) => t + (v ? 0 : 1), 0)
  if (cellOk(spawn.head) && !errors.length) {
    if (flood(w, h, walls, spawn.head).size !== open) errors.push('open cells are not all connected')
  }

  const portalMap = ls.portalMap || {}
  const seen = new Set()
  for (const pair of ls.portals || []) {
    const [a, b] = pair || []
    if (!cellOk(a) || !cellOk(b) || a === b || walls[a] || walls[b]) errors.push('a portal must be two different open cells')
    else if (seen.has(a) || seen.has(b)) errors.push('a cell can be in only one portal pair')
    else if (portalMap[a] !== b || portalMap[b] !== a) errors.push('portals must be paired')
    else if (snakeCells.includes(a) || snakeCells.includes(b)) errors.push('a portal sits on the spawn')
    seen.add(a); seen.add(b)
  }
  if (Object.keys(portalMap).length !== seen.size) errors.push('portal map does not match the portal pairs')

  for (const hz of ls.hazards || []) {
    const path = hz?.path
    if (!Array.isArray(path) || path.length < 2 || !path.every(cellOk)) { errors.push('a hazard needs a path of at least two cells'); continue }
    if (path.some(c => walls[c] || seen.has(c) || snakeCells.includes(c))) errors.push('a hazard path must stay on open cells away from portals and the spawn')
    if (path.some((c, i) => i > 0 && manhattan(w, c, path[i - 1]) !== 1)) errors.push('a hazard path must be a connected line')
    if (!(hz.every >= 1)) errors.push('hazard speed must be at least 1')
  }

  if (!ls.endless && !(open >= ls.target * 3)) errors.push('not enough open cells for the target length')
  if (!(ls.target > ls.startLen)) errors.push('target must be longer than the starting snake')
  const needed = ls.endless ? 1 : ls.target - ls.startLen
  const orbs = ls.orbOrder
  if (!Array.isArray(orbs) || new Set(orbs).size !== orbs.length || orbs.length < needed + 6) errors.push('not enough orb cells')
  else if (orbs.some(c => !cellOk(c) || walls[c] || seen.has(c))) errors.push('every orb cell must be open')

  if (!(Number(ls.tickMs) >= FAST_TICK && Number(ls.tickMs) <= SLOW_TICK)) errors.push('speed outside its limits')
  if (!(evaluateDifficulty(ls) <= MAX_DIFFICULTY)) errors.push('difficulty above the cap')
  return { ok: errors.length === 0, errors }
}

/** Shortest walk from `from` to `to` over open cells (portals included), avoiding `blocked` cells. Returns cells after `from`, or null. */
export function findPath(ls, from, to, blocked = new Set(), firstDir = null) {
  if (from === to) return []
  const prev = new Map([[from, null]])
  const queue = [from]
  for (let head = 0; head < queue.length; head++) {
    const c = queue[head]
    for (const d of ['u', 'r', 'd', 'l']) {
      if (c === from && firstDir && d === OPPOSITE[firstDir]) continue
      const n = stepCell(ls, c, d)
      if (n < 0 || prev.has(n) || blocked.has(n)) continue
      prev.set(n, { from: c, dir: d })
      if (n === to) {
        const cells = [], dirs = []
        for (let at = n; at !== from; at = prev.get(at).from) { cells.push(at); dirs.push(prev.get(at).dir) }
        return Object.assign(cells.reverse(), { dirs: dirs.reverse() })
      }
      queue.push(n)
    }
  }
  return null
}

/**
 * A route that eats the level's first orbs in order, ignoring the snake's own body, which proves every orb can be
 * reached. `orbs` are the orb cells, `route` every cell visited.
 * @returns {{ orbs: number[], route: number[], steps: number } | null}
 */
export function getSolution(ls) {
  if (!ls?.orbOrder) return null
  const count = ls.endless ? 12 : ls.target - ls.startLen
  const orbs = ls.orbOrder.slice(0, count)
  const route = [ls.spawn.head]
  let at = ls.spawn.head
  for (const orb of orbs) {
    const path = findPath(ls, at, orb)
    if (!path) return null
    route.push(...path)
    at = orb
  }
  return { orbs, route, steps: route.length - 1 }
}

/**
 * One helpful move: the direction of the shortest safe walk to the current orb, never through the snake or a hazard.
 * `live` is the running game: { snake: cells head first, dir, orb, hazards: cells }. Without it the spawn is used.
 * @returns {{ dir: 'u'|'d'|'l'|'r', path: number[], orb: number } | null}
 */
export function getHint(ls, live = null) {
  if (!ls?.spawn) return null
  const snake = live?.snake || [ls.spawn.head, ...ls.spawn.body]
  const dir = live?.dir || ls.spawn.dir
  const orb = live?.orb ?? ls.orbOrder?.[0]
  const head = snake[0]
  const blocked = new Set(snake.slice(0, -1))
  for (const c of live?.hazards || []) blocked.add(c)
  const path = Number.isInteger(orb) ? findPath(ls, head, orb, blocked, dir) : null
  if (path?.length) return { dir: path.dirs[0], path: [...path], orb }
  // No clear route: any move that does not crash right now.
  for (const d of [dir, 'u', 'r', 'd', 'l']) {
    if (d === OPPOSITE[dir]) continue
    const n = stepCell(ls, head, d)
    if (n >= 0 && !blocked.has(n)) return { dir: d, path: [], orb }
  }
  return null
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getSolution, getHint }, 'Neon Serpent engine')
