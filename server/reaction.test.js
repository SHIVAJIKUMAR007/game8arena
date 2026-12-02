import { afterEach, describe, expect, it } from 'vitest'
import {
  ATTEMPTS, DELAY_MAX_MS, DELAY_MIN_MS, MAX_PLAYERS, PENALTY_MS, READY_MS, RESPONSE_MS, RESULT_MS, createReaction, rank, summarize,
} from './reaction.js'
import { createHub } from './hub.js'

const two = [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bob' }]
const make = (players = two, random = () => 0.5) => createReaction({ players, random, now: 0 })

/** Moves past the countdown into the next attempt and returns when it started. */
function nextRound(g, t) {
  const at = t + (g.phase === 'ready' ? READY_MS : RESULT_MS)
  g.tick(at)
  return at
}
/** A tap of `ms`, arriving at the host after the wait and the reaction have really passed. */
const tap = (g, id, start, ms) => g.act(id, { a: 'tap', attempt: g.view(id).attempt, ms }, start + g.view(id).delay + ms + 30)

describe('summarize and rank', () => {
  it('averages with penalties for false starts and misses, and keeps the best real tap', () => {
    const s = summarize([{ kind: 'tap', ms: 200 }, { kind: 'early' }, { kind: 'tap', ms: 300 }, { kind: 'miss' }, null])
    expect(s).toEqual({ average: Math.round((200 + PENALTY_MS + 300 + PENALTY_MS) / 4), best: 200, early: 1, missed: 1 })
    expect(summarize([null, null])).toEqual({ average: null, best: null, early: 0, missed: 0 })
  })
  it('ranks by average, then best, and lets equal players share a place', () => {
    const r = rank([
      { id: 'a', average: 300, best: 250 }, { id: 'b', average: 250, best: 240 }, { id: 'c', average: 300, best: 250 }, { id: 'd', average: 300, best: 200 },
    ])
    expect(r.map(x => [x.id, x.place])).toEqual([['b', 1], ['d', 2], ['a', 3], ['c', 3]])
  })
})

describe('createReaction', () => {
  it('takes 1 to 8 players', () => {
    expect(() => createReaction({ players: [] })).toThrow()
    expect(() => createReaction({ players: Array.from({ length: MAX_PLAYERS + 1 }, (_, i) => ({ id: `${i}`, name: `P${i}` })) })).toThrow()
    expect(make([two[0]]).phase).toBe('ready')
  })

  it('gives everyone the same wait, between the limits, and hides it outside a live attempt', () => {
    const g = make(two, () => 0)
    expect(g.view('a').delay).toBe(0)
    nextRound(g, 0)
    expect(g.view('a').delay).toBe(DELAY_MIN_MS)
    expect(g.view('b').delay).toBe(DELAY_MIN_MS)
    const hi = make(two, () => 0.9999)
    nextRound(hi, 0)
    expect(hi.view('a').delay).toBeLessThanOrEqual(DELAY_MAX_MS)
  })

  it('plays five attempts and finishes with standings', () => {
    const g = make()
    let t = 0
    for (let i = 1; i <= ATTEMPTS; i++) {
      t = nextRound(g, t)
      expect(g.view('a').attempt).toBe(i)
      tap(g, 'a', t, 200 + i)
      expect(g.phase).toBe('round')
      tap(g, 'b', t, 300)
      t += 4000
      expect(g.phase).toBe(i === ATTEMPTS ? 'over' : 'result')
    }
    const v = g.view('b')
    expect(v.standings.map(s => [s.name, s.place, s.average, s.best])).toEqual([['Ann', 1, 203, 201], ['Bob', 2, 300, 300]])
  })

  it('hides other players’ times until the attempt ends', () => {
    const g = make()
    const t = nextRound(g, 0)
    tap(g, 'a', t, 250)
    expect(g.view('a').players[0].results[0]).toEqual({ kind: 'tap', ms: 250 })
    expect(g.view('b').players[0].results[0]).toEqual({ kind: 'done' })
    expect(g.view('b').players[0].average).toBeNull() // the live attempt is not in the average yet
    tap(g, 'b', t, 300)
    expect(g.view('b').players[0].results[0]).toEqual({ kind: 'tap', ms: 250 })
  })

  it('turns impossible taps into false starts and slow ones into misses', () => {
    const g = make()
    const t = nextRound(g, 0)
    const delay = g.view('a').delay
    g.act('a', { a: 'tap', attempt: 1, ms: 60 }, t + delay + 100) // faster than a human can react
    g.act('b', { a: 'tap', attempt: 1, ms: 250 }, t + 200) // reached the host before the wait was even over
    expect(g.view('a').players.map(p => p.results[0].kind)).toEqual(['early', 'early'])
    const h = make()
    const t2 = nextRound(h, 0)
    tap(h, 'a', t2, RESPONSE_MS + 1)
    expect(h.view('a').players[0].results[0]).toEqual({ kind: 'miss' })
  })

  it('records a false start or a miss sent by the device, once per attempt', () => {
    const g = make()
    const t = nextRound(g, 0)
    g.act('a', { a: 'early', attempt: 1 }, t + 100)
    tap(g, 'a', t, 200) // a second answer for the same attempt is ignored
    expect(g.view('a').players[0].results[0]).toEqual({ kind: 'early' })
    g.act('b', { a: 'miss', attempt: 1 }, t + 5000)
    expect(g.phase).toBe('result')
  })

  it('ignores answers for an old attempt and rejects bad input', () => {
    const g = make()
    const t = nextRound(g, 0)
    expect(g.act('a', { a: 'tap', attempt: 1, ms: 'fast' }, t + 9000).error).toBeTruthy()
    expect(g.act('zed', { a: 'tap', attempt: 1, ms: 200 }).error).toBeTruthy()
    expect(g.act('a', { a: 'dance' }).error).toBeTruthy()
    expect(g.act('a', { a: 'tap', attempt: 7, ms: 200 }, t + 9000)).toEqual({})
    expect(g.view('a').players[0].results[0]).toBeNull()
  })

  it('fills in a miss for anyone silent when the attempt times out', () => {
    const g = make()
    const t = nextRound(g, 0)
    tap(g, 'a', t, 220)
    g.tick(t + 1000)
    expect(g.phase).toBe('round')
    g.tick(t + DELAY_MAX_MS + 10000)
    expect(g.phase).toBe('result')
    expect(g.view('a').players[1].results[0]).toEqual({ kind: 'miss' })
  })

  it('stops waiting for a player who leaves, and ends when everyone has gone', () => {
    const g = make()
    const t = nextRound(g, 0)
    tap(g, 'a', t, 220)
    g.leave('b')
    expect(g.phase).toBe('result')
    expect(g.view('a').players[1].gone).toBe(true)
    g.leave('a')
    expect(g.phase).toBe('over')
  })
})

describe('reaction rooms in the hub', () => {
  let hub
  afterEach(() => hub?.close())

  function client() {
    const handlers = { message: [], close: [] }
    const got = []
    hub.handleConnection({ on: (e, fn) => handlers[e].push(fn), send: text => got.push(JSON.parse(text)), close: () => {} })
    return {
      got,
      say: msg => handlers.message.forEach(f => f(JSON.stringify(msg))),
      drop: () => handlers.close.forEach(f => f()),
      last: type => [...got].reverse().find(m => m.t === type),
    }
  }

  it('runs a room: solo start allowed, capacity of 8, a full game to the standings', () => {
    let clock = 0
    hub = createHub({ now: () => clock, random: () => 0 })
    const host = client()
    host.say({ t: 'create', name: 'Ann', game: 'reaction' })
    const code = host.last('joined').code
    expect(host.last('room')).toMatchObject({ game: 'reaction', limits: { attempts: ATTEMPTS, max: MAX_PLAYERS }, settings: {} })
    host.say({ t: 'settings', undercover: 3 }) // settings from another game do nothing here
    expect(host.last('room').settings).toEqual({})
    const guests = Array.from({ length: MAX_PLAYERS - 1 }, (_, i) => {
      const c = client()
      c.say({ t: 'join', code, name: `G${i}`, game: 'reaction' })
      return c
    })
    const extra = client()
    extra.say({ t: 'join', code, name: 'Late', game: 'reaction' })
    expect(extra.last('error').message).toMatch(/full/)
    guests.forEach(g => g.drop())

    host.say({ t: 'start' })
    expect(host.last('rxstate')).toMatchObject({ phase: 'ready', attempts: ATTEMPTS })
    for (let i = 1; i <= ATTEMPTS; i++) {
      clock += READY_MS + RESULT_MS
      hub.rooms.get(code).rx.tick(clock)
      const start = clock
      const { attempt, delay } = hub.rooms.get(code).rx.view(host.last('joined').id)
      clock = start + delay + 240
      host.say({ t: 'rx', a: 'tap', attempt, ms: 210 })
    }
    const end = host.last('rxstate')
    expect(end.phase).toBe('over')
    expect(end.standings[0]).toMatchObject({ name: 'Ann', average: 210, best: 210, place: 1 })
    expect(host.last('room').phase).toBe('over')
    host.say({ t: 'lobby' })
    expect(host.last('room').phase).toBe('lobby')
  })
})
