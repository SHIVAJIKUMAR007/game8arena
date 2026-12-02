// Swarm Survivor simulation: plain JavaScript, no DOM, no clock. The board calls step(state, dt, input) at a fixed
// 60 Hz and reads `state.events` for sound and particles (it empties the list every frame).
//
// Entities live in flat arrays with swap-remove, and dead objects go back to a spare pool so a long run does not
// churn the garbage collector. Enemies are bucketed in a uniform grid every step, so shots, blades and crowding
// only look at nearby cells. Live counts are capped (MAX_*), so the cost per step has a ceiling on any phone.
import { createRng } from '../../platform/rng'
import { BOSS, ENEMIES, LEVEL_COUNT, dialsFor, makeWaves, mixFor, pickType } from './levels'
import { BASE_HERO, applyUpgrade, offerUpgrades, xpToNext } from './upgrades'

export const MAX_ENEMIES = 220
export const MAX_BULLETS = 300
export const MAX_SHOTS = 120
export const MAX_GEMS = 400
export const HERO_R = 14
export const BLADE_R = 66
export const CELL = 96
/** Seconds per virtual level in endless mode: the dials climb one level every 20 s until they hit the cap. */
export const ENDLESS_LEVEL_SECONDS = 20
export const REVIVE_INVULN = 2
export const REVIVE_CLEAR_R = 230

const TAU = Math.PI * 2

/** A fresh run of one stage. `stage` comes from levels.generateLevel. */
export function createSim(stage) {
  const hero = { ...BASE_HERO, x: stage.arena.w / 2, y: stage.arena.h / 2, r: HERO_R, hp: BASE_HERO.maxHp, fireCd: 0.4, invuln: 0, hurt: 0, level: 1, xp: 0, xpNext: xpToNext(1), fx: 1, fy: 0, regenAcc: 0 }
  const s = {
    stage,
    rng: createRng(`${stage.id}:sim`),
    t: 0,
    arena: stage.arena,
    hero,
    ranks: {},
    enemies: [],
    bullets: [],
    shots: [],
    gems: [],
    spare: { enemy: [], bullet: [], shot: [], gem: [] },
    nextId: 1,
    spawnAcc: 0,
    waves: stage.waves.slice(),
    waveIdx: 0,
    wavesUntil: stage.endless ? 0 : Infinity,
    params: null,
    paramsLevel: 0,
    boss: null,
    bossSpawned: false,
    nextEndlessBoss: stage.endless ? 5 : Infinity,
    kills: 0,
    choice: null,
    pendingLevelUps: 0,
    down: false,
    won: false,
    events: [],
    viewR: 640,
    bladeAngle: 0,
    grid: { cols: Math.ceil(stage.arena.w / CELL), rows: Math.ceil(stage.arena.h / CELL), buckets: [] },
  }
  for (let i = 0; i < s.grid.cols * s.grid.rows; i++) s.grid.buckets.push([])
  updateParams(s)
  // Veteran head start: later stages open with a few free upgrade picks.
  s.pendingLevelUps = stage.startPicks || 0
  if (s.pendingLevelUps > 0) s.choice = offerUpgrades(s.ranks, s.rng)
  return s
}

/** The virtual level that sets the dials: the stage's level, or in endless mode one more every 20 seconds. */
export const currentLevel = s => (s.stage.endless ? 1 + Math.floor(s.t / ENDLESS_LEVEL_SECONDS) : s.stage.level)

function updateParams(s) {
  const L = currentLevel(s)
  if (L === s.paramsLevel) return
  s.paramsLevel = L
  if (!s.stage.endless) {
    const { hpMult, speedMult, spawnRate, mix } = s.stage
    s.params = { hpMult, speedMult, spawnRate, mix, s: dialsFor(L).s, level: L }
    return
  }
  const d = dialsFor(L)
  s.params = { ...d, mix: mixFor(Math.min(L, LEVEL_COUNT + 10), s.rng), level: L }
}

