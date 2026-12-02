// Game-specific content for the shared LevelGameShell. Word Ladder Climb has hints and undo, and its lives work as
// stars: wandering far from the shortest route costs a life (see levels.js lossesFor), but a mistyped word never does.
export const config = {
  maxLives: 3,
  hints: 3,
  undos: 5,
  daily: true,
  dailyLevel: 24, // a medium difficulty ladder (target difficulty about 44)

  tutorial: [
    { icon: '🪜', title: 'Climb from word to word', body: 'You start on one word and must reach the target word shown at the top. Change exactly one letter at a time, for example COLD to CORD. Every word on your ladder has to be a real word.' },
    { icon: '⌨️', title: 'Type the next word', body: 'Type the whole next word with your keyboard or the on-screen letters and press Enter. The letter that changed lights up. A word that is not real, or that changes more than one letter, just shakes and you try again. It never costs you anything.' },
    { icon: '⭐', title: 'Fewer steps, more stars', body: 'Every level has a shortest route, shown as Par beside your step count. Finish within 2 steps of par for three stars. Take 3 or more extra steps and you lose a 💧, and 6 or more a second one. You can never lose your last life this way, so a long route still wins.' },
    { icon: '↶', title: 'Undo takes back a step', body: 'Undo removes your last word, and gives the 💧 back if that step cost one. Words that lead you away from the target also break your combo, so heading the right way scores more.' },
    { icon: '💡', title: 'Hints', body: 'A hint names the next word on a shortest route from where you are now, even if you wandered off. It does not change your step count, so use it freely when you are stuck.' },
    { icon: '📈', title: 'Levels grow gradually', body: 'Level 1 is three short steps between everyday three-letter words. Later levels add longer words (up to five letters), longer routes (up to seven steps) and less common words.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '🪜', title: 'First rung', description: 'Climb your first ladder.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '⭐', title: 'Straight up', description: 'Clear a ladder with three stars.', check: s => s.flawless >= 1 },
    { id: 'flawless_10', icon: '🧗', title: 'Sure footed', description: 'Clear 10 ladders with three stars.', check: s => s.flawless >= 10 },
    { id: 'combo_5', icon: '🔥', title: 'On the way up', description: 'Take 5 steps toward the target in a row.', check: s => s.bestCombo >= 5 },
    { id: 'level_10', icon: '🔟', title: 'Ten rungs', description: 'Clear level 10.', check: (s, c, p) => p.best >= 10 },
    { id: 'level_25', icon: '🌉', title: 'Halfway there', description: 'Clear level 25.', check: (s, c, p) => p.best >= 25 },
    { id: 'level_45', icon: '🏆', title: 'Top of the ladder', description: 'Clear level 45, where the hardest ladders begin.', check: (s, c, p) => p.best >= 45 },
    { id: 'daily_3', icon: '📅', title: 'Daily climber', description: 'Finish the daily challenge 3 days in a row.', check: (s, c, p) => p.daily.streak >= 3 },
  ],
}
