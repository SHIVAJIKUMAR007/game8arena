// Game-specific content for the shared LevelGameShell. Swarm Survivor is real time: it pauses, it has no hints or
// undo, and an endless survival mode sits next to the stage campaign.
export const config = {
  maxLives: 3,
  hints: 0,
  undos: 0,
  daily: false,
  pausable: true,
  endlessRun: true,
  endless: (level, mode) => mode === 'endless',

  tutorial: [
    { icon: '🕹️', title: 'Steer, the hero shoots', body: 'Move with WASD or the arrow keys, or the stick in the bottom-left corner on a phone. Your hero aims at the nearest enemy and fires by itself, so all you do is choose where to stand.' },
    { icon: '💎', title: 'Grab the XP gems', body: 'Every enemy you beat drops a gem. Walk over gems to collect them. Fill the XP bar to level up.' },
    { icon: '⬆️', title: 'Pick 1 of 3 upgrades', body: 'Each level-up stops the action and offers three upgrades: more shots, faster fire, more damage, orbit blades, a bigger magnet and more. Tap one, or press 1, 2 or 3. From level 4 each stage also opens with free picks: 1 for every 3 levels, up to 6.' },
    { icon: '⏱️', title: 'Outlast the timer', body: 'A stage is cleared when the timer bar fills. Level 1 lasts 60 seconds and each level adds 5 more, up to 3 minutes. Every 5th level ends with a boss you have to beat.' },
    { icon: '💧', title: 'Three lives per stage', body: 'If your health runs out you lose a 💧 and get back up with full health, a pulse that clears the enemies around you and 2 seconds of protection. Your upgrades stay. Lose all three and the stage starts over.' },
    { icon: '♾️', title: 'Endless run', body: 'Endless run on the menu has no timer. Enemies get tougher every 20 seconds, the first boss arrives at 1:20 and another every 100 seconds after that. Survive as long as you can for a high score.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '🛡️', title: 'First stand', description: 'Clear your first stage.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '💎', title: 'Untouched', description: 'Clear a stage without losing a life.', check: s => s.flawless >= 1 },
    { id: 'boss_5', icon: '👁️', title: 'Warden down', description: 'Beat the boss on level 5.', check: (s, c, p) => p.best >= 5 },
    { id: 'powered_10', icon: '⚡', title: 'Power spike', description: 'Level up 10 times in a row without losing a life.', check: s => s.bestCombo >= 10 },
    { id: 'hero_15', icon: '🌟', title: 'Fully loaded', description: 'Reach hero level 15 in one stage or run.', check: (s, c) => c.heroLevel >= 15 },
    { id: 'level_10', icon: '🔥', title: 'Holding the line', description: 'Clear level 10.', check: (s, c, p) => p.best >= 10 },
    { id: 'level_25', icon: '🏆', title: 'Swarm breaker', description: 'Clear level 25, the top of the difficulty curve.', check: (s, c, p) => p.best >= 25 },
    { id: 'endless_boss', icon: '♾️', title: 'Still standing', description: 'Beat a boss in an endless run.', check: (s, c) => Boolean(c.endlessBoss) },
  ],
}
