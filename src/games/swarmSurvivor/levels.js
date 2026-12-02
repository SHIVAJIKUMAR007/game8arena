// Swarm Survivor stages: a seeded wave script per level, built on the shared difficulty ramp.
//
// Level 1 is a short 60-second stage of slow, weak crawlers. Each level raises three dials together (enemy health,
// enemy speed and how many enemies spawn) on the shared ramp from platform/engine.js, and new enemy types arrive
// one at a time. From LEVEL_COUNT on, the dials stay at their cap and each stage gets a new enemy mix and an arena
// modifier instead, so the game keeps making fresh stages without getting any harder. Every 5th level is a boss
// stage: the boss arrives when the timer runs out, and the stage is won by beating it.
//
// Everything here is pure data and maths (no DOM), and `engine` implements the shared game-engine contract.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng } from '../../platform/rng'

export const LEVEL_COUNT = 25
export const MAX_DIFFICULTY = 90
export const RAMP = { start: 8, end: MAX_DIFFICULTY, maxLevel: LEVEL_COUNT }
export const BOSS_EVERY = 5

// Caps: no stage is ever generated above these.
export const HP_MULT_MAX = 2.4
export const SPEED_MULT_MAX = 1.2
export const RATE_MAX = 3
export const WAVE_MAX = 24
export const MIN_DURATION = 60
export const MAX_DURATION = 180

export const ARENA = { w: 2400, h: 1600 }
export const NARROW_ARENA = { w: 1700, h: 1050 }

/**
 * Enemy types. `shape` is how render.js draws it, so each type has its own silhouette.
 *   hp, speed (world units/s), r (radius), dmg (contact damage), xp (gem value), from (first level it appears)
 */
export const ENEMIES = {
  crawler: { name: 'Crawler', hp: 3, speed: 58, r: 11, dmg: 8, xp: 1, from: 1 },
  dart: { name: 'Dart', hp: 2, speed: 118, r: 9, dmg: 6, xp: 1, from: 2 },
  brute: { name: 'Brute', hp: 16, speed: 38, r: 18, dmg: 16, xp: 4, from: 4 },
  spitter: { name: 'Spitter', hp: 6, speed: 52, r: 12, dmg: 8, xp: 2, from: 7 },
  splitter: { name: 'Splitter', hp: 7, speed: 62, r: 13, dmg: 9, xp: 2, from: 10 },
}
export const ENEMY_TYPES = Object.keys(ENEMIES)
export const BOSS = { name: 'Warden', speed: 46, r: 36, dmg: 22, xp: 30 }

/** Arena modifiers. They add variety; none of them can push a dial past its cap. */
export const MODIFIERS = {
  fog: { name: 'Fog', note: 'You can only see a short way around you.' },
  narrow: { name: 'Narrow arena', note: 'The arena is much smaller, so there is less room to run.' },
  elite: { name: 'Elite pack', note: 'Some enemies are elites: tougher, with a gold ring, and worth triple XP.' },
  rush: { name: 'Fast swarm', note: 'Enemies are a little faster but have less health.' },
}
export const MODIFIER_IDS = Object.keys(MODIFIERS)
/** Modifiers start appearing (sometimes) at this level; from LEVEL_COUNT on every stage has one. */
export const MODIFIERS_FROM = 12

const clampLevel = level => Math.max(1, Math.floor(Number(level)) || 1)
export const isBossLevel = level => clampLevel(level) % BOSS_EVERY === 0
export const levelSeed = level => `swarm:L${clampLevel(level)}`
/** Target difficulty for a level: the shared ramp, capped. */
export const targetDifficulty = level => clampDifficulty(rampTarget(clampLevel(level), RAMP), MAX_DIFFICULTY)

const round2 = n => Math.round(n * 100) / 100

/** Free upgrade picks at the start of a stage, so later stages don't open with a bare hero: 1 per 3 levels, up to 6. */
export const startPicksFor = level => Math.min(6, Math.floor((clampLevel(level) - 1) / 3))

/** Stage length in seconds: 60 at level 1, +5 per level, 180 from level 25. */
export const durationFor = level => MIN_DURATION + 5 * (Math.min(clampLevel(level), LEVEL_COUNT) - 1)

