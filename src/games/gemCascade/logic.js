// Gem Cascade: the match-3 rules as pure functions (no DOM, no React, no clock).
//
// A board is `cells`, indexed r * n + c. Each cell is { gem, ice, stone }:
//   gem   { id, color, special, fall? } or null. color is 0..5, or BOMB for a colour bomb.
//         special is null, 'row' or 'col' (line blasters) or 'bomb'. `fall` is set on new gems: how many rows they
//         dropped in from above the board (the UI animates it).
//   ice   the gem is frozen: it can't be swapped and doesn't fall, but it can be matched. Matching it breaks the ice.
//   stone a blocker with no gem. A match next to it, or a blaster passing through it, breaks it.
//
// Specials (decided per connected match group):
//   a straight line of 5 or more          -> colour bomb
//   an L or T shape of 5 or more gems     -> line blaster along its longer arm
//   a straight line of 4                  -> line blaster: a line across makes a row blaster, a line down a column one
// A colour bomb is used by swapping it with any gem: every gem of that colour clears. Two bombs clear the board.
//
// Gravity skips frozen and stone cells: gems slide down past them to the next free cell, and new gems drop in at the
// top. New colours come from the shared seeded PRNG keyed by the level seed and a refill counter, so the same swaps on
// the same level always produce the same cascades (and an undo replays exactly).
import { createRng } from '../../platform/rng'

export const BOMB = -1
export const MAX_COLORS = 6
export const COLOR_NAMES = ['red', 'blue', 'green', 'yellow', 'purple', 'orange']
export const SHAPE_NAMES = ['round', 'square', 'diamond', 'triangle', 'hexagon', 'star']

export const rowOf = (n, i) => Math.floor(i / n)
export const colOf = (n, i) => i % n
export function adjacent(n, a, b) {
  if (a === b || a < 0 || b < 0 || a >= n * n || b >= n * n) return false
  const dr = Math.abs(rowOf(n, a) - rowOf(n, b)), dc = Math.abs(colOf(n, a) - colOf(n, b))
  return dr + dc === 1
}
export function neighbours(n, i) {
  const r = rowOf(n, i), c = colOf(n, i), out = []
  if (r > 0) out.push(i - n)
  if (r < n - 1) out.push(i + n)
  if (c > 0) out.push(i - 1)
  if (c < n - 1) out.push(i + 1)
  return out
}

export const cloneCells = cells => cells.map(c => ({ ...c, gem: c.gem && { ...c.gem } }))
export const isMovable = cell => Boolean(cell && cell.gem && !cell.ice && !cell.stone)
const colorAt = (cells, i) => {
  const g = cells[i].gem
  return g && g.color >= 0 ? g.color : -2
}

/** Every straight run of 3+ same-coloured gems: [{ dir: 'h'|'v', cells: [...] }]. */
export function findRuns(cells, n) {
  const runs = []
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n;) {
      const col = colorAt(cells, r * n + c)
      let e = c + 1
      while (e < n && col >= 0 && colorAt(cells, r * n + e) === col) e++
      if (col >= 0 && e - c >= 3) runs.push({ dir: 'h', cells: Array.from({ length: e - c }, (_, k) => r * n + c + k) })
      c = e
    }
  }
  for (let c = 0; c < n; c++) {
    for (let r = 0; r < n;) {
      const col = colorAt(cells, r * n + c)
      let e = r + 1
      while (e < n && col >= 0 && colorAt(cells, e * n + c) === col) e++
      if (col >= 0 && e - r >= 3) runs.push({ dir: 'v', cells: Array.from({ length: e - r }, (_, k) => (r + k) * n + c) })
      r = e
    }
  }
  return runs
}

export const hasMatch = (cells, n) => findRuns(cells, n).length > 0

/** Runs that share a cell join into one group (an L or T is one group). */
export function findGroups(cells, n) {
  const groups = []
  for (const run of findRuns(cells, n)) {
    const touching = groups.filter(g => run.cells.some(i => g.cells.has(i)))
    const target = touching[0] || { cells: new Set(), runs: [] }
    if (!touching.length) groups.push(target)
    for (const g of touching.slice(1)) {
      g.cells.forEach(i => target.cells.add(i))
      target.runs.push(...g.runs)
      groups.splice(groups.indexOf(g), 1)
    }
    run.cells.forEach(i => target.cells.add(i))
    target.runs.push(run)
  }
  return groups
}

