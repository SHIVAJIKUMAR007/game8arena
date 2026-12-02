import { describe, expect, it } from 'vitest'
import { generateLevel, validateLevel } from './levels'
import { OBSTACLES, STEP, reach } from './physics'
import { READY_TIME, RESPAWN_DELAY, createRun, distance, step } from './sim'

// A hand-built course: flat roofs at height 1, speed 8, start at x = 2.
function course({ roofs, obstacles = [], coins = [], checkpoints = [2], finishX = null, endless = false }) {
  return {
    seed: 't', level: 1, mode: 'campaign', endless, difficulty: 0, speed: 8, theme: 'night', skyline: 1,
    roofs: roofs.map(([x0, x1, h = 1]) => ({ x0, x1, h, speed: 8, chunk: 0 })),
    obstacles, coins, checkpoints, chunks: [], finishX, startX: 2,
  }
}
const ob = (type, x, h = 1) => ({ type, x, w: OBSTACLES[type].w, y0: h + OBSTACLES[type].bottom, y1: h + OBSTACLES[type].top })

/** Runs the sim for `seconds`, pressing inputs at the given times (seconds from the start). */
function play(run, seconds, presses = {}) {
  const events = []
  const at = Object.entries(presses).map(([t, input]) => [Math.round(Number(t) / STEP), input])
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const input = at.find(([s]) => s === i)?.[1] || {}
    step(run, STEP, input)
    events.push(...run.events)
    run.events = []
  }
  return events
}
const started = level => {
  const run = createRun(level)
  step(run, STEP, { jump: true }) // the first tap only starts the run
  run.events = []
  return run
}
const types = events => events.map(e => e.type)

describe('Rooftop Dash simulation', () => {
  it('waits for the first tap before running', () => {
    const run = createRun(course({ roofs: [[-8, 100]] }))
    play(run, 1)
    expect(run.x).toBe(2)
    step(run, STEP, { jump: true })
    expect(run.started).toBe(true)
    expect(run.y).toBe(1) // the starting tap does not jump
  })

  it('jumps, double jumps higher, and lands back on the roof', () => {
    const single = started(course({ roofs: [[-8, 200]] }))
    let peak1 = 0
    for (let i = 0; i < 60; i++) { step(single, STEP, i === 0 ? { jump: true } : {}); peak1 = Math.max(peak1, single.y) }
    const dbl = started(course({ roofs: [[-8, 200]] }))
    let peak2 = 0
    const ev = []
    for (let i = 0; i < 90; i++) {
      step(dbl, STEP, i === 0 || i === 18 ? { jump: true } : {})
      peak2 = Math.max(peak2, dbl.y)
      ev.push(...dbl.events); dbl.events = []
    }
    expect(peak1).toBeGreaterThan(2.8) // about 2 m over the roof at height 1
    expect(peak2).toBeGreaterThan(peak1 + 1)
    expect(types(ev)).toEqual(expect.arrayContaining(['jump', 'double', 'land']))
    expect(dbl.ground).toBe(true)
    // a third tap in the air does nothing
    const triple = started(course({ roofs: [[-8, 200]] }))
    play(triple, 0.5, { 0: { jump: true }, 0.2: { jump: true }, 0.3: { jump: true } })
    expect(triple.jumps).toBe(2)
  })

  it('falls into a gap without a jump, and the crash brings it back to the checkpoint', () => {
    const run = started(course({ roofs: [[-8, 10], [16, 60]] }))
    const ev = play(run, 2.6)
    expect(ev.find(e => e.type === 'death')?.cause).toBe('fall')
    expect(types(ev)).toContain('respawn')
    expect(run.x).toBe(2)
    expect(run.inv).toBeGreaterThan(0)
    expect(RESPAWN_DELAY + READY_TIME).toBeLessThan(2)
  })

  it('a single jump at the edge clears a short gap', () => {
    const gap = reach(8, 0, false) * 0.6
    const run = started(course({ roofs: [[-8, 10], [10 + gap, 60]] }))
    const ev = play(run, 2.5, { [((10 - 2 - 0.2) / 8).toFixed(4)]: { jump: true } })
    expect(types(ev)).not.toContain('death')
    expect(run.x).toBeGreaterThan(20)
  })

  it('a long gap needs the double jump', () => {
    const gap = reach(8) * 0.75
    const lvl = course({ roofs: [[-8, 10], [10 + gap, 80]] })
    const takeoff = (10 - 2 - 0.2) / 8
    const singleOnly = started(lvl)
    expect(types(play(singleOnly, 3, { [takeoff.toFixed(4)]: { jump: true } }))).toContain('death')
    const both = started(lvl)
    const ev = play(both, 3, { [takeoff.toFixed(4)]: { jump: true }, [(takeoff + 0.3).toFixed(4)]: { jump: true } })
    expect(types(ev)).not.toContain('death')
  })

  it('crashes into a drone standing up, and slides under it', () => {
    const lvl = course({ roofs: [[-8, 80]], obstacles: [ob('drone', 12)] })
    const crash = started(lvl)
    expect(play(crash, 2).find(e => e.type === 'death')?.cause).toBe('hit')
    const duck = started(lvl)
    const ev = play(duck, 2.5, { [((12 - 2 - 1) / 8).toFixed(4)]: { slide: true } })
    expect(types(ev)).toContain('slide')
    expect(types(ev)).not.toContain('death')
  })

  it('jumps a crate, collects coins, passes a checkpoint and reaches the finish', () => {
    const lvl = course({
      roofs: [[-8, 120]],
      obstacles: [ob('low', 14)],
      coins: [{ x: 6, y: 1.7 }, { x: 7, y: 1.7 }, { x: 30, y: 1.7 }],
      checkpoints: [2, 25],
      finishX: 40,
    })
    const run = started(lvl)
    const ev = play(run, 6, { [((14 - 2 - 1.2) / 8).toFixed(4)]: { jump: true } })
    expect(types(ev)).not.toContain('death')
    expect(run.coins).toBe(3)
    expect(ev.filter(e => e.type === 'checkpoint')).toHaveLength(1)
    expect(types(ev)).toContain('finish')
    expect(run.finished).toBe(true)
  })

  it('endless runs keep building the course ahead and score every 100 m', () => {
    const level = generateLevel('endless-test', { mode: 'endless' })
    const run = started(level)
    run.inv = 9999 // a test bot that can't crash into obstacles…
    const ev = []
    for (let i = 0; i < 60 * 40; i++) {
      // …but still has to cross the gaps: jump at each roof edge, then double jump at the top
      const roofEnd = run.course.roofs.find(r => r.x1 >= run.x && r.x0 <= run.x + 0.3)
      const nearEdge = run.ground && roofEnd && roofEnd.x1 - run.x < 0.3
      step(run, STEP, nearEdge ? { jump: true } : !run.ground && run.jumps === 1 && run.vy < 0.5 ? { jump: true } : {})
      ev.push(...run.events); run.events = []
    }
    expect(distance(run)).toBeGreaterThan(250)
    expect(run.course.roofs.at(-1).x1).toBeGreaterThan(run.x + 50)
    expect(ev.filter(e => e.type === 'milestone').length).toBe(Math.floor(distance(run) / 100))
    expect(level.roofs.length).toBeLessThan(run.course.roofs.length) // the caller's level is untouched
    expect(validateLevel(run.course).ok).toBe(true)
  })
})
