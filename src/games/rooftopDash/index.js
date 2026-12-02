import { lazy } from 'react'

export default {
  id: 'rooftop',
  title: 'Rooftop Dash',
  emoji: '🏃',
  category: 'Action',
  categories: ['Action', 'Casual'],
  color: '#ff7a1a',
  description: 'Run across city rooftops at dusk. Jump the gaps, double jump the long ones, slide under drones and grab coins. Race to the finish line in level mode or see how far you get in an endless run.',
  controls: 'Tap or click to jump, tap again in the air to double jump, swipe down to slide (or use the slide button). Keyboard: Space, Up or W jumps, Down or S slides, P or Esc pauses.',
  daily: true,
  component: lazy(() => import('./RooftopGame')),
}
