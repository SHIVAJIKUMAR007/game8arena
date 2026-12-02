import { describe, expect, it } from 'vitest'
import {
  BASE, BOT_MOVE_MS, BOT_ROLL_MS, HOME, PASS_MS, START, STARS, TRACK, TURN_SECONDS, capturesAt, chooseToken, clampBots, createLudo, landing, legalTokens,
  maxBots, seatsFor, trackSquare,
} from './ludo.js'
import { createRng } from '../src/platform/rng.js'

const people = n => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }))
const bots = n => people(n).map(p => ({ ...p, bot: true }))
/** A random() that makes the dice show the given numbers in order (then 1s). */
const dice = (...rolls) => {
  let i = 0
  return () => ((rolls[i++] ?? 1) - 0.5) / 6
}
/** A game where it is p0's turn and the dice are scripted. */
const game = (n, tokens, rolls = [], extra = {}) => createLudo({ players: people(n), random: dice(...rolls), tokens, turn: 0, turnSeconds: 0, ...extra })

describe('geometry and move rules', () => {
  it('lays seats out opposite each other for two players', () => {
    expect(seatsFor(2)).toEqual([0, 2])
    expect(seatsFor(3)).toEqual([0, 1, 2])
    expect(seatsFor(4)).toEqual([0, 1, 2, 3])
  })

  it('maps progress to ring squares, offset by each seat’s start', () => {
    expect(trackSquare(0, 0)).toBe(0)
    expect(trackSquare(1, 0)).toBe(13)
    expect(trackSquare(3, 50)).toBe((39 + 50) % TRACK)
    expect(trackSquare(0, BASE)).toBe(-1)
    expect(trackSquare(0, 51)).toBe(-1) // the home column is off the ring
    expect(STARS).toEqual(expect.arrayContaining(START))
  })

  it('needs a 6 to leave the base and the exact roll to finish', () => {
    expect(legalTokens([BASE, BASE, BASE, BASE], 5)).toEqual([])
    expect(legalTokens([BASE, 10, BASE, HOME], 6)).toEqual([0, 1, 2])
    expect(legalTokens([54, 55, 20, HOME], 2)).toEqual([0, 2]) // 54+2 is exactly 56; 55+2 overshoots
    expect(legalTokens([55, 55, HOME, HOME], 2)).toEqual([])
    expect(landing(BASE, 6)).toBe(0)
    expect(landing(10, 4)).toBe(14)
  })

  it('captures an opponent on an ordinary square but never on a star or in the home column', () => {
    const ordinary = (10 - START[2] + TRACK) % TRACK // seat 2's progress for ring square 10
    const star = (8 - START[2] + TRACK) % TRACK // ...and for ring square 8, a star
    expect(trackSquare(2, ordinary)).toBe(10)
    expect(trackSquare(2, star)).toBe(8)
    const seats = [{ seat: 0, tokens: [7, BASE, BASE, BASE] }, { seat: 2, tokens: [ordinary, star, BASE, BASE] }]
    expect(capturesAt(seats, 0, 10)).toEqual([{ seat: 2, token: 0 }])
    expect(capturesAt(seats, 0, 8)).toEqual([])
    expect(capturesAt(seats, 0, 52)).toEqual([])
  })
})

