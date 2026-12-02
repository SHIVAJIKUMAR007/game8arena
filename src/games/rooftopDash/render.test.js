import { describe, expect, it } from 'vitest'
import { generateLevel } from './levels'
import { STEP } from './physics'
import { createCamera, draw, layout } from './render'
import { createRun, step } from './sim'

// A 2D context that accepts every call and counts them: enough to run the drawing code without a browser.
function stubContext() {
  let calls = 0
  const gradient = { addColorStop() {} }
  return new Proxy({ calls: () => calls }, {
    get(target, key) {
      if (key in target) return target[key]
      if (key === 'createLinearGradient') return () => gradient
      return () => { calls += 1 }
    },
    set() { return true },
  })
}

describe('Rooftop Dash renderer', () => {
  it('draws a whole run in every theme, portrait and landscape, without throwing', () => {
    for (const [theme, w, h] of [['dusk', 900, 500], ['night', 390, 640], ['dawn', 1200, 600], ['neon', 360, 360]]) {
      const run = createRun({ ...generateLevel('render', { level: 25 }), theme })
      const ctx = stubContext()
      const view = { w, h, dpr: 2, cam: createCamera(), reduced: theme === 'neon', accent: '#ff7a1a' }
      step(run, STEP, { jump: true })
      for (let i = 0; i < 60 * 8; i++) {
        step(run, STEP, { jump: i % 40 === 0, slide: i % 97 === 0 })
        run.events = []
        draw(ctx, run, view)
      }
      expect(ctx.calls()).toBeGreaterThan(1000)
    }
  })

  it('always shows at least 15 m of road ahead and 9 m of height', () => {
    for (const [w, h] of [[390, 700], [800, 400], [1400, 700], [320, 480]]) {
      const { ppu } = layout(w, h)
      expect(w / ppu, `${w}x${h}`).toBeGreaterThanOrEqual(15 - 1e-9)
      expect(h / ppu, `${w}x${h}`).toBeGreaterThanOrEqual(9 - 1e-9)
    }
  })
})
