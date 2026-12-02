// Where everything sits on the 15 x 15 Ludo board. Pure maths: the rules live in server/ludo.js, and this file only says
// which cell a token's `progress` (see ludo.js) is drawn on. Cells are [row, column]; points are cell centres in cell units.
import { BASE, HOME, LAST_TRACK, START, TRACK } from '../../../server/ludo.js'

export const SIZE = 15
export const SEAT_COLORS = ['#e5484d', '#2fa84f', '#f2b705', '#3b82f6']
export const SEAT_NAMES = ['Red', 'Green', 'Yellow', 'Blue']

/** The 52 ring squares in play order, starting at the red start square. */
export const RING = (() => {
  const ring = []
  for (let c = 1; c <= 5; c++) ring.push([6, c])
  for (let r = 5; r >= 0; r--) ring.push([r, 6])
  ring.push([0, 7], [0, 8])
  for (let r = 1; r <= 5; r++) ring.push([r, 8])
  for (let c = 9; c <= 14; c++) ring.push([6, c])
  ring.push([7, 14], [8, 14])
  for (let c = 13; c >= 9; c--) ring.push([8, c])
  for (let r = 9; r <= 14; r++) ring.push([r, 8])
  ring.push([14, 7], [14, 6])
  for (let r = 13; r >= 9; r--) ring.push([r, 6])
  for (let c = 5; c >= 0; c--) ring.push([8, c])
  ring.push([7, 0], [6, 0])
  return ring
})()

/** The five coloured squares leading to the middle, per seat, from the ring inward. */
export const HOME_COLUMN = [
  [1, 2, 3, 4, 5].map(c => [7, c]),
  [1, 2, 3, 4, 5].map(r => [r, 7]),
  [13, 12, 11, 10, 9].map(c => [7, c]),
  [13, 12, 11, 10, 9].map(r => [r, 7]),
]

/** Top-left corner of each seat's 6 x 6 base. */
export const BASE_ORIGIN = [[0, 0], [0, 9], [9, 9], [9, 0]]

/** The four resting spots inside each base. */
export const BASE_SLOTS = BASE_ORIGIN.map(([r, c]) => [[r + 1.9, c + 1.9], [r + 1.9, c + 4.1], [r + 4.1, c + 1.9], [r + 4.1, c + 4.1]])

// Where finished tokens wait, just inside the middle square on each seat's side.
const HOME_SPOTS = [
  [7.5, 6.55], // red: left of centre
  [6.55, 7.5], // green: above
  [7.5, 8.45], // yellow: right
  [8.45, 7.5], // blue: below
]

const centre = ([r, c]) => ({ x: c + 0.5, y: r + 0.5 })

/** The ring square (index 0-51) a token stands on, or -1. */
export const ringIndex = (seat, progress) => (progress >= 0 && progress <= LAST_TRACK ? (START[seat] + progress) % TRACK : -1)

/**
 * The point a token is drawn at.
 * @param {number} seat corner 0-3
 * @param {number} progress -1 base, 0-50 ring, 51-55 home column, 56 home
 * @param {number} token 0-3 (which of the four, for the base and home spots)
 */
export function tokenPoint(seat, progress, token = 0) {
  if (progress === BASE) {
    const [y, x] = BASE_SLOTS[seat][token]
    return { x, y, zone: 'base' }
  }
  if (progress <= LAST_TRACK) return { ...centre(RING[ringIndex(seat, progress)]), zone: 'ring' }
  if (progress < HOME) return { ...centre(HOME_COLUMN[seat][progress - 51]), zone: 'column' }
  const [y, x] = HOME_SPOTS[seat]
  const along = (token - 1.5) * 0.22
  return seat % 2 === 0 ? { x, y: y + along, zone: 'home' } : { x: x + along, y, zone: 'home' }
}

/**
 * Nudges tokens that share a square so each one can still be seen and tapped.
 * @param {{ x: number, y: number, zone: string }[]} points
 * @returns {{ x: number, y: number }[]} same order as the input
 */
export function spread(points) {
  const groups = new Map()
  points.forEach((p, i) => {
    if (p.zone === 'base' || p.zone === 'home') return
    const key = `${p.x},${p.y}`
    groups.set(key, [...(groups.get(key) || []), i])
  })
  const out = points.map(p => ({ x: p.x, y: p.y }))
  const OFFSETS = { 2: [[-0.2, 0], [0.2, 0]], 3: [[-0.2, -0.16], [0.2, -0.16], [0, 0.2]], 4: [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] }
  for (const ids of groups.values()) {
    const offsets = OFFSETS[Math.min(ids.length, 4)]
    if (!offsets) continue
    ids.forEach((i, k) => {
      const [dx, dy] = offsets[k % offsets.length]
      out[i] = { x: out[i].x + dx, y: out[i].y + dy }
    })
  }
  return out
}
