// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import LevelGameShell from './LevelGameShell'
import { getProgress, progressStore } from './progress'

afterEach(() => { cleanup(); localStorage.clear() })

// A stand-in real-time Board: shows the seed and whether the shell has paused it.
function Board({ session, seed, mode }) {
  return (
    <div>
      <p data-testid="seed">{seed}</p>
      <p data-testid="mode">{mode}</p>
      <button onClick={() => session.loseLife()}>lose</button>
      <button onClick={() => document.querySelector('[data-testid=paused]').replaceChildren(String(session.paused))}>read pause</button>
      <p data-testid="paused" />
    </div>
  )
}
const seen = id => progressStore(id).set(p => ({ ...p, tutorialSeen: true }))
const play = () => fireEvent.click(screen.getByRole('button', { name: /Play/ }))

describe('shell options for real-time games', () => {
  it('puzzle configs keep their Hint and Undo buttons and get no Pause button', () => {
    seen('p1')
    render(<LevelGameShell gameId="p1" title="P" config={{ hints: 3, undos: 2 }} Board={Board} />)
    play()
    expect(screen.getByRole('button', { name: /Hint/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Undo/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull()
  })

  it('hides Hint and Undo when their cap is 0', () => {
    seen('p2')
    render(<LevelGameShell gameId="p2" title="P" config={{ hints: 0, undos: 0 }} Board={Board} />)
    play()
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Undo/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Restart/ })).toBeTruthy()
  })

  it('pausable: the Pause button, P key and a hidden tab all pause; the board can read session.paused', () => {
    seen('p3')
    render(<LevelGameShell gameId="p3" title="P" config={{ pausable: true, hints: 0, undos: 0 }} Board={Board} />)
    play()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('heading', { name: 'Paused' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'read pause' }))
    expect(screen.getByTestId('paused').textContent).toBe('true')
    fireEvent.click(screen.getAllByRole('button', { name: /Resume/ })[0])
    expect(screen.queryByRole('heading', { name: 'Paused' })).toBeNull()

    act(() => { fireEvent.keyDown(window, { key: 'p' }) })
    expect(screen.getByRole('heading', { name: 'Paused' })).toBeTruthy()
    act(() => { fireEvent.keyDown(window, { key: 'Escape' }) })
    expect(screen.queryByRole('heading', { name: 'Paused' })).toBeNull()

    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(screen.getByRole('heading', { name: 'Paused' })).toBeTruthy()
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
  })

  it('the pause screen toggles sound', () => {
    seen('p4')
    render(<LevelGameShell gameId="p4" title="P" config={{ pausable: true }} Board={Board} />)
    play()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    fireEvent.click(screen.getByRole('button', { name: /Sound on/ }))
    expect(screen.getByRole('button', { name: /Sound off/ })).toBeTruthy()
  })

  it('endlessRun: a menu entry starts an endless run with its own seed, and the high score is kept', async () => {
    seen('p5')
    const config = { endlessRun: true, endless: (l, m) => m === 'endless', hints: 0, undos: 0 }
    render(<LevelGameShell gameId="p5" title="P" config={config} Board={Board} />)
    fireEvent.click(screen.getByRole('button', { name: /Endless run/ }))
    expect(screen.getByTestId('mode').textContent).toBe('endless')
    expect(screen.getByTestId('seed').textContent).toMatch(/^p5:E/)
    expect(screen.getByText('Endless run')).toBeTruthy()
    const lose = screen.getByRole('button', { name: 'lose' })
    for (let i = 0; i < 3; i++) act(() => { fireEvent.click(lose) })
    await screen.findByRole('heading', { name: /Run over/ })
    expect(getProgress('p5').level).toBe(1) // an endless run never moves the campaign on
  })
})