/** The three difficulty dials for a level (before any modifier). s is the target difficulty as 0…0.9. */
export function dialsFor(level) {
  const s = targetDifficulty(level) / 100
  return {
    s,
    hpMult: round2(Math.min(HP_MULT_MAX, 1 + 1.3 * s)),
    speedMult: round2(Math.min(SPEED_MULT_MAX, 0.8 + 0.4 * s)),
    spawnRate: round2(Math.min(RATE_MAX, 0.9 + 2.1 * s)),
  }
}

/** Which enemy types a level can use, with weights. Late levels shuffle the weights for variety. */
export function mixFor(level, rng) {
  const L = clampLevel(level)
  const open = ENEMY_TYPES.filter(t => ENEMIES[t].from <= L)
  const mix = {}
  if (L <= LEVEL_COUNT) {
    // Crawlers stay the backbone, and a type that just arrived shows up rarely for its first two levels.
    for (const t of open) {
      const fresh = t !== 'crawler' && L - ENEMIES[t].from < 2
      mix[t] = t === 'crawler' ? 5 : fresh ? 1 : 2
    }
  } else {
    // At the cap: pick a theme (two to four types) and random weights.
    const pool = rng.shuffle([...open])
    const n = rng.int(2, 4)
    for (const t of pool.slice(0, n)) mix[t] = rng.int(1, 5)
  }
  return mix
}

/** Weighted pick from a mix object. */
export function pickType(mix, rng) {
  const entries = Object.entries(mix)
  let total = 0
  for (const [, w] of entries) total += w
  let r = rng.next() * total
  for (const [t, w] of entries) {
    r -= w
    if (r < 0) return t
  }
  return entries[entries.length - 1][0]
}

/**
 * Scripted waves between `from` and `to` seconds (also used by endless mode, a slice at a time).
 * A wave is a burst on top of the steady trickle: a ring around the hero, a cluster from one side, or a stream.
 */
export function makeWaves(rng, { s, mix, level }, from, to) {
  const waves = []
  const gap = round2(14 - 4 * s)
  const patterns = level >= 3 ? ['ring', 'cluster', 'stream'] : ['cluster', 'stream']
  let t = Math.max(from, 3) // the first burst comes early, so a stage opens with something to fight
  while (t < to) {
    const type = pickType(mix, rng)
    const big = ENEMIES[type].hp >= 10
    const base = 4 + 10 * s + rng.int(0, 3)
    waves.push({ t: round2(t), type, count: Math.min(WAVE_MAX, Math.max(3, Math.round(big ? base / 3 : base))), pattern: rng.pick(patterns) })
    t += gap + rng.int(0, 3)
  }
  return waves
}

function pickModifier(level, rng) {
  const L = clampLevel(level)
  if (L < MODIFIERS_FROM) return null
  if (L < LEVEL_COUNT) return rng.next() < 0.35 ? rng.pick(['fog', 'narrow', 'elite']) : null
  return rng.pick(MODIFIER_IDS)
}

/**
 * Builds a stage. Same seed and config, same stage.
 * @param {string|number} seed
 * @param {{ level?: number, endless?: boolean }} [config]
 */
export function generateLevel(seed, config = {}) {
  const level = clampLevel(config.level)
  const endless = Boolean(config.endless)
  const rng = createRng(`${seed}:${level}:${endless ? 'E' : 'C'}`)
  const dials = dialsFor(level)
  const mix = mixFor(level, rng)
  const modifier = endless ? null : pickModifier(level, rng)
  let { hpMult, speedMult } = dials
  if (modifier === 'rush') {
    speedMult = round2(Math.min(SPEED_MULT_MAX, speedMult * 1.08))
    hpMult = round2(Math.max(1, hpMult * 0.85))
  }
  const boss = !endless && isBossLevel(level)
  const duration = endless ? Infinity : durationFor(level)
  const waves = endless ? [] : makeWaves(rng, { s: dials.s, mix, level }, 0, duration - 3)
  return {
    id: `${seed}:${level}${endless ? ':endless' : ''}`,
    seed: String(seed),
    level,
    endless,
    difficulty: targetDifficulty(level),
    duration,
    boss,
    startPicks: endless ? 0 : startPicksFor(level),
    bossHp: boss ? Math.round(160 * hpMult + 10 * Math.min(level, LEVEL_COUNT)) : 0,
    arena: modifier === 'narrow' ? { ...NARROW_ARENA } : { ...ARENA },
    modifier,
    eliteChance: modifier === 'elite' ? 0.08 : 0,
    fog: modifier === 'fog',
    mix,
    hpMult,
    speedMult,
    spawnRate: dials.spawnRate,
    waves,
  }
}

