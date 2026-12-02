import { useCallback, useEffect, useRef, useState } from 'react'
import LobbyShell from '../../platform/multiplayer/LobbyShell'
import RoomMenu from '../../platform/multiplayer/RoomMenu'
import '../../platform/multiplayer/multiplayer.css'
import { vibrate } from '../../platform/haptics'
import { readJSON, writeJSON } from '../../platform/storage'
import { sfx, unlockAudio } from './audio'
import { rate } from './rate'
import { useReaction } from './useReaction'
import { useSoloReaction } from './useSoloReaction'
import './ReactionGame.css'

const BEST_KEY = 'reaction:best'
const fmt = ms => (ms == null ? '–' : `${ms} ms`)
const ordinal = n => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) || n % 10 > 3 ? 0 : n % 10]}`

/** One chip per attempt on the player board. */
function chip(r) {
  if (!r) return { text: '·', cls: 'empty', label: 'not played' }
  if (r.kind === 'done') return { text: '✓', cls: 'done', label: 'done' }
  if (r.kind === 'early') return { text: 'FS', cls: 'early', label: 'false start' }
  if (r.kind === 'miss') return { text: '✕', cls: 'miss', label: 'missed' }
  return { text: r.ms, cls: 'tap', label: `${r.ms} ms` }
}

function readBest() {
  const saved = readJSON(BEST_KEY, null)
  return saved && Number.isFinite(saved.average) && Number.isFinite(saved.best) ? saved : null
}

function Lobby({ rt }) {
  const alone = rt.room.players.length === 1
  return (
    <LobbyShell
      rt={rt} minPlayers={1}
      startNote={alone && rt.room.hostId === rt.me?.id ? 'You are the only player. Start now for a practice run, or wait for friends to join.' : undefined}
      footer={
        <details className="mp-how">
          <summary>How to play</summary>
          <p>Each attempt starts with a red box. After a random wait, the same for everyone, it turns green. Tap, click or press Space as fast as you can.</p>
          <p>Tap while it is red and it is a false start. No tap within 1.5 seconds is a miss. Both count as 1,500 ms in your average.</p>
          <p>After five attempts the lowest average wins. Your device times every tap, so a slow connection does not cost you.</p>
        </details>
      }
    >
      <ul className="rx-rules" aria-label="Rules">
        <li><b>{rt.room.limits?.attempts ?? 5}</b> attempts</li>
        <li><b>1.5–5 s</b> random wait</li>
        <li><b>Up to {rt.room.limits?.max ?? 8}</b> players</li>
      </ul>
    </LobbyShell>
  )
}

/**
 * The box. It runs this attempt's wait on this device, turns green, and times the tap with performance.now(), so
 * the number does not depend on the network. The result goes to the host, which checks it.
 */
function Pad({ view, wait, onReport }) {
  const live = view.phase === 'round'
  const me = view.players.find(p => p.id === view.youId)
  const fromHost = view.attempt ? me?.results[view.attempt - 1] : null
  const [stage, setStage] = useState('idle') // 'idle' | 'wait' | 'go' | 'done'
  const [local, setLocal] = useState(null) // this device's verdict for the attempt just played
  const pad = useRef(null)
  const goAt = useRef(0)
  const timers = useRef([])
  const latest = useRef({ view, onReport })
  useEffect(() => {
    latest.current = { view, onReport }
  })
  const key = live && !fromHost ? view.attempt : 0

  const clear = () => {
    timers.current.forEach(id => clearTimeout(id))
    timers.current = []
  }

  const finish = useCallback(result => {
    clear()
    const { view: v, onReport: report } = latest.current
    if (pad.current) pad.current.dataset.state = 'done'
    setStage('done')
    const { minHumanMs, responseMs } = v.rules
    let shown = result
    if (result.kind === 'tap' && result.ms < minHumanMs) shown = { kind: 'early', fast: true }
    else if (result.kind === 'tap' && result.ms > responseMs) shown = { kind: 'miss' }
    setLocal(shown)
    sfx(shown.kind === 'tap' ? 'tap' : shown.kind)
    if (shown.kind === 'early') vibrate([60, 40, 60])
    report(v.attempt, result)
  }, [])

  useEffect(() => {
    if (!key) {
      setStage(s => (s === 'done' ? s : 'idle')) // eslint-disable-line react-hooks/set-state-in-effect
      return undefined
    }
    const { view: v } = latest.current
    setLocal(null)
    setStage('wait')
    if (pad.current) pad.current.dataset.state = 'wait'
    let off = false
    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : fn => setTimeout(fn, 16)
    timers.current.push(setTimeout(() => {
      frame(() => {
        if (off) return
        // Paint green and start the clock in the same frame, so the time counts from what the player saw.
        if (pad.current) pad.current.dataset.state = 'go'
        goAt.current = performance.now()
        setStage('go')
        timers.current.push(setTimeout(() => finish({ kind: 'miss' }), v.rules.responseMs))
      })
    }, v.delay))
    return () => {
      off = true
      clear()
    }
  }, [key, finish])

  useEffect(() => {
    if (!live) setLocal(null) // eslint-disable-line react-hooks/set-state-in-effect
  }, [live, view.attempt])

  const press = useCallback(() => {
    if (stage === 'wait') finish({ kind: 'early' })
    else if (stage === 'go') finish({ kind: 'tap', ms: Math.max(0, Math.round(performance.now() - goAt.current)) })
  }, [stage, finish])

  useEffect(() => {
    if (stage !== 'wait' && stage !== 'go') return undefined
    const onKey = e => {
      if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return
      if (e.target?.closest?.('input, select, textarea')) return
      e.preventDefault()
      press()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stage, press])

  // What the box says. While the attempt is live this device's own verdict shows at once; after it, the host's.
  const shown = (live && local) || (view.phase === 'result' || live ? fromHost : null)
  let padState = 'ready'
  let big = ''
  let small = ''
  if (view.phase === 'ready') {
    big = String(wait || 1)
    small = 'Get ready. Tap the moment the box turns green.'
  } else if (live && stage === 'wait') {
    padState = 'wait'
    big = 'Wait…'
    small = 'Tap only when it turns green'
  } else if (live && stage === 'go') {
    padState = 'go'
    big = 'Tap!'
  } else if (shown) {
    padState = 'done'
    if (shown.kind === 'tap') {
      big = `${shown.ms} ms`
      small = rate(shown.ms)
    } else if (shown.kind === 'early') {
      big = 'Too soon!'
      small = shown.fast ? `Under ${view.rules.minHumanMs} ms is a guess, not a reaction. Counts as ${view.rules.penaltyMs.toLocaleString('en')} ms.` : `False start. Counts as ${view.rules.penaltyMs.toLocaleString('en')} ms.`
    } else if (shown.kind === 'miss') {
      big = 'Missed'
      small = `No tap within ${view.rules.responseMs / 1000} s. Counts as ${view.rules.penaltyMs.toLocaleString('en')} ms.`
    }
    if (view.phase === 'result') small = `${small}${small ? ' · ' : ''}Next attempt in ${wait}s`
    else if (live) {
      const waiting = view.players.filter(p => !p.gone && !p.results[view.attempt - 1]).length
      if (waiting) small = `${small}${small ? ' · ' : ''}Waiting for ${waiting} more…`
    }
  }

  return (
    <button
      ref={pad} type="button" className="rx-pad" data-state={padState}
      data-result={shown?.kind || undefined}
      aria-label={live ? (stage === 'go' ? 'Green: tap now' : 'Red: wait for green') : 'Reaction box'}
      onPointerDown={e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return
        unlockAudio()
        press()
      }}
      onContextMenu={e => e.preventDefault()}
    >
      <span className="rx-big" aria-live="assertive">{big}</span>
      {small && <span className="rx-small">{small}</span>}
    </button>
  )
}

function Board({ view }) {
  const n = view.attempts
  return (
    <ol className="rx-board" aria-label="Players">
      {view.players.map(p => (
        <li key={p.id} className={`${p.id === view.youId ? 'you' : ''} ${p.gone ? 'gone' : ''}`}>
          <span className="rx-name">{p.name}{p.id === view.youId ? ' (you)' : ''}{p.gone ? ' · left' : ''}</span>
          <span className="rx-chips">
            {Array.from({ length: n }, (_, i) => {
              const c = chip(p.results[i])
              return <i key={i} className={`rx-chip ${c.cls} ${i === view.attempt - 1 && view.phase !== 'over' ? 'now' : ''}`} title={`Attempt ${i + 1}: ${c.label}`} aria-label={`Attempt ${i + 1}: ${c.label}`}>{c.text}</i>
            })}
          </span>
          <span className="rx-avg"><small>avg</small>{p.average == null ? '–' : p.average}</span>
        </li>
      ))}
    </ol>
  )
}

function Over({ view, rt }) {
  const isHost = rt.room?.hostId === rt.me?.id
  const rows = view.standings || []
  const mine = rows.find(r => r.id === view.youId)
  const solo = rows.length === 1
  const [record, setRecord] = useState(() => ({ before: readBest(), now: null }))
  useEffect(() => {
    if (!mine || mine.average == null || mine.best == null) return
    const before = readBest()
    const next = { average: Math.min(mine.average, before?.average ?? Infinity), best: Math.min(mine.best, before?.best ?? Infinity) }
    writeJSON(BEST_KEY, next)
    setRecord({ before, now: next }) // eslint-disable-line react-hooks/set-state-in-effect
  }, [mine?.average, mine?.best]) // eslint-disable-line react-hooks/exhaustive-deps
  const newAvg = mine?.average != null && (!record.before || mine.average < record.before.average)

  let title = 'Your results'
  if (!solo && mine) title = mine.place === 1 ? (rows.filter(r => r.place === 1).length > 1 ? 'You share first place!' : 'You win!') : `You finished ${ordinal(mine.place)} of ${rows.length}`
  return (
    <div className="rx-overlay" role="dialog" aria-modal="true" aria-label="Results">
      <div className={`rx-over ${mine?.place === 1 && !solo ? 'won' : ''}`}>
        <h2>{title}</h2>
        {mine && (
          <div className="rx-stats">
            <div><span>Average</span><b>{fmt(mine.average)}</b></div>
            <div><span>Best</span><b>{fmt(mine.best)}</b></div>
          </div>
        )}
        {mine && (mine.early > 0 || mine.missed > 0) && (
          <p className="rx-note">{[mine.early && `${mine.early} false start${mine.early > 1 ? 's' : ''}`, mine.missed && `${mine.missed} miss${mine.missed > 1 ? 'es' : ''}`].filter(Boolean).join(' and ')} counted as {view.rules.penaltyMs.toLocaleString('en')} ms each.</p>
        )}
        {newAvg && record.before && <p className="rx-pb">New personal best average. Your last best was {record.before.average} ms.</p>}
        {newAvg && !record.before && <p className="rx-note">Saved as your personal best on this device.</p>}
        {!newAvg && record.now && <p className="rx-note">Personal best on this device: {record.now.average} ms average, {record.now.best} ms single tap.</p>}
        {!solo && (
          <table className="rx-table">
            <thead><tr><th scope="col">#</th><th scope="col">Player</th><th scope="col">Average</th><th scope="col">Best</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className={r.id === view.youId ? 'you' : ''}>
                  <td>{r.place}</td><td>{r.name}{r.gone ? ' (left)' : ''}</td><td>{fmt(r.average)}</td><td>{fmt(r.best)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {isHost ? <button type="button" className="mp-btn good" autoFocus onClick={rt.toLobby}>Play again</button> : <p className="mp-note">Waiting for the host…</p>}
        <button type="button" className="mp-btn ghost" onClick={rt.leave}>{rt.solo ? 'Back to modes' : 'Leave room'}</button>
      </div>
    </div>
  )
}

function useCountdown(view, receivedAt) {
  const [now, setNow] = useState(() => Date.now())
  const counting = view?.phase === 'ready' || view?.phase === 'result'
  useEffect(() => {
    if (!counting) return undefined
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [counting])
  return counting ? Math.max(1, view.left - Math.floor((Math.max(now, receivedAt) - receivedAt) / 1000)) : 0
}

function Match({ rt }) {
  const { view } = rt
  const wait = useCountdown(view, rt.receivedAt)
  const n = view.attempts
  return (
    <div className="rx-match">
      <header className="rx-head">
        <span>{view.phase === 'ready' ? 'Starting' : `Attempt ${Math.min(view.attempt, n)} of ${n}`}</span>
        <span className="rx-dots" aria-hidden="true">
          {Array.from({ length: n }, (_, i) => <i key={i} className={i < view.attempt - 1 || view.phase === 'over' ? 'past' : i === view.attempt - 1 ? 'now' : ''} />)}
        </span>
      </header>
      <Pad view={view} wait={wait} onReport={rt.report} />
      <Board view={view} />
      {view.phase === 'over' && <Over view={view} rt={rt} />}
    </div>
  )
}

function Multiplayer({ onBack }) {
  const rt = useReaction()
  let screen
  if (!rt.room) {
    screen = (
      <>
        <button type="button" className="mp-btn ghost small rx-back" onClick={onBack}>← Modes</button>
        <RoomMenu rt={rt} nameKey="reaction:name" title="Race friends" intro="Wait for red to turn green, then tap. Create a room and share the 4-letter code, or join a friend's room. Up to 8 players, five attempts each." />
      </>
    )
  } else if (rt.room.phase === 'lobby' || !rt.view) screen = <Lobby rt={rt} />
  else screen = <Match rt={rt} />
  return screen
}

function Solo({ onBack }) {
  const rt = useSoloReaction({ onExit: onBack })
  return rt.view ? <Match rt={rt} /> : <p className="mp-note">Getting ready…</p>
}

/** The first screen: play alone (nothing to connect) or race friends in a room. */
function Modes({ onPick }) {
  return (
    <div className="mp-panel">
      <h2>Reaction Time Test</h2>
      <p className="mp-sub">Wait for red to turn green, then tap. Five attempts give your average and best time.</p>
      <div className="rx-modes">
        <button type="button" className="mp-btn good big" autoFocus onClick={() => onPick('solo')}>
          <b>Play solo</b>
          <span>Start now. Beat your own best time.</span>
        </button>
        <button type="button" className="mp-btn big" onClick={() => onPick('multi')}>
          <b>Race friends</b>
          <span>Create or join a room. Up to 8 players.</span>
        </button>
      </div>
    </div>
  )
}

/** Reaction Time Test: play alone in this tab, or race up to 7 friends. Rooms run in the host's browser (or on the LAN server). */
export default function ReactionGame() {
  const [mode, setMode] = useState(null) // null | 'solo' | 'multi'
  const back = useCallback(() => setMode(null), [])
  return (
    <div className="mp-root rx-root">
      {mode === 'solo' ? <Solo onBack={back} /> : mode === 'multi' ? <Multiplayer onBack={back} /> : <Modes onPick={setMode} />}
    </div>
  )
}
