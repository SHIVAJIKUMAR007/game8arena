import { describe, expect, it } from 'vitest'
import {
  analyzeChains, apply, applyEdge, captureMoves, cloneState, createState, describeEdge, edgeCount, flipCursor, geometry,
  giveaway, greedyCapture, isDecided, isFinished, lastTurnStart, moveCursor, revert, safeMoves, undrawn, winnerOf,
} from './logic'
import { loonyEndgame } from './fixtures'

describe('geometry', () => {
  it('has 2n(n+1) lines and four distinct sides per box, shared by neighbours', () => {
    for (const n of [2, 3, 5, 7]) {
      const g = geometry(n)
      expect(g.E).toBe(edgeCount(n))
      expect(g.E).toBe(2 * n * (n + 1))
      expect(g.boxEdges).toHaveLength(n * n)
      g.boxEdges.forEach(sides => expect(new Set(sides).size).toBe(4))
      g.edgeBoxes.forEach(boxes => expect(boxes.length === 1 || boxes.length === 2).toBe(true))
      expect(g.edgeBoxes.filter(b => b.length === 1)).toHaveLength(4 * n) // the border
    }
  })
})

describe('moves and scoring', () => {
  it('closing a box scores it and keeps the turn; any other line passes the turn', () => {
    // 2×2: box 0 has lines 0 (top), 2 (bottom), 6 (left), 7 (right).
    let s = createState(2)
    ;({ state: s } = applyEdge(s, 0))
    expect(s.turn).toBe(2)
    ;({ state: s } = applyEdge(s, 2))
    ;({ state: s } = applyEdge(s, 6))
    expect(s.turn).toBe(2)
    expect(captureMoves(s)).toEqual([7])
    const r = applyEdge(s, 7)
    expect(r.completed).toBe(1)
    expect(r.state.turn).toBe(2) // player 2 drew it, so player 2 goes again
    expect(r.state.score).toEqual([0, 0, 1])
    expect(r.state.boxes[0]).toBe(2)
  })

  it('one line can close two boxes at once', () => {
    const s = createState(2, [0, 2, 6, 1, 3, 8])
    expect(captureMoves(s)).toEqual([7])
    const r = applyEdge(s, 7)
    expect(r.completed).toBe(2)
    expect(r.state.score[1]).toBe(2)
  })

  it('applyEdge is pure and rejects drawn or unknown lines', () => {
    const s = createState(3, [0])
    expect(applyEdge(s, 0).illegal).toBe(true)
    expect(applyEdge(s, 999).illegal).toBe(true)
    expect(applyEdge(s, 1.5).illegal).toBe(true)
    const before = JSON.stringify(s)
    applyEdge(s, 5)
    expect(JSON.stringify(s)).toBe(before)
  })

  it('revert undoes apply exactly, including captures and the turn', () => {
    const s = createState(2, [0, 2, 6, 1, 3, 8])
    const snap = JSON.stringify(s)
    const who = s.turn
    const done = apply(s, 7)
    expect(done).toBe(2)
    revert(s, 7, done, who)
    expect(JSON.stringify(s)).toBe(snap)
  })

  it('knows when a game is over, decided, and who won', () => {
    const s = createState(3)
    expect(isFinished(s)).toBe(false)
    s.score = [0, 5, 1]
    expect(isDecided(s)).toBe(true) // 5 of 9 is more than half
    expect(isFinished(s)).toBe(false)
    expect(winnerOf(s)).toBe(1)
    s.score = [0, 4, 4]
    expect(isDecided(s)).toBe(false)
    expect(winnerOf(s)).toBe(0)
  })
})

describe('safe lines, giveaways and capturing', () => {
  it('a safe line leaves every box it touches with two sides or fewer', () => {
    const s = createState(2, [0, 2]) // box 0 has two sides
    const safe = safeMoves(s)
    expect(safe).not.toContain(6)
    expect(safe).not.toContain(7)
    expect(safe).toContain(8)
    expect(undrawn(s)).toHaveLength(10)
  })

  it('giveaway counts what the opponent can grab straight away', () => {
    const s = createState(2, [0, 2]) // box 0 has two sides; drawing a third offers it
    expect(giveaway(s, 6)).toBe(1)
    expect(giveaway(s, 8)).toBe(0)
    const ready = createState(2, [0, 2, 6])
    expect(giveaway(ready, 7)).toBe(0) // taking a box is not a giveaway
  })

  it('greedyCapture takes a whole chain', () => {
    const s = createState(2, [0, 2, 6, 3, 8]) // box 0 has 3 sides, box 1 has 3 sides after box 0 closes
    const c = cloneState(s)
    expect(greedyCapture(c)).toBeGreaterThanOrEqual(1)
    expect(captureMoves(c)).toEqual([])
  })
})

describe('chain counting', () => {
  it('finds single-box chains around an empty board', () => {
    const border = geometry(3).edgeBoxes.map((b, e) => (b.length === 1 ? e : -1)).filter(e => e >= 0)
    const s = createState(3, border)
    expect(analyzeChains(s)).toEqual({ chains: [1, 1, 1, 1], loops: [] })
  })

  it('finds a closed loop', () => {
    const border = geometry(2).edgeBoxes.map((b, e) => (b.length === 1 ? e : -1)).filter(e => e >= 0)
    expect(analyzeChains(createState(2, border))).toEqual({ chains: [], loops: [4] })
  })

  it('separates a long chain from a loop', () => {
    const s = createState(3, loonyEndgame())
    expect(analyzeChains(s)).toEqual({ chains: [3, 1], loops: [4] })
  })
})

describe('keyboard cursor', () => {
  it('moves along a row of lines, steps down a column, and flips between line kinds', () => {
    const n = 3
    expect(moveCursor(n, 0, 1, 0)).toBe(1)
    expect(moveCursor(n, 1, -1, 0)).toBe(0)
    expect(moveCursor(n, 0, 0, 1)).toBe(n) // the horizontal line below
    expect(moveCursor(n, 0, 0, -1)).toBe(0) // nothing above: stays
    const v = flipCursor(n, 0)
    expect(geometry(n).pos[v].type).toBe('v')
    expect(geometry(n).pos[flipCursor(n, v)].type).toBe('h')
  })

  it('every line can be reached with the arrows and the flip key', () => {
    const n = 3
    const seen = new Set([0])
    const queue = [0]
    while (queue.length) {
      const e = queue.pop()
      for (const next of [moveCursor(n, e, 1, 0), moveCursor(n, e, -1, 0), moveCursor(n, e, 0, 1), moveCursor(n, e, 0, -1), flipCursor(n, e)]) {
        if (!seen.has(next)) { seen.add(next); queue.push(next) }
      }
    }
    expect(seen.size).toBe(edgeCount(n))
  })

  it('describes a line for screen readers', () => {
    expect(describeEdge(2, 0, createState(2))).toMatch(/horizontal line.*open/)
    expect(describeEdge(2, 6, createState(2, [6]))).toMatch(/vertical line.*drawn/)
  })
})

describe('undo history', () => {
  const h = (...players) => players.map(player => ({ state: { player }, player }))
  it('finds where the last turn began', () => {
    expect(lastTurnStart([])).toBe(-1)
    expect(lastTurnStart(h(1, 2, 2))).toBe(1)
    expect(lastTurnStart(h(1, 1, 2, 2), 2)).toBe(0)
    expect(lastTurnStart(h(1, 2, 1, 2), 2)).toBe(2)
    expect(lastTurnStart(h(2, 2), 2)).toBe(-1)
  })
})