/** Which special a match group earns, or null. */
export function specialFor(group) {
  const longest = group.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a))
  const len = longest.cells.length
  if (len >= 5) return 'bomb'
  const dirs = new Set(group.runs.map(r => r.dir))
  if (dirs.size === 2 && group.cells.size >= 5) return longest.dir === 'h' ? 'row' : 'col'
  if (len === 4) return longest.dir === 'h' ? 'row' : 'col'
  return null
}

function lineThrough(cells, n, i) {
  const col = colorAt(cells, i)
  if (col < 0) return false
  const r = rowOf(n, i), c = colOf(n, i)
  let h = 1, v = 1
  for (let k = c - 1; k >= 0 && colorAt(cells, r * n + k) === col; k--) h++
  for (let k = c + 1; k < n && colorAt(cells, r * n + k) === col; k++) h++
  for (let k = r - 1; k >= 0 && colorAt(cells, k * n + c) === col; k--) v++
  for (let k = r + 1; k < n && colorAt(cells, k * n + c) === col; k++) v++
  return h >= 3 || v >= 3
}

export function swapCells(cells, a, b) {
  const out = cells.slice()
  out[a] = { ...cells[a], gem: cells[b].gem }
  out[b] = { ...cells[b], gem: cells[a].gem }
  return out
}

/** A swap is legal when both gems can move, they touch, and it makes a match or uses a colour bomb. */
export function isLegalSwap(cells, n, a, b) {
  if (!adjacent(n, a, b) || !isMovable(cells[a]) || !isMovable(cells[b])) return false
  if (cells[a].gem.color === BOMB || cells[b].gem.color === BOMB) return true
  const s = swapCells(cells, a, b)
  return lineThrough(s, n, a) || lineThrough(s, n, b)
}

/** Every legal swap as [a, b] with a < b. */
export function findMoves(cells, n) {
  const moves = []
  for (let i = 0; i < n * n; i++) {
    if (colOf(n, i) < n - 1 && isLegalSwap(cells, n, i, i + 1)) moves.push([i, i + 1])
    if (rowOf(n, i) < n - 1 && isLegalSwap(cells, n, i, i + n)) moves.push([i, i + n])
  }
  return moves
}

/**
 * Colours every cell in `targets` so that no match forms against its left and upper neighbours.
 * Returns false if some cell had no safe colour (the caller retries with another seed).
 */
export function fillColors(cells, n, targets, colors, rng, nextId) {
  let id = nextId
  for (const i of targets) {
    const r = rowOf(n, i), c = colOf(n, i)
    const banned = new Set()
    if (c >= 2 && colorAt(cells, i - 1) >= 0 && colorAt(cells, i - 1) === colorAt(cells, i - 2)) banned.add(colorAt(cells, i - 1))
    if (r >= 2 && colorAt(cells, i - n) >= 0 && colorAt(cells, i - n) === colorAt(cells, i - 2 * n)) banned.add(colorAt(cells, i - n))
    const options = Array.from({ length: colors }, (_, k) => k).filter(k => !banned.has(k))
    const color = rng.pick(options)
    cells[i].gem = cells[i].gem ? { ...cells[i].gem, color, special: null } : { id: id++, color, special: null }
  }
  return id
}

/** Gravity and refill. Mutates `cells`; `st` carries { seed, refills, nextId, colors }. */
function gravity(cells, n, st) {
  const rng = createRng(`${st.seed}:r${st.refills}`)
  st.refills++
  for (let c = 0; c < n; c++) {
    const slots = []
    for (let r = 0; r < n; r++) {
      const cell = cells[r * n + c]
      if (!cell.stone && !cell.ice) slots.push(r * n + c)
    }
    const gems = slots.map(i => cells[i].gem).filter(Boolean)
    const missing = slots.length - gems.length
    if (!missing) continue
    slots.forEach((i, k) => {
      cells[i].gem = k < missing
        ? { id: st.nextId++, color: rng.int(0, st.colors - 1), special: null, fall: missing }
        : gems[k - missing]
    })
  }
}

