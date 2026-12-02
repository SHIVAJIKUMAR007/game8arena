import { describe, expect, it } from 'vitest'
import { BASE, HOME, START, STARS, TRACK } from '../../../server/ludo.js'
import { BASE_SLOTS, HOME_COLUMN, RING, SIZE, ringIndex, spread, tokenPoint } from './board'

const key = ([r, c]) => `${r},${c}`
const touching = ([r1, c1], [r2, c2]) => Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1

describe('Ludo board geometry', () => {
  it('has 52 distinct ring squares in a closed loop, turning diagonally only at the four inner corners', () => {
    expect(RING).toHaveLength(TRACK)
    expect(new Set(RING.map(key)).size).toBe(TRACK)
    let diagonal = 0
    for (let i = 0; i < TRACK; i++) {
      const [r1, c1] = RING[i]
      const [r2, c2] = RING[(i + 1) % TRACK]
      const dr = Math.abs(r1 - r2)
      const dc = Math.abs(c1 - c2)
      expect(Math.max(dr, dc), `square ${i}`).toBe(1)
      if (dr === 1 && dc === 1) diagonal += 1
    }
    expect(diagonal).toBe(4)
    for (const [r, c] of RING) {
      expect(r >= 0 && r < SIZE && c >= 0 && c < SIZE).toBe(true)
    }
  })

  it('puts each seat’s start square on its own arm, and the stars on the ring', () => {
    expect(RING[START[0]]).toEqual([6, 1])
    expect(RING[START[1]]).toEqual([1, 8])
    expect(RING[START[2]]).toEqual([8, 13])
    expect(RING[START[3]]).toEqual([13, 6])
    expect(STARS.every(s => s >= 0 && s < TRACK)).toBe(true)
  })

  it('leads each home column away from the ring square that precedes it, towards the middle', () => {
    for (let seat = 0; seat < 4; seat++) {
      const last = RING[ringIndex(seat, 50)]
      const column = HOME_COLUMN[seat]
      expect(column).toHaveLength(5)
      expect(touching(last, column[0]), `seat ${seat} enters its column`).toBe(true)
      for (let i = 1; i < 5; i++) expect(touching(column[i - 1], column[i])).toBe(true)
      // the column's last square touches the middle 3x3 block (rows and columns 6-8)
      const [r, c] = column[4]
      expect(r >= 6 && r <= 8 && c >= 6 && c <= 8 ? false : Math.abs(r - 7) + Math.abs(c - 7) === 2).toBe(true)
    }
  })

  it('keeps the ring, the columns and the bases apart', () => {
    const ring = new Set(RING.map(key))
    for (const col of HOME_COLUMN) for (const cell of col) expect(ring.has(key(cell))).toBe(false)
    const all = [...RING, ...HOME_COLUMN.flat()].map(key)
    expect(new Set(all).size).toBe(all.length)
  })

  it('places a token for every progress value, distinct for different tokens in the base and at home', () => {
    for (let seat = 0; seat < 4; seat++) {
      const base = [0, 1, 2, 3].map(t => tokenPoint(seat, BASE, t))
      expect(new Set(base.map(p => `${p.x},${p.y}`)).size).toBe(4)
      const home = [0, 1, 2, 3].map(t => tokenPoint(seat, HOME, t))
      expect(new Set(home.map(p => `${p.x},${p.y}`)).size).toBe(4)
      for (let p = 0; p <= 55; p++) {
        const pt = tokenPoint(seat, p, 0)
        expect(Number.isFinite(pt.x) && Number.isFinite(pt.y)).toBe(true)
        expect(pt.zone).toBe(p <= 50 ? 'ring' : 'column')
      }
    }
    expect(BASE_SLOTS).toHaveLength(4)
  })

  it('draws a seat’s progress 0 on its start square', () => {
    expect(tokenPoint(0, 0)).toMatchObject({ x: 1.5, y: 6.5 })
    expect(tokenPoint(2, 0)).toMatchObject({ x: 13.5, y: 8.5 })
  })

  it('spreads tokens that share a square, and leaves the rest where they are', () => {
    const a = tokenPoint(0, 4, 0)
    const b = tokenPoint(1, 30, 0)
    const out = spread([a, a, b])
    expect(out[0]).not.toEqual(out[1])
    expect(out[2]).toEqual({ x: b.x, y: b.y })
    const base = tokenPoint(0, BASE, 0)
    expect(spread([base, base])[0]).toEqual({ x: base.x, y: base.y })
  })
})
