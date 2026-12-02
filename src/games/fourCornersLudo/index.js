import { lazy } from 'react'
import { MAX_PLAYERS, MIN_PLAYERS } from '../../../server/ludo.js'

export default {
  id: 'ludo',
  title: 'Four Corners Ludo',
  emoji: '🎲',
  category: 'Casual',
  categories: ['Casual', 'Multiplayer'],
  players: { min: MIN_PLAYERS, max: MAX_PLAYERS }, // the room's real seat limits: people and computer players together
  color: '#e5484d',
  description: 'The classic dice-and-race board game for 2 to 4 players. Roll a 6 to leave base, send rivals home, and bring all four tokens to the middle first. Play the computer, share one device, or open an online room with friends and computer players.',
  controls: 'Tap the die (or press R) to roll, then tap a glowing token to move it. Keyboard: Tab to a glowing token and press Enter, or press 1 to 4 to move that token.',
  daily: false,
  component: lazy(() => import('./LudoGame')),
}
