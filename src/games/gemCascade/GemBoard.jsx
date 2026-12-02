// Gem Cascade board. Game rules live in logic.js and levels.js; this file only draws the board, reads input and
// plays each swap's cascade back step by step.
//
// Every gem is its own element keyed by a stable id and placed with a CSS transform, so a swap slides, a clear pops,
// and gravity moves the same element down. New gems carry `fall` (rows dropped) and animate in from above the board.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { prefersReducedMotion } from '../../platform/settings'
import { vibrate } from '../../platform/haptics'
import { BOMB, COLOR_NAMES, SHAPE_NAMES, adjacent, applySwap, colOf, isMovable, rowOf, startGame } from './logic'
import { describeGoal, generateLevel, getHint } from './levels'
import { sfx } from './audio'
import './GemGame.css'

const KEYS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
const EMPTY = new Set()

// Gem art: [light, base, dark] per colour, and one cut per colour so colour is never the only cue.
const GEM_COLORS = [
  ['#ff8a96', '#ec2f4b', '#8c0f26'],
  ['#8cc0ff', '#2f7cf6', '#123f9c'],
  ['#8ef0b6', '#19b865', '#0a6a39'],
  ['#fff08a', '#ffc21a', '#b07800'],
  ['#d7b4ff', '#9b5cf0', '#55239b'],
  ['#ffc08a', '#ff7a1a', '#a8420a'],
]
const STAR = Array.from({ length: 10 }, (_, k) => {
  const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 19 : 44
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(52 + r * Math.sin(a)).toFixed(1)}`
}).join(' ')
const SHAPES = [
  p => <circle {...p} cx="50" cy="50" r="40" />,
  p => <rect {...p} x="13" y="13" width="74" height="74" rx="16" />,
  p => <polygon {...p} points="50,6 92,50 50,94 8,50" />,
  p => <polygon {...p} points="50,9 93,86 7,86" />,
  p => <polygon {...p} points="50,6 89,28 89,72 50,94 11,72 11,28" />,
  p => <polygon {...p} points={STAR} />,
]

export function GemArt({ color, special, uid }) {
  if (color === BOMB) {
    return (
      <svg viewBox="0 0 100 100" className="gc-art bomb" aria-hidden="true">
        <circle cx="50" cy="50" r="40" fill={`url(#${uid}-bomb)`} stroke="#0d0619" strokeWidth="3" />
        <g className="gc-bomb-dots">
          {GEM_COLORS.map((c, k) => {
            const a = (k * Math.PI) / 3
            return <circle key={k} cx={50 + 24 * Math.cos(a)} cy={50 + 24 * Math.sin(a)} r="7" fill={c[1]} stroke={c[0]} strokeWidth="2" />
          })}
        </g>
        <circle cx="50" cy="50" r="9" fill="#fff" opacity=".9" />
        <ellipse cx="36" cy="30" rx="12" ry="6" fill="#fff" opacity=".35" transform="rotate(-30 36 30)" />
      </svg>
    )
  }
  const Shape = SHAPES[color]
  return (
    <svg viewBox="0 0 100 100" className="gc-art" aria-hidden="true">
      <Shape fill={`url(#${uid}-g${color})`} stroke={GEM_COLORS[color][2]} strokeWidth="3.5" strokeLinejoin="round" />
      <g transform="translate(50 52) scale(.52) translate(-50 -50)">
        <Shape fill="#fff" opacity=".2" />
      </g>
      <ellipse cx="35" cy="31" rx="13" ry="6.5" fill="#fff" opacity=".6" transform="rotate(-32 35 31)" />
      {special === 'row' && <path className="gc-stripe" d="M16 50H84M16 50l9-8M16 50l9 8M84 50l-9-8M84 50l-9 8" />}
      {special === 'col' && <path className="gc-stripe" d="M50 16V84M50 16l-8 9M50 16l8 9M50 84l-8-9M50 84l8-9" />}
    </svg>
  )
}

function Defs({ uid }) {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {GEM_COLORS.map(([light, base, dark], k) => (
          <linearGradient key={k} id={`${uid}-g${k}`} x1="0" y1="0" x2=".8" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset=".45" stopColor={base} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
        ))}
        <radialGradient id={`${uid}-bomb`} cx=".38" cy=".32" r=".8">
          <stop offset="0" stopColor="#6b4fa8" />
          <stop offset=".6" stopColor="#2a1650" />
          <stop offset="1" stopColor="#0d0619" />
        </radialGradient>
      </defs>
    </svg>
  )
}