describe('a game of Ludo', () => {
  it('starts with every token in the base and the roll phase open', () => {
    const g = game(2)
    const v = g.view('p0')
    expect(v).toMatchObject({ phase: 'roll', turnId: 'p0', youId: 'p0', winnerId: null })
    expect(v.seats.map(s => s.color)).toEqual(['red', 'yellow'])
    expect(v.seats.every(s => s.tokens.every(p => p === BASE))).toBe(true)
  })

  it('rejects out-of-turn and out-of-order actions', () => {
    const g = game(2, null, [3])
    expect(g.act('p1', { a: 'roll' }).error).toMatch(/not your turn/)
    expect(g.act('p0', { a: 'move', token: 0 }).error).toMatch(/Roll the dice first/)
    expect(g.act('zzz', { a: 'roll' }).error).toMatch(/not in this game/)
    expect(g.act('p0', { a: 'fly' }).error).toMatch(/Unknown/)
    expect(g.act('p0', { a: 'roll' })).toEqual({})
    expect(g.act('p0', { a: 'roll' }).error).toMatch(/Pick a token/)
  })

  it('passes the turn when nothing can move, after a pause', () => {
    const g = game(2, null, [3])
    g.act('p0', { a: 'roll' }, 0)
    expect(g.view('p0').legal).toEqual([])
    g.tick(PASS_MS - 1)
    expect(g.view('p0').turnId).toBe('p0')
    g.tick(PASS_MS)
    expect(g.view('p0')).toMatchObject({ turnId: 'p1', phase: 'roll' })
    expect(g.view('p0').event.kind).toBe('pass')
  })

  it('a 6 brings a token out and the mover rolls again; any other roll passes the turn', () => {
    const g = game(2, null, [6, 4])
    g.act('p0', { a: 'roll' })
    expect(g.view('p0').legal).toEqual([0, 1, 2, 3])
    expect(g.view('p1').legal).toEqual([]) // only the mover sees legal moves
    g.act('p0', { a: 'move', token: 2 })
    let v = g.view('p0')
    expect(v.seats[0].tokens).toEqual([BASE, BASE, 0, BASE])
    expect(v).toMatchObject({ turnId: 'p0', phase: 'roll' })
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 2 })
    v = g.view('p1')
    expect(v.seats[0].tokens[2]).toBe(4)
    expect(v.turnId).toBe('p1')
    expect(v.legal).toEqual([])
  })

  it('rejects a token that cannot move', () => {
    const g = game(2, [[0, BASE, BASE, BASE], [BASE, BASE, BASE, BASE]], [2])
    g.act('p0', { a: 'roll' })
    expect(g.act('p0', { a: 'move', token: 1 }).error).toMatch(/cannot move/)
    expect(g.act('p0', { a: 'move', token: 'x' }).error).toMatch(/cannot move/)
  })

  it('sends an opponent home on a capture, and says so', () => {
    // p0 (corner 0) has a token on square 0; p1 (corner 2) has one on ring square 2 (progress 28)
    const g = game(2, [[0, BASE, BASE, BASE], [28, BASE, BASE, BASE]], [2])
    expect(trackSquare(2, 28)).toBe(2)
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 })
    const v = g.view('p0')
    expect(v.seats[1].tokens[0]).toBe(BASE)
    expect(v.event).toMatchObject({ kind: 'capture', id: 'p0', captured: [{ id: 'p1', token: 0 }], again: true })
  })

  it('a capture earns another turn, even without a 6; an ordinary move does not', () => {
    const g = game(2, [[0, BASE, BASE, BASE], [28, BASE, BASE, BASE]], [2, 3])
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 }) // lands on square 2 and captures
    expect(g.view('p0')).toMatchObject({ turnId: 'p0', phase: 'roll' })
    g.act('p0', { a: 'roll' }) // a 3: a plain move
    g.act('p0', { a: 'move', token: 0 })
    expect(g.view('p0')).toMatchObject({ turnId: 'p1', phase: 'roll' })
    expect(g.view('p0').event.again).toBe(false)
  })

  it('a capture of several tokens on one square is still one extra turn', () => {
    const g = game(2, [[0, BASE, BASE, BASE], [28, 28, BASE, BASE]], [2])
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 })
    const v = g.view('p0')
    expect(v.event.captured).toHaveLength(2)
    expect(v.seats[1].tokens).toEqual([BASE, BASE, BASE, BASE])
    expect(v).toMatchObject({ turnId: 'p0', phase: 'roll' })
  })

  it('getting a token home earns another turn, but not the win-ending move', () => {
    const g = game(2, [[54, BASE, BASE, BASE], [BASE, BASE, BASE, BASE]], [2, 3])
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 }) // 54 + 2 = 56: home
    expect(g.view('p0').event).toMatchObject({ kind: 'move', home: true, again: true })
    expect(g.view('p0')).toMatchObject({ turnId: 'p0', phase: 'roll' })
    g.act('p0', { a: 'roll' }) // a 3 with nothing able to move passes after the pause
    g.tick(PASS_MS)
    expect(g.view('p0').turnId).toBe('p1')
  })

  it('three 6s in a row cancel the moves of the first two and end the turn', () => {
    const g = game(2, [[10, BASE, BASE, BASE], [BASE, BASE, BASE, BASE]], [6, 6, 6])
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 1 }) // a token out of the base
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 }) // 10 -> 16
    expect(g.view('p0').seats[0].tokens).toEqual([16, 0, BASE, BASE])
    g.act('p0', { a: 'roll' }) // the third 6
    const v = g.view('p0')
    expect(v.seats[0].tokens).toEqual([10, BASE, BASE, BASE]) // back to before the first 6
    expect(v.event).toMatchObject({ kind: 'triple', id: 'p0' })
    expect(v.legal).toEqual([])
    expect(g.act('p0', { a: 'move', token: 0 }).error).toMatch(/cannot move/)
    g.tick(PASS_MS)
    expect(g.view('p0')).toMatchObject({ turnId: 'p1', phase: 'roll' }) // a third 6 earns no extra turn
  })

  it('three 6s also give back a token the streak captured', () => {
    const victim = (6 - START[2] + TRACK) % TRACK // seat 2 on ring square 6
    const g = game(2, [[0, BASE, BASE, BASE], [victim, BASE, BASE, BASE]], [6, 6, 6])
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 }) // 0 -> 6: captures
    expect(g.view('p0').seats[1].tokens[0]).toBe(BASE)
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 })
    g.act('p0', { a: 'roll' })
    const v = g.view('p0')
    expect(v.seats[1].tokens[0]).toBe(victim)
    expect(v.seats[0].tokens).toEqual([0, BASE, BASE, BASE])
  })

  it('a roll that is not a 6 starts the count again', () => {
    // 6, then a 6 that earns a bonus (capture-free), then a 4, then two more 6s: never three in a row
    const g = game(2, [[10, BASE, BASE, BASE], [BASE, BASE, BASE, BASE]], [6, 6, 4, 6, 6, 2])
    const play = token => { g.act('p0', { a: 'roll' }); if (token != null) g.act('p0', { a: 'move', token }) }
    play(0) // 6: 10 -> 16
    play(0) // 6: 16 -> 22
    play(0) // 4: 22 -> 26, the turn passes
    expect(g.view('p0').turnId).toBe('p1')
    expect(g.view('p0').event.kind).not.toBe('triple')
  })

  it('a capture on a star square does not happen, so the turn passes', () => {
    const g = game(2, [[5, BASE, BASE, BASE], [(8 - START[2] + TRACK) % TRACK, BASE, BASE, BASE]], [3])
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 })
    expect(g.view('p0').turnId).toBe('p1')
  })

  it('does not capture on a star square', () => {
    const g = game(2, [[5, BASE, BASE, BASE], [(8 - START[2] + TRACK) % TRACK, BASE, BASE, BASE]], [3])
    g.act('p0', { a: 'roll' })
    g.act('p0', { a: 'move', token: 0 })
    const v = g.view('p0')
    expect(v.event.kind).toBe('move')
    expect(v.seats[1].tokens[0]).not.toBe(BASE)
  })

  it('wins when the last token lands home on an exact roll', () => {
    const g = game(2, [[HOME, HOME, HOME, 52], [BASE, BASE, BASE, BASE]], [4])
    g.act('p0', { a: 'roll' })
    expect(g.view('p0').legal).toEqual([3])
    g.act('p0', { a: 'move', token: 3 })
    const v = g.view('p0')
    expect(v).toMatchObject({ phase: 'over', winnerId: 'p0' })
    expect(v.standings[0]).toMatchObject({ id: 'p0', place: 1, home: 4 })
    expect(g.act('p0', { a: 'roll' }).error).toMatch(/over/)
  })

  it('is deterministic for the same seed', () => {
    const run = seed => {
      const g = createLudo({ players: bots(3), random: createRng(seed).next, turnSeconds: 0 })
      let t = 0
      for (let i = 0; i < 6000 && g.phase !== 'over'; i++) {
        t += 1000
        g.tick(t)
      }
      return JSON.stringify(g.view('p0'))
    }
    expect(run('ludo-a')).toBe(run('ludo-a'))
    expect(run('ludo-a')).not.toBe(run('ludo-b'))
  })

  it.each([2, 3, 4])('a %i-computer game always finishes with a winner', n => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const g = createLudo({ players: bots(n), random: createRng(`ludo-${n}-${seed}`).next, turnSeconds: 0 })
      let t = 0
      for (let i = 0; i < 30000 && g.phase !== 'over'; i++) {
        t += 1000
        g.tick(t)
      }
      const v = g.view('p0')
      expect(v.phase, `seed ${seed}`).toBe('over')
      expect(v.seats.find(s => s.id === v.winnerId).tokens.every(p => p === HOME)).toBe(true)
      expect(v.standings.map(s => s.place)).toEqual(Array.from({ length: n }, (_, i) => i + 1))
    }
  })

  it('computers wait a beat before rolling and moving', () => {
    const g = createLudo({ players: [{ id: 'a', name: 'A', bot: true }, { id: 'b', name: 'B', bot: true }], random: dice(6, 6), turnSeconds: 0, turn: 0, now: 0 })
    g.tick(BOT_ROLL_MS - 1)
    expect(g.view('a').phase).toBe('roll')
    g.tick(BOT_ROLL_MS)
    expect(g.view('a').phase).toBe('move')
    g.tick(BOT_ROLL_MS + BOT_MOVE_MS - 1)
    expect(g.view('a').phase).toBe('move')
    g.tick(BOT_ROLL_MS + BOT_MOVE_MS)
    expect(g.view('a').seats[0].tokens.some(p => p === 0)).toBe(true)
  })

  it('plays an idle person’s turn when the timer runs out', () => {
    const g = createLudo({ players: people(2), random: createRng('idle').next, turn: 0, now: 0, turnSeconds: TURN_SECONDS })
    expect(g.view('p0').left).toBe(TURN_SECONDS)
    g.tick(TURN_SECONDS * 1000 - 1)
    expect(g.view('p0').event).toBeNull()
    g.tick(TURN_SECONDS * 1000)
    expect(g.view('p0').event?.kind).toBe('roll')
  })

  it('hands a seat to the computer when a player leaves, and the game goes on', () => {
    const g = game(2, null, [], { now: 0, turnSeconds: TURN_SECONDS })
    g.leave('p0', 0)
    expect(g.view('p1').seats[0]).toMatchObject({ gone: true, bot: true })
    g.tick(BOT_ROLL_MS)
    expect(g.view('p1').event?.id).toBe('p0')
    expect(g.act('p0', { a: 'roll' }).error).toMatch(/not in this game/)
  })

  it('refuses bad setups', () => {
    expect(() => createLudo({ players: people(1) })).toThrow()
    expect(() => createLudo({ players: people(5) })).toThrow()
    expect(() => createLudo({ players: [{ id: 'x', name: 'A' }, { id: 'x', name: 'B' }] })).toThrow()
  })
})

