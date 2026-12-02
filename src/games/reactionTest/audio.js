// Reaction Time Test sounds. There is deliberately no sound when the box turns green: this is a test of how fast
// you see, and a beep would let players react to their ears instead.
import { createSfx, tone } from '../../platform/synth'

export { unlockAudio } from '../../platform/synth'

export const sfx = createSfx({
  tap: (c, v) => tone(c, v, 880, 0.06, { type: 'triangle', gain: 0.2 }),
  early: (c, v) => tone(c, v, 150, 0.3, { type: 'sawtooth', gain: 0.16, slideTo: 90 }),
  miss: (c, v) => tone(c, v, 260, 0.2, { type: 'sine', gain: 0.18, slideTo: 200 }),
  win: (c, v) => [523, 659, 784, 1047].forEach((f, i) => tone(c, v, f, 0.22, { type: 'triangle', delay: i * 0.1, gain: 0.24 })),
  done: (c, v) => [523, 659].forEach((f, i) => tone(c, v, f, 0.2, { type: 'triangle', delay: i * 0.12, gain: 0.2 })),
})
