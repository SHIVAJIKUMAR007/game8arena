import { lazy } from 'react'

export default {
  id: 'lane',
  title: 'Lane Guard',
  emoji: '🏰',
  category: 'Strategy',
  color: '#2f9e44',
  description: 'A short, deep tower defense. Enemies march down one path to your base. Build arrow, cannon and frost towers on the open tiles, upgrade them between waves and hold the lane through every wave and boss.',
  controls: 'Tap or click an open tile, then pick a tower. Tap a tower to upgrade or sell it. Start Wave calls the enemies, and ⏩ doubles the speed. Keyboard: arrow keys move, Enter opens a tile, 1 2 3 build, U upgrades, S sells, N starts the wave, P pauses.',
  daily: true,
  component: lazy(() => import('./LaneGame')),
}
