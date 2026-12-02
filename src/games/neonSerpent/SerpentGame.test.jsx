// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import SerpentGame from './SerpentGame'
import { findPath, generateLevel } from './levels'
import { progressStore } from '../../platform/progress'
import { config } from './config'
import game from './index'

// jsdom has no 2D canvas; the board must cope with getContext returning null.
beforeAll(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null) })
beforeEach(() => progressStore('snake').set(p => ({ ...p, tutorialSeen: true })))
afterEach(() => { cleanup(); localStorage.clear(); vi.useRealTimers() })

const key = k => act(() => { fireEvent.keyDown(window, { key: k }) })

describe('Neon Serpent registration', () => {
  it('is a solo action game with the shell options a real-time game needs', () => {
    expect(game.id).toBe('snake')
    expect(game.title).toBe('Neon Serpent')
    expect(game.players).toBeUndefined()
    expect(game.categories).not.toContain('Multiplayer')
    expect(config.pausable).toBe(true)
    expect(config.undos).toBe(0)
    expect(config.hints).toBeGreaterThan(0)
    expect(config.tutorial.length).toBeGreaterThanOrEqual(5)
    expect(config.achievements.length).toBeGreaterThanOrEqual(6)
  })
})

describe('Neon Serpent in the shell', () => {
  it('opens on the menu with an endless run; Play shows the maze, pause and hint, with no undo', () => {
    render(<SerpentGame />)
    expect(screen.getByRole('button', { name: /Endless run/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Play/ }))
    expect(screen.getByRole('img', { name: /Neon Serpent maze/ })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/Grow to 6 cells/)
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Hint, 3 left/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Undo/ })).toBeNull()
    expect(screen.getByRole('group', { name: 'Steer the serpent' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('heading', { name: 'Paused' })).toBeTruthy()
  })

  it('the first arrow key starts the stage and a hint uses one charge', () => {
    render(<SerpentGame />)
    fireEvent.click(screen.getByRole('button', { name: /Play/ }))
    key('ArrowUp')
    expect(screen.queryByRole('status')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    expect(screen.getByRole('button', { name: /Hint, 2 left/ })).toBeTruthy()
  })

  it('a crash costs a life and the stage restarts waiting for a turn', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'performance', 'Date'] })
    render(<SerpentGame />)
    fireEvent.click(screen.getByRole('button', { name: /Play/ }))
    key('ArrowUp') // straight up into the top wall of the 11×11 board, 5 rows away from y=5
    act(() => { vi.advanceTimersByTime(200 * 6 + 100) })
    expect(screen.getByRole('img', { name: /2 of 3 lives left/ })).toBeTruthy()
    act(() => { vi.advanceTimersByTime(1000) })
    expect(screen.getByRole('status').textContent).toMatch(/Grow to 6 cells/)
  })

  it('plays level 1 to the end: steering safely to each orb clears the level', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'performance', 'Date'] })
    const ls = generateLevel('snake:L1', { level: 1 })
    render(<SerpentGame />)
    fireEvent.click(screen.getByRole('button', { name: /Play/ }))
    // A tiny mirror of the game: plan with findPath around the body, press the key, let one step pass.
    const snake = [ls.spawn.head, ...ls.spawn.body]
    let heading = 'r'
    let started = false
    let first = true
    let next = 0
    const pickOrb = () => { while (snake.includes(ls.orbOrder[next])) next++; return ls.orbOrder[next++] }
    const KEY = { u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight' }
    while (snake.length < ls.target) {
      const orb = pickOrb()
      const path = findPath(ls, snake[0], orb, new Set(snake.slice(0, -1)), heading)
      expect(path, 'a safe path to the orb').not.toBeNull()
      for (let i = 0; i < path.length; i++) {
        if (path.dirs[i] !== heading || !started) key(KEY[path.dirs[i]])
        started = true
        heading = path.dirs[i]
        snake.unshift(path[i])
        if (path[i] !== orb) snake.pop()
        // The first press starts the clock and is taken at 200 ms; each later press is made 100 ms after a step, so the next step takes it.
        act(() => { vi.advanceTimersByTime(first ? 300 : 200) })
        first = false
      }
    }
    act(() => { vi.advanceTimersByTime(1500) })
    expect(screen.getByText(/Level 1 cleared/)).toBeTruthy()
  })
})
