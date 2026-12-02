// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { canUseNativeFullscreen, lockOrientation, portalTarget, useFullscreen } from './viewport'
import GameScreen, { FullscreenButton } from './ui/GameScreen'
import Joystick from './ui/Joystick'
import { readStick } from './joystick'
import Modal from './ui/Modal'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  delete window.matchMedia
  delete document.fullscreenEnabled
  document.documentElement.classList.remove('gs-scroll-lock')
})

/** jsdom has no matchMedia: answer `true` for the queries that contain one of `on`. */
function mockMedia(...on) {
  window.matchMedia = q => ({ matches: on.some(s => q.includes(s)), addEventListener() {}, removeEventListener() {} })
}

function Page({ game = { title: 'Test Fight', orientation: 'landscape' } }) {
  const ref = useRef(null)
  const fs = useFullscreen(ref, { orientation: game.orientation })
  return (
    <>
      <FullscreenButton fs={fs} />
      <GameScreen ref={ref} game={game} fs={fs}><p>game</p></GameScreen>
    </>
  )
}

describe('full screen', () => {
  it('uses the CSS fallback where the Fullscreen API is missing (iPhone Safari) and leaves it again', async () => {
    render(<Page />)
    const screenEl = document.querySelector('.screen')
    expect(canUseNativeFullscreen(screenEl)).toBe(false)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /full screen/i })))
    expect(screenEl.dataset.fullscreen).toBe('immersive')
    expect(document.documentElement.classList.contains('gs-scroll-lock')).toBe(true)
    // Two ways out: the toolbar button and the edge tab inside the game. Use the tab.
    const [, tab] = screen.getAllByRole('button', { name: 'Exit full screen' })
    expect(screenEl.contains(tab)).toBe(true)
    await act(async () => fireEvent.click(tab))
    expect(screenEl.dataset.fullscreen).toBeUndefined()
    expect(document.documentElement.classList.contains('gs-scroll-lock')).toBe(false)
  })

  it('Escape leaves the CSS fallback', async () => {
    render(<Page />)
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /full screen/i })))
    act(() => { fireEvent.keyDown(window, { key: 'Escape' }) })
    expect(document.querySelector('.screen').dataset.fullscreen).toBeUndefined()
  })

  it('falls back to the CSS version when the browser refuses native full screen', async () => {
    document.fullscreenEnabled = true
    HTMLElement.prototype.requestFullscreen = vi.fn(() => Promise.reject(new Error('no gesture')))
    try {
      render(<Page />)
      await act(async () => fireEvent.click(screen.getByRole('button', { name: /full screen/i })))
      expect(HTMLElement.prototype.requestFullscreen).toHaveBeenCalled()
      expect(document.querySelector('.screen').dataset.fullscreen).toBe('immersive')
    } finally {
      delete HTMLElement.prototype.requestFullscreen
    }
  })

  it('never throws when orientation lock is missing or refused', async () => {
    await expect(lockOrientation('landscape')).resolves.toBe(false)
    await expect(lockOrientation(undefined)).resolves.toBe(false)
  })

  it('portals into <body> when nothing is full screen', () => {
    expect(portalTarget()).toBe(document.body)
    render(<Modal title="Hint" onClose={() => {}}>hello</Modal>)
    expect(screen.getByRole('dialog', { name: 'Hint' }).parentElement.parentElement).toBe(document.body)
  })
})

describe('rotate prompt', () => {
  it('asks a phone held upright to turn sideways for a landscape game, and can be dismissed', () => {
    mockMedia('portrait')
    render(<Page />)
    expect(screen.getByRole('dialog', { name: 'Turn your phone sideways' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /play full screen/i })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Keep playing upright' }))
    expect(screen.queryByRole('dialog', { name: 'Turn your phone sideways' })).toBeNull()
  })

  it('stays away from games without a landscape orientation and from desktops', () => {
    mockMedia('portrait')
    render(<Page game={{ title: 'Puzzle' }} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    cleanup()
    mockMedia()
    render(<Page />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('joystick', () => {
  it('ignores the dead zone, clamps to the rim and reports directions past the threshold', () => {
    expect(readStick(0.05, 0.05)).toMatchObject({ x: 0, y: 0, left: false, right: false, up: false, down: false })
    const rim = readStick(3, 4)
    expect(Math.hypot(rim.x, rim.y)).toBeCloseTo(1)
    expect(readStick(-0.8, 0)).toMatchObject({ left: true, right: false })
    expect(readStick(0, -0.5, { upThreshold: 0.55 }).up).toBe(false)
    expect(readStick(0, -0.7, { upThreshold: 0.55 }).up).toBe(true)
    expect(readStick(NaN, undefined)).toMatchObject({ x: 0, y: 0 })
  })

  it('follows one pointer and returns to centre on release', () => {
    const seen = []
    render(<Joystick onDirections onChange={s => seen.push(s)} />)
    const stick = screen.getByRole('group', { name: 'Movement stick' })
    stick.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 })
    fireEvent.pointerDown(stick, { pointerId: 3, clientX: 95, clientY: 50 })
    fireEvent.pointerMove(stick, { pointerId: 3, clientX: 96, clientY: 52 }) // same direction: no new event
    fireEvent.pointerMove(stick, { pointerId: 9, clientX: 0, clientY: 50 }) // another finger: ignored
    fireEvent.pointerUp(stick, { pointerId: 3 })
    expect(seen.map(s => s.right)).toEqual([true, false])
    expect(seen.at(-1)).toMatchObject({ x: 0, y: 0 })
  })
})

