// The playing field: a canvas for the maze, a small DOM HUD on top (written through refs once per frame), the
// touch stick and swipe steering. All rules live in sim.js and all drawing in render.js.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createLoop } from '../../platform/loop'
import { checkAchievements } from '../../platform/achievements'
import { prefersReducedMotion } from '../../platform/settings'
import { vibrate } from '../../platform/haptics'
import Joystick from '../../platform/ui/Joystick'
import { DIR_NAMES, ENDLESS_LEVEL, generateLevel, getHint } from './levels'
import { createSim, hazardCells, respawn, steer, step, tickMsFor } from './sim'
import { createFx, draw, layout } from './render'
import { sfx, unlockAudio } from './audio'
import { config } from './config'
import './SerpentGame.css'

const KEYS = {
  ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd',
  ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r',
}
const SWIPE_PX = 22
const HINT_SECONDS = 3
const RESPAWN_MS = 900
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000

export default function SerpentBoard({ level, mode, seed, session }) {
  const endless = mode === 'endless'
  const ls = useMemo(() => generateLevel(seed, { level: endless ? ENDLESS_LEVEL : level, endless }), [seed, level, endless])
  const sim0 = useMemo(() => createSim(ls), [ls])
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const hud = useRef({})
  const steerRef = useRef(() => {})
  const swipe = useRef(null)
  const [ready, setReady] = useState(true)
  const intro = endless
    ? 'Endless run. The serpent speeds up every few orbs. How long can you get?'
    : `Level ${level}. Grow to ${ls.target} cells.${ls.portals.length ? ' Rings are portals.' : ''}${ls.hazards.length ? ' Red diamonds are hazards.' : ''}`

  useEffect(() => {
    const sim = sim0
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    let ctx = null
    try { ctx = canvas.getContext('2d') } catch { ctx = null }
    const reduced = prefersReducedMotion()
    const fx = createFx(reduced ? 24 : 120)
    const view = { w: 0, h: 0, dpr: 1 }
    const timers = []
    const hint = { cur: null, until: 0 }

    const fit = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight
      if (!w || !h) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      Object.assign(view, { w, h, dpr })
    }
    fit()
    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(fit)
      ro.observe(wrap)
    }

    const centre = cellIndex => {
      const { cell, ox, oy } = layout(view, ls)
      return [ox + (cellIndex % ls.w) * cell + cell / 2, oy + Math.floor(cellIndex / ls.w) * cell + cell / 2]
    }
    const setText = (key, value) => {
      const el = hud.current[key]
      if (el && el.textContent !== value) el.textContent = value
    }
    const showLength = () => {
      const len = sim.snake.length
      setText('len', endless ? `Length ${len}` : `Length ${len}/${ls.target}`)
      setText('speed', `${(1000 / tickMsFor(sim)).toFixed(1)} cells/s`)
      if (hud.current.bar) hud.current.bar.style.transform = `scaleX(${endless ? 0 : Math.min(1, (len - ls.startLen) / (ls.target - ls.startLen)).toFixed(3)})`
      session.setInfo({ label: 'Length', value: endless ? len : `${len}/${ls.target}` })
    }
    showLength()

    const drain = () => {
      for (const ev of sim.events) {
        switch (ev.type) {
          case 'start': setReady(false); sfx('start'); break
          case 'eat': {
            sfx('eat')
            session.noteMove(true)
            const [x, y] = centre(ev.cell)
            fx.burst(x, y, '#ffe45e', reduced ? 3 : 10)
            showLength()
            checkAchievements('snake', config.achievements, { length: ev.length, mode })
            break
          }
          case 'portal':
            sfx('portal')
            checkAchievements('snake', config.achievements, { portal: true, mode })
            break
          case 'die': {
            sfx('crash')
            vibrate(80)
            session.noteMove(false)
            const [x, y] = centre(ev.cell)
            fx.burst(x, y, '#ff3b5c', reduced ? 4 : 18, 140)
            const left = session.loseLife()
            session.announce(`Crashed into ${ev.cause === 'tail' ? 'your tail' : ev.cause === 'hazard' ? 'a hazard' : 'a wall'}.`)
            if (left > 0) {
              timers.push(setTimeout(() => {
                respawn(sim)
                hint.cur = null
                setReady(true)
                showLength()
              }, RESPAWN_MS))
            }
            break
          }
          case 'win': sfx('win'); session.win(); break
          default:
        }
      }
      sim.events.length = 0
    }

    const go = dir => {
      if (session.locked || session.paused) return
      unlockAudio()
      if (steer(sim, dir)) drain()
    }
    steerRef.current = go

    session.bindActions({
      hint: () => {
        if (sim.status !== 'run' && sim.status !== 'ready') return false
        const h = getHint(ls, { snake: sim.snake, dir: sim.dir, orb: sim.orb, hazards: hazardCells(sim) })
        if (!h) return false
        hint.cur = h
        hint.until = now() + HINT_SECONDS
        session.announce(`Hint: head ${DIR_NAMES[h.dir]} toward the orb.`)
        return true
      },
    })

    let last = now()
    const loop = createLoop({
      isPaused: () => session.paused || session.locked,
      update: dt => { step(sim, dt); if (sim.events.length) drain() },
      render: () => {
        const t = now()
        const real = Math.min(0.1, t - last)
        last = t
        if (!session.paused) fx.update(real)
        if (hint.cur && t > hint.until) hint.cur = null
        if (ctx && view.w) draw(ctx, sim, view, { time: t, reduced, hint: hint.cur, particles: fx.list })
      },
    })
    loop.start()

    const onKeyDown = e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const dir = KEYS[e.key]
      if (!dir) return
      if (document.querySelector('[aria-modal="true"]')) return
      if (e.key.startsWith('Arrow')) e.preventDefault()
      go(dir)
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      loop.stop()
      ro?.disconnect()
      timers.forEach(clearTimeout)
      window.removeEventListener('keydown', onKeyDown)
      steerRef.current = () => {}
    }
  }, [sim0, ls, session, endless, mode])

  // Swipe: a drag past SWIPE_PX turns the snake, and the next swipe can start from where the last one ended.
  const onPointerDown = e => { swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId } }
  const onPointerMove = e => {
    const s = swipe.current
    if (!s || s.id !== e.pointerId) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return
    steerRef.current(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : (dy < 0 ? 'u' : 'd'))
    swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  const onPointerEnd = () => { swipe.current = null }

  const set = key => el => { hud.current[key] = el }

  return (
    <div className="sn-root">
      <div
        ref={wrapRef}
        className="sn-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <canvas
          ref={canvasRef}
          className="sn-canvas"
          role="img"
          aria-label={`Neon Serpent maze. ${intro} Steer with the arrow keys or WASD, or swipe.`}
        />
        <div className="sn-hud" aria-hidden="true">
          <div className="sn-len"><i ref={set('bar')} /><b ref={set('len')} /></div>
          <span className="sn-speed" ref={set('speed')} />
        </div>
        {ready && (
          <div className="sn-banner" role="status">
            <b>{intro}</b>
            <span>Swipe, press an arrow key or use the stick to start.</span>
          </div>
        )}
      </div>
      <div className="sn-pad">
        <Joystick
          className="sn-stick"
          label="Steer the serpent"
          onDirections
          onChange={st => {
            if (!(st.left || st.right || st.up || st.down)) return
            steerRef.current(Math.abs(st.x) > Math.abs(st.y) ? (st.x < 0 ? 'l' : 'r') : (st.y < 0 ? 'u' : 'd'))
          }}
        />
      </div>
    </div>
  )
}
