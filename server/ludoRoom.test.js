import { afterEach, describe, expect, it } from 'vitest'
import { createHub } from './hub.js'

function client(hub) {
  const handlers = { message: [], close: [] }
  const got = []
  hub.handleConnection({ on: (e, fn) => handlers[e].push(fn), send: t => got.push(JSON.parse(t)), close: () => handlers.close.forEach(f => f()) })
  return {
    got,
    say: msg => handlers.message.forEach(f => f(JSON.stringify(msg))),
    drop: () => handlers.close.forEach(f => f()),
    last: type => [...got].reverse().find(m => m.t === type),
  }
}

let hub
afterEach(() => hub?.close())

function host(opts) {
  hub = createHub(opts)
  const h = client(hub)
  h.say({ t: 'create', name: 'Ann', game: 'ludo' })
  return h
}
const join = (h, name) => {
  const c = client(hub)
  c.say({ t: 'join', code: h.last('joined').code, name, game: 'ludo' })
  return c
}

describe('Four Corners Ludo rooms', () => {
  it('makes a room with no computer players and tells the host how many fit', () => {
    const h = host()
    expect(h.last('room')).toMatchObject({ game: 'ludo', settings: { bots: 0 }, limits: { min: 2, max: 4, maxBots: 3 } })
  })

  it('needs two seats: one person alone must add a computer first', () => {
    const h = host()
    h.say({ t: 'start' })
    expect(h.last('error').message).toMatch(/at least two players/)
    h.say({ t: 'settings', bots: 1 })
    expect(h.last('room').settings.bots).toBe(1)
    h.say({ t: 'start' })
    expect(h.last('room').phase).toBe('game')
    const state = h.last('lstate')
    expect(state.seats.map(s => [s.name, s.bot])).toEqual([['Ann', false], ['Computer 1', true]])
    expect(state.seats.map(s => s.color)).toEqual(['red', 'yellow'])
  })

  it('keeps people plus computers to four seats, and people take seats before computers', () => {
    const h = host()
    h.say({ t: 'settings', bots: 9 })
    expect(h.last('room').settings.bots).toBe(3)
    join(h, 'Bob')
    expect(h.last('room')).toMatchObject({ settings: { bots: 2 }, limits: { maxBots: 2 } })
    join(h, 'Cy')
    join(h, 'Di')
    expect(h.last('room').settings.bots).toBe(0)
    const fifth = join(h, 'Ed')
    expect(fifth.last('error').message).toMatch(/full/)
  })

  it('only the host sets computer players', () => {
    const h = host()
    const g = join(h, 'Bob')
    g.say({ t: 'settings', bots: 2 })
    expect(h.last('room').settings.bots).toBe(0)
  })

  it('lets a person roll and move, and rejects someone else’s roll', () => {
    const h = host({ random: () => 0.99 }) // every die shows 6, and the first turn goes to the last seat
    const g = join(h, 'Bob')
    h.say({ t: 'start' })
    const first = h.last('lstate').turnId
    const [mover, other] = first === h.last('joined').id ? [h, g] : [g, h]
    other.say({ t: 'ludo', a: 'roll' })
    expect(other.last('error').message).toMatch(/not your turn/)
    mover.say({ t: 'ludo', a: 'roll' })
    expect(other.last('lstate').dice).toBe(6)
    expect(mover.last('lstate').legal).toEqual([0, 1, 2, 3])
    expect(other.last('lstate').legal).toEqual([])
    mover.say({ t: 'ludo', a: 'move', token: 1 })
    expect(other.last('lstate').seats.find(s => s.id === first).tokens).toEqual([-1, 0, -1, -1])
  })

  it('a computer takes over a seat when its player leaves', () => {
    const h = host()
    const g = join(h, 'Bob')
    h.say({ t: 'start' })
    g.drop()
    const seats = h.last('lstate').seats
    expect(seats.find(s => s.name === 'Bob')).toMatchObject({ gone: true, bot: true })
    expect(h.last('room').players).toHaveLength(1)
  })

  it('returns to the lobby after the game, with computer players kept', () => {
    const h = host()
    h.say({ t: 'settings', bots: 1 })
    h.say({ t: 'start' })
    h.say({ t: 'lobby' }) // only after a game is over: ignored mid-game
    expect(h.last('room').phase).toBe('game')
    expect(h.last('room').settings.bots).toBe(1)
  })
})