describe('the computer player', () => {
  const seat = (s, tokens) => ({ seat: s, tokens })

  it('prefers a capture over anything else', () => {
    const victim = (14 - START[2] + TRACK) % TRACK // seat 2's progress for ring square 14
    const seats = [seat(0, [10, 30, BASE, BASE]), seat(2, [victim, BASE, BASE, BASE])]
    expect(trackSquare(2, victim)).toBe(14)
    expect(chooseToken(seats, 0, 4)).toBe(0) // 10 + 4 lands on it; the other token would reach a star
  })

  it('takes a token home before simply advancing', () => {
    expect(chooseToken([seat(0, [52, 20, BASE, BASE]), seat(2, [BASE, BASE, BASE, BASE])], 0, 4)).toBe(0)
  })

  it('brings a token out of the base on a 6 when it has nothing better', () => {
    expect(chooseToken([seat(0, [BASE, 20, BASE, BASE]), seat(2, [BASE, BASE, BASE, BASE])], 0, 6)).toBe(0)
  })

  it('moves a threatened token to safety rather than advancing another one', () => {
    const hunter = (16 - START[2] + TRACK) % TRACK // an opponent on ring square 16, four behind our token on 20
    const seats = [seat(0, [BASE, 20, 30, BASE]), seat(2, [hunter, BASE, BASE, BASE])]
    expect(trackSquare(2, hunter)).toBe(16)
    expect(chooseToken(seats, 0, 1)).toBe(1) // 20 + 1 is the star on 21
  })

  it('returns -1 when nothing can move', () => {
    expect(chooseToken([seat(0, [BASE, BASE, BASE, BASE]), seat(2, [BASE, BASE, BASE, BASE])], 0, 3)).toBe(-1)
  })
})

describe('room limits for computer players', () => {
  it('keeps people plus computers at four seats or fewer', () => {
    expect(maxBots(1)).toBe(3)
    expect(maxBots(4)).toBe(0)
    expect(clampBots(5, 2)).toBe(2)
    expect(clampBots(-1, 2)).toBe(0)
    expect(clampBots('x', 2)).toBe(0)
  })
})
