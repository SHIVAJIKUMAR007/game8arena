import { describe, expect, it } from 'vitest'
import { EMPTY, FILLED, UNKNOWN, cluesFor, lineClue, nextDeduction, solveGrid, solveLine } from './solver'
import { ART, artSolution } from './art'

const U = UNKNOWN, F = FILLED, E = EMPTY
const blank = n => new Array(n).fill(U)

describe('clues', () => {
  it('counts runs of filled cells, in order', () => {
    expect(lineClue([1, 1, 1, 0, 1])).toEqual([3, 1])
    expect(lineClue([0, 0, 0])).toEqual([])
    expect(lineClue([1, 0, 1, 0, 1])).toEqual([1, 1, 1])
  })

  it('builds row and column clues for a grid', () => {
    // 3×3:  # # .
    //       . # .
    //       # # #
    const s = [1, 1, 0, 0, 1, 0, 1, 1, 1]
    expect(cluesFor(s, 3)).toEqual({ rows: [[2], [1], [3]], cols: [[1, 1], [3], [1]] })
  })
})

describe('line solver', () => {
  it('a clue that fills the line fills it', () => {
    expect(solveLine([5], blank(5))).toEqual([F, F, F, F, F])
    expect(solveLine([2, 2], blank(5))).toEqual([F, F, E, F, F])
  })

  it('an empty clue empties the line', () => {
    expect(solveLine([], blank(4))).toEqual([E, E, E, E])
  })

  it('finds the overlap of a long run', () => {
    // a run of 4 in 6 cells always covers the middle two
    expect(solveLine([4], blank(6))).toEqual([U, U, F, F, U, U])
  })

  it('uses known cells: a filled edge pins the run', () => {
    expect(solveLine([3], [F, U, U, U, U])).toEqual([F, F, F, E, E])
  })

  it('a known gap splits the room', () => {
    // [3] cannot fit left of the gap, so it sits in the right part
    expect(solveLine([3], [U, U, E, U, U, U])).toEqual([E, E, E, F, F, F])
  })

  it('leaves undecided cells alone and reports impossible lines', () => {
    expect(solveLine([1], blank(3))).toEqual([U, U, U])
    expect(solveLine([3], [U, E, U, U])).toBeNull()
    expect(solveLine([1], [F, U, F])).toBeNull()
  })
})

describe('grid solver', () => {
  it('solves a small picture with line logic alone', () => {
    const s = [0, 1, 0, 1, 1, 1, 0, 1, 0] // a plus
    const r = solveGrid(cluesFor(s, 3), 3)
    expect(r.solved).toBe(true)
    expect(r.grid.map(v => (v === F ? 1 : 0))).toEqual(s)
  })

  it('stops where a picture needs a guess', () => {
    // two diagonals have the same clues: no line can decide
    const s = [1, 0, 0, 1]
    const r = solveGrid(cluesFor(s, 2), 2)
    expect(r.solved).toBe(false)
    expect(r.contradiction).toBe(false)
    expect(nextDeduction(cluesFor(s, 2), 2, r.grid)).toBeNull()
  })

  it('every curated picture is square and solvable by line logic', () => {
    for (const art of ART) {
      const n = art.rows.length
      expect(art.rows.every(row => row.length === n), art.id).toBe(true)
      const s = artSolution(art)
      const r = solveGrid(cluesFor(s, n), n)
      expect(r.solved, art.id).toBe(true)
      expect(r.grid.map(v => (v === F ? 1 : 0)), art.id).toEqual(s)
    }
  })

  it('next deduction prefers a filled square and names its line', () => {
    const clues = cluesFor([1, 1, 1, 0, 0, 0, 0, 0, 0], 3)
    const d = nextDeduction(clues, 3, blank(9))
    expect(d).toEqual({ cell: 0, value: F, line: { type: 'row', index: 0 } })
  })
})
