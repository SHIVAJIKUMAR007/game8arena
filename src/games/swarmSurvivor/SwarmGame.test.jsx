// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import SwarmGame from './SwarmGame'
import { progressStore } from '../../platform/progress'
import { config } from './config'
import game from './index'

// jsdom has no 2D canvas; the board must cope with getContext returning null.
beforeAll(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null) })
beforeEach(() => progressStore('swarm').set(p => ({ ...p, tutorialSeen: true })))
afterEach(() => { cleanup(); localStorage.clear() })

describe('Swarm Survivor in the shell', () => {
  it('is registered as a solo landscape action game', () => {
    expect(game.id).toBe('swarm')
    expect(game.orientation).toBe('landscape')
    expect(game.players).toBeUndefined()
    expect(config.tutorial.length).toBeGreaterThanOrEqual(5)
    expect(config.achievements.length).toBeGreaterThanOrEqual(6)
  })

  it('opens on the menu with an endless mode, and Play mounts the arena with pause but no hint or undo', () => {
    render(<SwarmGame />)
    expect(screen.getByRole('button', { name: /Endless run/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Play/ }))
    expect(screen.getByRole('img', { name: /Swarm Survivor arena/ })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/Survive 1:00/)
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Hint/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Undo/ })).toBeNull()
    expect(screen.getByRole('group', { name: 'Move your hero' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('heading', { name: 'Paused' })).toBeTruthy()
  })

  it('a later stage opens on the head-start upgrade picker; picking works by click and by number key', () => {
    progressStore('swarm').set(p => ({ ...p, level: 7, best: 6 }))
    render(<SwarmGame />)
    fireEvent.click(screen.getByRole('button', { name: /Continue/ }))
    expect(screen.getByRole('heading', { name: /Head start: pick an upgrade \(2 left\)/ })).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: /^1/ })[0])
    expect(screen.getByRole('heading', { name: /\(1 left\)/ })).toBeTruthy()
    act(() => { fireEvent.keyDown(window, { key: '2' }) })
    expect(screen.queryByRole('dialog', { name: /pick an upgrade/i })).toBeNull()
    expect(screen.getByRole('status').textContent).toMatch(/Level 7/)
  })

  it('starts an endless run from the menu', () => {
    render(<SwarmGame />)
    fireEvent.click(screen.getByRole('button', { name: /Endless run/ }))
    expect(screen.getByRole('status').textContent).toMatch(/No timer/)
  })
})
