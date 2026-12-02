// Neon Serpent rules, with no React and no drawing, so every rule can be tested directly.
//
// The snake moves one cell per "step". `step(sim, dt)` collects real time and runs a step every `tickMs`, so a
// paused game simply stops calling it. Things that happen are pushed to `sim.events` for the board to turn into
// sound, particles and shell calls (eat, portal, die, win).
import { FAST_TICK, OPPOSITE, stepCell } from './levels'

/** Steps of speed-up in an endless run: every 3 orbs the snake gets 4 ms faster, down to the capped speed. */
export const ENDLESS_ORBS_PER_SPEEDUP = 3
export const ENDLESS_SPEEDUP_MS = 4

const MAX_QUEUE = 2

function fresh(ls) {
  return {
    snake: [ls.spawn.head, ...ls.spawn.body], // cells, head first
    dir: ls.spawn.dir,
    queue: [],
    grow: 0,
    eaten: 0,
    orbIdx: 0,
    orb: -1,
    acc: 0,
    steps: 0,
    hazards: ls.hazards.map(h => ({ path: h.path, every: h.every, at: 0, sign: 1 })),
  }
}

/** @returns the running game for a level. It starts in `ready` and waits for the player's first turn. */
export function createSim(ls) {
  const sim = { ls, status: 'ready', t: 0, deaths: 0, events: [], ...fresh(ls) }
  sim.orb = nextOrb(sim)
  return sim
}

/** Starts the stage over after a crash: same maze, same orbs, the snake back at its start. */
export function respawn(sim) {
  Object.assign(sim, fresh(sim.ls), { status: 'ready', deaths: sim.deaths + 1 })
  sim.orb = nextOrb(sim)
}

/** Next orb from the level's seeded order, skipping cells the snake covers. */
function nextOrb(sim) {
  const order = sim.ls.orbOrder
  const body = new Set(sim.snake)
  for (let i = 0; i < order.length; i++) {
    const c = order[sim.orbIdx % order.length]
    sim.orbIdx++
    if (!body.has(c)) return c
  }
  return -1
}

export const length = sim => sim.snake.length
export const hazardCells = sim => sim.hazards.map(h => h.path[h.at])

/** Milliseconds per step right now (endless runs speed up with every few orbs, never past the cap). */
export function tickMsFor(sim) {
  const { ls } = sim
  if (!ls.endless) return ls.tickMs
  return Math.max(FAST_TICK, ls.tickMs - Math.floor(sim.eaten / ENDLESS_ORBS_PER_SPEEDUP) * ENDLESS_SPEEDUP_MS)
}

/**
 * Turn the snake. A turn straight back, or along the way it already goes, is ignored (but while the stage is waiting, pressing the way it faces starts it). Up to two turns wait in a
 * queue so two quick taps make two corners. The first turn of a stage starts the clock.
 * @returns {boolean} whether the turn was accepted
 */
export function steer(sim, dir) {
  if (sim.status !== 'ready' && sim.status !== 'run') return false
  if (sim.status === 'ready' && dir === sim.dir) { // pressing the way it already faces just starts the stage
    sim.status = 'run'
    sim.events.push({ type: 'start' })
    return true
  }
  const ref = sim.queue.length ? sim.queue[sim.queue.length - 1] : sim.dir
  if (!(dir in OPPOSITE) || dir === ref || dir === OPPOSITE[ref]) return false
  if (sim.queue.length >= MAX_QUEUE) return false
  sim.queue.push(dir)
  if (sim.status === 'ready') {
    sim.status = 'run'
    sim.events.push({ type: 'start' })
  }
  return true
}

function die(sim, cause) {
  sim.status = 'dead'
  sim.events.push({ type: 'die', cause, cell: sim.snake[0] })
}

/** One snake step: turn, move, eat or crash, then the hazards move. */
function tick(sim) {
  const { ls } = sim
  if (sim.queue.length) sim.dir = sim.queue.shift()
  const from = sim.snake[0]
  const to = stepCell(ls, from, sim.dir)
  if (to < 0) return die(sim, 'wall')

  const ate = to === sim.orb
  const growing = ate || sim.grow > 0
  // The tail cell is free again on a normal step, so chasing your own tail is safe.
  const body = growing ? sim.snake : sim.snake.slice(0, -1)
  if (body.includes(to)) return die(sim, 'tail')
  if (sim.hazards.some(h => h.path[h.at] === to)) return die(sim, 'hazard')

  sim.snake.unshift(to)
  if (!ate) {
    if (sim.grow > 0) sim.grow--
    else sim.snake.pop()
  }
  if (to !== stepRaw(ls, from, sim.dir)) sim.events.push({ type: 'portal', cell: to })

  sim.steps++
  for (const h of sim.hazards) {
    if (sim.steps % h.every !== 0) continue
    if (h.at + h.sign < 0 || h.at + h.sign >= h.path.length) h.sign = -h.sign
    h.at += h.sign
    // The hazard steps onto the head. (A head-on meeting is caught earlier, when the head enters its cell.)
    if (h.path[h.at] === to) return die(sim, 'hazard')
  }

  if (ate) {
    sim.eaten++
    sim.events.push({ type: 'eat', cell: to, length: sim.snake.length })
    sim.orb = nextOrb(sim)
    if (!ls.endless && sim.snake.length >= ls.target) {
      sim.status = 'won'
      sim.events.push({ type: 'win', length: sim.snake.length })
    }
  }
}

/** The raw cell in front of `from`, before a portal moves the snake (used to spot portal entries). */
function stepRaw(ls, from, dir) {
  const v = { u: -ls.w, d: ls.w, l: -1, r: 1 }[dir]
  return from + v
}

/** Advances the game by `dt` seconds. Does nothing until the first turn, and nothing once the stage is over. */
export function step(sim, dt) {
  if (sim.status !== 'run') return
  sim.t += dt
  sim.acc += dt * 1000
  let guard = 8
  while (sim.status === 'run' && sim.acc >= tickMsFor(sim) && guard-- > 0) {
    sim.acc -= tickMsFor(sim)
    tick(sim)
  }
}
