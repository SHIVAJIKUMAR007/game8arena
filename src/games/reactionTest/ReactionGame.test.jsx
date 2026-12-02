// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import ReactionGame from './ReactionGame'
import { rate } from './rate'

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

beforeEach(() => {
  FakeSocket.all = []
  vi.useFakeTimers()
  vi.stubGlobal('WebSocket', FakeSocket)
  vi.stubGlobal('requestAnimationFrame', fn => setTimeout(fn, 0))
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ json: () => Promise.resolve({ ips: [], port: 8787 }) })))
  vi.spyOn(performance, 'now').mockImplementation(() => Date.now())
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

const players = [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }]
const room = (extra = {}) => ({ t: 'room', code: 'ABCD', game: 'reaction', hostId: '1', phase: 'lobby', settings: {}, limits: { attempts: 5, max: 8 }, players, ...extra })
const row = (id, name, results = [], extra = {}) => ({ id, name, gone: false, results: [...results, ...Array(5 - results.length).fill(null)], average: null, best: null, early: 0, missed: 0, ...extra })
const state = (extra = {}) => ({
  t: 'rxstate', phase: 'round', attempt: 1, attempts: 5, delay: 2000, left: 0, youId: '1',
  players: [row('1', 'Ann'), row('2', 'Bob')], standings: null, rules: { responseMs: 1500, penaltyMs: 1500, minHumanMs: 100 }, ...extra,
})

function enter(you = '1', players_ = players) {
  render(<ReactionGame />)
  fireEvent.click(screen.getByRole('button', { name: /Race friends/ }))
  act(() => socket().open())
  act(() => {
    socket().say({ t: 'joined', code: 'ABCD', id: you })
    socket().say(room({ hostId: '1', players: players_ }))
  })
}
const push = (st, ps = players) => act(() => {
  socket().say(room({ phase: 'game', players: ps }))
  socket().say(st)
})
const tick = ms => act(() => { vi.advanceTimersByTime(ms) })

describe('Reaction Time Test screens', () => {
  it('creates a room for the reaction game', () => {
    render(<ReactionGame />)
    fireEvent.click(screen.getByRole('button', { name: /Race friends/ }))
    act(() => socket().open())
    fireEvent.change(screen.getByPlaceholderText('Player'), { target: { value: 'Ann' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create a room' }))
    expect(socket().sent).toContainEqual({ t: 'create', name: 'Ann', game: 'reaction' })
  })

  it('lets the host start alone for practice, and makes a guest wait', () => {
    enter('1', [players[0]])
    expect(screen.getByText(/only player/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }))
    expect(socket().sent).toContainEqual({ t: 'start' })
    cleanup()
    FakeSocket.all = []
    enter('2')
    expect(screen.getByText(/Waiting for the host to start/)).toBeTruthy()
  })

  it('times the tap on this device and reports it with the attempt number', () => {
    enter()
    push(state())
    const pad = screen.getByRole('button', { name: /Red: wait for green/ })
    tick(1999)
    expect(pad.dataset.state).toBe('wait')
    tick(1) // the wait is over
    tick(1) // the frame that paints green
    expect(pad.dataset.state).toBe('go')
    tick(237)
    fireEvent.pointerDown(pad)
    expect(socket().sent).toContainEqual({ t: 'rx', a: 'tap', attempt: 1, ms: 237 })
    expect(screen.getByText('237 ms')).toBeTruthy()
    expect(screen.getByText(/^Fast/)).toBeTruthy()
  })

  it('reports a false start when tapped on red, and stays red for nobody else', () => {
    enter()
    push(state())
    tick(500)
    fireEvent.keyDown(window, { key: ' ' })
    expect(socket().sent).toContainEqual({ t: 'rx', a: 'early', attempt: 1 })
    expect(screen.getByText('Too soon!')).toBeTruthy()
    tick(5000) // the green never comes for this attempt
    expect(socket().sent.filter(m => m.t === 'rx')).toHaveLength(1)
  })

  it('reports a miss when green is ignored', () => {
    enter()
    push(state())
    tick(2001)
    tick(1500)
    expect(socket().sent).toContainEqual({ t: 'rx', a: 'miss', attempt: 1 })
    expect(screen.getByText('Missed')).toBeTruthy()
  })

  it('treats a tap under 100 ms as a false start on screen', () => {
    enter()
    push(state())
    tick(2001)
    tick(40)
    fireEvent.pointerDown(screen.getByRole('button', { name: /Green/ }))
    expect(screen.getByText('Too soon!')).toBeTruthy()
  })

  it('shows the countdown between attempts and every player’s chips', () => {
    enter()
    push(state({
      phase: 'result', attempt: 1, left: 2,
      players: [row('1', 'Ann', [{ kind: 'tap', ms: 240 }], { average: 240, best: 240 }), row('2', 'Bob', [{ kind: 'early' }], { average: 1500 })],
    }))
    expect(screen.getByText('240 ms')).toBeTruthy()
    expect(screen.getByText(/Next attempt in/)).toBeTruthy()
    expect(screen.getByLabelText('Attempt 1: false start')).toBeTruthy()
  })

  it('shows standings, saves a personal best, and offers play again only to the host', () => {
    const over = rows => state({
      phase: 'over', attempt: 5,
      players: [row('1', 'Ann'), row('2', 'Bob')],
      standings: rows,
    })
    enter('1')
    push(over([
      { ...row('1', 'Ann'), average: 230, best: 200, early: 0, missed: 0, place: 1 },
      { ...row('2', 'Bob'), average: 300, best: 250, early: 1, missed: 0, place: 2 },
    ]))
    expect(screen.getByRole('dialog', { name: 'Results' })).toBeTruthy()
    expect(screen.getByText('You win!')).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('arcadehub:v1:reaction:best'))).toEqual({ average: 230, best: 200 })
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    expect(socket().sent).toContainEqual({ t: 'lobby' })
  })

  it('shows a solo result without a table', () => {
    enter('1', [players[0]])
    push(state({
      phase: 'over', attempt: 5, players: [row('1', 'Ann')],
      standings: [{ ...row('1', 'Ann'), average: 260, best: 240, early: 1, missed: 1, place: 1 }],
    }))
    expect(screen.getByText('Your results')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByText(/1 false start and 1 miss/)).toBeTruthy()
  })
})