/** Tells the sim how far the screen reaches from the hero, so enemies spawn just out of sight. */
export function setView(s, halfW, halfH) {
  s.viewR = Math.max(320, Math.hypot(halfW, halfH) + 30)
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)
const take = (s, kind) => s.spare[kind].pop() || {}
function removeAt(s, list, kind, i) {
  const dead = list[i]
  list[i] = list[list.length - 1]
  list.pop()
  s.spare[kind].push(dead)
}

/* ───────────── spawning ───────────── */

function spawnEnemy(s, type, x, y, opts = {}) {
  if (s.enemies.length >= MAX_ENEMIES) return null
  const def = ENEMIES[type]
  const p = s.params
  const e = take(s, 'enemy')
  const elite = !opts.boss && s.stage.eliteChance > 0 && s.rng.next() < s.stage.eliteChance
  const r = opts.boss ? BOSS.r : def.r * (elite ? 1.25 : 1) * (opts.mini ? 0.8 : 1)
  e.id = s.nextId++
  e.type = opts.boss ? 'boss' : type
  e.x = clamp(x, r, s.arena.w - r)
  e.y = clamp(y, r, s.arena.h - r)
  e.r = r
  e.maxHp = opts.boss ? opts.hp : Math.round(def.hp * p.hpMult * (elite ? 2.2 : 1) * (opts.mini ? 0.5 : 1) * 10) / 10
  e.hp = e.maxHp
  e.speed = (opts.boss ? BOSS.speed : def.speed) * p.speedMult * (opts.boss ? 1 : 0.92 + s.rng.next() * 0.16)
  e.dmg = opts.boss ? BOSS.dmg : def.dmg
  e.xp = opts.boss ? BOSS.xp : def.xp * (elite ? 3 : 1)
  e.elite = elite
  e.boss = Boolean(opts.boss)
  e.flash = 0
  e.bladeCd = 0
  e.shootCd = 1.2 + s.rng.next() * 1.5
  e.mode = 'walk'
  e.modeT = 0
  e.burstCd = 3
  e.chargeCd = 6
  e.vx = 0
  e.vy = 0
  e.wob = s.rng.next() * TAU
  s.enemies.push(e)
  return e
}

/** Nothing spawns closer to the hero than this, even when the arena is smaller than the screen. */
export const SAFE_SPAWN = 260

/**
 * A point just off screen around the hero (or at `radius`), kept inside the arena. When the wall cuts the point in
 * too close (a narrow arena, or the hero standing by a wall), it tries the opposite side, then the far corner.
 */
function ringPoint(s, angle, radius = s.viewR + s.rng.next() * 60) {
  const h = s.hero
  const at = a => [clamp(h.x + Math.cos(a) * radius, 20, s.arena.w - 20), clamp(h.y + Math.sin(a) * radius, 20, s.arena.h - 20)]
  const far = p => Math.hypot(p[0] - h.x, p[1] - h.y) >= SAFE_SPAWN
  let p = at(angle)
  if (far(p)) return p
  p = at(angle + Math.PI)
  if (far(p)) return p
  return [h.x < s.arena.w / 2 ? s.arena.w - 20 : 20, h.y < s.arena.h / 2 ? s.arena.h - 20 : 20]
}

function spawnWave(s, w) {
  const a0 = s.rng.next() * TAU
  for (let i = 0; i < w.count; i++) {
    let pt
    if (w.pattern === 'ring') pt = ringPoint(s, a0 + (i / w.count) * TAU, 400)
    else if (w.pattern === 'stream') pt = ringPoint(s, a0 + (s.rng.next() - 0.5) * 0.2, s.viewR + i * 26)
    else pt = ringPoint(s, a0 + (s.rng.next() - 0.5) * 0.7, s.viewR + s.rng.next() * 90)
    spawnEnemy(s, w.type, pt[0], pt[1])
  }
}

