// The Dot Duel board: an SVG grid of dots, tappable lines between them, and a small score strip. All rules live in
// logic.js and the computer in ai.js. The shell supplies lives, hints, undo, stars and the win and lose screens.
import { useEffect, useMemo, useRef, useState } from 'react'
import { playSound } from '../../platform/sound'
import { vibrate } from '../../platform/haptics'
import { createRng } from '../../platform/rng'
import { chooseMove } from './ai'
import { generateLevel, getHint } from './levels'
import {
  applyEdge, createState, describeEdge, flipCursor, geometry, isDecided, lastTurnStart, moveCursor, PRE,
} from './logic'
import './DotGame.css'

/** Pause before each computer line, so you can follow what it did. */
export const AI_DELAY = 420
const RETRY_DELAY = 1700
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export default function DotBoard({ level, seed, session }) {
  const ls = useMemo(() => generateLevel(seed, { level }), [seed, level])
  return <Match key={ls.id} ls={ls} session={session} />
}

function Match({ ls, session }) {
  const { n } = ls
  const g = geometry(n)
  const [view, setView] = useState(() => ({ s: createState(n, ls.pre), last: -1 }))
  const [mode, setMode] = useState('ai') // ai | two
  const [cursor, setCursor] = useState(0)
  const [hintEdge, setHintEdge] = useState(-1)
  const [result, setResult] = useState(null) // { kind, text }
  const live = useRef({ s: view.s, hist: [], mode: 'ai', over: false, thinking: false, timers: [] })
  const s = view.s

  // The helpers below read only refs and stable setters, so closures made on any render stay correct.
  const say = text => session.announce(text)
  const commit = (next, last) => { live.current.s = next; setView({ s: next, last }) }
  const clearTimers = () => {
    const L = live.current
    L.timers.forEach(clearTimeout)
    L.timers = []
    L.thinking = false
  }
  const later = (fn, ms) => { live.current.timers.push(setTimeout(fn, ms)) }
  useEffect(() => () => clearTimers(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => {
    const L = live.current
    clearTimers()
    L.hist = []
    L.over = false
    setResult(null)
    setHintEdge(-1)
    commit(createState(n, ls.pre), -1)
  }

  const finish = state => {
    const L = live.current
    L.over = true
    clearTimers()
    const [, a, b] = state.score
    if (L.mode === 'two') {
      const text = a === b ? `A draw, ${a} boxes each.` : `Player ${a > b ? 1 : 2} wins ${Math.max(a, b)} to ${Math.min(a, b)}.`
      setResult({ kind: 'two', text })
      say(text)
    } else if (a > b) {
      const text = `You win ${a} to ${b}!`
      setResult({ kind: 'win', text })
      say(text)
      session.win()
    } else if (b > a) {
      const left = session.loseLife()
      const text = left > 0 ? `The computer wins ${b} to ${a}. You lose a life. Replaying the board.` : `The computer wins ${b} to ${a}.`
      setResult({ kind: 'loss', text })
      say(text)
      if (left > 0) later(reset, RETRY_DELAY)
    } else {
      const text = `A draw, ${a} boxes each. Replaying the board, no life lost.`
      setResult({ kind: 'draw', text })
      say(text)
      later(reset, RETRY_DELAY)
    }
  }

  const aiMove = () => {
    const L = live.current
    L.thinking = false
    const cur = L.s
    if (L.over || L.mode !== 'ai' || cur.turn !== 2 || session.locked) return
    const e = chooseMove(cur, ls.tier, createRng(`${ls.seed}:dots:ai:${cur.drawn}`))
    if (e >= 0) play(e)
  }

  function play(edge) {
    const L = live.current
    const before = L.s
    const who = before.turn
    const { state, completed, illegal } = applyEdge(before, edge)
    if (illegal) return
    L.hist.push({ state: before, player: who })
    setHintEdge(-1)
    commit(state, edge)
    playSound(completed ? 'combo' : 'tap', 1)
    vibrate(completed ? 25 : 8)
    if (L.mode === 'ai' && completed) session.noteMove(who === 1)
    if (isDecided(state)) { finish(state); return }
    const name = L.mode === 'ai' ? (who === 1 ? 'You' : 'The computer') : `Player ${who}`
    if (completed) say(`${name} closed ${completed === 1 ? 'a box' : `${completed} boxes`} and ${who === 1 || L.mode === 'two' ? 'go' : 'goes'} again.`)
    else if (L.mode === 'ai') say(who === 1 ? 'Computer’s turn.' : 'Your turn.')
    else say(`Player ${state.turn}’s turn.`)
    if (L.mode === 'ai' && state.turn === 2) {
      L.thinking = true
      later(aiMove, AI_DELAY)
    }
  }

  const tryHuman = e => {
    const L = live.current
    if (L.over || session.locked || session.paused) return
    if (L.mode === 'ai' && (L.s.turn !== 1 || L.thinking)) return
    if (L.s.edges[e]) { say('That line is already drawn.'); return }
    play(e)
  }

  const chooseMode = m => {
    const L = live.current
    if (m === L.mode) return
    L.mode = m
    setMode(m)
    reset()
    say(m === 'two' ? 'Two players. Player 1 starts.' : 'Playing the computer.')
  }

  useEffect(() => {
    session.bindActions({
      hint() {
        const L = live.current
        if (L.over || session.locked || (L.mode === 'ai' && (L.s.turn !== 1 || L.thinking))) return false
        const h = getHint({ ...ls, state: L.s })
        if (!h) return false
        setHintEdge(h.edge)
        setCursor(h.edge)
        say(`Hint: ${h.text}`)
        return true
      },
      undo() {
        const L = live.current
        if (L.over || session.locked) return false
        const i = lastTurnStart(L.hist, L.mode === 'ai' ? 2 : 0)
        if (i < 0) return false
        const snap = L.hist[i].state
        L.hist.length = i
        clearTimers()
        setHintEdge(-1)
        commit(snap, -1)
        say('Took back your last turn.')
        return true
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, ls])

  useEffect(() => { session.setInfo({ label: 'Boxes', value: `${s.score[1]}–${s.score[2]}` }) }, [s.score, session])

  const onKeyDown = e => {
    if (ARROWS[e.key]) {
      e.preventDefault()
      setCursor(c => moveCursor(n, c, ...ARROWS[e.key]))
    } else if (e.key === 'o' || e.key === 'O') {
      e.preventDefault()
      setCursor(c => flipCursor(n, c))
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      tryHuman(cursor)
    }
  }

  const solo = mode === 'ai'
  const names = solo ? ['You', 'Computer'] : ['Player 1', 'Player 2']
  const letters = solo ? ['Y', 'C'] : ['1', '2']
  const over = Boolean(result)
  const status = result
    ? result.text
    : solo
      ? (s.turn === 1 ? 'Your turn' : 'Computer is thinking…')
      : `${names[s.turn - 1]}’s turn`
  const cp = g.pos[cursor]

  return (
    <div className="dd-root">
      <div className="dd-score" aria-hidden="true">
        <span className={`dd-side p1${!over && s.turn === 1 ? ' on' : ''}`}>{names[0]} <b>{s.score[1]}</b></span>
        <span className="dd-vs">{solo ? `${ls.tier} computer` : 'pass and play'}</span>
        <span className={`dd-side p2${!over && s.turn === 2 ? ' on' : ''}`}>{names[1]} <b>{s.score[2]}</b></span>
      </div>

      <div className="dd-stage">
        <svg
          className="dd-svg"
          viewBox={`${-0.4} ${-0.4} ${n + 0.8} ${n + 0.8}`}
          preserveAspectRatio="xMidYMid meet"
          role="application"
          tabIndex={0}
          aria-label={`Dot Duel, ${n} by ${n} boxes. Arrow keys move between lines, O switches between horizontal and vertical, Space draws. Cursor on a ${describeEdge(n, cursor, s)}. ${names[0]} ${s.score[1]}, ${names[1]} ${s.score[2]}.`}
          onKeyDown={onKeyDown}
          onContextMenu={e => e.preventDefault()}
        >
          {s.boxes.map((owner, b) => {
            const x = b % n
            const y = Math.floor(b / n)
            return owner ? (
              <g key={b} className={`dd-box p${owner}`}>
                <rect x={x + 0.1} y={y + 0.1} width={0.8} height={0.8} rx={0.1} />
                <text x={x + 0.5} y={y + 0.5} dy="0.15">{letters[owner - 1]}</text>
              </g>
            ) : null
          })}

          {s.edges.map((v, e) => {
            const p = g.pos[e]
            const x2 = p.type === 'h' ? p.c + 1 : p.c
            const y2 = p.type === 'h' ? p.r : p.r + 1
            const cls = v
              ? `dd-edge ${v === PRE ? 'pre' : `p${v}`}${view.last === e ? ' last' : ''}`
              : `dd-edge open${hintEdge === e ? ' hint' : ''}`
            return <line key={e} className={cls} x1={p.c} y1={p.r} x2={x2} y2={y2} />
          })}

          {/* wide invisible targets so a thumb can hit a line */}
          {s.edges.map((v, e) => {
            if (v) return null
            const p = g.pos[e]
            return (
              <line
                key={`t${e}`}
                className="dd-hit"
                data-edge={e}
                x1={p.c} y1={p.r} x2={p.type === 'h' ? p.c + 1 : p.c} y2={p.type === 'h' ? p.r : p.r + 1}
                onClick={() => { setCursor(e); tryHuman(e) }}
              />
            )
          })}

          {Array.from({ length: (n + 1) * (n + 1) }, (_, i) => (
            <circle key={i} className="dd-dot" cx={i % (n + 1)} cy={Math.floor(i / (n + 1))} r={0.075} />
          ))}

          {!over && (
            <line
              className="dd-cursor"
              x1={cp.c} y1={cp.r} x2={cp.type === 'h' ? cp.c + 1 : cp.c} y2={cp.type === 'h' ? cp.r : cp.r + 1}
            />
          )}
        </svg>
      </div>

      <div className="dd-controls">
        <p className={`dd-status${result ? ` ${result.kind}` : ''}`} aria-hidden="true">{status}</p>
        <div className="dd-mode" role="group" aria-label="Opponent">
          <button type="button" aria-pressed={solo} className={solo ? 'on' : ''} onClick={() => chooseMode('ai')}>🤖 Computer</button>
          <button type="button" aria-pressed={!solo} className={!solo ? 'on' : ''} onClick={() => chooseMode('two')}>👥 2 players</button>
        </div>
        {result?.kind === 'two' && <button type="button" className="lg-btn small" onClick={reset}>Play again</button>}
      </div>
    </div>
  )
}
