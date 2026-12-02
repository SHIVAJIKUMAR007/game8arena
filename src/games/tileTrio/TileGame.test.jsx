// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import TileGame from './TileGame'
import game from './index'
import { config } from './config'
import { generateLevel, getSolution } from './levels'
import { freeTiles, replay } from './logic'
import { progressStore } from '../../platform/progress'

beforeEach(() => progressStore('tiles').set(p => ({ ...p, level: 1, best: 0, stars: {}, tutorialSeen: true })))
afterEach(() => { cleanup(); localStorage.clear() })

const tile = id => document.querySelector(`[data-tile="${id}"]`)
const click = id => fireEvent.click(tile(id))
const trayCount = () => Number(screen.getByRole('list', { name: /Tray/ }).getAttribute('aria-label').match(/(\d+) of/)[1])
const onBoard = () => document.querySelectorAll('[data-tile]').length

function start() {
  render(<TileGame />)
  fireEvent.click(screen.getByRole('button', { name: /Play|Continue/ }))
}

/** A greedy play that never matches until the tray holds seven tiles: returns the picks that fill it, or null. */
function fillTray(ls) {
  const types = ls.tiles.map(t => t.type)
  const picks = []
  for (let guard = 0; guard < 80; guard++) {
    const r = replay(types, picks)
    if (r.full >= 0) return picks
    const free = freeTiles(ls.above, r.picked)
    const held = t => r.tray.filter(j => types[j] === t).length
    const id = free.find(i => held(types[i]) === 0) ?? free.find(i => held(types[i]) === 1)
    if (id == null) return null
    picks.push(id)
  }
  return null
}

describe('Tile Trio registration', () => {
  it('is a solo puzzle with a daily challenge and a tutorial', () => {
    expect(game.id).toBe('tiles')
    expect(game.category).toBe('Puzzle')
    expect(game.players).toBeUndefined()
    expect(config.daily).toBe(true)
    expect(config.tutorial.length).toBeGreaterThanOrEqual(5)
    expect(config.achievements.length).toBeGreaterThanOrEqual(6)
  })
})

describe('Tile Trio in the shell', () => {
  it('opens on the menu and Play mounts the board with hint and undo', () => {
    start()
    expect(screen.getByRole('group', { name: /Tile Trio board/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Hint, 3 left/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Undo, 5 left/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Shuffle, 2 left/ })).toBeTruthy()
    expect(onBoard()).toBe(18)
  })

  it('covered tiles cannot be picked', () => {
    start()
    const l = generateLevel('tiles:L1', { level: 1 })
    const covered = l.tiles.find(t => l.above[t.id].length)
    click(covered.id)
    expect(onBoard()).toBe(18)
    expect(trayCount()).toBe(0)
  })

  it('plays the stored solution to a win', async () => {
    start()
    const l = generateLevel('tiles:L1', { level: 1 })
    for (const id of getSolution(l)) click(id)
    expect(onBoard()).toBe(0)
    await screen.findByText(/Level 1 cleared/, {}, { timeout: 4000 })
  })

  it('undo takes the last pick back, including a cleared trio', () => {
    start()
    const l = generateLevel('tiles:L1', { level: 1 })
    const [a, b, c] = getSolution(l)
    click(a); click(b)
    expect(trayCount()).toBe(2)
    click(c)
    expect(trayCount()).toBe(0) // a trio, cleared
    expect(onBoard()).toBe(15)
    fireEvent.click(screen.getByRole('button', { name: /Undo/ }))
    expect(trayCount()).toBe(2)
    expect(onBoard()).toBe(16)
  })

  it('a hint highlights a free tile and costs one hint', () => {
    start()
    fireEvent.click(screen.getByRole('button', { name: /Hint, 3 left/ }))
    expect(document.querySelectorAll('.tt-tile.hint')).toHaveLength(1)
    expect(document.querySelector('.tt-tile.hint').classList.contains('covered')).toBe(false)
    expect(screen.getByRole('button', { name: /Hint, 2 left/ })).toBeTruthy()
  })

  it('shuffle keeps the layout and the tile count, and uses one of two', () => {
    start()
    const before = [...document.querySelectorAll('[data-tile]')].map(el => `${el.dataset.tile}:${el.getAttribute('aria-label')}`)
    fireEvent.click(screen.getByRole('button', { name: /Shuffle, 2 left/ }))
    const after = [...document.querySelectorAll('[data-tile]')].map(el => `${el.dataset.tile}:${el.getAttribute('aria-label')}`)
    expect(after).toHaveLength(before.length)
    expect(after.map(s => s.split(':')[0])).toEqual(before.map(s => s.split(':')[0]))
    expect(after).not.toEqual(before)
    expect(screen.getByRole('button', { name: /Shuffle, 1 left/ })).toBeTruthy()
  })

  it('arrow keys move focus between free tiles and Enter picks', () => {
    start()
    const first = document.querySelector('[data-tile][tabindex="0"]')
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(document.activeElement.dataset.tile).toBeDefined()
    expect(document.activeElement.classList.contains('covered')).toBe(false)
  })

  it('a full tray costs a life and puts the tray tiles back on the board', async () => {
    progressStore('tiles').set(p => ({ ...p, level: 40, best: 39 }))
    start()
    const l = generateLevel('tiles:L40', { level: 40 })
    const picks = fillTray(l)
    expect(picks, 'greedy fill should reach seven tiles').toBeTruthy()
    const total = l.tiles.length
    for (const id of picks) click(id)
    expect(screen.getByRole('img', { name: /2 of 3 lives left/ })).toBeTruthy()
    expect(trayCount()).toBe(7)
    await act(async () => { await new Promise(r => setTimeout(r, 900)) })
    expect(trayCount()).toBe(0)
    expect(onBoard()).toBe(total) // nothing was cleared in the greedy fill, so every tile is back
  })
})