function spawnBoss(s, hp) {
  const [x, y] = ringPoint(s, s.rng.next() * TAU, Math.min(s.viewR, 520))
  // The boss always gets a slot, even in a full arena.
  if (s.enemies.length >= MAX_ENEMIES) removeAt(s, s.enemies, 'enemy', 0)
  s.boss = spawnEnemy(s, 'crawler', x, y, { boss: true, hp })
  s.bossSpawned = true
  s.events.push({ type: 'bossSpawn' })
}

function spawning(s, dt) {
  const st = s.stage
  const p = s.params
  // Steady trickle. It opens at 65% strength (so the arena is never empty for long) and reaches full strength 70%
  // of the way through the stage (endless: within each 20-second step), and is halved while a boss is up.
  const ramp = st.endless ? 1 : 0.65 + 0.35 * Math.min(1, s.t / (st.duration * 0.7))
  s.spawnAcc += p.spawnRate * ramp * (s.boss ? 0.5 : 1) * dt
  while (s.spawnAcc >= 1) {
    s.spawnAcc -= 1
    const [x, y] = ringPoint(s, s.rng.next() * TAU)
    spawnEnemy(s, pickType(p.mix, s.rng), x, y)
  }
  // Scripted waves. Endless mode writes its script 30 seconds at a time.
  if (st.endless && s.t >= s.wavesUntil - 1) {
    s.waves.push(...makeWaves(s.rng, p, s.wavesUntil, s.wavesUntil + 30))
    s.wavesUntil += 30
  }
  while (s.waveIdx < s.waves.length && s.waves[s.waveIdx].t <= s.t) spawnWave(s, s.waves[s.waveIdx++])
  // Bosses.
  if (st.boss && !s.bossSpawned && s.t >= st.duration) spawnBoss(s, st.bossHp)
  if (st.endless && !s.boss && currentLevel(s) >= s.nextEndlessBoss) {
    s.nextEndlessBoss += 5
    spawnBoss(s, Math.round(160 * p.hpMult + 10 * Math.min(currentLevel(s), LEVEL_COUNT)))
  }
}

/* ───────────── grid ───────────── */

function buildGrid(s) {
  const { cols, rows, buckets } = s.grid
  for (const b of buckets) b.length = 0
  for (const e of s.enemies) {
    const cx = clamp(Math.floor(e.x / CELL), 0, cols - 1)
    const cy = clamp(Math.floor(e.y / CELL), 0, rows - 1)
    buckets[cy * cols + cx].push(e)
  }
}

/** Calls fn(enemy) for every enemy in the cells that touch the circle (x, y, rad). Stops when fn returns true. */
function forNear(s, x, y, rad, fn) {
  const { cols, rows, buckets } = s.grid
  const x0 = clamp(Math.floor((x - rad) / CELL), 0, cols - 1), x1 = clamp(Math.floor((x + rad) / CELL), 0, cols - 1)
  const y0 = clamp(Math.floor((y - rad) / CELL), 0, rows - 1), y1 = clamp(Math.floor((y + rad) / CELL), 0, rows - 1)
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const b = buckets[cy * cols + cx]
      for (let i = 0; i < b.length; i++) if (fn(b[i])) return
    }
  }
}

/** The enemy nearest to (x, y) within `range`, or null. */
export function nearestEnemy(s, x, y, range = Infinity) {
  let best = null
  let bd = range * range
  for (const e of s.enemies) {
    if (e.hp <= 0) continue
    const d = (e.x - x) ** 2 + (e.y - y) ** 2
    if (d < bd) { bd = d; best = e }
  }
  return best
}

/* ───────────── combat ───────────── */

function hurtHero(s, dmg) {
  const h = s.hero
  if (h.invuln > 0 || s.down) return
  h.hp = Math.max(0, h.hp - dmg)
  h.invuln = 0.5
  h.hurt = 0.25
  s.events.push({ type: 'hurt', dmg })
}

function damageEnemy(s, e, dmg) {
  if (e.hp <= 0) return
  e.hp -= dmg
  e.flash = 0.08
  s.events.push({ type: 'hit', x: e.x, y: e.y })
}

