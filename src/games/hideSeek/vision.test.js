import { describe, expect, it } from 'vitest'
import { angleDiff, maxMafia, visibilityPolygon } from './vision'

const WALL = { x: 100, y: -50, w: 40, h: 100 } // straight ahead of the origin

describe('the lit area', () => {
  it('is a cone from the viewer that stops at walls (plus a little light on the wall face)', () => {
    const poly = visibilityPolygon([WALL], 0, 0, { range: 300, aim: 0, cone: (120 * Math.PI) / 180, bleed: 10 })
    expect(poly[0]).toEqual({ x: 0, y: 0 })
    const ahead = poly.slice(1).reduce((best, p) => (Math.abs(p.y) < Math.abs(best.y) ? p : best))
    expect(ahead.x).toBeCloseTo(110, 0) // stopped by the wall, not out to 300
    for (const p of poly.slice(1)) {
      expect(Math.abs(Math.atan2(p.y, p.x))).toBeLessThanOrEqual(Math.PI / 3 + 0.01) // nothing behind or to the sides
      expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(300 + 1e-6)
    }
  })

  it('goes all the way round without a cone, and points line up with the aim', () => {
    const poly = visibilityPolygon([], 0, 0, { range: 50, aim: Math.PI / 2 })
    expect(poly.some(p => p.x < -49)).toBe(true)
    expect(poly.some(p => p.x > 49)).toBe(true)
    const up = visibilityPolygon([], 0, 0, { range: 50, aim: Math.PI / 2, cone: 0.2 })
    expect(up.slice(1).every(p => p.y > 49)).toBe(true)
  })

  it('wraps angle differences and mirrors the server’s mafia limit', () => {
    expect(angleDiff(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(-0.2)
    expect([2, 8, 9, 13].map(maxMafia)).toEqual([1, 1, 2, 3])
  })
})
