import { describe, expect, it } from 'vitest'
import { FAST_TICK, START_LEN, generateLevel } from './levels'
import { createSim, hazardCells, respawn, steer, step, tickMsFor } from './sim'

const W = 12
const H = 12
const at = (x, y) => y * W + x

/** A small hand-made level: open field, optional walls, portals and hazards. Snake starts at (4,5) heading right. */
function make({ walls = [], portals = [], hazards = [], target = 6, orbs = [at(9, 5), at(9, 9), at(2, 9), at(6, 2), at(10, 2), at(3, 3), at(7, 7), at(1, 1)], endless = false, tickMs = 100 } = {}) {
  const wallArr = new Array(W * H).fill(0)
  for (const c of walls) wallArr[c] = 1
  const portalMap = {}
  for (const [a, b] of portals) { portalMap[a] = b; portalMap[b] = a }
  return {
    id: 't', w: W, h: H, walls: wallArr, spawn: { head: at(4, 5), body: [at(3, 5), at(2, 5)], dir: 'r' }, startLen: START_LEN, target, tickMs,
    portals, portalMap, hazards, orbOrder: orbs, endless, level: 1,
  }
}
/** Runs n steps of the snake (dt exactly one tick each). */
const run = (sim, n) => { for (let i = 0; i < n; i++) step(sim, sim.ls.tickMs / 1000) }
const events = sim => sim.events.map(e => e.type)

describe('starting and moving', () => {
  it('waits for the first turn, then moves one cell per tick', () => {
    const sim = createSim(make())
    run(sim, 5)
    expect(sim.snake[0]).toBe(at(4, 5))
    expect(sim.status).toBe('ready')
    expect(steer(sim, 'u')).toBe(true)
    expect(events(sim)).toEqual(['start'])
    run(sim, 1)
    expect(sim.snake.slice(0, 3)).toEqual([at(4, 4), at(4, 5), at(3, 5)])
    expect(sim.snake).toHaveLength(START_LEN)
  })

  it('collects time between ticks, so half a tick moves nothing', () => {
    const sim = createSim(make())
    steer(sim, 'u')
    step(sim, 0.05)
    expect(sim.snake[0]).toBe(at(4, 5))
    step(sim, 0.05)
    expect(sim.snake[0]).toBe(at(4, 4))
  })

  it('does nothing while paused (no step calls) and nothing after the stage ends', () => {
    const sim = createSim(make({ walls: [at(4, 4)] }))
    steer(sim, 'u')
    run(sim, 1)
    expect(sim.status).toBe('dead')
    const head = sim.snake[0]
    run(sim, 5)
    expect(sim.snake[0]).toBe(head)
  })
})

describe('steering', () => {
  it('ignores a turn straight back and a turn along the current direction', () => {
    const sim = createSim(make())
    expect(steer(sim, 'l')).toBe(false)
    expect(sim.status).toBe('ready')
    expect(steer(sim, 'r')).toBe(true) // the way it already faces just starts the stage
    expect(sim.status).toBe('run')
    expect(steer(sim, 'r')).toBe(false)
    const sim2 = createSim(make())
    expect(steer(sim2, 'd')).toBe(true)
    run(sim2, 1)
    expect(steer(sim2, 'u')).toBe(false)
    expect(steer(sim2, 'd')).toBe(false)
  })

  it('queues quick double turns and makes both corners, one per step', () => {
    const sim = createSim(make())
    steer(sim, 'u')
    steer(sim, 'r') // queued behind the first turn
    expect(sim.queue).toEqual(['u', 'r'])
    run(sim, 1)
    expect(sim.snake[0]).toBe(at(4, 4))
    run(sim, 1)
    expect(sim.snake[0]).toBe(at(5, 4))
  })

  it('judges a queued turn against the turn before it, so a double reversal is refused', () => {
    const sim = createSim(make())
    steer(sim, 'u')
    expect(steer(sim, 'd')).toBe(false)
    expect(steer(sim, 'l')).toBe(true)
  })

  it('holds at most two queued turns', () => {
    const sim = createSim(make())
    steer(sim, 'u'); steer(sim, 'r')
    expect(steer(sim, 'd')).toBe(false)
  })
})

describe('crashes', () => {
  it('a wall ends the run', () => {
    const sim = createSim(make({ walls: [at(5, 5)] }))
    sim.status = 'run'
    run(sim, 1)
    expect(sim.status).toBe('dead')
    expect(sim.events.at(-1)).toMatchObject({ type: 'die', cause: 'wall' })
  })

  it('the edge of the board is a wall', () => {
    const sim = createSim(make())
    sim.status = 'run'
    run(sim, W - 4 - 1)
    expect(sim.status).toBe('run')
    run(sim, 1)
    expect(sim.status).toBe('dead')
    expect(sim.events.at(-1).cause).toBe('wall')
  })

  it('your own tail is a wall, but the cell the tail is leaving is safe', () => {
    const sim = createSim(make())
    // A 5-long snake coiled so the head turns into its own body.
    sim.snake = [at(4, 4), at(5, 4), at(5, 5), at(4, 5), at(3, 5)]
    sim.dir = 'l'
    sim.status = 'run'
    steer(sim, 'd') // (4,5) is body
    run(sim, 1)
    expect(sim.status).toBe('dead')
    expect(sim.events.at(-1).cause).toBe('tail')

    const safe = createSim(make())
    safe.snake = [at(4, 4), at(5, 4), at(5, 5), at(4, 5)] // moving down enters (4,5), the tail's own cell
    safe.dir = 'l'
    safe.status = 'run'
    steer(safe, 'd')
    run(safe, 1)
    expect(safe.status).toBe('run')
  })

  it('respawn puts the stage back to the start with the same orbs', () => {
    const sim = createSim(make({ walls: [at(5, 5)] }))
    const firstOrb = sim.orb
    sim.status = 'run'
    run(sim, 1)
    sim.events.length = 0
    respawn(sim)
    expect(sim.status).toBe('ready')
    expect(sim.snake).toEqual([at(4, 5), at(3, 5), at(2, 5)])
    expect(sim.orb).toBe(firstOrb)
    expect(sim.deaths).toBe(1)
  })
})