const mostCommonColor = (cells, skip) => {
  const count = Array(MAX_COLORS).fill(0)
  cells.forEach((c, i) => { if (!skip.has(i) && c.gem && c.gem.color >= 0) count[c.gem.color]++ })
  return count.indexOf(Math.max(...count))
}

function pickSpawn(group, cells, n, prefer) {
  const ok = i => cells[i].gem && !cells[i].gem.special
  for (const p of prefer || []) if (group.cells.has(p) && ok(p)) return p
  const longest = group.runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a))
  const mid = longest.cells[Math.floor((longest.cells.length - 1) / 2)]
  if (ok(mid)) return mid
  return [...group.cells].find(ok) ?? -1
}

/** One clear: matched groups (or a forced set from a bomb swap), specials chained, ice and stone broken. */
function clearStep(cells, n, forced, prefer) {
  const groups = forced ? [] : findGroups(cells, n)
  if (!forced && !groups.length) return null
  const clear = new Set(forced || [])
  const created = []
  for (const g of groups) {
    g.cells.forEach(i => clear.add(i))
    const special = specialFor(g)
    if (!special) continue
    const at = pickSpawn(g, cells, n, prefer)
    if (at >= 0 && !created.some(c => c.i === at)) created.push({ i: at, special, color: cells[at].gem.color })
  }
  const protectedCells = new Set(created.map(c => c.i))
  protectedCells.forEach(i => clear.delete(i))

  const stones = new Set()
  const fired = new Set()
  const blasts = []
  const queue = [...clear]
  const hit = j => {
    if (cells[j].stone) stones.add(j)
    else if (cells[j].gem && !clear.has(j) && !protectedCells.has(j)) { clear.add(j); queue.push(j) }
  }
  while (queue.length) {
    const i = queue.pop()
    const gem = cells[i].gem
    if (!gem || fired.has(gem.id)) continue
    if (gem.special === 'row' || gem.special === 'col') {
      fired.add(gem.id)
      blasts.push({ at: i, dir: gem.special })
      for (let k = 0; k < n; k++) hit(gem.special === 'row' ? rowOf(n, i) * n + k : k * n + colOf(n, i))
    } else if (gem.color === BOMB && !forced) {
      // A bomb caught in a blast takes out the most common colour.
      fired.add(gem.id)
      const color = mostCommonColor(cells, clear)
      cells.forEach((c, j) => { if (c.gem && c.gem.color === color) hit(j) })
    }
  }
  for (const i of clear) for (const j of neighbours(n, i)) if (cells[j].stone) stones.add(j)

  const stats = { collected: Array(MAX_COLORS).fill(0), ice: 0, stone: 0, gems: 0 }
  const cleared = []
  for (const i of clear) {
    const g = cells[i].gem
    if (!g) continue
    cleared.push({ id: g.id, i, color: g.color })
    if (g.color >= 0) stats.collected[g.color]++
    stats.gems++
    if (cells[i].ice) { cells[i].ice = false; stats.ice++ }
    cells[i].gem = null
  }
  for (const i of stones) { cells[i].stone = false; stats.stone++ }
  for (const c of created) {
    const g = cells[c.i].gem
    cells[c.i].gem = { ...g, special: c.special, color: c.special === 'bomb' ? BOMB : c.color }
  }
  return { cleared, created: created.map(c => ({ i: c.i, special: c.special, id: cells[c.i].gem.id })), stones: [...stones], blasts, stats }
}

/**
 * Deterministic reshuffle for a board with no legal swap left. Gems keep their ids (so the UI can slide them),
 * only their places change; if no arrangement works, colours are redrawn.
 */
export function reshuffle(cells, n, { seed, shuffles, colors }) {
  const spots = cells.map((c, i) => (isMovable(c) ? i : -1)).filter(i => i >= 0)
  for (let t = 0; t < 60; t++) {
    const rng = createRng(`${seed}:s${shuffles}:${t}`)
    const out = cloneCells(cells)
    const gems = rng.shuffle(spots.map(i => out[i].gem))
    spots.forEach((i, k) => { out[i].gem = gems[k] })
    if (t >= 30) fillColors(out, n, spots.filter(i => out[i].gem.color >= 0 && !out[i].gem.special), colors, rng, 0)
    if (!hasMatch(out, n) && findMoves(out, n).length) return out
  }
  return cloneCells(cells)
}

