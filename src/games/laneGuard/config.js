// Game-specific content for the shared LevelGameShell. Lane Guard is real time: it pauses, it has hints but no undo
// (selling a tower is the take-back), and the base's own hit points sit inside each of the shell's three lives.
export const config = {
  maxLives: 3,
  hints: 3,
  undos: 0,
  daily: true,
  dailyLevel: 12, // a mid-curve stage: 7 waves
  pausable: true,

  tutorial: [
    { icon: '🛣️', title: 'Enemies follow one path', body: 'Enemies enter at the top (▼) and walk the brown path to your base 🏰 at the bottom. Every enemy that gets through costs the base lives, and a tank or a boss costs more.' },
    { icon: '🏗️', title: 'Build on the open tiles', body: 'Tap a green tile and pick a tower, or press 1, 2 or 3. 🏹 Arrow fires fast. 💣 Cannon is slow but splashes a group. ❄️ Frost slows everything in range so your other towers get more shots.' },
    { icon: '🪙', title: 'Coins come from kills', body: 'You start with a few coins. Each kill pays more, and clearing a wave pays a bonus. Spend them on new towers or on upgrades. Selling a tower gives back 70% of what you put into it.' },
    { icon: '⬆️', title: 'Upgrade between waves', body: 'While the field is quiet, tap a tower to upgrade it up to tier 3: more damage, longer range, faster shots. Upgrades are locked while a wave is walking, but building and selling never are.' },
    { icon: '🌊', title: 'Call each wave yourself', body: 'Nothing moves until you press Start wave (or N). Use the pause to plan, and the ⏩ button to run at double speed once your defence is set. The next wave is shown above the buttons.' },
    { icon: '💧', title: 'The base and your lives', body: 'If the base runs out of lives you lose a 💧, the lane is cleared, the base is restored and you replay that wave with your towers and coins intact. Lose all three 💧 and the stage starts over.' },
    { icon: '⌨️', title: 'Keyboard', body: 'Arrow keys move the cursor. Enter opens a tile. 1, 2, 3 build. U upgrades, S sells, N starts the next wave, F toggles double speed. P pauses.' },
  ],

  achievements: [
    { id: 'first_clear', icon: '🏰', title: 'Held the gate', description: 'Clear your first stage.', check: s => s.cleared >= 1 },
    { id: 'flawless_1', icon: '💎', title: 'Not one lost', description: 'Clear a stage without losing a 💧.', check: s => s.flawless >= 1 },
    { id: 'tier_3', icon: '⭐', title: 'Fully upgraded', description: 'Upgrade a tower to tier 3.', check: (s, c) => Boolean(c.maxTier) },
    { id: 'clean_wave', icon: '🛡️', title: 'Nothing leaks', description: 'Clear a wave without a single enemy getting through.', check: (s, c) => Boolean(c.flawlessWave) },
    { id: 'boss_5', icon: '👹', title: 'Warlord down', description: 'Beat the boss stage on level 5.', check: (s, c, p) => p.best >= 5 },
    { id: 'level_10', icon: '🔟', title: 'Ten stages held', description: 'Clear level 10.', check: (s, c, p) => p.best >= 10 },
    { id: 'level_25', icon: '🏆', title: 'Master of the lane', description: 'Clear level 25.', check: (s, c, p) => p.best >= 25 },
    { id: 'level_40', icon: '👑', title: 'Top of the curve', description: 'Clear level 40, where the difficulty stops rising.', check: (s, c, p) => p.best >= 40 },
    { id: 'daily_3', icon: '📅', title: 'Daily guard', description: 'Finish the daily challenge 3 days in a row.', check: (s, c, p) => p.daily.streak >= 3 },
  ],
}
