// Swarm Survivor sound effects, synthesised with the shared helper (honours the sound toggle and volume).
import { createSfx, tone } from '../../platform/synth'

export const sfx = createSfx({
  shoot: (c, v) => tone(c, v, 880, 0.04, { type: 'square', gain: 0.025, slideTo: 620 }),
  hit: (c, v) => tone(c, v, 240, 0.05, { type: 'triangle', gain: 0.06 }),
  kill: (c, v) => tone(c, v, 520, 0.08, { type: 'triangle', gain: 0.08, slideTo: 260 }),
  pickup: (c, v) => tone(c, v, 1320, 0.05, { gain: 0.05 }),
  levelup: (c, v) => [523, 659, 784, 1047].forEach((f, i) => tone(c, v, f, 0.14, { type: 'triangle', gain: 0.16, delay: i * 0.06 })),
  pick: (c, v) => tone(c, v, 740, 0.1, { type: 'triangle', gain: 0.15 }),
  hurt: (c, v) => tone(c, v, 160, 0.16, { type: 'sawtooth', gain: 0.14, slideTo: 90 }),
  boss: (c, v) => { tone(c, v, 90, 0.7, { type: 'sawtooth', gain: 0.2, slideTo: 60 }); tone(c, v, 135, 0.7, { type: 'square', gain: 0.06 }) },
  burst: (c, v) => tone(c, v, 300, 0.2, { type: 'square', gain: 0.07, slideTo: 600 }),
  revive: (c, v) => tone(c, v, 330, 0.4, { type: 'triangle', gain: 0.2, slideTo: 990 }),
})
