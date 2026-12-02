import { lazy } from 'react'

export default {
  id: 'snake',
  title: 'Neon Serpent',
  emoji: '🐍',
  category: 'Action',
  categories: ['Action', 'Casual'],
  color: '#19e6b4',
  description: 'A neon snake game with real levels. Steer the serpent to eat glowing orbs and grow to each stage’s target length. Dodge walls, your own tail and patrolling hazards, and use portals to cut across the maze.',
  controls: 'Swipe on the board or use the on-screen stick on a phone. Keyboard: arrow keys or WASD to turn, P or Esc to pause. Turns queue up, so two quick taps make two corners.',
  daily: true,
  component: lazy(() => import('./SerpentGame')),
}
