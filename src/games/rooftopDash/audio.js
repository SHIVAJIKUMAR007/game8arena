// Rooftop Dash sound effects, built on the shared synth helpers (platform/synth.js). The shared sound toggle and
// volume apply.
import { createSfx, tone } from '../../platform/synth'

export { unlockAudio } from '../../platform/synth'

export const sfx = createSfx({
  jump: (c, v) => tone(c, v, 330, 0.12, { type: 'square', slideTo: 520, gain: 0.08 }),
  double: (c, v) => tone(c, v, 520, 0.14, { type: 'square', slideTo: 880, gain: 0.08 }),
  slide: (c, v) => tone(c, v, 240, 0.18, { type: 'sawtooth', slideTo: 120, gain: 0.06 }),
  land: (c, v) => tone(c, v, 140, 0.05, { type: 'triangle', gain: 0.1 }),
  coin: (c, v) => { tone(c, v, 988, 0.06, { gain: 0.14 }); tone(c, v, 1319, 0.12, { gain: 0.14, delay: 0.05 }) },
  checkpoint: (c, v) => [523, 659, 784].forEach((f, i) => tone(c, v, f, 0.12, { type: 'triangle', delay: i * 0.07, gain: 0.2 })),
  crash: (c, v) => tone(c, v, 200, 0.3, { type: 'sawtooth', slideTo: 60, gain: 0.18 }),
  fall: (c, v) => tone(c, v, 600, 0.6, { type: 'triangle', slideTo: 80, gain: 0.16 }),
})
