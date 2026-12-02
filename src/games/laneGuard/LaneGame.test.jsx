// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import LaneGame from './LaneGame'
import { progressStore } from '../../platform/progress'
import { config } from './config'
import game from './index'

// jsdom has no 2D canvas; the board must cope with getContext returning null.
beforeAll(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null) })
beforeEach(() => progressStore('lane').set(p => ({ ...p, tutorialSeen: true })))
afterEach(() => { vi.useRealTimers(); cleanup(); localStorage.clear() })

const key = k => act(() => { fireEvent.keyDown(window, { key: k }) })
const coins = () => Number(screen.getByLabelText(/ coins$/).querySelector('b').textContent)
const start = () => {
  render(<LaneGame />)
  fireEvent.click(screen.getByRole('button', { name: /Play/ }))
}

describe('Lane Guard registration', () => {
  it('is a solo strategy game in the shell, portrait friendly, with pause and hints but no undo', () => {
    expect(game.id).toBe('lane')
    expect(game.category).toBe('Strategy')
    expect(game.players).toBeUndefined()
    expect(game.orientation).toBeUndefined()
    expect(config.pausable).toBe(true)
    expect(config.undos).toBe(0)
    expect(config.tutorial.length).toBeGreaterThanOrEqual(5)
    expect(config.achievements.length).toBeGreaterThanOrEqual(6)
  })
})

describe('Lane Guard in the shell', () => {
  it('Play mounts the map with a wave button, pause and hint but no undo', () => {
    start()
    expect(screen.getByRole('img', { name: /Lane Guard map/ })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/6 waves/)
    expect(screen.getByRole('button', { name: /Start wave 1 of 6/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Hint/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Undo/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('heading', { name: 'Paused' })).toBeTruthy()
  })

  it('opens a tile, builds with the keyboard and the buttons, upgrades and sells', () => {
    start()
    expect(coins()).toBe(200)
    key('Enter') // open the tile under the cursor
    expect(screen.getByRole('group', { name: 'Build a tower' })).toBeTruthy()
    key('1') // arrow tower: 50
    expect(coins()).toBe(150)
    expect(screen.getByRole('group', { name: /Arrow tower, tier 1/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Upgrade 40/ }))
    expect(coins()).toBe(110)
    expect(screen.getByRole('group', { name: /Arrow tower, tier 2/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Sell/ }))
    expect(coins()).toBe(110 + Math.round(90 * 0.7))
    key('ArrowLeft')
    key('Enter')
    fireEvent.click(screen.getByRole('button', { name: /Cannon 90/ }))
    expect(coins()).toBeLessThan(110 + 63 - 89)
  })

  it('refuses a build that costs too much and keeps the coins', () => {
    start()
    key('Enter')
    key('2'); key('ArrowLeft'); key('Enter'); key('2') // two cannons cost 180 of the 200 coins
    const after = coins()
    key('ArrowLeft'); key('Enter'); key('2')
    expect(coins()).toBe(after)
  })

  it('a hint points at a tile and opens its build menu', () => {
    start()
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    expect(screen.getByRole('group', { name: 'Build a tower' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Hint, 2 left/ })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /Arrow 50|Cannon 90|Frost 70/ })).toHaveLength(3)
  })

  it('Start wave begins the wave: the button changes and upgrades lock', () => {
    start()
    key('Enter'); key('1')
    key('n')
    expect(screen.getByRole('button', { name: 'Wave in progress' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Upgrade/ }).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Speed ×1/ }))
    expect(screen.getByRole('button', { name: /Speed ×2/ }).getAttribute('aria-pressed')).toBe('true')
  })

  it('an undefended base falls, a 💧 is spent, and the wave can be replayed', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Date'] })
    start()
    fireEvent.click(screen.getByRole('button', { name: /Speed ×1/ }))
    // Wave 1 leaks 5 of the base's 10, wave 2 leaks the rest.
    for (let i = 0; i < 4 && !screen.queryByRole('img', { name: /2 of 3 lives left/ }); i++) {
      const go = screen.queryByRole('button', { name: /Start wave/ })
      if (go && !go.disabled) fireEvent.click(go)
      for (let t = 0; t < 40 && !screen.queryByRole('img', { name: /2 of 3 lives left/ }) && !screen.queryByRole('button', { name: /Start wave/ }); t++) {
        await act(async () => { vi.advanceTimersByTime(1000) })
      }
    }
    expect(screen.getByRole('img', { name: /2 of 3 lives left/ })).toBeTruthy()
    await act(async () => { vi.advanceTimersByTime(1500) }) // the beat before the base is restored
    expect(screen.getByLabelText(/Base 10 of 10/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Start wave 2 of 6/ })).toBeTruthy()
  })
})
