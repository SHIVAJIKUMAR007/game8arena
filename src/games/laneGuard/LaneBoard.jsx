// The Lane Guard field: a canvas for the map, plus ordinary DOM for the HUD and the build panel, so every action is a
// real button (tap, keyboard and screen reader all work). All rules live in sim.js; this file only wires input,
// the fixed-timestep loop and the shell's lives.
//
// Lives: the base has its own hit points. When they reach 0 the sim stops in 'down', the board spends one of the
// shell's three 💧 (session.loseLife), and, if any are left, restores the base after a short beat and lets the
// player replay the wave they were on with every tower and coin kept. At 0 shell lives the stage restarts.
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { createLoop } from '../../platform/loop'
import { checkAchievements } from '../../platform/achievements'
import { vibrate } from '../../platform/haptics'
import { generateLevel, getHint, rankSites } from './levels'
import { createSim, placeTower, reviveBase, sellTower, startWave, step, towerAt, upgradeTower } from './sim'
import { ENEMIES, MAX_TIER, TOWERS, TOWER_KINDS, towerStats, upgradeCost, sellValue } from './towers'
import { COLORS, cellAtPoint, createFx, draw, fit } from './render'
import { sfx } from './audio'
import { config } from './config'
import './LaneGame.css'

const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
const KIND_KEYS = { 1: 'arrow', 2: 'cannon', 3: 'frost' }
const WHY = {
  coins: 'Not enough coins.', path: 'Towers go on the open tiles, not on the path.', occupied: 'There is a tower there already.',
  busy: 'Upgrades happen between waves.', max: 'That tower is fully upgraded.', over: 'The stage is over.',
}
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000

export default function LaneBoard({ level, seed, session }) {
  const ls = useMemo(() => generateLevel(seed, { level }), [seed, level])
  return <Field key={ls.id} ls={ls} session={session} />
}

