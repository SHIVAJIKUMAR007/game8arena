// Game-specific content for the shared LevelGameShell.
export const config = {
  maxLives: 3,
  hints: 3,
  undos: 3,
  daily: true,
  dailyLevel: 20, // five colours, ice and stone on the board

  tutorial: [
    { icon: '💎', title: 'Swap to match', body: 'Swipe a gem into its neighbour, or tap one gem and then the gem next to it. A swap only counts if it lines up three or more of the same colour.' },
    { icon: '🎯', title: 'Reach the goal', body: 'Each level has one goal at the top: collect a number of one colour, break ice, or break stone. Finish it before the moves run out.' },
    { icon: '🌊', title: 'Cascades', body: 'Matched gems clear, the gems above fall, and new ones drop in. If the new gems line up too, they clear for free.' },
    { icon: '⚡', title: 'Blasters and bombs', body: 'Match four in a line for a line blaster: matched again, it clears its whole row or column. Match five in a line for a colour bomb: swap it with any gem to clear every gem of that colour. An L or T of five makes a blaster.' },
    { icon: '🧊', title: 'Ice and stone', body: 'A frozen gem can’t be swapped, but you can match it to break the ice. Stone blocks a cell: make a match beside it, or blast through it.' },
    { icon: '💧', title: 'Out of moves', body: 'Run out of moves and you lose a 💧, then get 5 more moves to finish. Lose all three and you retry the level. Stars are the drops you have left.' },
    { icon: '⌨️', title: 'Keyboard, hints and undo', body: 'Arrow keys move the cursor, Space picks a gem, then an arrow swaps it. A hint lights up a good swap. Undo takes back your last swap and its move.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '💎', title: 'First sparkle', description: 'Clear your first level.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '✨', title: 'Clean cut', description: 'Clear a level without losing a life.', check: s => s.flawless >= 1 },
    { id: 'flawless_10', icon: '👑', title: 'Crown jewels', description: 'Clear 10 levels without losing a life.', check: s => s.flawless >= 10 },
    { id: 'combo_15', icon: '🔥', title: 'On a roll', description: 'Make 15 matching swaps in a row without running out of moves.', check: s => s.bestCombo >= 15 },
    { id: 'level_18', icon: '🟣', title: 'Fifth colour', description: 'Reach level 18, where purple joins the board.', check: (s, c, p) => p.best >= 17 },
    { id: 'level_29', icon: '🟠', title: 'Full spectrum', description: 'Reach level 29, with all six colours.', check: (s, c, p) => p.best >= 28 },
    { id: 'level_40', icon: '🏆', title: 'Gem master', description: 'Clear level 40, the hardest the levels get.', check: (s, c, p) => p.best >= 40 },
    { id: 'daily_3', icon: '📅', title: 'Regular', description: 'Finish the daily challenge 3 days in a row.', check: (s, c, p) => p.daily.streak >= 3 },
  ],
}
