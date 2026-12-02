// Game-specific content for the shared LevelGameShell.
export const config = {
  maxLives: 3,
  hints: 3,
  undos: 3,
  daily: true,
  dailyLevel: 14, // a 4×4 board against the medium computer

  tutorial: [
    { icon: '✏️', title: 'Draw a line', body: 'Take turns with the computer. On your turn tap the gap between two neighbouring dots to draw a line there.' },
    { icon: '📦', title: 'Close a box, go again', body: 'Draw the fourth side of a box and it is yours. Boxes you take show Y, the computer’s show C. Closing a box earns you another line straight away, so a long run of boxes is possible.' },
    { icon: '⚠️', title: 'Do not give boxes away', body: 'Drawing a box’s third side lets your opponent close it and keep going. Safe lines are the ones that leave every box with two sides or fewer. When none are left, someone has to open a chain.' },
    { icon: '🏆', title: 'Get more than half', body: 'The player with the most boxes wins, and the level ends as soon as one of you holds more than half. Win to clear the level. If the computer wins you lose a 💧 and replay the same board. A draw (only on boards with an even number of boxes) is replayed for free.' },
    { icon: '🧠', title: 'Count the chains', body: 'Near the end the boxes form chains. When you open a long chain you give all of it away, so open the shortest one. Taking a chain and then leaving its last two boxes for your opponent can win you control of the next one.' },
    { icon: '💡', title: 'Hints and undo', body: 'A hint highlights the line the strongest player would draw and says why. Undo takes back your last turn along with the computer’s replies.' },
    { icon: '👥', title: 'Two players', body: 'Switch to 2 players under the board to pass the device back and forth on the same board. Friendly games do not count towards your levels or stars.' },
    { icon: '⌨️', title: 'Keyboard', body: 'Arrow keys move the cursor between lines. O switches between horizontal and vertical lines. Space or Enter draws the line under the cursor.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '🔲', title: 'First duel', description: 'Win your first level.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '💎', title: 'No setbacks', description: 'Win a level without losing a life.', check: s => s.flawless >= 1 },
    { id: 'combo_4', icon: '🔥', title: 'Chain reaction', description: 'Close 4 boxes in a row.', check: s => s.bestCombo >= 4 },
    { id: 'level_6', icon: '🧩', title: 'Bigger board', description: 'Clear level 5 and reach the 3×3 boards.', check: (s, c, p) => p.best >= 5 },
    { id: 'level_18', icon: '🧠', title: 'Strategist', description: 'Clear level 17 and meet the hard computer.', check: (s, c, p) => p.best >= 17 },
    { id: 'level_30', icon: '🏆', title: 'Grid master', description: 'Clear level 30, the 7×7 board against the hard computer.', check: (s, c, p) => p.best >= 30 },
    { id: 'daily_3', icon: '📅', title: 'Daily duellist', description: 'Finish the daily challenge 3 days in a row.', check: (s, c, p) => p.daily.streak >= 3 },
  ],
}
