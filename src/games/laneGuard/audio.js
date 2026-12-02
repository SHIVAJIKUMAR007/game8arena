// Lane Guard sound effects, synthesised with the shared helper (honours the sound toggle and volume).
import { createSfx, tone } from '../../platform/synth'

export const sfx = createSfx({
  build: (c, v) => tone(c, v, 440, 0.1, { type: 'triangle', gain: 0.16, slideTo: 660 }),
  upgrade: (c, v) => [523, 784].forEach((f, i) => tone(c, v, f, 0.12, { type: 'triangle', gain: 0.16, delay: i * 0.07 })),
  sell: (c, v) => tone(c, v, 660, 0.12, { type: 'triangle', gain: 0.14, slideTo: 330 }),
  deny: (c, v) => tone(c, v, 180, 0.12, { type: 'square', gain: 0.07, slideTo: 130 }),
  arrow: (c, v) => tone(c, v, 900, 0.04, { type: 'square', gain: 0.02, slideTo: 640 }),
  cannon: (c, v) => tone(c, v, 140, 0.18, { type: 'sawtooth', gain: 0.1, slideTo: 60 }),
  frost: (c, v) => tone(c, v, 1200, 0.16, { type: 'sine', gain: 0.05, slideTo: 800 }),
  kill: (c, v) => tone(c, v, 520, 0.07, { type: 'triangle', gain: 0.07, slideTo: 260 }),
  leak: (c, v) => tone(c, v, 200, 0.2, { type: 'sawtooth', gain: 0.14, slideTo: 100 }),
  wave: (c, v) => [392, 523].forEach((f, i) => tone(c, v, f, 0.14, { type: 'triangle', gain: 0.14, delay: i * 0.09 })),
  clear: (c, v) => [523, 659, 784].forEach((f, i) => tone(c, v, f, 0.12, { type: 'triangle', gain: 0.14, delay: i * 0.07 })),
  boss: (c, v) => { tone(c, v, 90, 0.7, { type: 'sawtooth', gain: 0.2, slideTo: 60 }); tone(c, v, 135, 0.7, { type: 'square', gain: 0.06 }) },
  revive: (c, v) => tone(c, v, 330, 0.4, { type: 'triangle', gain: 0.2, slideTo: 990 }),
})
