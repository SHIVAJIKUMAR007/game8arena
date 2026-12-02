import { describe, expect, it } from 'vitest'
import { advance } from './loop'

const STEP = 1 / 60

describe('fixed-timestep loop accounting', () => {
  it('runs one step per 60 Hz frame and carries the remainder', () => {
    expect(advance(0, STEP, STEP).steps).toBe(1)
    const r = advance(0, STEP * 2.5, STEP)
    expect(r.steps).toBe(2)
    expect(r.acc).toBeCloseTo(STEP / 2, 8)
    expect(r.alpha).toBeCloseTo(0.5, 6)
  })

  it('the same total time gives the same number of steps at any refresh rate', () => {
    const count = (hz, seconds) => {
      let acc = 0, steps = 0
      for (let f = 0; f < hz * seconds; f++) {
        const r = advance(acc, 1 / hz, STEP)
        acc = r.acc
        steps += r.steps
      }
      return steps
    }
    expect(Math.abs(count(60, 3) - 180)).toBeLessThanOrEqual(1)
    expect(Math.abs(count(144, 3) - 180)).toBeLessThanOrEqual(1)
    expect(Math.abs(count(30, 3) - 180)).toBeLessThanOrEqual(1)
  })

  it('caps catch-up steps after a long stall and drops the backlog', () => {
    const r = advance(0, 5, STEP, 5)
    expect(r.steps).toBe(5)
    expect(r.acc).toBe(0)
  })

  it('treats bad input as no time passing', () => {
    expect(advance(NaN, -1, STEP)).toEqual({ steps: 0, acc: 0, alpha: 0 })
    expect(advance(undefined, Infinity, STEP).steps).toBe(0)
  })
})