/** How much a set of clear stats counts toward a goal. */
export function goalGain(goal, stats) {
  if (goal.type === 'collect') return stats.collected[goal.color] || 0
  if (goal.type === 'ice') return stats.ice
  if (goal.type === 'stone') return stats.stone
  return 0
}

/** A playable game state from a generated level. */
export const startGame = level => ({ ...level, cells: cloneCells(level.cells), movesLeft: level.moves, done: 0 })

/**
 * Plays one swap.
 * @returns null when the two cells can't be swapped at all (not touching, frozen, stone, empty);
 *   { ok: false, swapped } when they can but nothing matches (the UI bounces them back);
 *   { ok: true, swapped, steps, state, totals } otherwise. Each step is one round of the cascade:
 *   { cleared, created, stones, blasts, cells, cascade } where `cells` is the board after gravity and refill.
 *   A final { cells, shuffle: true } step is added when the board had to be reshuffled.
 */
export function applySwap(state, a, b) {
  const { n } = state
  if (!adjacent(n, a, b) || !isMovable(state.cells[a]) || !isMovable(state.cells[b])) return null
  const swapped = swapCells(state.cells, a, b)
  if (!isLegalSwap(state.cells, n, a, b)) return { ok: false, swapped }

  const cells = cloneCells(swapped)
  cells.forEach(c => { if (c.gem) delete c.gem.fall })
  const st = { seed: state.seed, refills: state.refills, nextId: state.nextId, colors: state.colors }
  const totals = { collected: Array(MAX_COLORS).fill(0), ice: 0, stone: 0, gems: 0, cascades: 0, specials: 0 }
  const steps = []

  let forced = null
  const ga = cells[a].gem, gb = cells[b].gem
  if (ga.color === BOMB || gb.color === BOMB) {
    forced = new Set()
    if (ga.color === BOMB && gb.color === BOMB) cells.forEach((c, i) => { if (c.gem) forced.add(i) })
    else {
      const bombAt = ga.color === BOMB ? a : b
      const color = cells[bombAt === a ? b : a].gem.color
      forced.add(bombAt)
      cells.forEach((c, i) => { if (c.gem && c.gem.color === color) forced.add(i) })
    }
  }

  for (let k = 0; k < 60; k++) {
    const r = clearStep(cells, n, forced, k === 0 ? [b, a] : null)
    forced = null
    if (!r) break
    for (let col = 0; col < MAX_COLORS; col++) totals.collected[col] += r.stats.collected[col]
    totals.ice += r.stats.ice
    totals.stone += r.stats.stone
    totals.gems += r.stats.gems
    totals.specials += r.created.length
    totals.cascades = k + 1
    gravity(cells, n, st)
    steps.push({ cleared: r.cleared, created: r.created, stones: r.stones, blasts: r.blasts, cells: cloneCells(cells), cascade: k + 1 })
  }

  let shuffles = state.shuffles
  let finalCells = cells
  if (!findMoves(cells, n).length) {
    finalCells = reshuffle(cells, n, { seed: state.seed, shuffles, colors: state.colors })
    shuffles++
    steps.push({ cells: cloneCells(finalCells), shuffle: true, cleared: [], created: [], stones: [], blasts: [] })
  }

  const next = {
    ...state,
    cells: finalCells,
    refills: st.refills,
    nextId: st.nextId,
    shuffles,
    movesLeft: state.movesLeft - 1,
    done: Math.min(state.goal.need, state.done + goalGain(state.goal, totals)),
  }
  return { ok: true, swapped, steps, state: next, totals }
}

/** The legal swap that clears the most (ties: the first found). Never changes the board. */
export function bestMove(state) {
  let best = null, score = -1
  for (const [a, b] of findMoves(state.cells, state.n)) {
    const r = applySwap({ ...state, movesLeft: 1, done: 0 }, a, b)
    const s = goalGain(state.goal, r.totals) * 10 + r.totals.gems
    if (s > score) { score = s; best = [a, b] }
  }
  return best
}
