// Gem Cascade sound effects, synthesised with the shared helpers (no audio files). Honours the sound setting.
import { createSfx, tone } from '../../platform/synth'

// A pentatonic ladder, so a long cascade climbs without clashing.
const LADDER = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568]

export const sfx = createSfx({
  swap: (c, v) => tone(c, v, 440, 0.06, { type: 'triangle', gain: 0.14, slideTo: 560 }),
  bad: (c, v) => { tone(c, v, 220, 0.09, { type: 'square', gain: 0.06 }); tone(c, v, 180, 0.12, { type: 'square', gain: 0.06, delay: 0.08 }) },
  match: (c, v, step = 1) => {
    const f = LADDER[Math.min(step - 1, LADDER.length - 1)]
    tone(c, v, f, 0.16, { type: 'sine', gain: 0.22 })
    tone(c, v, f * 1.5, 0.14, { type: 'triangle', gain: 0.08, delay: 0.04 })
    tone(c, v, f * 2, 0.22, { type: 'sine', gain: 0.05, delay: 0.07 })
  },
  special: (c, v) => [660, 880, 1320].forEach((f, i) => tone(c, v, f, 0.16, { type: 'triangle', gain: 0.14, delay: i * 0.05 })),
  blast: (c, v) => { tone(c, v, 900, 0.28, { type: 'sawtooth', gain: 0.07, slideTo: 140 }); tone(c, v, 1800, 0.12, { gain: 0.05 }) },
  crack: (c, v) => tone(c, v, 1400, 0.08, { type: 'square', gain: 0.05, slideTo: 700 }),
  shuffle: (c, v) => [392, 494, 587, 784].forEach((f, i) => tone(c, v, f, 0.1, { type: 'triangle', gain: 0.1, delay: i * 0.06 })),
})