function fire(s) {
  const h = s.hero
  const target = nearestEnemy(s, h.x, h.y, h.range)
  if (!target) return false
  const base = Math.atan2(target.y - h.y, target.x - h.x)
  const n = h.projectiles
  for (let i = 0; i < n; i++) {
    if (s.bullets.length >= MAX_BULLETS) break
    const a = base + (i - (n - 1) / 2) * 0.16
    const b = take(s, 'bullet')
    b.x = h.x; b.y = h.y
    b.vx = Math.cos(a) * h.projSpeed; b.vy = Math.sin(a) * h.projSpeed
    b.life = h.range / h.projSpeed + 0.15
    b.dmg = h.damage
    b.pierce = h.pierce
    b.hits = b.hits || []
    b.hits.length = 0
    s.bullets.push(b)
  }
  h.fx = Math.cos(base); h.fy = Math.sin(base)
  s.events.push({ type: 'shoot' })
  return true
}

function killEnemy(s, i) {
  const e = s.enemies[i]
  s.kills++
  s.events.push({ type: 'kill', x: e.x, y: e.y, kind: e.type, elite: e.elite, r: e.r })
  dropGem(s, e.x, e.y, e.xp)
  if (e.type === 'splitter') {
    for (const side of [-1, 1]) spawnEnemy(s, 'dart', e.x + side * 14, e.y - side * 8, { mini: true })
  }
  if (e.boss) {
    s.boss = null
    s.events.push({ type: 'bossKill' })
    if (!s.stage.endless) {
      s.won = true
      s.events.push({ type: 'win' })
    }
  }
  removeAt(s, s.enemies, 'enemy', i)
}

function dropGem(s, x, y, value) {
  if (value <= 0) return
  if (s.gems.length >= MAX_GEMS) {
    s.gems[s.kills % s.gems.length].value += value // merge into an old gem instead of growing past the cap
    return
  }
  const g = take(s, 'gem')
  g.x = x; g.y = y; g.value = value; g.pulled = false
  s.gems.push(g)
}

/* ───────────── step ───────────── */

/**
 * Advances the run by dt seconds.
 * @param {ReturnType<typeof createSim>} s
 * @param {number} dt
 * @param {{ x: number, y: number }} input movement vector, length 0…1
 */
