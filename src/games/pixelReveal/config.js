// Game-specific content for the shared LevelGameShell.
export const config = {
  maxLives: 3,
  hints: 3,
  undos: 5,
  daily: true,
  dailyLevel: 20, // a 10×10 picture

  tutorial: [
    { icon: '🔢', title: 'Read the clues', body: 'The numbers beside each row and above each column are the runs of filled squares in that line, in order. "3 1" means three filled squares together, at least one gap, then one more.' },
    { icon: '⬛', title: 'Fill the squares', body: 'Tap a square to fill it. Drag along a row or column to fill several at once. When every filled square is in place, the picture appears in colour.' },
    { icon: '✖️', title: 'Mark the gaps', body: 'Switch to ✕ under the grid, long-press a square, or right-click it to mark a square you know is empty. Marks are just notes for you and are never checked.' },
    { icon: '💧', title: 'Mistakes cost a life', body: 'Fill a square that should be empty and you lose a 💧. The game puts a red ✕ there so you know. Lose all three and you retry the level.' },
    { icon: '🧠', title: 'No guessing needed', body: 'Every puzzle can be solved one line at a time from the clues alone. A clue that fades already matches its line.' },
    { icon: '💡', title: 'Hints and undo', body: 'A hint fills or marks one square the clues prove, and highlights the line that proves it. Undo takes back your last stroke, and gives back a life if that stroke cost one.' },
    { icon: '⌨️', title: 'Keyboard', body: 'Arrow keys move the cursor. Space or Enter fills, X marks a square as empty. Press either on a ✕ to clear it.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '🖼️', title: 'First picture', description: 'Reveal your first picture.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '💎', title: 'Clean canvas', description: 'Clear a level without a mistake.', check: s => s.flawless >= 1 },
    { id: 'flawless_10', icon: '🎨', title: 'Steady brush', description: 'Clear 10 levels without a mistake.', check: s => s.flawless >= 10 },
    { id: 'combo_25', icon: '🔥', title: 'In the zone', description: 'Make 25 correct strokes in a row.', check: s => s.bestCombo >= 25 },
    { id: 'level_10', icon: '🔟', title: 'Ten by ten', description: 'Reach the 10×10 grids (level 19).', check: (s, c, p) => p.best >= 18 },
    { id: 'level_37', icon: '🏆', title: 'Big canvas', description: 'Reach the 15×15 grids (level 37).', check: (s, c, p) => p.best >= 36 },
    { id: 'daily_3', icon: '📅', title: 'Daily sketch', description: 'Finish the daily challenge 3 days in a row.', check: (s, c, p) => p.daily.streak >= 3 },
  ],
}
