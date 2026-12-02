// Upgrades offered on each hero level-up: pick 1 of 3. Each one changes the hero's numbers in sim.js and has a
// maximum rank. Pure data and functions, no DOM.

/** The hero at the start of every stage. */
export const BASE_HERO = Object.freeze({
  maxHp: 100,
  speed: 150, // world units per second
  fireRate: 1.6, // shots per second
  damage: 4,
  projectiles: 1,
  pierce: 0, // extra enemies a shot passes through
  projSpeed: 430,
  range: 470, // auto-aim reach
  blades: 0,
  bladeDamage: 4,
  magnet: 90, // gem pickup pull radius
  regen: 0, // HP per second
})

export const UPGRADES = [
  { id: 'multishot', icon: '➹', name: 'Split shot', max: 4, text: '+1 projectile per volley, fanned out.', apply: h => { h.projectiles += 1 } },
  { id: 'rapid', icon: '⚡', name: 'Quick trigger', max: 5, text: 'Fire 20% faster.', apply: h => { h.fireRate = Math.round(h.fireRate * 1.2 * 100) / 100 } },
  { id: 'power', icon: '💥', name: 'Heavy rounds', max: 5, text: '+25% damage for shots and blades.', apply: h => { h.damage *= 1.25; h.bladeDamage *= 1.25 } },
  { id: 'blades', icon: '🌀', name: 'Orbit blade', max: 4, text: '+1 blade circling you that cuts what it touches.', apply: h => { h.blades += 1 } },
  { id: 'pierce', icon: '🗡️', name: 'Piercing tips', max: 3, text: 'Shots pass through 1 more enemy.', apply: h => { h.pierce += 1 } },
  { id: 'magnet', icon: '🧲', name: 'Magnet', max: 3, text: 'Pull XP gems from 40% further away.', apply: h => { h.magnet = Math.round(h.magnet * 1.4) } },
  { id: 'boots', icon: '👟', name: 'Swift boots', max: 3, text: 'Move 12% faster.', apply: h => { h.speed = Math.round(h.speed * 1.12) } },
  { id: 'vigor', icon: '❤️', name: 'Vigor', max: 4, text: '+25 max HP and heal 25.', apply: h => { h.maxHp += 25; h.hp = Math.min(h.maxHp, h.hp + 25) } },
  { id: 'regen', icon: '✚', name: 'Regeneration', max: 3, text: 'Heal 1 HP every second.', apply: h => { h.regen += 1 } },
]
export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map(u => [u.id, u]))

/** Offered when every upgrade is maxed. */
export const PATCH_UP = { id: 'patch', icon: '🩹', name: 'Patch up', max: Infinity, text: 'Heal 40 HP.', apply: h => { h.hp = Math.min(h.maxHp, h.hp + 40) } }

/** XP needed to go from hero level L to L + 1. */
export const xpToNext = L => Math.floor(4 + 3 * L + 0.5 * L * L)

/**
 * Three different upgrades the hero can still take, chosen with the stage's rng.
 * @param {Record<string, number>} ranks  upgrade id → rank already taken
 */
export function offerUpgrades(ranks, rng, count = 3) {
  const open = UPGRADES.filter(u => (ranks[u.id] || 0) < u.max)
  const picks = rng.shuffle([...open]).slice(0, count)
  return picks.length ? picks.map(u => u.id) : [PATCH_UP.id]
}

/** Applies an upgrade to the hero and records the rank. Returns false for an unknown or maxed upgrade. */
export function applyUpgrade(hero, ranks, id) {
  if (id === PATCH_UP.id) { PATCH_UP.apply(hero); return true }
  const u = UPGRADE_BY_ID[id]
  if (!u || (ranks[id] || 0) >= u.max) return false
  u.apply(hero)
  ranks[id] = (ranks[id] || 0) + 1
  return true
}

export const upgradeInfo = id => (id === PATCH_UP.id ? PATCH_UP : UPGRADE_BY_ID[id])
