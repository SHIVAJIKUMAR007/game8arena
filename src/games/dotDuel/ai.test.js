import { describe, expect, it } from 'vitest'
import { createRng } from '../../platform/rng'
import { chooseMove, exactMoves, exactValue, hardCapture, SEARCH_LIMIT, suggestMove } from './ai'
import {
  applyEdge, captureMoves, createState, geometry, giveaway, isFinished, safeMoves, undrawn, winnerOf,
} from './logic'
import { loonyEndgame } from './fixtures'

/** A seeded position reached by `plies` random safe lines (so no box has more than two sides). */
function openingPosition(n, plies, seed) {
  const rng = createRng(seed)
  let s = createState(n)
  for (let i = 0; i < plies; i++) {
    const safe = safeMoves(s)
    if (!safe.length) break
    s = applyEdge(s, rng.pick(safe)).state
  }
  return s
}

/** Random safe lines until none are left: the moment somebody has to open a chain. */
const runOutOfSafe = (n, seed) => openingPosition(n, 999, seed)

const allBut = (n, ...skip) => geometry(n).edgeBoxes.map((_, e) => e).filter(e => !skip.includes(e))

describe('exact search', () => {
  it('values simple endings', () => {
    expect(exactValue(createState(2, allBut(2, 7)))).toBe(2) // one line closes two boxes
    expect(exactValue(createState(2, allBut(2)))).toBe(0)
    expect(exactValue(createState(7))).toBeNull() // too big to solve
  })

  it('ranks the move that closes two boxes first', () => {
    const moves = exactMoves(createState(2, allBut(2, 7, 11)))
    expect(moves.map(m => m.edge).sort((a, b) => a - b)).toEqual([7, 11])
    expect(moves[0].value).toBeGreaterThanOrEqual(moves[1].value)
  })

  it('a position of 16 lines or fewer is searched, a bigger one is not', () => {
    expect(exactMoves(createState(3))).toBeNull()
    expect(SEARCH_LIMIT).toBe(16)
  })
})

describe('computer players never give a box away when they can avoid it', () => {
  for (const tier of ['easy', 'medium', 'hard']) {
    it(`${tier} plays a safe line when the position has one`, () => {
      for (let seed = 0; seed < 40; seed++) {
        const s = openingPosition(4, 4 + (seed % 5), `open:${seed}`) // 40 lines, so more than 16 remain: no exact search
        expect(undrawn(s).length).toBeGreaterThan(SEARCH_LIMIT)
        expect(captureMoves(s)).toEqual([])
        const e = chooseMove(s, tier, createRng(`ai:${tier}:${seed}`))
        expect(safeMoves(s)).toContain(e)
        expect(captureMoves(applyEdge(s, e).state)).toEqual([])
      }
    })
  }

  it('medium and hard take a box that is on offer', () => {
    const s = createState(4, [0, 4, 20]) // box 0 has three sides; its missing side is line 21
    for (const tier of ['medium', 'hard']) expect(chooseMove(s, tier, createRng(tier))).toBe(21)
  })

  it('easy takes a box most of the time, but not always', () => {
    const s = createState(4, [0, 4, 20])
    const picks = Array.from({ length: 60 }, (_, i) => chooseMove(s, 'easy', createRng(`e${i}`)))
    const takes = picks.filter(e => e === 21).length
    expect(takes).toBeGreaterThan(30)
    expect(takes).toBeLessThan(60)
  })

  it('when no safe line is left, medium opens the cheapest chain', () => {
    let checked = 0
    for (let seed = 0; seed < 25; seed++) {
      const s = runOutOfSafe(4, `forced:${seed}`)
      if (!undrawn(s).length || captureMoves(s).length) continue
      expect(safeMoves(s)).toEqual([])
      const cheapest = Math.min(...undrawn(s).map(e => giveaway(s, e)))
      expect(giveaway(s, chooseMove(s, 'medium', createRng(`m${seed}`)))).toBe(cheapest)
      checked++
    }
    expect(checked).toBeGreaterThan(10)
  })

  it('chooseMove is deterministic for the same rng seed and returns -1 on a full board', () => {
    const s = openingPosition(5, 6, 'det')
    expect(chooseMove(s, 'hard', createRng('x'))).toBe(chooseMove(s, 'hard', createRng('x')))
    expect(chooseMove(createState(2, allBut(2)), 'hard')).toBe(-1)
  })
})

describe('hard endgame play', () => {
  it('double-deals at the end of a chain when the rest is long chains and loops', () => {
    const s = createState(3, loonyEndgame())
    expect(captureMoves(s)).toHaveLength(1)
    const f = hardCapture(s, captureMoves(s))
    // Not a line that scores: it is the far line of the last two boxes (box 1's top).
    expect(f).toBe(1)
    expect(applyEdge(s, f).completed).toBe(0)
  })

  it('just takes the box when short chains remain, so keeping control would not pay', () => {
    const s = createState(3, loonyEndgame().filter(e => e !== 2)) // box 2 loses a side: the right column is no longer a plain chain
    expect(captureMoves(s)).toContain(hardCapture(s, captureMoves(s)))
  })

  it('suggestMove explains a plain capture and has nothing to say on a full board', () => {
    const hint = suggestMove(createState(2, allBut(2, 7)))
    expect(hint.edge).toBe(7)
    expect(hint.text).toMatch(/completes 2 boxes/)
    expect(suggestMove(createState(2, allBut(2)))).toBeNull()
  })
})

/** Plays a whole game between two choosers. Returns 1, 2 or 0 (a draw). */
function playGame(n, chooser1, chooser2, seed) {
  const rng = createRng(seed)
  let s = createState(n)
  let guard = 0
  while (!isFinished(s) && guard++ < 200) {
    const pick = s.turn === 1 ? chooser1 : chooser2
    s = applyEdge(s, pick(s, rng)).state
  }
  return winnerOf(s)
}
const random = (s, rng) => rng.pick(undrawn(s))
const bot = tier => (s, rng) => chooseMove(s, tier, rng)

describe('strength', () => {
  it('the hard computer beats a random player, playing first and second', () => {
    let wins = 0
    for (let g = 0; g < 8; g++) {
      const hardFirst = g % 2 === 0
      const w = hardFirst ? playGame(3, bot('hard'), random, `h${g}`) : playGame(3, random, bot('hard'), `h${g}`)
      if (w === (hardFirst ? 1 : 2)) wins++
    }
    expect(wins).toBe(8)
  }, 60000)

  it('medium and easy also beat a random player more often than not', () => {
    for (const tier of ['medium', 'easy']) {
      let wins = 0
      const games = 24
      for (let g = 0; g < games; g++) {
        const first = g % 2 === 0
        const w = first ? playGame(4, bot(tier), random, `${tier}${g}`) : playGame(4, random, bot(tier), `${tier}${g}`)
        if (w === (first ? 1 : 2)) wins++
      }
      expect(wins, tier).toBeGreaterThan(games / 2)
    }
  }, 60000)

  it('hard is at least as strong as medium', () => {
    let hard = 0
    let medium = 0
    for (let g = 0; g < 6; g++) {
      const hardFirst = g % 2 === 0
      const w = hardFirst ? playGame(3, bot('hard'), bot('medium'), `hm${g}`) : playGame(3, bot('medium'), bot('hard'), `hm${g}`)
      if (w === (hardFirst ? 1 : 2)) hard++
      else if (w !== 0) medium++
    }
    expect(hard).toBeGreaterThanOrEqual(medium)
    expect(hard).toBeGreaterThan(0)
  }, 60000)
})
