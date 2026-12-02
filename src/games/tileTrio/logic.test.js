import { describe, expect, it } from 'vitest'
import { buildCover, freeTiles, isFree, replay, returnTray } from './logic'

// Tile 2 sits half a tile off on the upper layer, over tiles 0 and 1.
const tiles = [
  { id: 0, x: 0, y: 0, z: 0 }, { id: 1, x: 2, y: 0, z: 0 }, { id: 2, x: 1, y: 0, z: 1 }, { id: 3, x: 4, y: 0, z: 0 },
]

describe('coverage', () => {
  const above = buildCover(tiles)
  it('an upper tile covers every tile it overlaps, and same-layer neighbours do not overlap', () => {
    expect(above[0]).toEqual([2])
    expect(above[1]).toEqual([2])
    expect(above[3]).toEqual([])
    expect(above[2]).toEqual([])
  })
  it('only uncovered tiles are free, and removing the cover frees the tiles beneath', () => {
    expect(freeTiles(above, new Set())).toEqual([2, 3])
    expect(isFree(above, new Set(), 0)).toBe(false)
    expect(freeTiles(above, new Set([2]))).toEqual([0, 1, 3])
  })
})

describe('tray', () => {
  const types = [0, 1, 0, 2, 0, 1, 1, 2, 2, 3, 3, 3]
  it('three of a kind clear and the tray keeps pairs together', () => {
    expect(replay(types, [0, 1, 2]).tray).toEqual([0, 2, 1])
    const m = replay(types, [0, 1, 2, 4])
    expect(m.cleared).toEqual([0, 2, 4])
    expect(m.tray).toEqual([1])
    expect(m.lastMatch).toEqual([0, 2, 4])
  })
  it('seven tiles that do not match fill the tray and end the run', () => {
    const t = [0, 1, 2, 3, 4, 5, 6, 0, 1, 2, 3, 4, 5, 6, 0, 1, 2, 3, 4, 5, 6]
    const r = replay(t, [0, 1, 2, 3, 4, 5, 6, 7])
    expect(r.full).toBe(6)
    expect(r.tray).toHaveLength(7)
    expect(replay(t, [0, 1, 2, 3, 4, 5]).full).toBe(-1)
  })
  it('a pick that completes a trio with six already held does not lose', () => {
    expect(replay([0, 1, 2, 0, 1, 2, 0], [0, 1, 2, 3, 4, 5, 6]).full).toBe(-1)
  })
  it('a full tray hands its tiles back and keeps what was cleared', () => {
    const t = [0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 5, 6, 7]
    expect(returnTray(t, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])).toEqual([0, 1, 2])
  })
})
