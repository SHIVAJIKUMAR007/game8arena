// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import LadderGame from './LadderGame'
import game from './index'
import { config } from './config'
import { distance, neighbours, wordsOfLength } from './graph'
import { generateLevel } from './levels'
import { progressStore } from '../../platform/progress'

beforeEach(() => progressStore('ladder').set(() => ({
  level: 1, best: 0, stars: {}, highScore: 0, extraLives: 0, tutorialSeen: true,
  stats: { cleared: 0, flawless: 0, launches: 0, blocked: 0, bestCombo: 0, hints: 0 },
  achievements: {}, daily: { last: null, streak: 0, best: 0, history: {} },
})))
afterEach(() => { cleanup(); localStorage.clear() })

const level1 = () => generateLevel('ladder:L1', { level: 1 })
const press = key => act(() => { fireEvent.keyDown(window, { key }) })
const typeWord = w => { for (const c of w) press(c); press('Enter') }
const lives = n => screen.getByRole('img', { name: new RegExp(`${n} of 3 lives left`) })

function start() {
  render(<LadderGame />)
  fireEvent.click(screen.getByRole('button', { name: /Play/ }))
  return screen.getByRole('group', { name: /Word Ladder Climb:/ })
}

/** A legal walk of `count` steps that never touches the target. */
function wander(ls, count) {
  const chain = [ls.start]
  while (chain.length <= count) {
    const here = chain[chain.length - 1]
    const next = neighbours(here).filter(w => !chain.includes(w) && w !== ls.goal).sort((a, b) => distance(b, ls.goal) - distance(a, ls.goal))[0]
    chain.push(next)
  }
  return chain.slice(1)
}

describe('registration', () => {
  it('is a solo Word game with a tutorial and achievements', () => {
    expect(game.id).toBe('ladder')
    expect(game.title).toBe('Word Ladder Climb')
    expect(game.category).toBe('Word')
    expect(game.players).toBeUndefined()
    expect(game.daily).toBe(true)
    expect(config.tutorial.length).toBeGreaterThanOrEqual(5)
    expect(config.achievements.length).toBeGreaterThanOrEqual(6)
  })
})

describe('Word Ladder Climb in the shell', () => {
  it('opens on the menu, and Play shows the target, the start word and par', () => {
    const ls = level1()
    start()
    expect(screen.getByRole('list', { name: 'Your ladder' })).toBeTruthy()
    expect(screen.getByLabelText(`Start: ${ls.start.toUpperCase()}`)).toBeTruthy()
    expect(screen.getByText(`Par ${ls.par}`)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Hint, 3 left/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Undo, 5 left/ })).toBeTruthy()
    expect(lives(3)).toBeTruthy()
  })

  it('climbing the shortest path by typing clears the level with three stars', async () => {
    const ls = level1()
    start()
    for (const w of ls.solution.slice(1)) typeWord(w)
    await screen.findByText(/Level 1 cleared/, {}, { timeout: 4000 })
    expect(progressStore('ladder').get().stars[1]).toBe(3)
  })

  it('the on-screen keyboard types letters and Enter adds the word', () => {
    const ls = level1()
    start()
    const next = ls.solution[1]
    for (const c of next) fireEvent.click(screen.getByRole('button', { name: c.toUpperCase() }))
    fireEvent.click(screen.getByRole('button', { name: /Enter/ }))
    expect(screen.getByLabelText(new RegExp(`Step 1: ${next.toUpperCase()}`))).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete letter' })[0])
    expect(screen.getByRole('listitem', { name: /Typing: empty/ })).toBeTruthy()
  })

  it('rejects words that are not words, or change more than one letter, without costing a life', () => {
    const ls = level1()
    start()
    typeWord('zzz')
    expect(screen.getAllByText(/ZZZ is not a word/).length).toBeGreaterThan(0)
    for (let i = 0; i < 3; i++) press('Backspace')
    const far = wordsOfLength(3).find(w => w !== ls.start && !neighbours(ls.start).includes(w))
    typeWord(far)
    expect(screen.getAllByText(/Change exactly one letter/).length).toBeGreaterThan(0)
    for (let i = 0; i < 3; i++) press('Backspace')
    press('a'); press('Enter')
    expect(screen.getAllByText(/Type a 3 letter word first/).length).toBeGreaterThan(0)
    expect(lives(3)).toBeTruthy()
    expect(screen.queryByLabelText(/^Step 1/)).toBeNull()
  })

  it('does not allow going back to a word already on the ladder', () => {
    const ls = level1()
    start()
    typeWord(ls.solution[1])
    typeWord(ls.start)
    expect(screen.getAllByText(/already on your ladder/).length).toBeGreaterThan(0)
  })

  it('a hint names the next word on a shortest route and uses up one hint', () => {
    const ls = level1()
    start()
    fireEvent.click(screen.getByRole('button', { name: /Hint, 3 left/ }))
    expect(screen.getAllByText(new RegExp(`Try ${ls.solution[1].toUpperCase()}`)).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Hint, 2 left/ })).toBeTruthy()
  })

  it('wandering 3 steps past par costs a life, and undo gives it back', () => {
    const ls = level1()
    start()
    const walk = wander(ls, ls.par + 3)
    walk.slice(0, -1).forEach(typeWord)
    expect(lives(3)).toBeTruthy()
    typeWord(walk.at(-1))
    expect(lives(2)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(lives(3)).toBeTruthy()
  })

  it('a long wander still wins, with at least one star', async () => {
    const ls = level1()
    start()
    wander(ls, ls.par + 6).forEach(typeWord)
    expect(lives(1)).toBeTruthy()
    for (const w of getBackToGoal(ls, wander(ls, ls.par + 6).at(-1))) typeWord(w)
    await screen.findByText(/Level 1 cleared/, {}, { timeout: 4000 })
    expect(progressStore('ladder').get().stars[1]).toBe(1)
  })
})

/** Shortest route from `from` to the goal, as the words to type. */
function getBackToGoal(ls, from) {
  const out = []
  let cur = from
  while (cur !== ls.goal) {
    cur = neighbours(cur).filter(w => distance(w, ls.goal) === distance(cur, ls.goal) - 1)[0]
    out.push(cur)
  }
  return out
}
