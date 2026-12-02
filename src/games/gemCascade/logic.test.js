import { describe, expect, it } from 'vitest'
import {
  BOMB, applySwap, findGroups, findMoves, hasMatch, isLegalSwap, reshuffle, specialFor, startGame,
} from './logic'

// Build a small board from rows of characters: digits are colours, '.' is empty, '#' is stone,
// a lowercase letter a–f is that colour (0–5) frozen in ice, 'B' a colour bomb, 'R'/'C' a red row/column blaster.
function board(rows) {
  const n = rows.length
  let id = 1
  const cells = rows.join('').split('').map(ch => {
    if (ch === '#') return { gem: null, ice: false, stone: true }
    if (ch === '.') return { gem: null, ice: false, stone: false }
    if (ch === 'B') return { gem: { id: id++, color: BOMB, special: 'bomb' }, ice: false, stone: false }
    if (ch === 'R' || ch === 'C') return { gem: { id: id++, color: 0, special: ch === 'R' ? 'row' : 'col' }, ice: false, stone: false }
    if (/[a-f]/.test(ch)) return { gem: { id: id++, color: ch.charCodeAt(0) - 97, special: null }, ice: true, stone: false }
    return { gem: { id: id++, color: Number(ch), special: null }, ice: false, stone: false }
  })
  return { n, cells, nextId: id }
}
const state = (rows, goal = { type: 'collect', color: 0, need: 99 }, colors = 4) => {
  const b = board(rows)
  return startGame({ id: 't', seed: 'test', level: 1, n: b.n, colors, cells: b.cells, goal, moves: 10, difficulty: 0, nextId: b.nextId, refills: 0, shuffles: 0 })
}

describe('matching', () => {
  it('finds lines of three or more, across and down', () => {
    const { cells, n } = board(['0001', '1213', '1321', '1232'])
    expect(hasMatch(cells, n)).toBe(true)
    const groups = findGroups(cells, n)
    expect(groups.map(g => g.cells.size).sort()).toEqual([3, 3])
  })

  it('joins an L into one group and picks the right special', () => {
    const { cells, n } = board(['00012', '01223', '01334', '23441', '34112'])
    const [g] = findGroups(cells, n)
    expect(g.cells.size).toBe(5)
    expect(specialFor(g)).toBe('row')
    const line4 = findGroups(board(['0000', '1212', '2121', '1212']).cells, 4)[0]
    expect(specialFor(line4)).toBe('row')
    const down4 = findGroups(board(['0121', '0212', '0121', '0212']).cells, 4)[0]
    expect(specialFor(down4)).toBe('col')
    const five = findGroups(board(['00000', '12121', '21212', '12121', '21212']).cells, 5)[0]
    expect(specialFor(five)).toBe('bomb')
    expect(specialFor(findGroups(board(['000', '121', '212']).cells, 3)[0])).toBeNull()
  })
})

describe('swapping', () => {
  const rows = ['0102', '1213', '3021', '1232']

  it('only allows adjacent movable swaps that make a match', () => {
    const { cells, n } = board(rows)
    expect(isLegalSwap(cells, n, 1, 5)).toBe(true) // row 1 becomes 1 1 1 3
    expect(isLegalSwap(cells, n, 0, 5)).toBe(false) // diagonal
    expect(isLegalSwap(cells, n, 14, 15)).toBe(false) // no match
  })

  it('frozen gems and stones never move', () => {
    const { cells, n } = board(['0a0', '121', '212'])
    expect(isLegalSwap(cells, n, 1, 4)).toBe(false)
    const s = board(['0#0', '101', '212'])
    expect(isLegalSwap(s.cells, s.n, 1, 4)).toBe(false)
  })

  it('a non-matching swap bounces and does not use a move', () => {
    const s = state(rows)
    const r = applySwap(s, 14, 15)
    expect(r.ok).toBe(false)
    expect(applySwap(s, 0, 10)).toBeNull()
  })

  it('a match clears, gems fall, new ones drop in and the goal counts', () => {
    const s = state(['1011', '0202', '2323', '3232'])
    const r = applySwap(s, 1, 5) // row 1 becomes 0 0 0 2
    expect(r.ok).toBe(true)
    expect(r.state.done).toBeGreaterThanOrEqual(3)
    expect(r.state.movesLeft).toBe(9)
    expect(r.steps.length).toBeGreaterThan(0)
    expect(r.state.cells.every(c => c.stone || c.gem)).toBe(true)
    expect(hasMatch(r.state.cells, s.n)).toBe(false)
  })

  it('is deterministic: the same swap on the same state gives the same board', () => {
    const s = state(['1011', '0202', '2323', '3232'])
    const a = applySwap(s, 0, 1), b = applySwap(s, 0, 1)
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})

describe('specials and obstacles', () => {
  it('a line of four makes a row blaster where the gem was moved', () => {
    const s = state(['0010', '1201', '2312', '3123'])
    const r = applySwap(s, 6, 2) // the red under column 2 moves up: row 0 reads 0 0 0 0
    expect(r.ok).toBe(true)
    expect(r.steps[0].created).toEqual([expect.objectContaining({ i: 2, special: 'row' })])
    expect(r.state.cells.find(c => c.gem?.special === 'row')).toBeTruthy()
  })

  it('a colour bomb swapped with a gem clears every gem of that colour', () => {
    const s = state(['B123', '1231', '2312', '3123'], { type: 'collect', color: 1, need: 99 })
    const r = applySwap(s, 0, 1)
    expect(r.ok).toBe(true)
    expect(r.totals.collected[1]).toBe(5)
    expect(r.state.done).toBeGreaterThanOrEqual(5)
  })

  it('a row blaster caught in a match clears its row and breaks stone in the way', () => {
    const s = state(['0123', '1R00', '2#31', '3123'], { type: 'stone', need: 1 })
    const r = applySwap(s, 0, 4) // the red drops into row 1: 0 R 0 0 is four reds, blaster included
    expect(r.ok).toBe(true)
    expect(r.steps[0].blasts).toEqual([expect.objectContaining({ dir: 'row' })])
    expect(r.totals.stone).toBeGreaterThanOrEqual(1)
    expect(r.state.done).toBe(1)
  })

  it('matching a frozen gem breaks its ice', () => {
    const s = state(['1a00', '0123', '2312', '3123'], { type: 'ice', need: 1 })
    const r = applySwap(s, 4, 0) // the red below moves up: 0 a(0) 0 0
    expect(r.ok).toBe(true)
    expect(r.totals.ice).toBe(1)
    expect(r.state.cells[1].ice).toBe(false)
    expect(r.state.done).toBe(1)
  })
})

describe('no-move boards', () => {
  it('reshuffles into a board with a legal move and no match, keeping every gem', () => {
    const { cells, n } = board(['0123', '1230', '2301', '3012'])
    expect(findMoves(cells, n)).toHaveLength(0)
    const out = reshuffle(cells, n, { seed: 'x', shuffles: 0, colors: 4 })
    expect(findMoves(out, n).length).toBeGreaterThan(0)
    expect(hasMatch(out, n)).toBe(false)
    expect(out.map(c => c.gem.id).sort((a, b) => a - b)).toEqual(cells.map(c => c.gem.id).sort((a, b) => a - b))
    expect(reshuffle(cells, n, { seed: 'x', shuffles: 0, colors: 4 })).toEqual(out)
  })
})
