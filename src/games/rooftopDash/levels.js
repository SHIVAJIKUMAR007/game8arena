// Rooftop Dash levels: seeded courses stitched from hand-authored chunks (chunks.js), a validator that proves every
// gap and obstacle can be cleared with the game's own jump physics (physics.js), and the shared engine contract.
//
// Difficulty follows the shared ramp (platform/engine.js): level 1 is slow with short gaps and tier-0 chunks only.
// Speed, gap width and chunk tier rise together, reach MAX_DIFFICULTY at LEVEL_CAP and stay there. Past the cap every
// level is still new: the chunk order, the chunks picked inside each tier, the gap jitter and the skyline change.
//
// Endless runs (and the daily challenge) use the same chunks. The course is built on the fly as the runner moves
// (extendCourse), each chunk from its own seed, and the speed ramps with distance up to the same cap.
import { assertEngine, clampDifficulty, rampTarget } from '../../platform/engine'
import { createRng } from '../../platform/rng'
import { CHUNKS, TIERS, byTier } from './chunks'
import { AIR_SINGLE, HALF_W, OBSTACLES, PEAK, SLIDE_H, SLIDE_TIME, airTime, clearSpan, reach } from './physics'

export const MAX_DIFFICULTY = 90
export const LEVEL_CAP = 30
export const RAMP = { start: 4, end: MAX_DIFFICULTY, maxLevel: LEVEL_CAP }
export const MIN_SPEED = 7
export const MAX_SPEED = 12
export const THEMES = ['dusk', 'night', 'dawn', 'neon']
export const CHECKPOINT_EVERY = 3
/** A gap or obstacle must fit inside this share of the best possible jump, so nothing needs a frame-perfect press. */
export const MARGIN = 0.78
export const MIN_GAP = 1.2
export const MIN_ROOF = 3
export const START_X = 2
const REF_SPEED = 8
const MIN_H = 0
const MAX_H = 3
const START_H = 1
const CHECKPOINT_PAD = 4 // clear metres after a checkpoint, so a respawn never lands in front of an obstacle

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const lerp = (a, b, t) => a + (b - a) * t
const r2 = v => Math.round(v * 100) / 100
const up2 = v => Math.ceil(v * 100 - 1e-9) / 100 // round up, so required room is never shaved off
const norm = (v, lo, hi) => clamp((v - lo) / (hi - lo), 0, 1)

export const targetDifficulty = level => clampDifficulty(rampTarget(level, RAMP), MAX_DIFFICULTY)
export const chunkCount = level => Math.min(20, 6 + Math.floor((Math.max(1, level) - 1) / 2))

/** Speed, gap stretch and the highest chunk tier for a difficulty score. */
export function paramsFor(difficulty) {
  const t = clamp(difficulty / MAX_DIFFICULTY, 0, 1)
  return { t, speed: r2(lerp(MIN_SPEED, MAX_SPEED, t)), tierCap: t * 4.6 }
}

// Room the runner needs around obstacles, from the same jump physics as the game.
const AFTER = { low: AIR_SINGLE, high: airTime(0), drone: 0.3 } //  seconds until the runner is back on the roof
const APPROACH = { low: 0.15, high: 0.45, drone: 0.15 } //          seconds of run-up before the obstacle
export const landSpace = speed => 1.5 + 0.25 * speed
export const obstacleSpacing = (prev, next, speed) => speed * (AFTER[prev] * 0.9 + APPROACH[next]) + 0.5
export const edgeSpace = (type, speed) => speed * AFTER[type] * 0.9 + 0.5

/** Gap width for a kind of gap at a speed and height change; always inside MARGIN of the best jump. */
export function gapWidth(kind, speed, dh, t, jitter = 0) {
  const single = reach(speed, dh, false)
  const best = reach(speed, dh, true)
  const base = kind === 'S' ? lerp(0.3, 0.5, t) * single : kind === 'M' ? lerp(0.45, 0.72, t) * single : lerp(0.5, 0.74, t) * best
  return r2(clamp(base * (1 + jitter), MIN_GAP, 0.74 * best))
}

