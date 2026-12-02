// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import LudoGame from './LudoGame'
import { describe as describeEvent } from './events'
import game from './index'
import { config } from './config'

class FakeSocket {
  static all = []
  constructor(url) {
    this.url = url
    this.readyState = 0
    this.sent = []
    FakeSocket.all.push(this)
  }
  send(text) { this.sent.push(JSON.parse(text)) }
  close() { this.readyState = 3 }
  open() { this.readyState = 1; this.onopen?.() }
  say(msg) { this.onmessage?.({ data: JSON.stringify(msg) }) }
}
const socket = () => FakeSocket.all[FakeSocket.all.length - 1]

/** Makes Math.random() return: the opening seat (0 = the first player), then dice that show the given numbers. */
function scriptRandom(first, ...rolls) {
  const values = [first, ...rolls.map(r => (r - 0.5) / 6)]
  let i = 0
  vi.spyOn(Math, 'random').mockImplementation(() => values[i++] ?? 0)
}
const tick = ms => act(() => { vi.advanceTimersByTime(ms) })

beforeEach(() => {
  FakeSocket.all = []
  vi.useFakeTimers()
  vi.stubGlobal('WebSocket', FakeSocket)
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ json: () => Promise.resolve({ ips: [], port: 8787 }) })))
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('Four Corners Ludo registration', () => {
  it('declares the room’s real 2 to 4 seat limit and is listed as a multiplayer game', () => {
    expect(game.id).toBe('ludo')
    expect(game.players).toEqual({ min: 2, max: 4 })
    expect(game.categories).toContain('Multiplayer')
    expect(config.tutorial.length).toBeGreaterThanOrEqual(4)
  })
})

describe('modes', () => {
  it('offers the computer, pass and play, and online rooms', () => {
    render(<LudoGame />)
    expect(screen.getByRole('button', { name: 'Play vs computer' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start pass and play' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Create or join a room' })).toBeTruthy()
    expect(FakeSocket.all).toHaveLength(0)
  })
})

