// Neon Serpent sound effects, built on the shared synth helpers (platform/synth.js). The shared sound toggle and
// volume apply.
import { createSfx, tone } from '../../platform/synth'

export { unlockAudio } from '../../platform/synth'

export const sfx = createSfx({
  start: (c, v) => tone(c, v, 330, 0.08, { type: 'square', slideTo: 440, gain: 0.06 }),
  eat: (c, v) => { tone(c, v, 660, 0.06, { type: 'triangle', gain: 0.16 }); tone(c, v, 990, 0.1, { type: 'triangle', gain: 0.16, delay: 0.05 }) },
  portal: (c, v) => tone(c, v, 240, 0.22, { type: 'sine', slideTo: 900, gain: 0.14 }),
  crash: (c, v) => tone(c, v, 220, 0.35, { type: 'sawtooth', slideTo: 55, gain: 0.18 }),
  win: (c, v) => [523, 659, 784, 1047].forEach((f, i) => tone(c, v, f, 0.14, { type: 'triangle', delay: i * 0.08, gain: 0.2 })),
})
