// Tile Trio rules, kept apart from the UI so they can be tested and searched.
//
// A tile is { id, x, y, z, type }. x and y are in half-tile units (a tile is 2 wide and 2 tall), so a tile on an
// upper layer can sit half a tile off the one below and cover several tiles at once. A tile is covered while any
// tile on a higher layer overlaps it. Only uncovered tiles can be picked. A pick goes into the tray (7 slots); when
// the tray holds three of one type those three clear. If the tray holds 7 tiles after clearing, the player has lost.

export const TRAY_SIZE = 7
export const TILE_SPAN = 2 // a tile's width and height, in half-tile units
export const MAX_SHUFFLES = 2

/** Do two tiles overlap on screen? Same-layer neighbours touch edge to edge and do not overlap. */
const overlaps = (a, b) => Math.abs(a.x - b.x) < TILE_SPAN && Math.abs(a.y - b.y) < TILE_SPAN

/** For every tile, the ids of the tiles lying on top of it. */
export function buildCover(tiles) {
  return tiles.map(a => tiles.filter(b => b.z > a.z && overlaps(a, b)).map(b => b.id))
}

/** The inverse: for every tile, the ids of the tiles it lies on. */
export function buildBelow(above) {
  const below = above.map(() => [])
  above.forEach((list, i) => list.forEach(j => below[j].push(i)))
  return below
}

/** Is tile `id` on the board and uncovered? `picked` is a Set (or anything with .has) of ids already picked. */
export const isFree = (above, picked, id) => !picked.has(id) && above[id].every(j => picked.has(j))

/**
 * Plays a list of picks and reports the tray.
 * Clears happen the moment a third tile of a type lands in the tray. `full` is the index of the pick after which the
 * tray held TRAY_SIZE tiles (a loss), or -1. Picks after that point are ignored.
 * @param {number[]} types type per tile id
 * @param {number[]} picks tile ids in the order they were picked
 * @returns {{ tray: number[], cleared: number[], picked: Set<number>, full: number, lastMatch: number[]|null }}
 */
export function replay(types, picks, traySize = TRAY_SIZE) {
  let tray = []
  const cleared = []
  const picked = new Set()
  let lastMatch = null
  let full = -1
  for (let k = 0; k < picks.length; k++) {
    const id = picks[k]
    if (picked.has(id)) continue
    picked.add(id)
    lastMatch = null
    const t = types[id]
    // Sit next to tiles of the same type so a pair is easy to read.
    let at = -1
    tray.forEach((j, i) => { if (types[j] === t) at = i })
    tray = at < 0 ? [...tray, id] : [...tray.slice(0, at + 1), id, ...tray.slice(at + 1)]
    const same = tray.filter(j => types[j] === t)
    if (same.length >= 3) {
      lastMatch = same.slice(0, 3)
      tray = tray.filter(j => !lastMatch.includes(j))
      cleared.push(...lastMatch)
    }
    if (tray.length >= traySize) { full = k; break }
  }
  return { tray, cleared, picked, full, lastMatch }
}

/** The picks left after a full tray: the tiles still in the tray go back on the board, cleared triples stay cleared. */
export function returnTray(types, picks) {
  const r = replay(types, picks)
  const back = new Set(r.tray)
  return picks.slice(0, r.full + 1).filter(id => !back.has(id))
}

/** Ids of the tiles that can be picked right now. */
export function freeTiles(above, picked) {
  const out = []
  for (let i = 0; i < above.length; i++) if (isFree(above, picked, i)) out.push(i)
  return out
}

/** True when every tile is gone and the tray is empty. */
export const isWon = (n, r) => r.picked.size === n && r.tray.length === 0 && r.full < 0