export function step(s, dt, input = { x: 0, y: 0 }) {
  if (s.down || s.won || s.choice) return
  const h = s.hero
  s.t += dt
  updateParams(s)

  // Hero.
  let mx = Number(input.x) || 0, my = Number(input.y) || 0
  const len = Math.hypot(mx, my)
  if (len > 1) { mx /= len; my /= len }
  h.x = clamp(h.x + mx * h.speed * dt, h.r, s.arena.w - h.r)
  h.y = clamp(h.y + my * h.speed * dt, h.r, s.arena.h - h.r)
  h.moving = len > 0.05
  h.invuln = Math.max(0, h.invuln - dt)
  h.hurt = Math.max(0, h.hurt - dt)
  if (h.regen > 0 && h.hp < h.maxHp) {
    h.regenAcc += h.regen * dt
    if (h.regenAcc >= 1) { h.hp = Math.min(h.maxHp, h.hp + Math.floor(h.regenAcc)); h.regenAcc %= 1 }
  }

  spawning(s, dt)
  buildGrid(s)

  // Enemies: chase, crowd apart, special moves, contact damage.
  for (const e of s.enemies) {
    e.flash = Math.max(0, e.flash - dt)
    e.bladeCd = Math.max(0, e.bladeCd - dt)
    const dx = h.x - e.x, dy = h.y - e.y
    const d = Math.hypot(dx, dy) || 1
    const ux = dx / d, uy = dy / d
    let sp = e.speed
    let vx = ux, vy = uy
    if (e.type === 'spitter') {
      if (d < 250) { vx = -uy * 0.6; vy = ux * 0.6 } // hold range and circle
      e.shootCd -= dt
      if (e.shootCd <= 0 && d < 460) {
        e.shootCd = 2.4
        shoot(s, e.x, e.y, ux, uy, 170, 10)
      }
    } else if (e.boss) {
      e.burstCd -= dt
      e.chargeCd -= dt
      if (e.mode === 'charge') {
        e.modeT -= dt
        vx = e.vx; vy = e.vy; sp = e.speed * 3.2
        if (e.modeT <= 0) e.mode = 'walk'
      } else if (e.chargeCd <= 0) {
        e.mode = 'windup'; e.modeT = 0.7; e.chargeCd = 7
      }
      if (e.mode === 'windup') {
        sp = 0
        e.modeT -= dt
        if (e.modeT <= 0) { e.mode = 'charge'; e.modeT = 0.8; e.vx = ux; e.vy = uy; s.events.push({ type: 'charge' }) }
      }
      if (e.burstCd <= 0) {
        e.burstCd = 4
        const n = 10 + Math.round(4 * s.params.s)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + s.t
          shoot(s, e.x, e.y, Math.cos(a), Math.sin(a), 150, 12)
        }
        s.events.push({ type: 'burst' })
      }
    } else if (e.type === 'dart') {
      const wob = Math.sin(s.t * 6 + e.wob) * 0.35 // darts weave
      vx = ux - uy * wob; vy = uy + ux * wob
    }
    e.x = clamp(e.x + vx * sp * dt, e.r, s.arena.w - e.r)
    e.y = clamp(e.y + vy * sp * dt, e.r, s.arena.h - e.r)

    // Crowding: push apart from a few neighbours so the swarm spreads out.
    let checks = 0
    forNear(s, e.x, e.y, e.r, o => {
      if (o === e) return false
      const ox = e.x - o.x, oy = e.y - o.y
      const od = Math.hypot(ox, oy)
      const min = e.r + o.r
      if (od > 0 && od < min) {
        const push = ((min - od) / od) * (e.boss ? 0.05 : 0.5)
        e.x += ox * push; e.y += oy * push
      }
      return ++checks >= 6
    })

    if (d < e.r + h.r) {
      hurtHero(s, e.dmg)
      if (!e.boss) { e.x -= ux * 18; e.y -= uy * 18 }
    }
  }

  // Hero weapon.
  h.fireCd -= dt
  if (h.fireCd <= 0) {
    if (fire(s)) h.fireCd = 1 / h.fireRate
    else h.fireCd = 0.05
  }

  // Projectiles.
  for (let i = s.bullets.length - 1; i >= 0; i--) {
    const b = s.bullets[i]
    b.x += b.vx * dt; b.y += b.vy * dt
    b.life -= dt
    let spent = b.life <= 0 || b.x < 0 || b.y < 0 || b.x > s.arena.w || b.y > s.arena.h
    if (!spent) {
      forNear(s, b.x, b.y, 40, e => {
        if (e.hp <= 0 || b.hits.includes(e.id)) return false
        if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 > (e.r + 5) ** 2) return false
        damageEnemy(s, e, b.dmg)
        b.hits.push(e.id)
        if (b.pierce-- <= 0) { spent = true; return true }
        return false
      })
    }
    if (spent) removeAt(s, s.bullets, 'bullet', i)
  }

  // Orbit blades.
  if (h.blades > 0) {
    s.bladeAngle = (s.bladeAngle + 3.2 * dt) % TAU
    for (let k = 0; k < h.blades; k++) {
      const a = s.bladeAngle + (k / h.blades) * TAU
      const bx = h.x + Math.cos(a) * BLADE_R, by = h.y + Math.sin(a) * BLADE_R
      forNear(s, bx, by, 40, e => {
        if (e.hp <= 0 || e.bladeCd > 0) return false
        if ((e.x - bx) ** 2 + (e.y - by) ** 2 > (e.r + 11) ** 2) return false
        damageEnemy(s, e, h.bladeDamage)
        e.bladeCd = 0.4
        return false
      })
    }
  }

  // Enemy shots.
  for (let i = s.shots.length - 1; i >= 0; i--) {
    const o = s.shots[i]
    o.x += o.vx * dt; o.y += o.vy * dt
    o.life -= dt
    let spent = o.life <= 0
    if (!spent && (o.x - h.x) ** 2 + (o.y - h.y) ** 2 < (h.r + 6) ** 2) {
      hurtHero(s, o.dmg)
      spent = true
    }
    if (spent) removeAt(s, s.shots, 'shot', i)
  }

  // Deaths, drops, splits.
  for (let i = s.enemies.length - 1; i >= 0; i--) if (s.enemies[i].hp <= 0) killEnemy(s, i)

  // XP gems: pulled in by the magnet, collected on touch.
  for (let i = s.gems.length - 1; i >= 0; i--) {
    const g = s.gems[i]
    const dx = h.x - g.x, dy = h.y - g.y
    const d = Math.hypot(dx, dy)
    if (d < h.magnet || g.pulled) {
      g.pulled = true
      const v = Math.min(d, 420 * dt)
      if (d > 0) { g.x += (dx / d) * v; g.y += (dy / d) * v }
    }
    if (d < h.r + 8) {
      h.xp += g.value
      s.events.push({ type: 'pickup', value: g.value })
      removeAt(s, s.gems, 'gem', i)
    }
  }

  // Level-ups open the upgrade choice; the sim waits until one is picked.
  while (h.xp >= h.xpNext) {
    h.xp -= h.xpNext
    h.level++
    h.xpNext = xpToNext(h.level)
    s.pendingLevelUps++
    s.events.push({ type: 'levelup', level: h.level })
  }
  if (s.pendingLevelUps > 0 && !s.choice) s.choice = offerUpgrades(s.ranks, s.rng)

  // Timer win (stages without a boss).
  if (!s.won && !s.stage.endless && !s.stage.boss && s.t >= s.stage.duration) {
    s.won = true
    s.events.push({ type: 'win' })
  }

  if (h.hp <= 0 && !s.won) {
    s.down = true
    s.events.push({ type: 'down' })
  }
}