/** Checks a stage against the game's rules and caps. Never throws. */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object') return { ok: false, errors: ['level must be an object'] }
  const errors = []
  if (!(ls.hpMult >= 1 && ls.hpMult <= HP_MULT_MAX)) errors.push('enemy health multiplier out of range')
  if (!(ls.speedMult > 0 && ls.speedMult <= SPEED_MULT_MAX)) errors.push('enemy speed multiplier out of range')
  if (!(ls.spawnRate > 0 && ls.spawnRate <= RATE_MAX)) errors.push('spawn rate out of range')
  if (!(ls.difficulty >= 0 && ls.difficulty <= MAX_DIFFICULTY)) errors.push('difficulty above the cap')
  if (!ls.arena || !(ls.arena.w > 0 && ls.arena.h > 0)) errors.push('arena needs a size')
  const mix = ls.mix && typeof ls.mix === 'object' ? Object.entries(ls.mix) : []
  if (!mix.length) errors.push('enemy mix is empty')
  for (const [t, w] of mix) if (!ENEMIES[t] || !(w > 0)) errors.push(`bad mix entry ${t}`)
  if (ls.modifier != null && !MODIFIERS[ls.modifier]) errors.push('unknown modifier')
  if (!ls.endless) {
    if (!(ls.duration >= MIN_DURATION && ls.duration <= MAX_DURATION)) errors.push('stage length out of range')
    if (ls.boss !== isBossLevel(ls.level)) errors.push('boss stages are every 5th level')
    if (ls.boss && !(ls.bossHp > 0)) errors.push('boss needs health')
  }
  const waves = Array.isArray(ls.waves) ? ls.waves : null
  if (!waves) errors.push('waves must be a list')
  else {
    for (let i = 0; i < waves.length; i++) {
      const w = waves[i]
      if (!ENEMIES[w.type]) errors.push(`wave ${i}: unknown enemy`)
      if (!(w.count >= 1 && w.count <= WAVE_MAX)) errors.push(`wave ${i}: count out of range`)
      if (!(w.t >= 0 && (ls.endless || w.t < ls.duration))) errors.push(`wave ${i}: outside the stage`)
      if (i > 0 && w.t < waves[i - 1].t) errors.push('waves must be in time order')
    }
  }
  return { ok: errors.length === 0, errors }
}

const norm = (v, lo, hi) => Math.min(1, Math.max(0, (v - lo) / (hi - lo)))
const MOD_WEIGHT = { fog: 2, narrow: 2, elite: 2, rush: 0 }

/** This game's difficulty evaluator: read back from the stage's real dials, 0…MAX_DIFFICULTY. */
export function evaluateDifficulty(ls) {
  if (!ls || typeof ls !== 'object') return 0
  const raw = 100 * (0.4 * norm(ls.hpMult, 1, 2.3) + 0.3 * norm(ls.speedMult, 0.8, 1.2) + 0.3 * norm(ls.spawnRate, 0.9, 3))
  return clampDifficulty(raw + (MOD_WEIGHT[ls.modifier] || 0), MAX_DIFFICULTY)
}

const TACTICS = {
  crawler: 'Crawlers are slow. Walk in wide circles and let them bunch up behind you.',
  dart: 'Darts are fast but fragile. Keep moving sideways so they overshoot you.',
  brute: 'Brutes hit hard and soak shots. Pierce and damage upgrades pay off here.',
  spitter: 'Spitters stop at range and shoot. Close in on them or sidestep the purple orbs.',
  splitter: 'Splitters burst into two darts when they die. Kill them away from you.',
}

/** A short tactic for this stage: the modifier first, then the boss, then the mix's main enemy. */
export function getHint(ls) {
  if (!ls || typeof ls !== 'object') return null
  if (ls.modifier && MODIFIERS[ls.modifier]) return `${MODIFIERS[ls.modifier].name}: ${MODIFIERS[ls.modifier].note}`
  if (ls.boss) return 'The Warden arrives when the timer runs out. Dodge its ring of shots and step aside when it charges.'
  const main = Object.entries(ls.mix || {}).sort((a, b) => b[1] - a[1] || ENEMIES[b[0]].from - ENEMIES[a[0]].from)
  const newest = main.reduce((best, [t]) => (!best || ENEMIES[t].from > ENEMIES[best].from ? t : best), null)
  return TACTICS[newest] || TACTICS.crawler
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getHint }, 'swarmSurvivor')