function buildChunk(course, chunk, speed, t, rng, { checkpoint = false } = {}) {
  const scale = Math.sqrt(speed / REF_SPEED)
  const startRoof = course.roofs.length
  chunk.roofs.forEach(([gap, len, rise, items], ri) => {
    const prev = course.roofs.at(-1)
    const h = r2(clamp(prev.h + rise, MIN_H, MAX_H))
    const w = gapWidth(gap[0], prev.speed, h - prev.h, t, (rng.next() - 0.5) * 0.1)
    const x0 = r2(prev.x1 + w)
    if (gap.endsWith('*')) {
      for (let k = 1; k <= 4; k++) course.coins.push({ x: r2(prev.x1 + (w * k) / 5), y: r2(Math.max(prev.h, h) + 1.2 + 0.6 * Math.sin((Math.PI * k) / 5)) })
    }
    const obstacles = []
    let prevType = null
    let prevEnd = x0
    for (const [type, at] of [...items].filter(i => i[0] !== 'c').sort((a, b) => a[1] - b[1])) {
      const o = OBSTACLES[type]
      const first = landSpace(speed) + (checkpoint && ri === 0 ? CHECKPOINT_PAD : 0)
      const min = prevType ? prevEnd + obstacleSpacing(prevType, type, speed) : x0 + first
      const x = up2(Math.max(x0 + at * scale, min))
      obstacles.push({ type, x, w: o.w, y0: r2(h + o.bottom), y1: r2(h + o.top) })
      prevType = type
      prevEnd = x + o.w
    }
    const x1 = up2(x0 + Math.max(len * scale, MIN_ROOF, prevType ? prevEnd - x0 + edgeSpace(prevType, speed) : 0))
    const coins = []
    for (const [kind, at, count, lift = 0.7] of items) {
      if (kind !== 'c') continue
      for (let k = 0; k < count; k++) {
        const x = r2(x0 + at * scale + k)
        const y = r2(h + lift)
        const blocked = obstacles.some(o => x > o.x - 0.5 && x < o.x + o.w + 0.5 && y > o.y0 - 0.3 && y < o.y1 + 0.3)
        if (!blocked && x < x1 - 0.5) coins.push({ x, y })
      }
    }
    course.roofs.push({ x0, x1, h, speed, chunk: course.chunks.length })
    course.obstacles.push(...obstacles)
    course.coins.push(...coins.sort((a, b) => a.x - b.x))
  })
  const first = course.roofs[startRoof]
  if (checkpoint) course.checkpoints.push(r2(first.x0 + 0.8))
  course.chunks.push({ id: chunk.id, tier: chunk.tier, x0: first.x0, x1: course.roofs.at(-1).x1 })
}

function pickChunk(rng, tier, prevId) {
  const pool = byTier[tier].filter(c => c.id !== prevId)
  return rng.pick(pool.length ? pool : byTier[tier])
}

/**
 * Builds a course. config.mode 'campaign' (default) gives a level with a finish line; 'endless' or 'daily' gives the
 * start of an endless course that grows with extendCourse(). The same seed and config always give the same course.
 * @param {string|number} seed
 * @param {{ level?: number, mode?: 'campaign'|'endless'|'daily' }} [config]
 */
