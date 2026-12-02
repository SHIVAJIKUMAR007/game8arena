import { lazy } from 'react'

export default {
  id: 'gems',
  title: 'Gem Cascade',
  emoji: '💎',
  category: 'Puzzle',
  color: '#8e3fd8',
  description: 'Swap gems to line up three or more of a colour and set off cascades. Make line blasters and colour bombs, break ice and stone, and hit each level’s goal before the moves run out.',
  controls: 'Swipe or drag a gem into its neighbour, or tap two touching gems. Keyboard: arrow keys move the cursor, Space or Enter picks a gem, then an arrow key swaps it.',
  daily: true,
  component: lazy(() => import('./GemGame')),
}
