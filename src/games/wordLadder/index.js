import { lazy } from 'react'

export default {
  id: 'ladder',
  title: 'Word Ladder Climb',
  emoji: '🪜',
  category: 'Word',
  color: '#0f766e',
  description: 'Change one letter at a time to climb from the start word to the target word, like COLD, CORD, CARD, WARD, WARM. Every step must be a real word, and fewer steps earn more stars.',
  controls: 'Type with your keyboard or tap the on-screen letters. Enter adds the word to your ladder, Backspace deletes a letter. The Undo button removes your last step and Hint shows the next word.',
  daily: true,
  component: lazy(() => import('./LadderGame')),
}