export function generateLevel(seed, config = {}) {
  const mode = config.mode === 'endless' || config.mode === 'daily' ? config.mode : 'campaign'
  const endless = mode !== 'campaign'
  const level = endless ? 1 : Math.max(1, Math.floor(Number(config.level)) || 1)
  const rng = createRng(`${seed}:rooftop:${mode}:${level}`)
  const difficulty = targetDifficulty(level)
  const p = paramsFor(difficulty)
  const course = {
    id: `${seed}:${mode}:${level}`,
    seed: String(seed),
    level,
    mode,
    endless,
    difficulty,
    speed: p.speed,
    theme: !endless && level <= THEMES.length ? THEMES[level - 1] : rng.pick(THEMES),
    skyline: rng.int(0, 999999),
    roofs: [{ x0: -8, x1: 16, h: START_H, speed: p.speed, chunk: -1 }],
    obstacles: [],
    coins: [],
    checkpoints: [START_X],
    chunks: [],
    finishX: null,
    startX: START_X,
  }
  if (endless) return extendCourse(course, 6)

  const n = chunkCount(level)
  const tiers = rng.shuffle(Array.from({ length: n }, (_, i) => Math.min(TIERS - 1, Math.floor((p.tierCap * (i + 0.5)) / n))))
  const lowest = tiers.indexOf(Math.min(...tiers)); // the first chunk is always one of the easiest: a warm-up
  [tiers[0], tiers[lowest]] = [tiers[lowest], tiers[0]]
  let prevId = null
  tiers.forEach((tier, i) => {
    const chunk = pickChunk(rng, tier, prevId)
    prevId = chunk.id
    buildChunk(course, chunk, p.speed, p.t, rng, { checkpoint: i > 0 && i % CHECKPOINT_EVERY === 0 })
  })
  // The finish: one last short hop onto a long, empty roof.
  const prev = course.roofs.at(-1)
  const x0 = r2(prev.x1 + gapWidth('S', p.speed, 0, p.t))
  course.roofs.push({ x0, x1: r2(x0 + 18), h: prev.h, speed: p.speed, chunk: -1 })
  course.finishX = r2(x0 + 7)
  return course
}

/**
 * Endless courses: appends `count` more chunks, each from its own seed, so the course is the same however far ahead
 * it has been built. Speed and tier follow the level ramp, one step for every two chunks. Mutates and returns `course`.
 */
export function extendCourse(course, count = 2) {
  for (let i = 0; i < count; i++) {
    const k = course.chunks.length
    const p = paramsFor(targetDifficulty(1 + Math.floor(k / 2)))
    const rng = createRng(`${course.seed}:chunk:${k}`)
    const top = Math.min(TIERS - 1, Math.floor(p.tierCap))
    const tier = k === 0 ? 0 : Math.min(top, Math.floor(Math.sqrt(rng.next()) * (top + 1)))
    const chunk = pickChunk(rng, tier, course.chunks.at(-1)?.id)
    buildChunk(course, chunk, p.speed, p.t, rng, { checkpoint: k > 0 && k % CHECKPOINT_EVERY === 0 })
    course.speed = p.speed
    course.difficulty = Math.max(course.difficulty, targetDifficulty(1 + Math.floor(k / 2)))
  }
  return course
}

