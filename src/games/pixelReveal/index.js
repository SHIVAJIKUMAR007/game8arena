import { lazy } from 'react'

export default {
  id: 'pixel',
  title: 'Pixel Reveal',
  emoji: '🖼️',
  category: 'Puzzle',
  color: '#c2410c',
  description: 'A picture-logic puzzle. Use the number clues on every row and column to work out which squares to fill, and a hidden pixel picture appears in colour. Grids grow from 5×5 to 15×15.',
  controls: 'Tap or click a square to fill it, drag along a row or column to fill several. Long-press, right-click or switch to ✕ mode to mark a square as empty. Keyboard: arrow keys move, Space or Enter fills, X marks.',
  daily: true,
  component: lazy(() => import('./PixelGame')),
}
