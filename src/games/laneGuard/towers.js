// Lane Guard data tables: the three towers and the four kinds of enemy. Pure data and a few pure helpers,
// shared by the simulation, the level generator, the renderer and the UI.

export const MAX_TIER = 3
export const SELL_RATIO = 0.7
export const TOWER_KINDS = ['arrow', 'cannon', 'frost']

/**
 * range is in grid cells, damage in hit points, cooldown in seconds.
 * Frost's `slow` is the speed multiplier it applies (0.55 = 45% slower) for `slowTime` seconds.
 */
export const TOWERS = {
  arrow: { name: 'Arrow tower', icon: '🏹', color: '#37b24d', cost: 50, range: 2.3, damage: 7, cooldown: 0.4, text: 'Fast shots at the enemy furthest along the path.' },
  cannon: { name: 'Cannon', icon: '💣', color: '#f76707', cost: 90, range: 2.0, damage: 20, cooldown: 1.4, splash: 0.9, text: 'Slow, heavy shells that splash everything near the target.' },
  frost: { name: 'Frost tower', icon: '❄️', color: '#339af0', cost: 70, range: 2.0, damage: 1.5, cooldown: 1.0, slow: 0.55, slowTime: 1.6, text: 'Slows every enemy in range so other towers get more shots.' },
}

/** Speed in cells per second, reward in coins, leak = base lives lost when it gets through. */
export const ENEMIES = {
  grunt: { name: 'Grunt', hp: 28, speed: 1.0, reward: 6, leak: 1, gap: 0.75, color: '#ced4da' },
  runner: { name: 'Runner', hp: 15, speed: 1.9, reward: 5, leak: 1, gap: 0.45, color: '#ffd43b' },
  tank: { name: 'Tank', hp: 95, speed: 0.65, reward: 15, leak: 2, gap: 1.5, color: '#9775fa' },
  boss: { name: 'Warlord', hp: 900, speed: 0.5, reward: 70, leak: 4, gap: 1.0, color: '#f03e3e' },
}

const tier = t => Math.min(MAX_TIER, Math.max(1, Math.floor(Number(t)) || 1))

/** The numbers a tower of this kind has at this tier (1 to MAX_TIER). */
export function towerStats(kind, t = 1) {
  const b = TOWERS[kind]
  const k = tier(t) - 1
  return {
    range: b.range + 0.15 * k,
    damage: b.damage * (1 + 0.7 * k),
    cooldown: b.cooldown * (1 - 0.12 * k),
    splash: b.splash ? b.splash + 0.12 * k : 0,
    slow: b.slow ? Math.max(0.25, b.slow - 0.1 * k) : 1,
    slowTime: b.slowTime ? b.slowTime + 0.3 * k : 0,
  }
}

/** Cost to go from tier t to t + 1, or null at the top tier. */
export const upgradeCost = (kind, t) => (tier(t) >= MAX_TIER ? null : Math.round(TOWERS[kind].cost * (0.8 + 0.4 * (tier(t) - 1))))

/** Everything spent on a tower of this tier. */
export function invested(kind, t) {
  let total = TOWERS[kind].cost
  for (let i = 1; i < tier(t); i++) total += upgradeCost(kind, i)
  return total
}

export const sellValue = (kind, t) => Math.round(invested(kind, t) * SELL_RATIO)

/** The cheapest defence the validator insists the starting coins can pay for: three arrow towers. */
export const MIN_DEFENSE_COST = TOWERS.arrow.cost * 3
