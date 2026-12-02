// Rooftop Dash simulation: plain JavaScript, no DOM and no clock. The board calls step(run, STEP, input) at a fixed
// 60 steps a second and reads run.events afterwards (then empties it). Jumps integrate exactly like physics.js, so
// the validator's promises hold in play.
import {
  BUFFER, COYOTE, DOUBLE_V, FASTFALL_V, G, HALF_W, JUMP_V, SLIDE_H, SLIDE_TIME, STAND_H, STEP_UP,
} from './physics'
import { extendCourse } from './levels'

export const RESPAWN_DELAY = 0.9 // seconds between a crash and the respawn
export const READY_TIME = 0.6 //    the runner stands still this long after a respawn
export const INVULNERABLE = 1.6 //  no crashes into obstacles for this long after a respawn
export const MILESTONE = 100 //     endless runs score every 100 m
const FALL_Y = -3.5
const LOOK_AHEAD = 90

/** Index of the first item whose `key` is >= x, in a list sorted by that key. */
export function lowerBound(list, x, key) {
  let lo = 0, hi = list.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (list[mid][key] < x) lo = mid + 1
    else hi = mid
  }
  return lo
}

/** A new run on a course. The course is copied, so endless growth never touches the caller's level object. */
export function createRun(level) {
  const course = { ...level, roofs: [...level.roofs], obstacles: [...level.obstacles], coins: [...level.coins], checkpoints: [...level.checkpoints], chunks: [...level.chunks] }
  const roof = course.roofs[0]
  return {
    course,
    x: course.startX,
    y: roof.h,
    vy: 0,
    ground: true,
    jumps: 0,
    coyote: 0,
    buffer: 0,
    slideT: 0,
    slideQueued: false,
    inv: 0,
    dead: false,
    deadT: 0,
    deathCause: null,
    readyT: 0,
    started: false,
    finished: false,
    coins: 0,
    got: new Set(),
    cp: 0,
    deaths: 0,
    nextMilestone: MILESTONE,
    t: 0,
    events: [],
  }
}

export const distance = run => Math.max(0, Math.floor(run.x - run.course.startX))
export const isSliding = run => run.slideT > 0 && run.ground
export const speedAt = run => roofAt(run.course, run.x)?.speed ?? lastRoofBefore(run.course, run.x).speed

function lastRoofBefore(course, x) {
  const i = Math.max(0, lowerBound(course.roofs, x, 'x0') - 1)
  return course.roofs[i]
}

/** The roof under x, counting the runner's half width at either end. */
export function roofAt(course, x) {
  const i = lowerBound(course.roofs, x + HALF_W, 'x0') - 1
  for (const r of [course.roofs[i], course.roofs[i + 1]]) {
    if (r && x >= r.x0 - HALF_W && x <= r.x1 + HALF_W) return r
  }
  return null
}

function die(run, cause) {
  run.dead = true
  run.deadT = RESPAWN_DELAY
  run.deathCause = cause
  run.deaths += 1
  run.ground = false
  run.slideT = 0
  if (cause === 'hit') run.vy = 7
  run.events.push({ type: 'death', cause })
}

function respawn(run) {
  const x = run.course.checkpoints[run.cp]
  const roof = roofAt(run.course, x)
  Object.assign(run, { x, y: roof.h, vy: 0, ground: true, jumps: 0, coyote: 0, buffer: 0, slideT: 0, slideQueued: false, dead: false, inv: INVULNERABLE, readyT: READY_TIME })
  run.events.push({ type: 'respawn' })
}

function startSlide(run) {
  run.slideT = SLIDE_TIME
  run.slideQueued = false
  run.events.push({ type: 'slide' })
}

/**
 * Advances the run by dt seconds.
 * @param {ReturnType<typeof createRun>} run
 * @param {number} dt
 * @param {{ jump?: boolean, slide?: boolean }} [input] presses that happened since the last step
 */