describe('against the computer', () => {
  const start = () => {
    render(<LudoGame />)
    fireEvent.click(screen.getByRole('button', { name: 'Play vs computer' }))
  }

  it('shows the board, four tokens per seat and the player strip, with no connection', () => {
    scriptRandom(0)
    start()
    expect(screen.getByRole('group', { name: 'Ludo board' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/Your turn\. Roll the die/)
    expect(screen.getByText(/You \(you\)/)).toBeTruthy()
    expect(screen.getByText('Computer 1')).toBeTruthy()
    expect(document.querySelectorAll('.lu-token')).toHaveLength(8)
    expect(FakeSocket.all).toHaveLength(0)
  })

  it('a 6 lights up the tokens, moving one out gives another roll', () => {
    scriptRandom(0, 6)
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Roll the die' }))
    expect(screen.getByRole('status').textContent).toMatch(/Tap a glowing token/)
    const glowing = screen.getAllByRole('button', { name: /Move it/ })
    expect(glowing).toHaveLength(4)
    fireEvent.click(glowing[1])
    expect(screen.getByRole('status').textContent).toMatch(/Your turn\. Roll the die/) // a 6 gives another turn
    expect(screen.getByText(/brought token 2 out/)).toBeTruthy()
  })

  it('keyboard: R rolls and a number key moves that token', () => {
    scriptRandom(0, 6)
    start()
    fireEvent.keyDown(window, { key: 'r' })
    expect(screen.getAllByRole('button', { name: /Move it/ })).toHaveLength(4)
    fireEvent.keyDown(window, { key: '3' })
    expect(screen.getByText(/brought token 3 out/)).toBeTruthy()
  })

  it('passes the turn on its own when nothing can move, then the computer plays', () => {
    scriptRandom(0, 3, 2, 3)
    start()
    fireEvent.click(screen.getByRole('button', { name: 'Roll the die' }))
    expect(screen.getByRole('status').textContent).toMatch(/No token can move/)
    expect(screen.getByRole('button', { name: /Die shows 3/ })).toBeTruthy()
    tick(1300)
    expect(screen.getByRole('status').textContent).toMatch(/Computer 1/)
    tick(900) // the computer rolls
    expect(screen.getByText(/Computer 1 rolled a 2/)).toBeTruthy()
  })

  it('does not let you roll for the computer', () => {
    scriptRandom(1, 4)
    start()
    expect(screen.getByRole('status').textContent).toMatch(/Computer 1/)
    expect(screen.getByRole('button', { name: /Die/ }).disabled).toBe(true)
    fireEvent.keyDown(window, { key: 'r' })
    expect(screen.queryByText(/rolled/)).toBeNull()
  })
})

describe('pass and play', () => {
  it('names whose turn it is and follows the turn around the table', () => {
    scriptRandom(0, 3)
    render(<LudoGame />)
    fireEvent.click(screen.getByRole('radio', { name: '3 players' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start pass and play' }))
    expect(screen.getByRole('status').textContent).toMatch(/Player 1: roll the die/)
    expect(screen.getByText('Player 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Roll the die' }))
    tick(1300) // no 6, so the turn passes
    expect(screen.getByRole('status').textContent).toMatch(/Player 2: roll the die/)
  })
})

describe('online rooms', () => {
  const room = (extra = {}) => ({
    t: 'room', code: 'ABCD', game: 'ludo', hostId: '1', phase: 'lobby', settings: { bots: 0 },
    limits: { min: 2, max: 4, maxBots: 3, turnSeconds: 30 }, players: [{ id: '1', name: 'Ann' }], ...extra,
  })
  const seat = (id, name, i, extra = {}) => ({ id, name, seat: [0, 2][i], color: ['red', 'yellow'][i], bot: false, gone: false, tokens: [-1, -1, -1, -1], home: 0, ...extra })
  const lstate = (extra = {}) => ({
    t: 'lstate', phase: 'roll', turnId: '1', youId: '1', dice: 0, legal: [], event: null, winnerId: null, left: 0, standings: null,
    seats: [seat('1', 'Ann', 0), seat('bot1', 'Computer 1', 1, { bot: true })], ...extra,
  })
  function enter(settings = { bots: 0 }) {
    render(<LudoGame />)
    fireEvent.click(screen.getByRole('button', { name: 'Create or join a room' }))
    act(() => socket().open())
    act(() => {
      socket().say({ t: 'joined', code: 'ABCD', id: '1' })
      socket().say(room({ settings }))
    })
  }

  it('creates a room for Ludo', () => {
    render(<LudoGame />)
    fireEvent.click(screen.getByRole('button', { name: 'Create or join a room' }))
    act(() => socket().open())
    fireEvent.change(screen.getByPlaceholderText('Player'), { target: { value: 'Ann' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create a room' }))
    expect(socket().sent).toContainEqual({ t: 'create', name: 'Ann', game: 'ludo' })
  })

  it('cannot start alone until the host adds a computer player', () => {
    enter()
    expect(screen.getByRole('button', { name: 'Start game' }).disabled).toBe(true)
    expect(screen.getByText(/Add a computer player/)).toBeTruthy()
    fireEvent.change(screen.getByRole('combobox', { name: 'Computer players' }), { target: { value: '2' } })
    expect(socket().sent).toContainEqual({ t: 'settings', bots: 2 })
    act(() => socket().say(room({ settings: { bots: 2 } })))
    expect(screen.getByText('🤖 Computer 2')).toBeTruthy()
    expect(screen.getByText(/3 of 4 seats filled/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start game' }).disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }))
    expect(socket().sent).toContainEqual({ t: 'start' })
  })

  it('a guest sees the computer count but cannot change it', () => {
    render(<LudoGame />)
    fireEvent.click(screen.getByRole('button', { name: 'Create or join a room' }))
    act(() => socket().open())
    act(() => {
      socket().say({ t: 'joined', code: 'ABCD', id: '2' })
      socket().say(room({ settings: { bots: 1 }, players: [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }] }))
    })
    expect(screen.queryByRole('combobox', { name: 'Computer players' })).toBeNull()
    expect(screen.getByText(/Waiting for the host to start/)).toBeTruthy()
  })

  it('plays from the host’s state: roll, then move a legal token', () => {
    enter({ bots: 1 })
    act(() => {
      socket().say(room({ phase: 'game', settings: { bots: 1 } }))
      socket().say(lstate())
    })
    fireEvent.click(screen.getByRole('button', { name: 'Roll the die' }))
    expect(socket().sent).toContainEqual({ t: 'ludo', a: 'roll' })
    act(() => socket().say(lstate({ phase: 'move', dice: 6, legal: [0, 1, 2, 3], event: { seq: 1, kind: 'roll', id: '1', roll: 6, canMove: true } })))
    expect(screen.getByText(/Ann rolled a 6/)).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: /Move it/ })[2])
    expect(socket().sent).toContainEqual({ t: 'ludo', a: 'move', token: 2 })
  })

  it('shows a computer’s move and cannot be used on its turn', () => {
    enter({ bots: 1 })
    act(() => {
      socket().say(room({ phase: 'game', settings: { bots: 1 } }))
      socket().say(lstate({ turnId: 'bot1', event: { seq: 2, kind: 'capture', id: 'bot1', token: 0, from: 12, to: 14, roll: 2, captured: [{ id: '1', token: 3 }], home: false } }))
    })
    expect(screen.getByText(/Computer 1 moved token 1 and sent Ann's token 4 back to base/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Die/ }).disabled).toBe(true)
    expect(screen.getByRole('status').textContent).toMatch(/Computer 1 is about to roll/)
  })

  it('shows the result, and only the host can play again', () => {
    enter({ bots: 1 })
    const over = lstate({
      phase: 'over', winnerId: '1', youId: '1',
      seats: [seat('1', 'Ann', 0, { tokens: [56, 56, 56, 56], home: 4 }), seat('bot1', 'Computer 1', 1, { bot: true, home: 2, tokens: [56, 56, 10, -1] })],
      standings: [{ id: '1', name: 'Ann', color: 'red', home: 4, place: 1 }, { id: 'bot1', name: 'Computer 1', color: 'yellow', home: 2, place: 2 }],
    })
    act(() => {
      socket().say(room({ phase: 'over', settings: { bots: 1 } }))
      socket().say(over)
    })
    expect(screen.getByRole('dialog', { name: 'Game over' })).toBeTruthy()
    expect(screen.getByText('You win!')).toBeTruthy()
    expect(screen.getByText('4/4 home')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    expect(socket().sent).toContainEqual({ t: 'lobby' })
  })
})

describe('describe()', () => {
  const view = { seats: [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bo' }], event: null }
  it('says what happened in a sentence', () => {
    expect(describeEvent(view)).toBe('')
    expect(describeEvent({ ...view, event: { kind: 'roll', id: 'a', roll: 4, canMove: false } })).toBe('Ann rolled a 4 and cannot move.')
    expect(describeEvent({ ...view, event: { kind: 'move', id: 'b', token: 1, from: 55, to: 56, home: true } })).toBe('Bo got token 2 home.')
    expect(describeEvent({ ...view, event: { kind: 'move', id: 'a', token: 0, from: -1, to: 0 } })).toBe('Ann brought token 1 out.')
    expect(describeEvent({ ...view, event: { kind: 'move', id: 'b', token: 0, from: 53, to: 56, home: true, again: true } })).toBe('Bo got token 1 home. Rolls again.')
    expect(describeEvent({ ...view, event: { kind: 'triple', id: 'a', roll: 6 } })).toMatch(/three 6s in a row.*cancelled/)
  })
})