function shoot(s, x, y, ux, uy, speed, dmg) {
  if (s.shots.length >= MAX_SHOTS) return
  const o = take(s, 'shot')
  o.x = x; o.y = y; o.vx = ux * speed; o.vy = uy * speed; o.life = 4; o.dmg = dmg
  s.shots.push(o)
}

/** Picks upgrade `index` of the current choice. Returns the upgrade id, or null. */
export function choose(s, index) {
  if (!s.choice) return null
  const id = s.choice[index]
  if (!id || !applyUpgrade(s.hero, s.ranks, id)) return null
  s.pendingLevelUps = Math.max(0, s.pendingLevelUps - 1)
  s.choice = s.pendingLevelUps > 0 ? offerUpgrades(s.ranks, s.rng) : null
  return id
}

/**
 * Brings the hero back after a lost life: full health, 2 seconds of protection, and a pulse that wipes out enemies
 * close by (no XP) and throws the rest back. Upgrades taken this stage are kept.
 */
export function revive(s) {
  const h = s.hero
  h.hp = h.maxHp
  h.invuln = REVIVE_INVULN
  s.down = false
  for (let i = s.enemies.length - 1; i >= 0; i--) {
    const e = s.enemies[i]
    const dx = e.x - h.x, dy = e.y - h.y
    const d = Math.hypot(dx, dy) || 1
    if (d < REVIVE_CLEAR_R && !e.boss) { removeAt(s, s.enemies, 'enemy', i); continue }
    if (d < REVIVE_CLEAR_R * 2) {
      e.x = clamp(e.x + (dx / d) * 160, e.r, s.arena.w - e.r)
      e.y = clamp(e.y + (dy / d) * 160, e.r, s.arena.h - e.r)
    }
  }
  while (s.shots.length) removeAt(s, s.shots, 'shot', s.shots.length - 1)
  s.events.push({ type: 'revive' })
}

/** Share of the stage timer used up (0…1). Endless runs return 0. */
export function stageProgress(s) {
  const st = s.stage
  if (st.endless) return 0
  return Math.min(1, s.t / st.duration)
}
