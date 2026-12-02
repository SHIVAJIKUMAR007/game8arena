// The playing field: a canvas for the arena, a small DOM HUD on top (crisp text, no re-renders: it is written
// through refs once per frame), the level-up picker, and the touch stick. All rules live in sim.js.
import { useEffect, useMemo, useRef, useState } from 'react'
import { createLoop } from '../../platform/loop'
import { checkAchievements } from '../../platform/achievements'
import { prefersReducedMotion } from '../../platform/settings'
import { vibrate } from '../../platform/haptics'
import Joystick from '../../platform/ui/Joystick'
import { generateLevel, getHint } from './levels'
import { choose, createSim, currentLevel, revive, setView, step } from './sim'
import { COLORS, createFx, draw, worldScale } from './render'
import { upgradeInfo } from './upgrades'
import { sfx } from './audio'
import { config } from './config'
import './SwarmGame.css'

const KEYS = {
  ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r',
  ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'n', s: 'n', S: 'n',
}
const clock = sec => {
  const v = Math.max(0, Math.ceil(sec))
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`
}
/** The picker's view of the sim: the offered ids, ranks so far, and whether this is a head-start pick. */
const snapshot = sim => (sim.choice ? { ids: [...sim.choice], ranks: { ...sim.ranks }, start: sim.t === 0, left: sim.pendingLevelUps } : null)
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000

export default function SwarmBoard({ level, mode, seed, session }) {
  const endless = mode === 'endless'
  const stage = useMemo(() => generateLevel(seed, { level, endless }), [seed, level, endless])
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const hud = useRef({})
  const simRef = useRef(null)
  const sim0 = useMemo(() => createSim(stage), [stage])
  const input = useRef({ keys: new Set(), jx: 0, jy: 0 })
  const [choice, setChoice] = useState(() => snapshot(sim0)) // later stages open on the head-start picks
  const [banner, setBanner] = useState(true)

  const intro = endless
    ? { title: 'Endless run', text: 'No timer. Enemies get tougher every 20 seconds. The first boss arrives at 1:20, then one every 100 seconds.' }
    : {
        title: stage.boss ? `Level ${level}: boss stage` : `Level ${level}`,
        text: `${stage.boss ? `Survive ${clock(stage.duration)}, then beat the Warden.` : `Survive ${clock(stage.duration)}.`} ${getHint(stage)}`,
      }

  // The stage intro shows once the head-start picks (if any) are done, for about four seconds.
  const choosing = Boolean(choice)
  useEffect(() => {
    if (!banner || choosing) return undefined
    const t = setTimeout(() => setBanner(false), 4200)
    return () => clearTimeout(t)
  }, [banner, choosing])


  const pick = i => {
    const sim = simRef.current
    if (!sim?.choice || session.paused) return
    const id = choose(sim, i)
    if (!id) return
    sfx('pick')
    session.announce(`${upgradeInfo(id).name} taken.`)
    setChoice(snapshot(sim))
  }
  const pickRef = useRef(pick)
  useEffect(() => { pickRef.current = pick })

  useEffect(() => {
    const sim = sim0
    simRef.current = sim
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    let ctx = null
    try { ctx = canvas.getContext('2d') } catch { ctx = null }
    const reduced = prefersReducedMotion()
    const fx = createFx(reduced ? 120 : 260)
    const view = { w: 0, h: 0, dpr: 1, scale: 1 }
    const timers = []
    const quiet = {} // last time each throttled sound played
    const play = (name, gap = 0) => {
      const t = now()
      if (gap && t - (quiet[name] || 0) < gap) return
      quiet[name] = t
      sfx(name)
    }

    const fit = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight
      if (!w || !h) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      Object.assign(view, { w, h, dpr, scale: worldScale(w, h) })
      setView(sim, w / 2 / view.scale, h / 2 / view.scale)
    }
    fit()
    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(fit)
      ro.observe(wrap)
    }

    let lastKills = -1
    let lastInfo = 0
    const drain = () => {
      for (const ev of sim.events) {
        switch (ev.type) {
          case 'shoot': play('shoot', 0.12); break
          case 'hit': play('hit', 0.07); fx.burst(ev.x, ev.y, '#ffffff', 2, 90, 2); break
          case 'kill':
            play('kill', 0.05)
            fx.burst(ev.x, ev.y, ev.elite ? '#ffd34d' : COLORS[ev.kind] || '#fff', ev.kind === 'boss' ? 40 : reduced ? 4 : 8, 160, ev.kind === 'boss' ? 6 : 3)
            break
          case 'pickup': play('pickup', 0.06); break
          case 'levelup':
            play('levelup')
            session.noteMove(true)
            checkAchievements('swarm', config.achievements, { heroLevel: ev.level, mode })
            break
          case 'hurt': play('hurt', 0.1); vibrate(30); break
          case 'burst': case 'charge': play('burst'); break
          case 'bossSpawn': play('boss'); session.announce('The Warden is here. Beat it to clear the stage.'); break
          case 'bossKill':
            session.noteMove(true)
            if (endless) checkAchievements('swarm', config.achievements, { endlessBoss: true, mode })
            break
          case 'down': {
            const left = session.loseLife()
            fx.ring(sim.hero.x, sim.hero.y, '#ef4444', 120)
            if (left > 0) timers.push(setTimeout(() => { if (simRef.current === sim) revive(sim) }, 800))
            break
          }
          case 'revive':
            play('revive')
            fx.ring(sim.hero.x, sim.hero.y, '#ffd166', 230)
            break
          case 'win': session.win(); break
          default:
        }
      }
      sim.events.length = 0
    }

    const readInput = () => {
      const k = input.current.keys
      let x = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0) + input.current.jx
      let y = (k.has('n') ? 1 : 0) - (k.has('u') ? 1 : 0) + input.current.jy
      const len = Math.hypot(x, y)
      if (len > 1) { x /= len; y /= len }
      return { x, y }
    }

    const setText = (key, value) => {
      const el = hud.current[key]
      if (el && el.textContent !== value) el.textContent = value
    }
    const setWidth = (key, frac) => {
      const el = hud.current[key]
      if (el) el.style.transform = `scaleX(${Math.max(0, Math.min(1, frac)).toFixed(3)})`
    }
    const updateHud = () => {
      const h = sim.hero
      setWidth('hp', h.hp / h.maxHp)
      setText('hpText', `${Math.ceil(h.hp)}/${h.maxHp}`)
      setWidth('xp', h.xp / h.xpNext)
      setText('lv', `Lv ${h.level}`)
      setText('kills', String(sim.kills))
      if (endless) {
        setWidth('timer', (sim.t % 20) / 20)
        setText('timerText', `${clock(sim.t)} · threat ${currentLevel(sim)}`)
      } else if (sim.boss) {
        setWidth('timer', sim.boss.hp / sim.boss.maxHp)
        setText('timerText', 'Warden')
      } else {
        setWidth('timer', sim.t / stage.duration)
        setText('timerText', stage.boss ? `Boss in ${clock(stage.duration - sim.t)}` : clock(stage.duration - sim.t))
      }
      if (hud.current.timerBox) hud.current.timerBox.dataset.boss = sim.boss ? '1' : ''
      const t = now()
      if (sim.kills !== lastKills && t - lastInfo > 0.5) {
        lastKills = sim.kills
        lastInfo = t
        session.setInfo({ label: 'Kills', value: sim.kills })
      }
    }

    let lastFrame = now()
    const loop = createLoop({
      isPaused: () => session.paused || session.locked || Boolean(sim.choice) || sim.down,
      update: dt => {
        step(sim, dt, readInput())
        if (sim.events.length) drain()
        if (sim.choice) setChoice(snapshot(sim))
      },
      render: () => {
        const t = now()
        const real = Math.min(0.1, t - lastFrame)
        lastFrame = t
        if (!session.paused) fx.update(real)
        if (ctx && view.w) draw(ctx, sim, view, fx, t)
        updateHud()
      },
    })
    loop.start()

    const onKeyDown = e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (sim.choice && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault()
        pickRef.current(Number(e.key) - 1)
        return
      }
      const k = KEYS[e.key]
      if (!k) return
      if (e.key.startsWith('Arrow')) e.preventDefault()
      input.current.keys.add(k)
    }
    const onKeyUp = e => {
      const k = KEYS[e.key]
      if (k) input.current.keys.delete(k)
    }
    const onBlur = () => input.current.keys.clear()
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)

    return () => {
      loop.stop()
      ro?.disconnect()
      timers.forEach(clearTimeout)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      simRef.current = null
    }
  }, [sim0, stage, session, endless, mode])

  const set = key => el => { hud.current[key] = el }

  return (
    <div className="sw-root">
      <div ref={wrapRef} className="sw-stage">
        <canvas
          ref={canvasRef}
          className="sw-canvas"
          role="img"
          aria-label={`Swarm Survivor arena. ${intro.title}. Move with WASD or the arrow keys; your hero fires by itself.`}
        />
      </div>

      <div className="sw-hud" aria-hidden="true">
        <div className="sw-vitals">
          <div className="sw-bar sw-hp"><i ref={set('hp')} /><span ref={set('hpText')} /></div>
          <div className="sw-bar sw-xp"><i ref={set('xp')} /><b ref={set('lv')} /></div>
        </div>
        <div className="sw-timer" ref={set('timerBox')}>
          <div className="sw-bar"><i ref={set('timer')} /></div>
          <span ref={set('timerText')} />
        </div>
        <div className="sw-kills"><span className="sw-skull" />{' '}<b ref={set('kills')}>0</b></div>
      </div>

      {banner && !choice && (
        <div className="sw-banner" role="status">
          <b>{intro.title}</b>
          <span>{intro.text}</span>
        </div>
      )}

      {choice && (
        <div className="sw-pick" role="dialog" aria-modal="true" aria-labelledby="sw-pick-title">
          <h2 id="sw-pick-title">
            {choice.start ? `Head start: pick an upgrade (${choice.left} left)` : choice.left > 1 ? `Level up! Pick an upgrade (${choice.left} left)` : 'Level up! Pick an upgrade'}
          </h2>
          <div className="sw-cards">
            {choice.ids.map((id, i) => {
              const u = upgradeInfo(id)
              const rank = choice.ranks[id] || 0
              return (
                <button key={id} className="sw-card" autoFocus={i === 0} onClick={() => pick(i)}>
                  <kbd>{i + 1}</kbd>
                  <span className="sw-card-icon" aria-hidden="true">{u.icon}</span>
                  <b>{u.name}</b>
                  <span className="sw-card-text">{u.text}</span>
                  {Number.isFinite(u.max) && (
                    <span className="sw-pips" aria-label={`Rank ${rank + 1} of ${u.max}`}>
                      {Array.from({ length: u.max }, (_, k) => <i key={k} className={k <= rank ? 'on' : ''} />)}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <Joystick
        className="sw-stick"
        label="Move your hero"
        onChange={st => { input.current.jx = st.x; input.current.jy = st.y }}
      />
    </div>
  )
}
