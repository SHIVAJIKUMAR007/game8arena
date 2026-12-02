// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PixelGame from './PixelGame'
import { generateLevel, getSolution } from './levels'
import { applyCell, actionFor, strokeAxis, strokePath, lineDone, rowCells, CROSS, MISTAKE, FILL, BLANK } from './logic'
import { progressStore } from '../../platform/progress'

beforeEach(() => progressStore('pixel').set(() => ({
  level: 1, best: 0, stars: {}, highScore: 0, extraLives: 0, tutorialSeen: true,
  stats: { cleared: 0, flawless: 0, launches: 0, blocked: 0, bestCombo: 0, hints: 0 },
  achievements: {}, daily: { last: null, streak: 0, best: 0, history: {} },
})))
afterEach(() => { cleanup(); localStorage.clear() })

const grid = () => screen.getByRole('application')
const key = k => fireEvent.keyDown(grid(), { key: k })
const filled = () => document.querySelectorAll('.px-fill').length

/** Arrow keys from cell a to cell b. */
function walk(n, a, b) {
  const [ar, ac, br, bc] = [Math.floor(a / n), a % n, Math.floor(b / n), b % n]
  for (let r = ar; r !== br; r += Math.sign(br - ar)) key(br > ar ? 'ArrowDown' : 'ArrowUp')
  for (let c = ac; c !== bc; c += Math.sign(bc - ac)) key(bc > ac ? 'ArrowRight' : 'ArrowLeft')
}

async function start() {
  render(<PixelGame />)
  fireEvent.click(screen.getByRole('button', { name: /Play/ }))
  await screen.findByRole('application', { name: /Pixel Reveal/ })
}

describe('stroke rules', () => {
  const p = { solution: [1, 0, 1, 1] }
  it('fills correct squares, turns a wrong fill into a locked ✕, and erases only player marks', () => {
    expect(applyCell(p, [0, 0, 0, 0], 0, 'fill')).toMatchObject({ result: 'fill', marks: [FILL, 0, 0, 0] })
    expect(applyCell(p, [0, 0, 0, 0], 1, 'fill')).toMatchObject({ result: 'mistake', marks: [0, MISTAKE, 0, 0] })
    expect(applyCell(p, [0, CROSS, 0, 0], 1, 'erase').marks).toEqual([0, BLANK, 0, 0])
    expect(applyCell(p, [0, MISTAKE, 0, 0], 1, 'erase').result).toBe('none')
    expect(applyCell(p, [FILL, 0, 0, 0], 0, 'cross').result).toBe('none')
    expect(actionFor(CROSS, 'fill')).toBe('erase')
    expect(actionFor(BLANK, 'cross')).toBe('cross')
  })
  it('drags lock to the row or column they start along', () => {
    expect(strokeAxis(5, 0, 3)).toBe('row')
    expect(strokeAxis(5, 0, 11)).toBe('col')
    expect(strokePath(5, 0, 8, 'row')).toEqual([0, 1, 2, 3])
    expect(strokePath(5, 12, 2, 'col')).toEqual([12, 7, 2])
  })
  it('a line is done when its fills match the clue', () => {
    expect(lineDone([2], [FILL, FILL, CROSS], rowCells(3, 0))).toBe(true)
    expect(lineDone([1, 1], [FILL, FILL, 0], rowCells(3, 0))).toBe(false)
  })
})

describe('Pixel Reveal end-to-end (level 1)', () => {
  it('fills the picture with the keyboard, reveals it and clears the level', async () => {
    const l = generateLevel('pixel:L1', { level: 1 })
    const sol = getSolution(l)
    await start()
    let cursor = 0
    sol.forEach((v, i) => {
      if (!v) return
      walk(l.n, cursor, i)
      key(' ')
      cursor = i
    })
    expect(filled()).toBe(0) // the board now shows the coloured picture instead of plain fills
    expect(document.querySelectorAll('.px-pix')).toHaveLength(sol.filter(Boolean).length)
    expect(screen.getByText(l.name)).toBeTruthy()
    await screen.findByText(/Level 1 cleared/, {}, { timeout: 4000 })
  })

  it('a wrong fill costs a life and leaves a red ✕; undo gives the life back', async () => {
    const l = generateLevel('pixel:L1', { level: 1 })
    await start()
    const wrong = l.solution.indexOf(0)
    walk(l.n, 0, wrong)
    key(' ')
    expect(screen.getByRole('img', { name: /2 of 3 lives left/ })).toBeTruthy()
    expect(document.querySelectorAll('.px-x.bad')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(screen.getByRole('img', { name: /3 of 3 lives left/ })).toBeTruthy()
    expect(document.querySelectorAll('.px-x.bad')).toHaveLength(0)
  })

  it('X marks a square and a hint proves one square', async () => {
    await start()
    key('x')
    expect(document.querySelectorAll('.px-x:not(.bad)')).toHaveLength(1)
    key('x')
    expect(document.querySelectorAll('.px-x')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: /Hint/ }))
    expect(filled() + document.querySelectorAll('.px-x').length).toBe(1)
    expect(screen.getByRole('button', { name: /Hint, 2 left/ })).toBeTruthy()
  })
})