function Field({ ls, session }) {
  const sim = useMemo(() => createSim(ls), [ls])
  const simRef = useRef(sim)
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const start = useMemo(() => rankSites(ls)[0]?.cell ?? 0, [ls])
  const ctl = useRef({ cursor: start, sel: null, hint: null, speed: 1, shown: '' })
  const [cursor, setCursorState] = useState(start)
  const [sel, setSelState] = useState(null)
  const [hintCell, setHintState] = useState(null)
  const [speed, setSpeedState] = useState(1)
  const [msg, setMsg] = useState('')
  const [banner, setBanner] = useState(true)
  const [, bump] = useReducer(x => x + 1, 0)

  const setCursor = cell => { ctl.current.cursor = cell; setCursorState(cell) }
  const setSel = cell => { ctl.current.sel = cell; setSelState(cell) }
  const setHint = cell => { ctl.current.hint = cell; setHintState(cell) }
  const say = useCallback(text => { setMsg(text); session.announce(text) }, [session])

  useEffect(() => {
    const t = setTimeout(() => setBanner(false), 5000)
    return () => clearTimeout(t)
  }, [])

  const target = () => ctl.current.sel ?? ctl.current.cursor

  /* ───────────── actions (all return nothing; they report through say / sfx) ───────────── */
  const build = useCallback((kind, cell = target()) => {
    const r = placeTower(simRef.current, cell, kind)
    if (!r.ok) { sfx('deny'); say(WHY[r.reason] || 'Cannot build there.'); return }
    sfx('build')
    setSel(cell)
    if (ctl.current.hint === cell) setHint(null)
    say(`${TOWERS[kind].name} built. ${simRef.current.coins} coins left.`)
    bump()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say])

  const upgrade = useCallback((cell = target()) => {
    const r = upgradeTower(simRef.current, cell)
    if (!r.ok) { sfx('deny'); say(WHY[r.reason] || 'Pick a tower to upgrade.'); return }
    sfx('upgrade')
    say(`${TOWERS[r.tower.kind].name} upgraded to tier ${r.tower.tier}.`)
    if (r.tower.tier >= MAX_TIER) checkAchievements('lane', config.achievements, { maxTier: true })
    bump()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say])

  const sell = useCallback((cell = target()) => {
    const r = sellTower(simRef.current, cell)
    if (!r.ok) { sfx('deny'); say('Pick a tower to sell.'); return }
    sfx('sell')
    say(`Sold for ${r.refund} coins.`)
    bump()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say])

  const callWave = useCallback(() => {
    const s = simRef.current
    if (session.locked || session.paused) return
    if (!startWave(s)) { sfx('deny'); return }
    setBanner(false)
    setHint(null)
    sfx('wave')
    say(`Wave ${s.wave + 1} of ${s.level.waves.length} is coming.`)
    bump()
  }, [say, session])

  const toggleSpeed = useCallback(() => {
    const next = ctl.current.speed === 1 ? 2 : 1
    ctl.current.speed = next
    setSpeedState(next)
  }, [])

  const select = cell => {
    setCursor(cell)
    setSel(ctl.current.sel === cell ? null : cell)
  }

  /* ───────────── shell actions: hint ───────────── */
  useEffect(() => {
    session.bindActions({
      hint: () => {
        const s = simRef.current
        if (s.phase === 'won' || s.phase === 'down') return false
        const h = getHint({ ...ls, towers: s.towers.map(t => t.cell) })
        if (!h) { say('The board is full: try upgrading instead.'); return false }
        setHint(h.cell)
        setCursor(h.cell)
        setSel(h.cell)
        say(h.text)
        return true
      },
    })
  }, [session, ls, say])

  /* ───────────── loop ───────────── */
  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    let ctx = null
    try { ctx = canvas.getContext('2d') } catch { ctx = null }
    const fx = createFx()
    const view = { w: 0, h: 0, dpr: 1, cell: 1, ox: 0, oy: 0 }
    const timers = []
    const quiet = {}
    const play = (name, gap = 0) => {
      const t = now()
      if (gap && t - (quiet[name] || 0) < gap) return
      quiet[name] = t
      sfx(name)
    }

    const resize = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight
      if (!w || !h) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      Object.assign(view, { w, h, dpr }, fit(w, h, sim.w, sim.h))
    }
    resize()
    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize)
      ro.observe(wrap)
    }
    canvas.__laneView = view // read by the pointer handler

    const drain = () => {
      for (const ev of sim.events) {
        fx.event(ev)
        switch (ev.type) {
          case 'shot': play(ev.kind, 0.08); break
          case 'kill': play('kill', 0.05); break
          case 'boss': play('boss'); session.announce('A Warlord is coming.'); break
          case 'leak':
            session.noteMove(false)
            play('leak', 0.15)
            vibrate(40)
            session.announce(`An enemy got through. Base ${ev.base} of ${sim.baseMax}.`)
            break
          case 'waveClear':
            session.noteMove(true)
            play('clear')
            setMsg(`Wave ${ev.wave} cleared. +${ev.bonus} coins.`)
            session.announce(`Wave ${ev.wave} cleared. Plus ${ev.bonus} coins.`)
            checkAchievements('lane', config.achievements, { wavesCleared: ev.wave, flawlessWave: sim.base === sim.baseMax })
            bump()
            break
          case 'down': {
            const left = session.loseLife()
            if (left > 0) {
              session.announce(`The base fell. ${left} ${left === 1 ? 'life' : 'lives'} left. Replaying the wave.`)
              timers.push(setTimeout(() => {
                if (simRef.current === sim && reviveBase(sim)) { fx.clear(); sfx('revive'); bump() }
              }, 900))
            }
            bump()
            break
          }
          case 'win': session.win(); bump(); break
          default:
        }
      }
      sim.events.length = 0
    }

    let last = now()
    let lastInfo = ''
    const loop = createLoop({
      isPaused: () => session.paused || session.locked || sim.phase === 'down',
      update: dt => {
        for (let i = 0; i < ctl.current.speed; i++) step(sim, dt)
        if (sim.events.length) drain()
      },
      render: () => {
        const t = now()
        const real = Math.min(0.1, t - last)
        last = t
        if (!session.paused) fx.update(real)
        if (ctx && view.w) draw(ctx, sim, view, fx, { cursor: ctl.current.cursor, selected: ctl.current.sel, hint: ctl.current.hint, time: t })
        const info = `${Math.min(sim.wave + (sim.phase === 'wave' ? 1 : 0), sim.level.waves.length)}/${sim.level.waves.length}`
        if (info !== lastInfo) { lastInfo = info; session.setInfo({ label: 'Wave', value: info }) }
        const key = `${sim.coins}|${sim.base}|${sim.phase}|${sim.wave}`
        if (key !== ctl.current.shown) { ctl.current.shown = key; bump() }
      },
    })
    loop.start()

    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || session.paused || session.locked) return
      const inButton = e.target?.closest?.('button')
      const a = ARROWS[e.key]
      if (a) {
        e.preventDefault()
        const cur = ctl.current.cursor
        const c = Math.min(sim.w - 1, Math.max(0, (cur % sim.w) + a[0]))
        const r = Math.min(sim.h - 1, Math.max(0, Math.floor(cur / sim.w) + a[1]))
        setCursor(r * sim.w + c)
        return
      }
      if (e.key === 'Enter' || e.key === ' ') {
        if (inButton) return
        e.preventDefault()
        setSel(ctl.current.sel === ctl.current.cursor ? null : ctl.current.cursor)
        return
      }
      if (KIND_KEYS[e.key]) { e.preventDefault(); build(KIND_KEYS[e.key]); return }
      const k = e.key.toLowerCase()
      if (k === 'u') upgrade()
      else if (k === 's') sell()
      else if (k === 'n') callWave()
      else if (k === 'f') toggleSpeed()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      loop.stop()
      ro?.disconnect()
      timers.forEach(clearTimeout)
      window.removeEventListener('keydown', onKey)
    }
  }, [sim, session, build, upgrade, sell, callWave, toggleSpeed])

  const onPointerDown = e => {
    if (session.locked || session.paused) return
    const canvas = canvasRef.current
    const view = canvas.__laneView
    const rect = canvas.getBoundingClientRect()
    if (!view || !rect.width) return
    const cell = cellAtPoint(view, sim.w, sim.h, e.clientX - rect.left, e.clientY - rect.top)
    if (cell >= 0) select(cell)
  }

  /* ───────────── render ───────────── */
  const total = ls.waves.length
  const phase = sim.phase
  const shownWave = Math.min(sim.wave + (phase === 'wave' ? 1 : 0), total)
  const focus = sel
  const tower = focus != null ? towerAt(sim, focus) : null
  const onPath = focus != null && sim.pathSet.has(focus)
  const upCost = tower ? upgradeCost(tower.kind, tower.tier) : null
  const stats = tower ? towerStats(tower.kind, tower.tier) : null
  const nextWave = ls.waves[sim.wave]
  const preview = nextWave
    ? Object.entries(nextWave.groups.reduce((m, g) => ({ ...m, [g.kind]: (m[g.kind] || 0) + g.count }), {}))
      .map(([k, n]) => `${n} ${ENEMIES[k].name.toLowerCase()}${n > 1 && k !== 'boss' ? 's' : ''}`).join(', ')
    : ''

  return (
    <div className="ln-root">
      <div className="ln-hud">
        <span className="ln-pill" aria-label={`${sim.coins} coins`}>🪙 <b>{sim.coins}</b></span>
        <span className="ln-pill" aria-label={`Base ${sim.base} of ${sim.baseMax}`}>🏰 <b>{sim.base}</b>/{sim.baseMax}</span>
        <span className="ln-pill" aria-label={`Wave ${shownWave} of ${total}`}>🌊 <b>{shownWave}</b>/{total}</span>
      </div>

      <div ref={wrapRef} className="ln-stage">
        <canvas
          ref={canvasRef}
          className="ln-canvas"
          role="img"
          aria-label={`Lane Guard map, ${sim.w} by ${sim.h} tiles. Cursor at column ${(cursor % sim.w) + 1}, row ${Math.floor(cursor / sim.w) + 1}. Arrow keys move, Enter opens the tower menu, 1 2 3 build, N calls the next wave.`}
          onPointerDown={onPointerDown}
          onContextMenu={e => e.preventDefault()}
        />
        {banner && phase === 'prep' && sim.wave === 0 && (
          <div className="ln-banner" role="status">
            <b>{ls.boss ? `Level ${ls.level}: boss stage` : `Level ${ls.level}`}</b>
            <span>{total} waves. Tap an open tile to build, then press Start wave.</span>
          </div>
        )}
        {phase === 'down' && <div className="ln-banner ln-bad" aria-hidden="true"><b>The base fell</b></div>}
      </div>

      <div className="ln-panel">
        <p className="ln-note" aria-hidden="true" style={{ color: hintCell != null && focus === hintCell ? COLORS.hint : undefined }}>
          {msg || (phase === 'prep' && preview ? `Next: ${preview}.` : phase === 'wave' ? 'Wave in progress.' : '')}
        </p>

        {tower ? (
          <div className="ln-row" role="group" aria-label={`${TOWERS[tower.kind].name}, tier ${tower.tier}`}>
            <span className="ln-sel">{TOWERS[tower.kind].icon} T{tower.tier} · range {stats.range.toFixed(1)} · dmg {Math.round(stats.damage)}</span>
            <button className="lg-btn small" onClick={() => upgrade(tower.cell)} disabled={upCost == null || phase !== 'prep' || sim.coins < upCost}>
              {upCost == null ? 'Max tier' : `⬆ Upgrade ${upCost}`}
            </button>
            <button className="lg-btn small ghost" onClick={() => sell(tower.cell)}>Sell +{sellValue(tower.kind, tower.tier)}</button>
          </div>
        ) : focus != null && !onPath ? (
          <div className="ln-row" role="group" aria-label="Build a tower">
            {TOWER_KINDS.map((kind, i) => (
              <button key={kind} className="lg-btn small ln-build" onClick={() => build(kind, focus)} disabled={sim.coins < TOWERS[kind].cost || phase === 'won' || phase === 'down'} title={TOWERS[kind].text}>
                <kbd>{i + 1}</kbd> {TOWERS[kind].icon} {TOWERS[kind].name.split(' ')[0]} {TOWERS[kind].cost}
              </button>
            ))}
          </div>
        ) : (
          <div className="ln-row ln-dim">
            {onPath ? 'Enemies walk here. Towers go on the open tiles.' : 'Tap an open tile to build a tower.'}
          </div>
        )}

        <div className="ln-row">
          <button className="lg-btn big ln-go" onClick={callWave} disabled={phase !== 'prep'} aria-label={phase === 'prep' ? `Start wave ${sim.wave + 1} of ${total}` : 'Wave in progress'}>
            {phase === 'prep' ? `▶ Start wave ${sim.wave + 1}` : phase === 'wave' ? `Wave ${shownWave} of ${total}…` : phase === 'won' ? 'Cleared!' : 'Base fell'}
          </button>
          <button className="lg-btn small ghost" aria-pressed={speed === 2} onClick={toggleSpeed}>⏩ Speed ×{speed}</button>
        </div>
      </div>
    </div>
  )
}
