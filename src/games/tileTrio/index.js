import { lazy } from 'react'

export default {
  id: 'tiles',
  title: 'Tile Trio',
  emoji: '🀄',
  category: 'Puzzle',
  color: '#0f766e',
  description: 'A relaxing clear-the-pile puzzle. Tap the uncovered tiles into a seven-slot tray, match three of a kind to clear them, and empty the whole stack before the tray fills up.',
  controls: 'Tap or click a bright (uncovered) tile to move it to the tray. Keyboard: arrow keys move between free tiles, Enter or Space picks one. Use Shuffle, Hint and Undo under the board.',
  daily: true,
  component: lazy(() => import('./TileGame')),
}
