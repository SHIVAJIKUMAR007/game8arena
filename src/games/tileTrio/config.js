// Game-specific content for the shared LevelGameShell.
export const config = {
  maxLives: 3,
  hints: 3,
  undos: 5,
  daily: true,
  dailyLevel: 15,

  tutorial: [
    { icon: '🀄', title: 'Pick from the top', body: 'Tiles are stacked in layers. Only a tile with nothing on top of it can be tapped. Dim tiles are covered. Clear the ones above to free them.' },
    { icon: '🧺', title: 'The seven-slot tray', body: 'A tapped tile jumps into the tray under the board. Tiles of the same picture sit together in the tray so you can see your pairs.' },
    { icon: '✨', title: 'Three of a kind clear', body: 'The moment the tray holds three tiles of the same picture, they clear and free up their slots. Clear every tile on the board to win.' },
    { icon: '⚠️', title: 'Do not fill the tray', body: 'If the tray ends up with all seven slots filled and no trio to clear, you lose a 💧. Your tray tiles go back onto the board where they were, and the trios you already cleared stay cleared.' },
    { icon: '🔀', title: 'Shuffle', body: 'Shuffle deals new pictures to the tiles still on the board. The layout and your tray do not change, and the game only keeps a shuffle that can still be won. Each level allows two.' },
    { icon: '💡', title: 'Hints and undo', body: 'A hint highlights the next tile on a winning path. Undo takes your last pick back out of the tray and puts it on the board, and brings back a trio if that pick cleared one. Undo does not undo a shuffle.' },
    { icon: '⌨️', title: 'Keyboard', body: 'Press Tab to reach the board, use the arrow keys to move between free tiles, and Enter or Space to pick one. Every picture also has its own shape, so you never rely on colour alone.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '🀄', title: 'First pile', description: 'Clear your first board.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '💎', title: 'Tidy tray', description: 'Clear a level without losing a life.', check: s => s.flawless >= 1 },
    { id: 'flawless_10', icon: '🧹', title: 'Spotless', description: 'Clear 10 levels without losing a life.', check: s => s.flawless >= 10 },
    { id: 'combo_8', icon: '🔥', title: 'Trio streak', description: 'Clear 8 trios in a row without a full tray.', check: s => s.bestCombo >= 8 },
    { id: 'level_10', icon: '🔟', title: 'Getting deep', description: 'Clear level 10.', check: (s, c, p) => p.best >= 10 },
    { id: 'level_30', icon: '🏔️', title: 'Tall stacks', description: 'Clear level 30.', check: (s, c, p) => p.best >= 30 },
    { id: 'level_50', icon: '🏆', title: 'Pile master', description: 'Clear level 50, the top of the difficulty curve.', check: (s, c, p) => p.best >= 50 },
    { id: 'daily_3', icon: '📅', title: 'Daily trio', description: 'Finish the daily challenge 3 days in a row.', check: (s, c, p) => p.daily.streak >= 3 },
  ],
}