/** Checks a course against the game's physics: every gap reachable, every obstacle clearable, room to land. */
export function validateLevel(ls) {
  if (!ls || typeof ls !== 'object' || !Array.isArray(ls.roofs) || ls.roofs.length === 0) {
    return { ok: false, errors: ['level needs a list of roofs'] }
  }
  const errors = []
  const eps = 1e-6
  if (!(ls.difficulty >= 0 && ls.difficulty <= MAX_DIFFICULTY)) errors.push('difficulty above the cap')
  ls.roofs.forEach((r, i) => {
    if (!(r.x1 - r.x0 >= MIN_ROOF - eps)) errors.push(`roof ${i} is too short`)
    if (!(r.h >= MIN_H && r.h <= MAX_H)) errors.push(`roof ${i} height out of range`)
    if (!(r.speed >= MIN_SPEED && r.speed <= MAX_SPEED)) errors.push(`roof ${i} speed out of range`)
    if (i === 0) return
    const prev = ls.roofs[i - 1]
    const w = r.x0 - prev.x1
    const dh = r.h - prev.h
    if (!(w > 0)) errors.push(`roofs ${i - 1} and ${i} overlap`)
    else if (dh > PEAK - 0.5) errors.push(`roof ${i} is too high to reach`)
    else if (w > reach(prev.speed, dh) * MARGIN + eps) errors.push(`gap before roof ${i} cannot be reached (${w.toFixed(2)} m)`)
  })

  const roofOf = o => ls.roofs.find(r => o.x >= r.x0 - eps && o.x + o.w <= r.x1 + eps)
  const perRoof = new Map()
  for (const o of ls.obstacles || []) {
    const r = roofOf(o)
    const shape = OBSTACLES[o.type]
    if (!shape) { errors.push(`unknown obstacle ${o.type}`); continue }
    if (!r) { errors.push(`${o.type} at ${o.x} is not on a roof`); continue }
    if (o.type === 'drone') {
      if (o.y0 - r.h < SLIDE_H + 0.15) errors.push(`drone at ${o.x} is too low to slide under`)
      if (o.w + 2 * HALF_W > r.speed * SLIDE_TIME * MARGIN + eps) errors.push(`drone at ${o.x} is too wide to slide under`)
    } else if (o.w + 2 * HALF_W > clearSpan(r.speed, o.y1 - r.h) * MARGIN + eps) {
      errors.push(`${o.type} at ${o.x} is too wide or tall to jump`)
    }
    if (!perRoof.has(r)) perRoof.set(r, [])
    perRoof.get(r).push(o)
  }
  for (const [r, list] of perRoof) {
    list.sort((a, b) => a.x - b.x)
    if (list[0].x - r.x0 < landSpace(r.speed) - eps) errors.push(`no room to land before ${list[0].type} at ${list[0].x}`)
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], b = list[i]
      if (b.x - (a.x + a.w) < obstacleSpacing(a.type, b.type, r.speed) - eps) errors.push(`${a.type} and ${b.type} at ${b.x} are too close`)
    }
    const last = list.at(-1)
    if (r.x1 - (last.x + last.w) < edgeSpace(last.type, r.speed) - eps) errors.push(`${last.type} at ${last.x} is too close to the edge`)
  }

  for (const cp of ls.checkpoints || []) {
    if (!ls.roofs.some(r => cp >= r.x0 && cp <= r.x1)) errors.push(`checkpoint ${cp} is not on a roof`)
    if ((ls.obstacles || []).some(o => o.x + o.w > cp - HALF_W && o.x < cp + CHECKPOINT_PAD)) errors.push(`checkpoint ${cp} has an obstacle right after it`)
  }
  if (!ls.endless) {
    const last = ls.roofs.at(-1)
    if (!(ls.finishX >= last.x0 && ls.finishX <= last.x1)) errors.push('the finish line must be on the last roof')
    if ((ls.obstacles || []).some(o => o.x + o.w > ls.finishX)) errors.push('an obstacle stands past the finish line')
  }
  return { ok: errors.length === 0, errors }
}

/** This game's difficulty score (0…MAX_DIFFICULTY), read from the course: speed, how wide the gaps are, chunk tiers. */
export function evaluateDifficulty(ls) {
  if (!ls?.roofs?.length) return 0
  const speedN = norm(ls.roofs.reduce((t, r) => t + r.speed, 0) / ls.roofs.length, MIN_SPEED, MAX_SPEED)
  const ratios = []
  for (let i = 1; i < ls.roofs.length; i++) {
    const prev = ls.roofs[i - 1], r = ls.roofs[i]
    const best = reach(prev.speed, r.h - prev.h)
    if (best > 0) ratios.push((r.x0 - prev.x1) / best)
  }
  const gapN = ratios.length ? norm(ratios.reduce((a, b) => a + b, 0) / ratios.length, 0.2, 0.6) : 0
  const tiers = (ls.chunks || []).map(c => c.tier)
  const tierN = tiers.length ? clamp(tiers.reduce((a, b) => a + b, 0) / tiers.length / 2.2, 0, 1) : 0
  return clampDifficulty((0.45 * speedN + 0.3 * gapN + 0.25 * tierN) * 100, MAX_DIFFICULTY)
}

/** A tip about the hardest stretch of the course. */
export function getHint(ls) {
  if (!ls?.chunks?.length) return null
  const hardest = ls.chunks.reduce((a, b) => (b.tier > a.tier ? b : a))
  return CHUNKS.find(c => c.id === hardest.id)?.tip ?? null
}

export const engine = assertEngine({ generateLevel, validateLevel, evaluateDifficulty, getHint }, 'rooftopDash')
