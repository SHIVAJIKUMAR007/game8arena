import { lazy } from 'react'

export default {
  id: 'swarm',
  title: 'Swarm Survivor',
  emoji: '🛡️',
  category: 'Action',
  color: '#d9480f',
  description: 'Survive the swarm in a top-down arena. Your hero fires on its own, so you only steer: dodge, collect XP gems and pick one of three upgrades at every level-up until the timer runs out or the boss falls.',
  controls: 'WASD or the arrow keys move. Your hero aims and fires by itself. Press 1, 2 or 3 (or click a card) to pick an upgrade. P or Esc pauses. On a phone, drag the stick in the bottom-left corner; turn the phone sideways for the full arena.',
  daily: false,
  orientation: 'landscape',
  component: lazy(() => import('./SwarmGame')),
}