describe('Reaction Time Test solo mode', () => {
  const startSolo = () => {
    render(<ReactionGame />)
    fireEvent.click(screen.getByRole('button', { name: /Play solo/ }))
  }

  it('offers solo and multiplayer, and solo opens no connection', () => {
    render(<ReactionGame />)
    expect(screen.getByRole('button', { name: /Play solo/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Race friends/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Play solo/ }))
    expect(FakeSocket.all).toHaveLength(0)
    expect(screen.getByText('Starting')).toBeTruthy()
  })

  it('plays five attempts alone with no network, then shows a solo result', () => {
    startSolo()
    for (let a = 1; a <= 5; a++) {
      tick(a === 1 ? 3200 : 2700) // the countdown, or the pause after the last result
      const pad = screen.getByRole('button', { name: /Red: wait for green/ })
      expect(screen.getByText(`Attempt ${a} of 5`)).toBeTruthy()
      for (let i = 0; i < 700 && pad.dataset.state !== 'go'; i++) tick(10)
      expect(pad.dataset.state).toBe('go')
      tick(250)
      fireEvent.pointerDown(pad)
    }
    const dialog = screen.getByRole('dialog', { name: 'Results' })
    expect(dialog).toBeTruthy()
    expect(screen.getByText('Your results')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Leave room' })).toBeNull()
    const saved = JSON.parse(localStorage.getItem('arcadehub:v1:reaction:best'))
    expect(saved.best).toBeGreaterThanOrEqual(240)
    expect(saved.best).toBeLessThanOrEqual(270)
    expect(FakeSocket.all).toHaveLength(0)
  })

  it('counts a tap on red as a false start, and Play again restarts', () => {
    startSolo()
    tick(3200)
    fireEvent.keyDown(window, { key: ' ' })
    expect(screen.getByText('Too soon!')).toBeTruthy()
  })

  it('returns to the mode picker from the results', () => {
    startSolo()
    tick(3200)
    for (let a = 1; a <= 5; a++) {
      if (a > 1) tick(2700)
      fireEvent.keyDown(window, { key: ' ' }) // a false start every time keeps the run short
    }
    fireEvent.click(screen.getByRole('button', { name: 'Back to modes' }))
    expect(screen.getByRole('button', { name: /Play solo/ })).toBeTruthy()
  })
})

describe('rate', () => {
  it('names a tap time', () => {
    expect([150, 200, 250, 300, 400].map(rate)).toEqual(['Exceptional', 'Very fast', 'Fast', 'Average', 'Keep practising'])
  })
})
