// Rooftop Dash board: canvas, input and the bridge to the shell. All rules live in sim.js and levels.js; this file
// only turns pointer and key presses into jump/slide inputs, runs the fixed-step loop, and reports events to the
// shell session (lives, checkpoints, the finish line).
import { useEffect, useMemo, useRef, useState } from 'react'
import { createLoop } from '../../platform/loop'
import { prefersReducedMotion } from '../../platform/settings'
import { vibrate } from '../../platform/haptics'
import { generateLevel, getHint } from './levels'
import { STEP } from './physics'
import { createRun, distance, step } from './sim'
import { createCamera, draw } from './render'
import { sfx, unlockAudio } from './audio'
import './RooftopGame.css'

const TAP_DECIDE = 0.09 //  seconds a touch waits to see whether it is a swipe down before it counts as a jump
const SWIPE_PX = 18
const JUMP_KEYS = new Set([' ', 'ArrowUp', 'w', 'W'])
const SLIDE_KEYS = new Set(['ArrowDown', 's', 'S'])
const COINS_PER_SCORE = 10 // every 10 coins counts as a scoring move
const ACCENT = '#ff7a1a' //  the runner's hoodie: the game's colour in index.js

export default function RooftopBoard({ level, mode, seed, session }) {
  const course = useMemo(() => generateLevel(seed, { level, mode }), [seed, level, mode])
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const distRef = useRef(null)
  const coinRef = useRef(null)
  const barRef = useRef(null)
  const [started, setStarted] = useState(false)
  const [toast, setToast] = useState(null)
  const input = useRef({ jump: false, slide: false, touch: null })
  const endless = course.endless

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    const ctx = canvas.getContext?.('2d') || null
    const run = createRun(course)
    const cam = createCamera()
    const view = { w: 0, h: 0, dpr: 1, cam, reduced: prefersReducedMotion(), accent: ACCENT }
    let toastTimer = 0
    let lastDist = -1
    let lastCoins = -1
    const say = text => {
      setToast(text)
      session.announce(text)
      clearTimeout(toastTimer)
      toastTimer = setTimeout(() => setToast(null), 1400)
    }

    const fit = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight
      if (!w || !h) return
      view.dpr = Math.min(2, window.devicePixelRatio || 1)
      view.w = w
      view.h = h
      canvas.width = Math.round(w * view.dpr)
      canvas.height = Math.round(h * view.dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
    }
    fit()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null
    ro?.observe(wrap)

    const handle = e => {
      switch (e.type) {
        case 'start':
          setStarted(true)
          break
        case 'jump': sfx('jump'); break
        case 'double': sfx('double'); break
        case 'slide': sfx('slide'); break
        case 'land': sfx('land'); break
        case 'coin':
          sfx('coin')
          if (e.total % COINS_PER_SCORE === 0) session.noteMove(true)
          break
        case 'checkpoint':
          sfx('checkpoint')
          session.noteMove(true)
          say('Checkpoint')
          break
        case 'milestone':
          sfx('checkpoint')
          session.noteMove(true)
          say(`${e.meters} m`)
          break
        case 'death': {
          sfx(e.cause === 'fall' ? 'fall' : 'crash')
          cam.shake = 1
          vibrate(e.cause === 'fall' ? [40, 60, 120] : 160)
          const left = session.loseLife()
          if (left > 0) say(e.cause === 'fall' ? 'Fell between the buildings' : 'Crashed')
          break
        }
        case 'finish':
          say('Finish!')
          session.win()
          break
        default:
      }
    }

    const update = dt => {
      const inp = input.current
      // A touch becomes a jump once it has been held a moment without swiping down.
      if (inp.touch && !inp.touch.decided) {
        inp.touch.age += dt
        if (inp.touch.age >= TAP_DECIDE) { inp.touch.decided = true; inp.jump = true }
      }
      step(run, dt, { jump: inp.jump, slide: inp.slide })
      inp.jump = false
      inp.slide = false
      if (run.events.length) {
        const events = run.events
        run.events = []
        events.forEach(handle)
      }
    }

    const render = () => {
      if (ctx && view.w) draw(ctx, run, view)
      const d = distance(run)
      if (d !== lastDist && distRef.current) {
        lastDist = d
        distRef.current.textContent = `${d} m`
        if (barRef.current && course.finishX) barRef.current.style.width = `${Math.min(100, (d / (course.finishX - course.startX)) * 100)}%`
      }
      if (run.coins !== lastCoins && coinRef.current) {
        lastCoins = run.coins
        coinRef.current.textContent = String(run.coins)
        session.setInfo({ label: 'Coins', value: run.coins })
      }
    }

    const loop = createLoop({ update, render, step: STEP, isPaused: () => session.paused || session.locked })
    loop.start()

    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || session.paused || session.locked) return
      if (JUMP_KEYS.has(e.key)) { e.preventDefault(); unlockAudio(); input.current.jump = true }
      else if (SLIDE_KEYS.has(e.key)) { e.preventDefault(); unlockAudio(); input.current.slide = true }
    }
    window.addEventListener('keydown', onKey)
    const hint = getHint(course)
    if (hint) session.announce(`Tip: ${hint}`)

    return () => {
      loop.stop()
      ro?.disconnect()
      clearTimeout(toastTimer)
      window.removeEventListener('keydown', onKey)
    }
  }, [course, session])

  // ── touch and mouse: tap = jump (decided on release or after a short hold), swipe down = slide
  const onPointerDown = e => {
    if (e.button > 0 || session.paused || session.locked) return
    unlockAudio()
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* capture is a nicety */ }
    if (e.pointerType === 'mouse') { input.current.jump = true; return }
    input.current.touch = { id: e.pointerId, y: e.clientY, age: 0, decided: false }
  }
  const onPointerMove = e => {
    const t = input.current.touch
    if (!t || t.id !== e.pointerId || t.decided) return
    if (e.clientY - t.y > SWIPE_PX) { t.decided = true; input.current.slide = true }
  }
  const onPointerUp = e => {
    const t = input.current.touch
    if (!t || t.id !== e.pointerId) return
    if (!t.decided) input.current.jump = true
    input.current.touch = null
  }
  const slideButton = e => {
    e.stopPropagation()
    e.preventDefault()
    if (session.paused || session.locked) return
    unlockAudio()
    input.current.slide = true
  }

  const label = endless
    ? 'Rooftop Dash endless run. Tap, click, Space or Up to jump, again in the air to double jump. Swipe down, Down or S to slide. P pauses.'
    : `Rooftop Dash level ${level}. Reach the finish line. Tap, click, Space or Up to jump, again in the air to double jump. Swipe down, Down or S to slide. P pauses.`

  return (
    <div className="rd-root">
      <div
        ref={wrapRef}
        className="rd-stage"
        role="application"
        tabIndex={0}
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={e => e.preventDefault()}
      >
        <canvas ref={canvasRef} className="rd-canvas" aria-hidden="true" />

        <div className="rd-hud" aria-hidden="true">
          <span className="rd-chip"><b ref={distRef}>0 m</b></span>
          <span className="rd-chip rd-coins"><i className="rd-coin" /> <b ref={coinRef}>0</b></span>
        </div>
        {!endless && (
          <div className="rd-track" aria-hidden="true"><i ref={barRef} /></div>
        )}

        {!started && (
          <div className="rd-start">
            <p className="rd-start-title">{endless ? (mode === 'daily' ? 'Daily run' : 'Endless run') : `Level ${level}`}</p>
            <p className="rd-start-cta">Tap to start</p>
            <p className="rd-start-keys">Tap to jump · tap again to double jump · swipe down to slide</p>
          </div>
        )}
        {toast && <p className="rd-toast" role="status">{toast}</p>}

        <button
          type="button"
          className="rd-slide"
          aria-label="Slide"
          onPointerDown={slideButton}
          onPointerUp={e => e.stopPropagation()}
          onClick={e => e.stopPropagation()}
        >
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v13M6 11l6 6 6-6M5 21h14" />
          </svg>
        </button>
      </div>
    </div>
  )
}
