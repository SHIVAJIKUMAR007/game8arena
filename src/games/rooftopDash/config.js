// Game-specific content for the shared LevelGameShell. Rooftop Dash is a real-time game: it pauses, has no hints or
// undo, and offers an endless run beside the levels. The daily challenge is an endless run on today's course.
export const config = {
  maxLives: 3,
  hints: 0,
  undos: 0,
  pausable: true,
  daily: true,
  dailyLevel: 1,
  endlessRun: true,
  endless: (level, mode) => mode !== 'campaign',

  tutorial: [
    { icon: '🏃', title: 'Run the rooftops', body: 'Your runner moves forward on their own. Tap anywhere (or press Space) to start, and steer with two moves: jump and slide.' },
    { icon: '⬆️', title: 'Jump the gaps', body: 'Tap to jump across the gap between two buildings, and over crates with a yellow striped top. Jump close to the edge for the longest leap.' },
    { icon: '⏫', title: 'Double jump', body: 'Tap again in the air for a second jump. Long gaps and tall stacked crates need it. Tap at the top of the first jump to go furthest.' },
    { icon: '⬇️', title: 'Slide under drones', body: 'Drones hover at head height with a red light. Swipe down, press Down or S, or hit the slide button to slide under them. Swiping down in the air drops you fast.' },
    { icon: '🚩', title: 'Checkpoints and lives', body: 'You have 3 lives. A fall or a crash costs one and puts you back at the last green flag. Reach the checkered finish line to clear the level.' },
    { icon: '♾️', title: 'Endless run', body: 'In the endless run there is no finish line. The city keeps going and the run speeds up as you go. Every 100 metres adds to your score.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '🏁', title: 'First finish', description: 'Reach the finish line of a level.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '💎', title: 'Clean run', description: 'Finish a level without losing a life.', check: s => s.flawless >= 1 },
    { id: 'flawless_10', icon: '🌆', title: 'Rooftop regular', description: 'Finish 10 levels without losing a life.', check: s => s.flawless >= 10 },
    { id: 'combo_8', icon: '🔥', title: 'On a roll', description: 'Pass 8 checkpoints or 100 m marks in a row without a crash.', check: s => s.bestCombo >= 8 },
    { id: 'level_9', icon: '🚁', title: 'Drone dodger', description: 'Reach level 9, where the drones start.', check: (s, c, p) => p.best >= 8 },
    { id: 'level_30', icon: '🏙️', title: 'Top speed', description: 'Clear level 30, the fastest the city gets.', check: (s, c, p) => p.best >= 30 },
    { id: 'endless_1000', icon: '♾️', title: 'Long way home', description: 'Score 1,000 points in a run.', check: (s, c, p) => p.highScore >= 1000 },
    { id: 'daily_3', icon: '📅', title: 'Regular', description: 'Finish the daily run 3 days in a row.', check: (s, c, p) => p.daily.streak >= 3 },
  ],
}