export function step(run, dt, input = {}) {
  const c = run.course
  run.t += dt
  if (!run.started) {
    if (input.jump || input.slide) {
      run.started = true
      run.events.push({ type: 'start' })
    }
    return run
  }
  if (run.dead) {
    run.vy -= G * dt
    run.y += run.vy * dt
    run.deadT -= dt
    if (run.deadT <= 0) respawn(run)
    return run
  }
  if (run.readyT > 0) {
    run.readyT -= dt
    return run
  }
  if (run.finished) {
    run.x += speedAt(run) * 0.5 * dt // jog on past the line
    return run
  }
  if (c.endless) while (c.roofs.at(-1).x1 < run.x + LOOK_AHEAD) extendCourse(c, 2)

  const speed = speedAt(run)
  run.inv = Math.max(0, run.inv - dt)

  // ── input
  if (input.jump) {
    if (run.ground || run.coyote > 0) {
      jump(run, JUMP_V, 1)
    } else if (run.jumps < 2) {
      jump(run, DOUBLE_V, 2)
    } else {
      run.buffer = BUFFER // already used both jumps: fire on landing
    }
  }
  if (input.slide) {
    if (run.ground) startSlide(run)
    else {
      run.vy = Math.min(run.vy, -FASTFALL_V)
      run.slideQueued = true
    }
  }

  // ── movement
  const prevY = run.y
  run.x += speed * dt
  if (!run.ground) {
    run.vy -= G * dt
    run.y += run.vy * dt
    run.coyote = Math.max(0, run.coyote - dt)
  }
  run.buffer = Math.max(0, run.buffer - dt)
  if (run.slideT > 0) run.slideT = Math.max(0, run.slideT - dt)

  // ── roofs: support, landing, walls
  const roof = roofAt(c, run.x)
  if (run.ground) {
    if (!roof || roof.h < run.y - 0.01) {
      run.ground = false
      run.coyote = COYOTE
      run.vy = 0
      run.jumps = 0
      run.slideT = 0
    } else if (roof.h > run.y + 0.01) {
      if (roof.h - run.y <= STEP_UP) run.y = roof.h
      else { die(run, 'wall'); return run }
    }
  } else if (roof) {
    if (run.vy <= 0 && run.y <= roof.h && prevY >= roof.h - STEP_UP) {
      run.y = roof.h
      run.vy = 0
      run.ground = true
      run.jumps = 0
      run.coyote = 0
      run.events.push({ type: 'land' })
      if (run.slideQueued) startSlide(run)
      else if (run.buffer > 0) jump(run, JUMP_V, 1)
    } else if (run.y < roof.h - STEP_UP) {
      { die(run, 'wall'); return run }
    }
  }
  if (run.y < FALL_Y) { die(run, 'fall'); return run }

  // ── obstacles
  if (run.inv <= 0) {
    const top = run.y + (isSliding(run) ? SLIDE_H : STAND_H)
    const from = lowerBound(c.obstacles, run.x - 3, 'x')
    for (let i = from; i < c.obstacles.length && c.obstacles[i].x < run.x + HALF_W; i++) {
      const o = c.obstacles[i]
      const inX = run.x + HALF_W - 0.08 > o.x && run.x - HALF_W + 0.08 < o.x + o.w
      const inY = run.y + 0.05 < o.y1 && top - 0.05 > o.y0
      if (inX && inY) { die(run, 'hit'); return run }
    }
  }

  // ── coins
  const from = lowerBound(c.coins, run.x - 1, 'x')
  const mid = run.y + (isSliding(run) ? 0.4 : 0.8)
  for (let i = from; i < c.coins.length && c.coins[i].x < run.x + 1; i++) {
    const coin = c.coins[i]
    if (run.got.has(coin)) continue
    if (Math.abs(coin.x - run.x) < 0.6 && Math.abs(coin.y - mid) < 0.95) {
      run.got.add(coin)
      run.coins += 1
      run.events.push({ type: 'coin', total: run.coins })
    }
  }

  // ── progress
  while (run.cp + 1 < c.checkpoints.length && run.x >= c.checkpoints[run.cp + 1]) {
    run.cp += 1
    run.events.push({ type: 'checkpoint', index: run.cp })
  }
  if (c.endless) {
    while (distance(run) >= run.nextMilestone) {
      run.events.push({ type: 'milestone', meters: run.nextMilestone })
      run.nextMilestone += MILESTONE
    }
  } else if (c.finishX != null && run.x >= c.finishX) {
    run.finished = true
    run.events.push({ type: 'finish' })
  }
  return run
}

function jump(run, v, count) {
  run.vy = v
  run.jumps = count
  run.ground = false
  run.coyote = 0
  run.buffer = 0
  run.slideT = 0
  run.slideQueued = false
  run.events.push({ type: count === 2 ? 'double' : 'jump' })
}
