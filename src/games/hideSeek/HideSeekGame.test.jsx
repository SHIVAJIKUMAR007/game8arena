// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import HideSeekGame from './HideSeekGame'
import { serverUrl, infoUrl } from './net'

/** A WebSocket stand-in the test controls. */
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
  vi.stubGlobal('WebSocket', FakeSocket)
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ json: () => Promise.resolve({ ips: ['192.168.1.9'], port: 8787 }) })))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('server address', () => {
  const loc = (extra = {}) => ({ search: '', hostname: '192.168.1.9', host: '192.168.1.9:8787', protocol: 'http:', ...extra })
  it('is the page address when the server hosts the page, and port 8787 in development', () => {
    expect(serverUrl(loc(), false)).toBe('ws://192.168.1.9:8787')
    expect(serverUrl(loc({ host: 'x.com', protocol: 'https:' }), false)).toBe('wss://x.com')
    expect(serverUrl(loc({ host: 'localhost:5173', hostname: 'localhost' }), true)).toBe('ws://localhost:8787')
    expect(infoUrl(loc(), false)).toBe('http://192.168.1.9:8787/api/info')
  })

  it('accepts a ?server= override but only for plain host names', () => {
    expect(serverUrl(loc({ search: '?server=10.0.0.5:9000' }), false)).toBe('ws://10.0.0.5:9000')
    expect(serverUrl(loc({ search: '?server=evil.com/x?y' }), false)).toBe('ws://192.168.1.9:8787')
  })
})

