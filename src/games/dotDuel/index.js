import { lazy } from 'react'

export default {
  id: 'dots',
  title: 'Dot Duel',
  emoji: '🔲',
  category: 'Strategy',
  categories: ['Strategy', 'Multiplayer'],
  players: { min: 1, max: 2 },
  color: '#0e7490',
  description: 'The classic dots and boxes strategy game. Draw lines between dots, close a box to score it and move again. Beat the computer on boards up to 7×7, or pass the device to a friend.',
  controls: 'Tap or click the gap between two dots to draw a line. Keyboard: arrow keys move between lines, O switches between horizontal and vertical lines, Space or Enter draws.',
  daily: true,
  component: lazy(() => import('./DotGame')),
}