export default function GemBoard({ level, seed, session }) {
  const lvl = useMemo(() => generateLevel(seed, { level }), [seed, level])
  return <Board key={lvl.id} level={lvl} session={session} />
}

function Board({ level, session }) {
  const uid = useId().replace(/:/g, '')
  const n = level.n
  const [game, setGame] = useState(() => startGame(level))
  const [view, setView] = useState(() => ({ cells: level.cells, popping: EMPTY, breaking: EMPTY, glow: EMPTY }))
  const [sel, setSel] = useState(-1)
  const [cursor, setCursor] = useState(() => Math.floor(n * n / 2) - Math.floor(n / 2))
  const [hint, setHint] = useState(null)
  const [beams, setBeams] = useState([])
  const [pops, setPops] = useState([])
  const [banner, setBanner] = useState(null)
  const [msg, setMsg] = useState('')

  const live = useRef({ game, busy: false, sel: -1 })
  useLayoutEffect(() => { live.current.game = game; live.current.sel = sel })
  const history = useRef([])
  const won = useRef(false)
  const boardRef = useRef(null)
  const drag = useRef(null)
  const timers = useRef([])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const say = useCallback(text => { setMsg(text); session.announce(text) }, [session])
  useEffect(() => { session.setInfo({ label: 'Moves', value: game.movesLeft }) }, [game.movesLeft, session])

  const blocked = () => live.current.busy || won.current || session.locked || session.paused

  /** End of a swap: commit the state and check the goal and the move budget. */
  const settle = useCallback(state => {
    live.current.busy = false
    if (state.done >= state.goal.need) {
      won.current = true
      setGame(state)
      say('Goal complete!')
      session.win()
      return
    }
    if (state.movesLeft <= 0) {
      const left = session.loseLife()
      const next = left > 0 ? { ...state, movesLeft: 5 } : state
      setGame(next)
      live.current.game = next
      if (left > 0) say('Out of moves. You lost a life and got 5 more moves.')
      return
    }
    setGame(state)
    if (state.movesLeft <= 3) say(`${state.movesLeft} ${state.movesLeft === 1 ? 'move' : 'moves'} left.`)
  }, [say, session])

  /** Plays a successful swap back: slide, then each cascade step (pop, then fall). */
  const play = useCallback(res => {
    const T = prefersReducedMotion() ? 0.2 : 1
    live.current.busy = true
    live.current.game = res.state
    setSel(-1)
    setHint(null)
    setView({ cells: res.swapped, popping: EMPTY, breaking: EMPTY, glow: EMPTY })
    sfx('swap')
    let t = 170 * T
    res.steps.forEach((step, k) => {
      const prev = k === 0 ? res.swapped : res.steps[k - 1].cells
      if (step.shuffle) {
        later(() => {
          setBanner({ key: `s${k}`, text: 'No moves left: shuffle!' })
          sfx('shuffle')
          setView({ cells: step.cells, popping: EMPTY, breaking: EMPTY, glow: EMPTY })
        }, t)
        t += 520 * T
        return
      }
      later(() => {
        const breaking = new Set([...step.stones, ...step.cleared.filter(c => prev[c.i].ice).map(c => c.i)])
        setView({ cells: prev, popping: new Set(step.cleared.map(c => c.id)), breaking, glow: new Set(step.created.map(c => c.id)) })
        sfx('match', step.cascade)
        if (breaking.size) sfx('crack')
        if (step.blasts.length) {
          sfx('blast')
          setBeams(step.blasts.map((b, j) => ({ ...b, key: `${k}-${j}-${b.at}` })))
        }
        vibrate(step.blasts.length ? [30, 20, 30] : 18)
        const cr = step.cleared.reduce((a, c) => [a[0] + rowOf(n, c.i), a[1] + colOf(n, c.i)], [0, 0])
        const m = Math.max(1, step.cleared.length)
        setPops(p => [...p.slice(-4), { key: `p${k}-${Date.now()}`, r: cr[0] / m, c: cr[1] / m, text: `+${step.cleared.length}` }])
        const made = step.created[0]
        if (made) { sfx('special'); setBanner({ key: `c${k}`, text: made.special === 'bomb' ? 'Colour bomb!' : 'Line blaster!' }) }
        else if (step.cascade >= 2) setBanner({ key: `k${k}`, text: step.cascade >= 4 ? `Huge cascade ×${step.cascade}` : `Cascade ×${step.cascade}` })
      }, t)
      t += 240 * T
      later(() => setView({ cells: step.cells, popping: EMPTY, breaking: EMPTY, glow: EMPTY }), t)
      t += 300 * T
    })
    later(() => { setBeams([]); settle(res.state) }, t)
  }, [n, settle])

  const trySwap = useCallback((a, b) => {
    if (blocked()) return
    const res = applySwap(live.current.game, a, b)
    setSel(-1)
    if (!res) { sfx('bad'); say(live.current.game.cells[a]?.ice || live.current.game.cells[b]?.ice ? 'Frozen gems can’t move. Match them to break the ice.' : 'Those two can’t swap.'); return }
    if (!res.ok) {
      const T = prefersReducedMotion() ? 0.2 : 1
      live.current.busy = true
      setView({ cells: res.swapped, popping: EMPTY, breaking: EMPTY, glow: EMPTY })
      sfx('bad')
      say('No match there.')
      later(() => setView({ cells: live.current.game.cells, popping: EMPTY, breaking: EMPTY, glow: EMPTY }), 190 * T)
      later(() => { live.current.busy = false }, 380 * T)
      return
    }
    history.current.push(live.current.game)
    session.noteMove(true)
    setMsg('')
    play(res)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, say, session])

  const tap = useCallback(cell => {
    if (blocked()) return
    const s = live.current.sel
    if (s >= 0 && adjacent(n, s, cell)) return trySwap(s, cell)
    if (s === cell) { setSel(-1); return }
    if (isMovable(live.current.game.cells[cell])) { setSel(cell); sfx('swap') } else setSel(-1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, trySwap])

  useEffect(() => {
    session.bindActions({
      hint() {
        if (blocked()) return false
        const h = getHint(live.current.game)
        if (!h) return false
        setHint([h.from, h.to])
        later(() => setHint(null), 3200)
        say(`Hint: swap ${describe(live.current.game.cells, h.from)} with the gem ${dirWord(n, h.from, h.to)}.`)
        return true
      },
      undo() {
        if (blocked()) return false
        const prev = history.current.pop()
        if (!prev) return false
        setGame(prev)
        live.current.game = prev
        setView({ cells: prev.cells, popping: EMPTY, breaking: EMPTY, glow: EMPTY })
        setSel(-1)
        setHint(null)
        say('Last swap undone.')
        return true
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, n, say])

  // ----- pointer: swipe, drag or tap-tap -----
  const cellAt = (x, y) => {
    const r = boardRef.current.getBoundingClientRect()
    if (!r.width) return -1
    const c = Math.floor(((x - r.left) / r.width) * n), row = Math.floor(((y - r.top) / r.height) * n)
    return c >= 0 && c < n && row >= 0 && row < n ? row * n + c : -1
  }
  const onPointerDown = e => {
    if (e.button > 0 || blocked()) return
    const cell = cellAt(e.clientX, e.clientY)
    if (cell < 0) return
    drag.current = { cell, x: e.clientX, y: e.clientY, moved: false }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* capture is a nicety */ }
    setCursor(cell)
  }
  const onPointerMove = e => {
    const d = drag.current
    if (!d || d.moved) return
    const size = boardRef.current.getBoundingClientRect().width / n
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < size * 0.32) return
    d.moved = true
    const r = rowOf(n, d.cell), c = colOf(n, d.cell)
    const [tr, tc] = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c]
    if (tr >= 0 && tr < n && tc >= 0 && tc < n) trySwap(d.cell, tr * n + tc)
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (d && !d.moved) tap(d.cell)
  }

  // ----- keyboard -----
  const onKeyDown = e => {
    if (KEYS[e.key]) {
      e.preventDefault()
      const [dr, dc] = KEYS[e.key]
      const from = live.current.sel >= 0 ? live.current.sel : cursor
      const r = rowOf(n, from) + dr, c = colOf(n, from) + dc
      if (r < 0 || r >= n || c < 0 || c >= n) return
      const to = r * n + c
      if (live.current.sel >= 0) trySwap(from, to)
      setCursor(to)
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      tap(cursor)
    }
  }

  const { goal } = game
  const pct = Math.round((game.done / goal.need) * 100)
  const warn = game.movesLeft <= 3
  const cells = view.cells
  const hinted = new Set(hint || [])
  const cellStyle = i => ({ transform: `translate(${colOf(n, i) * 100}%, ${rowOf(n, i) * 100}%)` })

  return (
    <div className="gc-root"><div className="gc-wrap">
      <Defs uid={uid} />
      <div className="gc-top">
        <div className="gc-goal" role="group" aria-label={`Goal: ${describeGoal(goal)}. ${game.done} of ${goal.need} done.`}>
          <span className="gc-goal-icon" aria-hidden="true">
            {goal.type === 'collect' ? <GemArt color={goal.color} uid={uid} /> : <span className={`gc-mini ${goal.type}`} />}
          </span>
          <span className="gc-goal-text">
            <span className="gc-goal-label">{describeGoal(goal)}</span>
            <span className="gc-bar"><i style={{ width: `${pct}%` }} /></span>
          </span>
          <b className="gc-goal-count">{game.done}<small>/{goal.need}</small></b>
        </div>
        <div className={`gc-moves${warn ? ' warn' : ''}`} aria-label={`${game.movesLeft} moves left`}>
          <b>{game.movesLeft}</b><span>moves</span>
        </div>
      </div>

      <div
        ref={boardRef}
        className="gc-board"
        style={{ '--n': n }}
        role="application"
        tabIndex={0}
        aria-label={`Gem Cascade, ${n} by ${n}. ${describeGoal(goal)}. Arrow keys move, Space picks a gem, then an arrow swaps it. Cursor on ${describe(cells, cursor)}.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { drag.current = null }}
        onKeyDown={onKeyDown}
      >
        <div className="gc-layer">
          {cells.map((cell, i) => (
            <div
              key={i}
              className={`gc-tile${(rowOf(n, i) + colOf(n, i)) % 2 ? ' alt' : ''}${cell.stone ? ' stone' : ''}${cell.stone && view.breaking.has(i) ? ' breaking' : ''}`}
              style={cellStyle(i)}
            />
          ))}
        </div>
        <div className="gc-layer">
          {cells.map((cell, i) => {
            const g = cell.gem
            if (!g) return null
            const cls = [
              'gc-gem',
              g.fall ? 'drop' : '',
              view.popping.has(g.id) ? 'pop' : '',
              view.glow.has(g.id) ? 'glow' : '',
              sel === i ? 'sel' : '',
              hinted.has(i) ? 'hint' : '',
              g.special ? `sp-${g.special}` : '',
            ].filter(Boolean).join(' ')
            return (
              <div key={g.id} className="gc-pos" style={cellStyle(i)}>
                <div className={cls} style={{ '--fall': g.fall || 0 }}>
                  <GemArt color={g.color} special={g.special} uid={uid} />
                </div>
              </div>
            )
          })}
        </div>
        <div className="gc-layer gc-top-layer">
          {cells.map((cell, i) => (cell.ice || view.breaking.has(i)) && !cell.stone ? (
            <div key={`i${i}`} className={`gc-ice${view.breaking.has(i) ? ' breaking' : ''}`} style={cellStyle(i)} />
          ) : null)}
          {beams.map(b => (
            <div
              key={b.key}
              className={`gc-beam ${b.dir}`}
              style={b.dir === 'row' ? { top: `${(rowOf(n, b.at) / n) * 100}%` } : { left: `${(colOf(n, b.at) / n) * 100}%` }}
            />
          ))}
          {pops.map(p => (
            <span key={p.key} className="gc-pop" style={{ left: `${((p.c + 0.5) / n) * 100}%`, top: `${((p.r + 0.5) / n) * 100}%` }}>{p.text}</span>
          ))}
          {banner && <span key={banner.key} className="gc-banner">{banner.text}</span>}
          <div className="gc-cursor" style={cellStyle(cursor)} />
        </div>
      </div>
      <p className="gc-msg" aria-hidden="true">{msg || ' '}</p>
    </div></div>
  )
}

function describe(cells, i) {
  const n = Math.round(Math.sqrt(cells.length))
  const where = `row ${rowOf(n, i) + 1}, column ${colOf(n, i) + 1}`
  const cell = cells[i]
  if (!cell) return where
  if (cell.stone) return `${where}: stone`
  const g = cell.gem
  if (!g) return `${where}: empty`
  if (g.color === BOMB) return `${where}: colour bomb`
  const sp = g.special === 'row' ? ' row blaster' : g.special === 'col' ? ' column blaster' : ''
  return `${where}: ${COLOR_NAMES[g.color]} ${SHAPE_NAMES[g.color]}${sp} gem${cell.ice ? ', frozen' : ''}`
}

const dirWord = (n, a, b) => (b === a + 1 ? 'to its right' : b === a - 1 ? 'to its left' : b === a + n ? 'below it' : 'above it')
