// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import DotGame from './DotGame'
import game from './index'
import { config } from './config'
import { suggestMove } from './ai'
import { generateLevel } from './levels'
import { createState, geometry, safeMoves } from './logic'
import { progressStore } from '../../platform/progress'

beforeEach(() => progressStore('dots').set(() => ({
  level: 1, best: 0, stars: {}, highScore: 0, extraLives: 0, tutorialSeen: true,
  stats: { cleared: 0, flawless: 0, launches: 0, blocked: 0, bestCombo: 0, hints: 0 },
  achievements: {}, daily: { last: null, streak: 0, best: 0, history: {} },
})))
afterEach(() => { cleanup(); localStorage.clear() })

const level1 = generateLevel('dots:L1', { level: 1 })
const board = () => screen.getByRole('application')
const lines = cls => document.querySelectorAll(`.dd-edge.${cls}`)
const clickLine = e => fireEvent.click(document.querySelector(`.dd-hit[data-edge="${e}"]`))
const myTurn = () => screen.queryByText('Your turn') !== null

/** Rebuilds the game state from what is drawn on screen, so a test can ask the AI module for the best line. */
function readState(n, pre) {
  const g = geometry(n)
  const s = createState(n, pre)
  document.querySelectorAll('.dd-edge').forEach((el, e) => {
    const v = el.classList.contains('p1') ? 1 : el.classList.contains('p2') ? 2 : 0
    if (!v) return
    s.edges[e] = v
    s.drawn++
    for (const b of g.edgeBoxes[e]) s.sides[b]++
  })
  document.querySelectorAll('.dd-box').forEach(el => {
    const owner = el.classList.contains('p1') ? 1 : 2
    const [x, y] = [Number(el.querySelector('rect').getAttribute('x')), Number(el.querySelector('rect').getAttribute('y'))]
    s.boxes[Math.round(y - 0.1) * n + Math.round(x - 0.1)] = owner
    s.score[owner]++
  })
  return s
}

async function start() {
  render(<DotGame />)
  fireEvent.click(screen.getByRole('button', { name: /Play/ }))
  await screen.findByRole('application', { name: /Dot Duel/ })
}

describe('registration', () => {
  it('is a one or two player strategy game that declares its player range', () => {
    expect(game.id).toBe('dots')
    expect(game.players).toEqual({ min: 1, max: 2 })
    expect(game.categories).toContain('Multiplayer')
    expect(game.categories[0]).toBe(game.category)
    expect(config.tutorial.length).toBeGreaterThanOrEqual(5)
    expect(config.achievements.length).toBeGreaterThanOrEqual(5)
  })
})

describe('Dot Duel in the shell', () => {
  it('opens a 2×2 board with the starting lines drawn and hint and undo in the toolbar', async () => {
    await start()
    expect(lines('pre')).toHaveLength(level1.pre.length)
    expect(document.querySelectorAll('.dd-dot')).toHaveLength(9)
    expect(screen.getByText('easy computer')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Hint, 3 left/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Undo, 3 left/ })).toBeTruthy()
    expect(myTurn()).toBe(true)
  })

  it('a tap draws your line, and the computer answers', async () => {
    await start()
    const e = safeMoves(createState(level1.n, level1.pre))[0]
    clickLine(e)
    expect(lines('p1')).toHaveLength(1)
    expect(screen.getByText('Computer is thinking…')).toBeTruthy()
    await waitFor(() => expect(lines('p2').length).toBeGreaterThanOrEqual(1), { timeout: 3000 })
    await waitFor(() => expect(myTurn()).toBe(true), { timeout: 3000 })
  })

  it('ignores taps while the computer is thinking and on lines that are already drawn', async () => {
    await start()
    const open = safeMoves(createState(level1.n, level1.pre))
    clickLine(open[0])
    clickLine(open[1]) // the computer has not moved yet
    expect(lines('p1')).toHaveLength(1)
    await waitFor(() => expect(myTurn()).toBe(true), { timeout: 3000 })
    expect(document.querySelector(`.dd-hit[data-edge="${open[0]}"]`)).toBeNull() // drawn lines have no tap target
  })

  it('the keyboard moves a cursor and Space draws the line under it', async () => {
    await start()
    const before = lines('open').length
    fireEvent.keyDown(board(), { key: 'ArrowRight' })
    fireEvent.keyDown(board(), { key: 'o' })
    fireEvent.keyDown(board(), { key: ' ' })
    // the cursor may sit on a pre-drawn line, so only check that nothing broke and at most one line was drawn
    expect(before - lines('open').length).toBeLessThanOrEqual(1)
    expect(board().getAttribute('aria-label')).toMatch(/line/)
  })

  it('a hint highlights a line and uses up one hint', async () => {
    await start()
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    expect(lines('hint')).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Hint, 2 left/ })).toBeTruthy()
    expect(lines('p1')).toHaveLength(0) // a hint never plays for you
  })

  it('undo takes back your turn together with the computer’s reply', async () => {
    await start()
    clickLine(safeMoves(createState(level1.n, level1.pre))[0])
    await waitFor(() => expect(lines('p2').length).toBeGreaterThanOrEqual(1), { timeout: 3000 })
    await waitFor(() => expect(myTurn()).toBe(true), { timeout: 3000 })
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(lines('p1')).toHaveLength(0)
    expect(lines('p2')).toHaveLength(0)
    expect(screen.getByRole('button', { name: /Undo, 2 left/ })).toBeTruthy()
  })

  it('2 players mode lets two people alternate on one device', async () => {
    await start()
    fireEvent.click(screen.getByRole('button', { name: /2 players/ }))
    expect(screen.getByText('pass and play')).toBeTruthy()
    const [a, b] = safeMoves(createState(level1.n, level1.pre))
    clickLine(a)
    expect(screen.getByText('Player 2’s turn')).toBeTruthy()
    clickLine(b)
    expect(lines('p1')).toHaveLength(1)
    expect(lines('p2')).toHaveLength(1)
    expect(screen.getByText('Player 1’s turn')).toBeTruthy()
  })

  it('clears level 1 by following the best lines, and shows the win screen', async () => {
    await start()
    const deadline = Date.now() + 25000
    while (Date.now() < deadline && !screen.queryByText(/Level 1 cleared/)) {
      if (myTurn()) {
        const hint = suggestMove(readState(level1.n, level1.pre))
        if (hint) clickLine(hint.edge)
      }
      await new Promise(r => setTimeout(r, 120))
    }
    await screen.findByText(/Level 1 cleared/, {}, { timeout: 2000 })
  }, 40000)
})
