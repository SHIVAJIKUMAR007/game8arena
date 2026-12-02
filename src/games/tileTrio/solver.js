// Search for a winning pick order. The tray's contents depend only on which tiles have been picked (per type, the
// number held is picks mod 3), so a position is just the set of picked tiles, which makes a failure memo cheap.
// The search tries matching moves first and gives up after `budget` positions, so it is safe to call from the UI.
import { TRAY_SIZE, buildBelow, buildCover, replay } from './logic'

/**
 * @param {{ tiles: {id:number,type:number}[], above?: number[][] }} level
 * @param {{ picks?: number[], types?: number[], budget?: number }} [opts] picks already made, types to use in
 *   place of the level's own (after a shuffle), and the node budget
 * @returns {{ status: 'solved'|'dead'|'budget', order: number[]|null, nodes: number }}
 */
export function solve(level, { picks = [], types, budget = 200000 } = {}) {
  const tiles = level.tiles
  const n = tiles.length
  const ty = types || tiles.map(t => t.type)
  const above = level.above || buildCover(tiles)
  const below = buildBelow(above)
  const typeCount = Math.max(0, ...ty) + 1

  const start = replay(ty, picks)
  const picked = new Uint8Array(n)
  start.picked.forEach(id => { picked[id] = 1 })
  const held = new Int8Array(typeCount)
  start.tray.forEach(id => { held[ty[id]]++ })
  const left = new Int16Array(n) // tiles still lying on top of each tile
  for (let i = 0; i < n; i++) left[i] = above[i].reduce((t, j) => t + (picked[j] ? 0 : 1), 0)
  let size = start.tray.length
  let remaining = n - start.picked.size
  if (start.full >= 0) return { status: 'dead', order: null, nodes: 0 }

  const order = []
  const dead = new Set()
  let nodes = 0
  let over = false

  const candidates = () => {
    const free = []
    const freeOfType = new Int16Array(typeCount)
    for (let i = 0; i < n; i++) if (!picked[i] && left[i] === 0) { free.push(i); freeOfType[ty[i]]++ }
    const moves = []
    for (const i of free) {
      const c = held[ty[i]]
      const next = c === 2 ? size - 2 : size + 1
      if (next >= TRAY_SIZE) continue
      let score = c === 2 ? 1000 : c === 1 ? 500 : 100
      if (c < 2) score += 30 * Math.min(freeOfType[ty[i]] + c, 3)
      for (const j of below[i]) if (left[j] === 1) score += 4
      score += tiles[i].z // lift from the top down
      moves.push([score, i])
    }
    moves.sort((a, b) => b[0] - a[0] || a[1] - b[1])
    return moves
  }

  const dfs = () => {
    if (remaining === 0) return true
    if (++nodes > budget) { over = true; return false }
    const key = picked.join('')
    if (dead.has(key)) return false
    for (const [, i] of candidates()) {
      const t = ty[i]
      const c = held[t]
      picked[i] = 1
      for (const j of below[i]) left[j]--
      held[t] = c === 2 ? 0 : c + 1
      size += c === 2 ? -2 : 1
      remaining--
      order.push(i)
      if (dfs()) return true
      order.pop()
      remaining++
      size -= c === 2 ? -2 : 1
      held[t] = c
      for (const j of below[i]) left[j]++
      picked[i] = 0
      if (over) return false
    }
    dead.add(key)
    return false
  }

  const ok = dfs()
  return { status: ok ? 'solved' : over ? 'budget' : 'dead', order: ok ? [...order] : null, nodes }
}
