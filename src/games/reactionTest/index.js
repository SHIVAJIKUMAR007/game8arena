import { lazy } from 'react'

export default {
  id: 'reaction',
  title: 'Reaction Time Test',
  emoji: '⚡',
  category: 'Multiplayer',
  players: { min: 1, max: 8 },
  color: '#2f9e44',
  description: 'Wait for the red box to turn green, then tap as fast as you can. Play solo for your own best time, or race up to 7 friends in a room. Five attempts give your average and best.',
  controls: 'Tap or click the box the moment it turns green, or press Space or Enter. Tapping while it is still red is a false start.',
  daily: false,
  component: lazy(() => import('./ReactionGame')),
}
