// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import GemGame from './GemGame'
import { generateLevel, getHint } from './levels'
import { isLegalSwap } from './logic'
import { progressStore } from '../../platform/progress'
import { updateSettings } from '../../platform/settings'

beforeEach(() => {
  updateSettings({ motion: 'reduce' }) // short animations
  progressStore('gems').set(p => ({ ...p, tutorialSeen: true }))
})
afterEach(() => { cleanup(); localStorage.clear() })

const board = () => screen.getByRole('application', { name: /Gem Cascade/ })
const key = k => fireEvent.keyDown(board(), { key: k })
const movesLeft = () => Number(document.querySelector('.gc-moves b').textContent)
const ARROW = { 1: 'ArrowRight', '-1': 'ArrowLeft', 8: 'ArrowDown', '-8': 'ArrowUp' }

/** Moves the keyboard cursor from cell a to cell b on an 8 × 8 board. */
function walk(a, b) {
  const [ar, ac, br, bc] = [Math.floor(a / 8), a % 8, Math.floor(b / 8), b % 8]
  for (let r = ar; r !== br; r += Math.sign(br - ar)) key(br > ar ? 'ArrowDown' : 'ArrowUp')
  for (let c = ac; c !== bc; c += Math.sign(bc - ac)) key(bc > ac ? 'ArrowRight' : 'ArrowLeft')
}

async function start() {
  render(<GemGame />)
  fireEvent.click(screen.getByRole('button', { name: /Play/ }))
  await screen.findByRole('application', { name: /Gem Cascade/ })
}

describe('Gem Cascade end-to-end (level 1)', () => {
  it('shows the level 1 goal and move budget', async () => {
    const lvl = generateLevel('gems:L1', { level: 1 })
    await start()
    expect(screen.getByText('Collect 12 red')).toBeTruthy()
    expect(movesLeft()).toBe(lvl.moves)
    expect(document.querySelectorAll('.gc-gem')).toHaveLength(64)
  })

  it('a hint lights a swap; making it with the keyboard spends a move, and undo gives it back', async () => {
    const lvl = generateLevel('gems:L1', { level: 1 })
    const h = getHint(lvl)
    await start()
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    expect(document.querySelectorAll('.gc-gem.hint')).toHaveLength(2)

    walk(28, h.from) // the cursor starts in the middle of the board
    key(' ')
    expect(document.querySelectorAll('.gc-gem.sel')).toHaveLength(1)
    key(ARROW[h.to - h.from])
    await waitFor(() => expect(movesLeft()).toBe(lvl.moves - 1), { timeout: 4000 })
    await waitFor(() => expect(document.querySelectorAll('.gc-gem.pop')).toHaveLength(0), { timeout: 4000 })
    expect(document.querySelectorAll('.gc-gem')).toHaveLength(64)

    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(movesLeft()).toBe(lvl.moves)
  })

  it('a swap that makes no match bounces back and costs nothing', async () => {
    const lvl = generateLevel('gems:L1', { level: 1 })
    let a = 0
    while (isLegalSwap(lvl.cells, 8, a, a + 1) || a % 8 === 7) a++
    await start()
    walk(28, a)
    key(' ')
    key('ArrowRight')
    expect(screen.getAllByText('No match there.').length).toBeGreaterThan(0)
    await new Promise(r => setTimeout(r, 150))
    expect(movesLeft()).toBe(lvl.moves)
  })
})
