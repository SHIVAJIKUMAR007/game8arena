// Game-specific content for the shared LevelGameShell. Neon Serpent is real time: it pauses, has hints but no undo,
// and offers an endless run beside the levels. The daily challenge is a stage-style course on today's seed.
export const config = {
  maxLives: 3,
  hints: 3,
  undos: 0,
  daily: true,
  dailyLevel: 12,
  pausable: true,
  endlessRun: true,
  endless: (level, mode) => mode === 'endless',

  tutorial: [
    { icon: '🐍', title: 'Steer the serpent', body: 'Swipe on the board, use the stick on a phone, or press the arrow keys or WASD. The snake moves by itself and the stage starts with your first turn.' },
    { icon: '🟡', title: 'Eat orbs to grow', body: 'Each orb you eat adds one cell. Reach the target length at the top of the screen to clear the stage. Level 1 asks for 6, and later levels ask for up to 30.' },
    { icon: '💥', title: 'Walls and your tail', body: 'Hitting a wall, the edge of the board or your own body costs a 💧 and sends the stage back to its start. Your tail tip moves away as you move, so following it closely is safe.' },
    { icon: '🌀', title: 'Portals', body: 'Glowing rings come in pairs. Enter one and you come out of its partner, moving the same way. They first appear on level 8.' },
    { icon: '⚠️', title: 'Hazards', body: 'Red hazards patrol a short lane back and forth. Touch one with your head and the run ends. They first show up on level 6 and are slower than you, so wait for a gap.' },
    { icon: '↪️', title: 'Queued turns', body: 'Press two directions quickly and both are remembered, so tight corners are easy. You cannot turn straight back into yourself.' },
    { icon: '💡', title: 'Hints', body: 'A hint lights the safest route to the current orb for a few seconds. Pause with P or Esc when you need a breather.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '🐍', title: 'First stage', description: 'Clear your first stage.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '💎', title: 'Clean run', description: 'Clear a stage without a crash.', check: s => s.flawless >= 1 },
    { id: 'orbs_15', icon: '🟡', title: 'Hungry', description: 'Eat 15 orbs in a row without a crash.', check: s => s.bestCombo >= 15 },
    { id: 'portal_1', icon: '🌀', title: 'Warp', description: 'Travel through a portal.', check: (s, c) => Boolean(c.portal) },
    { id: 'length_20', icon: '📏', title: 'Long serpent', description: 'Grow to 20 cells.', check: (s, c) => (c.length || 0) >= 20 },
    { id: 'level_10', icon: '🔟', title: 'Ten stages', description: 'Clear level 10.', check: (s, c, p) => p.best >= 10 },
    { id: 'level_40', icon: '🏆', title: 'Full speed', description: 'Clear level 40, the top of the difficulty curve.', check: (s, c, p) => p.best >= 40 },
    { id: 'endless_40', icon: '♾️', title: 'Endless appetite', description: 'Score 400 points in an endless run.', check: (s, c, p) => p.highScore >= 400 },
  ],
}
