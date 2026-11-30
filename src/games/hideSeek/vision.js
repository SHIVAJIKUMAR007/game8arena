// What a player can see, for drawing the fog. The server decides who is visible (server/hideSeekSim.js); this only
// shapes the lit area on screen so it matches: walls cast shadows, and the mafia's light is a cone along their aim.

const TAU = Math.PI * 2

/** Distance along a unit ray to the first wall, or `maxLen` when nothing is in the way. Same maths as the server. */
export function rayWallDistance(walls, x, y, dx, dy, maxLen) {
  let best = maxLen
  for (const w of walls) {
    let tmin = 0
    let tmax = best
    let hit = true
    for (let axis = 0; axis < 2; axis++) {
      const o = axis ? y : x
      const d = axis ? dy : dx
      const lo = axis ? w.y : w.x
      const hi = lo + (axis ? w.h : w.w)
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) { hit = false; break }
      } else {
        let t1 = (lo - o) / d
        let t2 = (hi - o) / d
        if (t1 > t2) [t1, t2] = [t2, t1]
        tmin = Math.max(tmin, t1)
        tmax = Math.min(tmax, t2)
        if (tmin > tmax) { hit = false; break }
      }
    }
    if (hit && tmin < best) best = tmin
  }
  return best
}

/** Signed difference a - b, wrapped into -PI..PI. */
export const angleDiff = (a, b) => {
  const d = (((a - b) % TAU) + TAU) % TAU
  return d > Math.PI ? d - TAU : d
}

/**
 * The outline of the area lit from (x, y): rays out to `range`, stopped by walls, across a cone `cone` radians wide
 * centred on `aim` (pass TAU for all the way round). Rays also go to wall corners so shadow edges stay sharp.
 * `bleed` lets light reach a little way into a wall so its near face is lit, not dark.
 * @returns {Array<{x: number, y: number}>} points in order; for a cone the first point is the viewer
 */
export function visibilityPolygon(walls, x, y, { range, aim = 0, cone = TAU, step = Math.PI / 180, bleed = 10 }) {
  const full = cone >= TAU - 1e-6
  const half = full ? Math.PI : cone / 2
  const offsets = []
  for (let o = -half; o < half; o += step) offsets.push(o)
  offsets.push(half)
  for (const w of walls) {
    for (const [cx, cy] of [[w.x, w.y], [w.x + w.w, w.y], [w.x, w.y + w.h], [w.x + w.w, w.y + w.h]]) {
      if (Math.hypot(cx - x, cy - y) > range + 20) continue
      const o = angleDiff(Math.atan2(cy - y, cx - x), aim)
      for (const e of [-0.002, 0.002]) if (Math.abs(o + e) <= half) offsets.push(o + e)
    }
  }
  offsets.sort((a, b) => a - b)
  const points = full ? [] : [{ x, y }]
  for (const o of offsets) {
    const a = aim + o
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    let d = rayWallDistance(walls, x, y, dx, dy, range)
    if (d < range) d = Math.min(range, d + bleed)
    points.push({ x: x + dx * d, y: y + dy * d })
  }
  return points
}

/** The most mafia a room may have: villagers must outnumber the mafia more than 3 to 1. Mirrors the server. */
export const maxMafia = players => Math.max(1, Math.floor((players - 1) / 4))