describe('Mafia Hunt screens', () => {
  it('shows a helpful message when no server can be reached', async () => {
    render(<HideSeekGame />)
    expect(screen.getByText(/Connecting to the game server/)).toBeTruthy()
    act(() => socket().onclose())
    expect((await screen.findByRole('alert')).textContent).toMatch(/npm run host/)
    expect(screen.getByRole('button', { name: 'Create a room' }).hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(FakeSocket.all).toHaveLength(2)
  })

  it('creates a room with the typed name, shows the lobby, and only the host can start', () => {
    render(<HideSeekGame />)
    act(() => socket().open())
    fireEvent.change(screen.getByPlaceholderText('Player'), { target: { value: 'Ann' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create a room' }))
    expect(socket().sent).toContainEqual({ t: 'create', name: 'Ann', game: 'hideseek' })
    act(() => {
      socket().say({ t: 'joined', code: 'ABCD', id: '1' })
      socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'lobby', settings: { duration: 180 }, players: [{ id: '1', name: 'Ann' }] })
    })
    expect(screen.getByLabelText(/Room code A B C D/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Waiting for 1 more/ }).hasAttribute('disabled')).toBe(true)
    act(() => socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'lobby', settings: { duration: 180, map: 'random' }, maps: [{ id: 'crates', name: 'Crates' }, { id: 'maze', name: 'Maze' }], players: [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }] }))
    fireEvent.change(screen.getByLabelText('Round length'), { target: { value: '60' } })
    fireEvent.change(screen.getByLabelText('Map'), { target: { value: 'maze' } })
    expect(socket().sent).toContainEqual({ t: 'settings', map: 'maze' })
    expect(socket().sent).toContainEqual({ t: 'settings', duration: 60 })
    fireEvent.click(screen.getByRole('button', { name: 'Start game' }))
    expect(socket().sent).toContainEqual({ t: 'start' })
  })

  it('joins with an uppercase code and shows server errors', () => {
    render(<HideSeekGame />)
    act(() => socket().open())
    const code = screen.getByLabelText('Room code')
    expect(screen.getByRole('button', { name: 'Join' }).hasAttribute('disabled')).toBe(true)
    fireEvent.change(code, { target: { value: 'ab1cd' } })
    expect(code.value).toBe('ABCD')
    fireEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect(socket().sent).toContainEqual({ t: 'join', code: 'ABCD', name: '', game: 'hideseek' })
    act(() => socket().say({ t: 'error', message: 'Room not found. Check the code.' }))
    expect(screen.getByRole('alert').textContent).toMatch(/Room not found/)
  })

  it('shows the Wi-Fi address to share and a non-host waits for the host', async () => {
    render(<HideSeekGame />)
    act(() => socket().open())
    act(() => {
      socket().say({ t: 'joined', code: 'WXYZ', id: '2' })
      socket().say({ t: 'room', code: 'WXYZ', hostId: '1', phase: 'lobby', settings: { duration: 120 }, players: [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }] })
    })
    expect(await screen.findByText('http://192.168.1.9:8787')).toBeTruthy()
    expect(screen.getByText(/Waiting for the host to start/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Start game' })).toBeNull()
  })

  it('moves into the match, shows the role and clock, and ends with a result and a play-again for the host', () => {
    render(<HideSeekGame />)
    act(() => socket().open())
    const players = [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }]
    act(() => {
      socket().say({ t: 'joined', code: 'ABCD', id: '1' })
      socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'game', settings: { duration: 60 }, players })
      socket().say({ t: 'start', you: '1', mafiaId: '2', world: { w: 1200, h: 800 }, walls: [], duration: 60, hide: 10, players })
      socket().say({ t: 'state', phase: 'hide', left: 7.2, me: { x: 60, y: 60, alive: true, role: 'villager', cooldown: 0, vision: 300, blind: false }, others: [], shots: [], alive: 1, total: 1 })
    })
    expect(screen.getByText('Hide! Mafia: Bob')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/released in 8s/)
    expect(screen.getByText(/1\/1 alive/)).toBeTruthy()
    expect(screen.getByRole('application')).toBeTruthy()
    act(() => socket().say({ t: 'over', winner: 'mafia', mafiaId: '2', survivors: 0 }))
    expect(screen.getByRole('dialog', { name: 'Game over' }).textContent).toMatch(/Mafia wins/)
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    expect(socket().sent).toContainEqual({ t: 'lobby' })
    act(() => socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'lobby', settings: { duration: 60 }, players }))
    expect(screen.getByLabelText(/Room code/)).toBeTruthy()
  })

  it('sends the player’s keys to the server while playing', () => {
    vi.useFakeTimers()
    render(<HideSeekGame />)
    act(() => socket().open())
    const players = [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }]
    act(() => {
      socket().say({ t: 'joined', code: 'ABCD', id: '1' })
      socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'game', settings: { duration: 60 }, players })
      socket().say({ t: 'start', you: '1', mafiaId: '1', world: { w: 1200, h: 800 }, walls: [], duration: 60, hide: 10, players })
    })
    fireEvent.keyDown(window, { key: 'd' })
    act(() => { vi.advanceTimersByTime(120) })
    expect(socket().sent.some(m => m.t === 'input' && m.dx === 1)).toBe(true)
    fireEvent.keyDown(window, { key: ' ' })
    expect(socket().sent.filter(m => m.t === 'input').pop().fire).toBe(1)
    vi.useRealTimers()
  })
  it('lets the host pick the number of mafia and blocks a start without enough villagers', () => {
    render(<HideSeekGame />)
    act(() => socket().open())
    const players = Array.from({ length: 8 }, (_, i) => ({ id: String(i + 1), name: `P${i + 1}` }))
    act(() => {
      socket().say({ t: 'joined', code: 'ABCD', id: '1' })
      socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'lobby', settings: { duration: 180, map: 'random', mafia: 1 }, limits: { maxMafia: 2 }, players })
    })
    const select = screen.getByLabelText('Mafia')
    expect(select.querySelector('option[value="2"]').disabled).toBe(true)
    fireEvent.change(select, { target: { value: '2' } })
    expect(socket().sent).toContainEqual({ t: 'settings', mafia: 2 })
    act(() => socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'lobby', settings: { duration: 180, map: 'random', mafia: 2 }, limits: { maxMafia: 2 }, players }))
    expect(screen.getByRole('button', { name: 'Start game' }).hasAttribute('disabled')).toBe(true)
    expect(screen.getByText(/2 mafia need at least 9 players/)).toBeTruthy()
    act(() => socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'lobby', settings: { duration: 180, map: 'random', mafia: 2 }, limits: { maxMafia: 2 }, players: [...players, { id: '9', name: 'P9' }] }))
    expect(screen.getByRole('button', { name: 'Start game' }).hasAttribute('disabled')).toBe(false)
  })

  it('names every mafia and shows the tip alarm to the villager who was given away', () => {
    render(<HideSeekGame />)
    act(() => socket().open())
    const players = [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }, { id: '3', name: 'Cy' }]
    const state = extra => ({ t: 'state', phase: 'play', left: 50, me: { x: 60, y: 60, alive: true, role: 'villager', cooldown: 0, vision: 280, blind: false }, others: [], shots: [], alive: 1, total: 1, tip: null, nextTip: 12, ...extra })
    act(() => {
      socket().say({ t: 'joined', code: 'ABCD', id: '1' })
      socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'game', settings: { duration: 60 }, players })
      socket().say({ t: 'start', you: '1', mafiaId: '2', mafiaIds: ['2', '3'], world: { w: 1200, h: 800 }, walls: [], duration: 60, hide: 10, players })
      socket().say(state())
    })
    expect(screen.getByText('Hide! Mafia: Bob and Cy')).toBeTruthy()
    expect(screen.getByText(/tip in 12s/)).toBeTruthy()
    act(() => socket().say(state({ tip: { seq: 1, you: true, left: 5 } })))
    expect(screen.getByRole('alert').textContent).toMatch(/mafia know which way you are/)
    act(() => socket().say(state({ tip: { seq: 2, you: false, left: 5 } })))
    expect(screen.getByRole('alert').textContent).toMatch(/tip about where a villager is hiding/)
    act(() => socket().say(state()))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('tells the mafia when a tip arrives', () => {
    render(<HideSeekGame />)
    act(() => socket().open())
    const players = [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }]
    act(() => {
      socket().say({ t: 'joined', code: 'ABCD', id: '1' })
      socket().say({ t: 'room', code: 'ABCD', hostId: '1', phase: 'game', settings: { duration: 60 }, players })
      socket().say({ t: 'start', you: '1', mafiaId: '1', mafiaIds: ['1'], world: { w: 1200, h: 800 }, walls: [], duration: 60, hide: 10, players })
      socket().say({ t: 'state', phase: 'play', left: 50, me: { x: 60, y: 60, alive: true, role: 'mafia', cooldown: 0, vision: 320, blind: false, cone: 2.094 }, others: [], shots: [], alive: 1, total: 1, tip: { seq: 1, angle: 0.5, left: 5 }, nextTip: 30 })
    })
    expect(screen.getByText('You are the MAFIA')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toMatch(/Follow the red arrow/)
  })
})
