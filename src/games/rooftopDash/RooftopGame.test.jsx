// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import RooftopGame from './RooftopGame'
import { config } from './config'
import game from './index'
import { progressStore } from '../../platform/progress'

beforeEach(() => {
  // jsdom has no canvas: the board must cope with getContext returning null.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  progressStore('rooftop').set(p => ({ ...p, tutorialSeen: true }))
})
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks() })

describe('Rooftop Dash in the shell', () => {
  it('registers as a solo game that works in either orientation', () => {
    expect(game.id).toBe('rooftop')
    expect(game.players).toBeUndefined()
    expect(game.orientation).toBeUndefined()
    expect(config.tutorial.length).toBeGreaterThanOrEqual(5)
    expect(config.achievements.length).toBeGreaterThanOrEqual(6)
  })

  it('starts a level with a tap-to-start prompt, a slide button, Pause and no hint or undo', () => {
    render(<RooftopGame />)
    fireEvent.click(screen.getByRole('button', { name: /Play/ }))
    expect(screen.getByRole('application', { name: /Rooftop Dash level 1/ })).toBeTruthy()
    expect(screen.getByText('Tap to start')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Slide' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Undo/ })).toBeNull()
  })

  it('the first key press starts the run', async () => {
    render(<RooftopGame />)
    fireEvent.click(screen.getByRole('button', { name: /Play/ }))
    fireEvent.keyDown(window, { key: ' ' })
    await act(() => new Promise(r => setTimeout(r, 120)))
    expect(screen.queryByText('Tap to start')).toBeNull()
  })

  it('offers an endless run from the menu', () => {
    render(<RooftopGame />)
    fireEvent.click(screen.getByRole('button', { name: /Endless run/ }))
    expect(screen.getByRole('application', { name: /endless run/ })).toBeTruthy()
  })
})
