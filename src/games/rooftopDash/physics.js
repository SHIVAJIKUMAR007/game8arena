// Rooftop Dash physics constants and reach maths, shared by the simulation (sim.js) and the level validator
// (levels.js). Both integrate a jump the same way, one fixed 1/60 s step at a time, so when the validator says a gap
// can be crossed, the runner in the game really can cross it.
//
// World units are metres. y points up; a roof top is at y = roof.h. The runner's x is the centre of its body.

export const STEP = 1 / 60
export const G = 42 //            gravity, m/s²
export const JUMP_V = 13 //       take-off speed of a jump from a roof
export const DOUBLE_V = 11.5 //   the second, mid-air jump sets the upward speed to this
export const FASTFALL_V = 18 //   swiping down in the air drops at least this fast
export const SLIDE_TIME = 0.65 // seconds one slide lasts
export const COYOTE = 0.09 //     a jump still counts this long after running off an edge
export const BUFFER = 0.12 //     a jump pressed this long before landing fires on landing
export const HALF_W = 0.3 //      half the runner's width
export const STAND_H = 1.6
export const SLIDE_H = 0.75
export const STEP_UP = 0.35 //    a ledge this much higher is stepped onto instead of crashing into

/** Obstacle shapes, relative to the roof they stand on. */
export const OBSTACLES = {
  low: { w: 1.0, bottom: 0, top: 1.0 }, //     crate or vent: jump it
  high: { w: 1.1, bottom: 0, top: 2.3 }, //    stacked crates: needs the double jump
  drone: { w: 1.4, bottom: 1.05, top: 1.9 }, // hovering drone: slide under it
}

/** Seconds a single jump stays in the air when it lands at take-off height (JUMP_V / G each way). */
export const AIR_SINGLE = (2 * JUMP_V) / G

/**
 * Heights of one jump, one entry per simulation step, starting the step after take-off.
 * The second jump fires at step `doubleAt` (-1 = no second jump). Stops once the runner is `floor` below take-off.
 */
export function flight(doubleAt = -1, floor = -6) {
  const ys = []
  let vy = JUMP_V
  let y = 0
  for (let i = 0; i < 600; i++) {
    if (i === doubleAt) vy = DOUBLE_V
    vy -= G * STEP
    y += vy * STEP
    ys.push({ y, vy })
    if (y < floor) break
  }
  return ys
}

/** Every jump plan worth checking: no second jump, or the second jump at each step of the first. */
const PLANS = (() => {
  const peakStep = Math.ceil(JUMP_V / G / STEP)
  const plans = [flight(-1)]
  for (let k = 0; k <= peakStep * 2 + 2; k++) plans.push(flight(k))
  return plans
})()

const cache = new Map()
const memo = (key, fn) => {
  if (!cache.has(key)) cache.set(key, fn())
  return cache.get(key)
}

/**
 * The longest time (s) a jump can stay in the air before coming down onto a roof `dh` metres above take-off
 * (negative = lower). 0 when the roof is too high to reach at all.
 * @param {number} dh
 * @param {boolean} [allowDouble=true]
 */
export function airTime(dh, allowDouble = true) {
  return memo(`a:${dh.toFixed(3)}:${allowDouble}`, () => {
    let best = 0
    for (const plan of allowDouble ? PLANS : PLANS.slice(0, 1)) {
      for (let i = 0; i < plan.length; i++) {
        if (plan[i].vy <= 0 && plan[i].y <= dh) {
          if (i > 0 && plan[i - 1].y >= dh) best = Math.max(best, (i + 1) * STEP)
          break
        }
      }
    }
    return best
  })
}

/** Horizontal distance (m) a runner at `speed` can cover in the air to land on a roof `dh` higher. */
export const reach = (speed, dh = 0, allowDouble = true) => speed * airTime(dh, allowDouble)

/**
 * The longest stretch (m) the runner's feet can stay at or above `h` metres over the roof it jumped from,
 * using the best jump plan. That is how wide an obstacle of height h it can clear.
 */
export function clearSpan(speed, h) {
  const t = memo(`c:${h.toFixed(3)}`, () => {
    let best = 0
    for (const plan of PLANS) {
      let run = 0
      for (const p of plan) {
        if (p.y >= h) best = Math.max(best, ++run)
        else run = 0
      }
    }
    return best * STEP
  })
  return speed * t
}

/** Highest point (m above take-off) the best jump plan reaches. */
export const PEAK = (JUMP_V * JUMP_V) / (2 * G) + (DOUBLE_V * DOUBLE_V) / (2 * G)