describe('eating and winning', () => {
  it('eating an orb grows the snake by one and places the next orb', () => {
    const sim = createSim(make({ orbs: [at(6, 5), at(9, 9), at(2, 9)] }))
    sim.status = 'run'
    run(sim, 1)
    expect(sim.snake).toHaveLength(3)
    run(sim, 1)
    expect(sim.snake[0]).toBe(at(6, 5))
    expect(sim.snake).toHaveLength(4)
    expect(sim.events.find(e => e.type === 'eat')).toMatchObject({ length: 4 })
    expect(sim.orb).toBe(at(9, 9))
    expect(sim.eaten).toBe(1)
  })

  it('never puts a new orb on the snake', () => {
    const sim = createSim(make({ orbs: [at(5, 5), at(3, 5), at(8, 8)] }))
    expect(sim.orb).toBe(at(5, 5))
    sim.status = 'run'
    run(sim, 1)
    expect(sim.orb).toBe(at(8, 8)) // (3,5) is under the snake body
  })

  it('wins the moment the snake reaches the target length', () => {
    const sim = createSim(make({ target: 5, orbs: [at(5, 5), at(6, 5), at(9, 9)] }))
    sim.status = 'run'
    run(sim, 1)
    expect(sim.status).toBe('run')
    run(sim, 1)
    expect(sim.status).toBe('won')
    expect(events(sim).filter(e => e === 'win')).toHaveLength(1)
    expect(sim.snake).toHaveLength(5)
  })

  it('an endless run never wins and speeds up with every few orbs, down to the capped speed', () => {
    const sim = createSim(make({ endless: true, target: 9999, tickMs: 200 }))
    expect(tickMsFor(sim)).toBe(200)
    sim.eaten = 3
    expect(tickMsFor(sim)).toBe(196)
    sim.eaten = 10000
    expect(tickMsFor(sim)).toBe(FAST_TICK)
  })
})

describe('portals', () => {
  it('entering one comes out of its partner, still moving the same way', () => {
    const sim = createSim(make({ portals: [[at(6, 5), at(6, 9)]] }))
    sim.status = 'run'
    run(sim, 2)
    expect(sim.snake[0]).toBe(at(6, 9))
    expect(events(sim)).toContain('portal')
    run(sim, 1)
    expect(sim.snake[0]).toBe(at(7, 9))
    expect(sim.status).toBe('run')
  })

  it('a wall right after the exit is a crash on the next step', () => {
    const sim = createSim(make({ portals: [[at(6, 5), at(6, 9)]], walls: [at(7, 9)] }))
    sim.status = 'run'
    run(sim, 3)
    expect(sim.status).toBe('dead')
  })
})

describe('hazards', () => {
  const lane = [at(8, 3), at(8, 4), at(8, 5), at(8, 6), at(8, 7)]

  it('patrol their lane and turn around at the ends, one cell every `every` steps', () => {
    const sim = createSim(make({ hazards: [{ path: lane, every: 2 }] }))
    sim.status = 'run'
    sim.dir = 'u'
    sim.snake = [at(1, 10), at(1, 11), at(0, 11)]
    const seen = []
    for (let i = 0; i < 20; i++) {
      step(sim, 0.1)
      if (sim.status !== 'run') break
      seen.push(hazardCells(sim)[0])
    }
    expect(seen[0]).toBe(lane[0]) // not yet moved after one step
    expect(seen.slice(0, 12).filter((c, i) => i === 0 || c !== seen[i - 1])).toEqual([lane[0], lane[1], lane[2], lane[3], lane[4], lane[3]])
  })

  it('touching one with the head ends the run, whether the snake or the hazard moves in', () => {
    const intoIt = createSim(make({ hazards: [{ path: [at(6, 5), at(6, 6), at(6, 7)], every: 100 }] }))
    intoIt.status = 'run'
    run(intoIt, 2)
    expect(intoIt.events.at(-1)).toMatchObject({ type: 'die', cause: 'hazard' })

    const comesIn = createSim(make({ hazards: [{ path: [at(5, 4), at(5, 5), at(5, 6)], every: 1 }] }))
    comesIn.status = 'run'
    run(comesIn, 1) // snake to (5,5) as the hazard steps onto it
    expect(comesIn.events.at(-1)).toMatchObject({ type: 'die', cause: 'hazard' })
  })

  it('cannot be passed through: meeting a hazard head-on is a hit', () => {
    const sim = createSim(make({ hazards: [{ path: [at(5, 5), at(4, 5)], every: 1 }] }))
    sim.snake = [at(4, 5), at(3, 5), at(2, 5)]
    sim.hazards[0].at = 0
    sim.status = 'run'
    run(sim, 1)
    expect(sim.status).toBe('dead')
  })
})

describe('real levels', () => {
  it('a generated level plays: first turn starts it, an eaten orb is reported', () => {
    const ls = generateLevel('snake:L1', { level: 1 })
    const sim = createSim(ls)
    expect(sim.orb).toBe(ls.orbOrder[0])
    expect(sim.status).toBe('ready')
    expect(steer(sim, 'u')).toBe(true)
    expect(sim.status).toBe('run')
  })
})
