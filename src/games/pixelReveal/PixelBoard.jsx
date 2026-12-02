import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { playSound } from '../../platform/sound'
import { vibrate } from '../../platform/haptics'
import { generateLevel, getHint } from './levels'
import {
  BLANK, CROSS, FILL, MISTAKE, actionFor, applyCell, colCells, emptyMarks, lineDone, progressOf, rowCells,
  strokeAxis, strokePath,
} from './logic'
import './PixelGame.css'

const KEYS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
const LONG_PRESS_MS = 400
const WIN_DELAY_MS = 1300 // long enough to watch the picture bloom before the shell's overlay

export default function PixelBoard({ level, seed, session }) {
  const puzzle = useMemo(() => generateLevel(seed, { level }), [seed, level])
  return <Grid key={puzzle.id} p={puzzle} session={session} />
}

function Grid({ p, session }) {
  const { n } = p
  const [marks, setMarks] = useState(() => emptyMarks(n))
  const [cursor, setCursor] = useState(0)
  const [mode, setMode] = useState('fill') // fill | cross
  const [won, setWon] = useState(false)
  const [flashLine, setFlashLine] = useState(null) // { type, index } shown after a hint
  const [msg, setMsg] = useState(null)

  const live = useRef({ marks, mode })
  useLayoutEffect(() => { live.current.marks = marks; live.current.mode = mode })
  const history = useRef([]) // [{ before, lost }]
  const stroke = useRef(null) // { action, start, axis, done:Set, before, lost, correct, stopped }
  const pending = useRef(null) // touch press waiting to become a tap, drag or long-press
  const wonRef = useRef(false)
  const svgRef = useRef(null)
  const timers = useRef([])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => () => { timers.current.forEach(clearTimeout); clearTimeout(pending.current?.timer) }, [])

  const prog = useMemo(() => progressOf(p, marks), [p, marks])
  useEffect(() => { session.setInfo({ label: 'Filled', value: `${prog.filled}/${prog.total}` }) }, [prog.filled, prog.total, session])

  const say = useCallback(text => { setMsg(text); session.announce(text) }, [session])
  const blocked = () => session.locked || session.paused || wonRef.current

  const commitMarks = next => { live.current.marks = next; setMarks(next) }

  const checkWin = useCallback(next => {
    if (wonRef.current || !progressOf(p, next).solved) return false
    wonRef.current = true
    setWon(true)
    setFlashLine(null)
    say(`Picture revealed: ${p.name}.`)
    later(() => session.win(), WIN_DELAY_MS)
    return true
  }, [p, say, session])

  /** Applies the stroke's action to every new square on its path. Stops at the first mistake. */
  const paint = useCallback(cells => {
    const s = stroke.current
    if (!s || s.stopped) return
    let next = live.current.marks
    for (const cell of cells) {
      if (s.done.has(cell)) continue
      s.done.add(cell)
      const r = applyCell(p, next, cell, s.action)
      next = r.marks
      if (r.result === 'fill') { s.correct++; playSound('tap') }
      if (r.result === 'cross' || r.result === 'erase') playSound('tap')
      if (r.result === 'mistake') {
        s.stopped = true
        s.lost++
        commitMarks(next)
        session.noteMove(false)
        const left = session.loseLife()
        say(left > 0 ? `That square is empty. ${left} ${left === 1 ? 'life' : 'lives'} left.` : 'That square is empty.')
        return
      }
      if (checkWin(next)) { commitMarks(next); s.stopped = true; return }
    }
    if (next !== live.current.marks) commitMarks(next)
  }, [p, session, say, checkWin])

  const beginStroke = useCallback((cell, action) => {
    stroke.current = { action, start: cell, axis: null, done: new Set(), before: live.current.marks, lost: 0, correct: 0, stopped: false }
    paint([cell])
  }, [paint])

  const extendStroke = useCallback(cell => {
    const s = stroke.current
    if (!s || s.stopped || cell < 0) return
    s.axis ??= strokeAxis(n, s.start, cell)
    if (!s.axis) return
    paint(strokePath(n, s.start, cell, s.axis))
  }, [n, paint])

  const endStroke = useCallback(() => {
    const s = stroke.current
    stroke.current = null
    if (!s) return
    if (live.current.marks !== s.before) history.current.push({ before: s.before, lost: s.lost })
    if (s.correct > 0 && s.lost === 0) session.noteMove(true)
    if (!s.lost && !wonRef.current) setMsg(null)
  }, [session])

  // ───── pointer ─────
  const cellAt = e => {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM?.()
    if (!ctm) return -1
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const { x, y } = pt.matrixTransform(ctm.inverse())
    const c = Math.floor(x), r = Math.floor(y)
    return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1
  }

  const startPending = (cell, pointerId) => {
    const timer = setTimeout(() => {
      const pd = pending.current
      if (!pd || pd.pointerId !== pointerId) return
      pending.current = null
      const mark = live.current.marks[cell]
      vibrate(20)
      beginStroke(cell, mark === BLANK ? 'cross' : actionFor(mark, live.current.mode))
    }, LONG_PRESS_MS)
    pending.current = { cell, pointerId, timer }
  }

  const onPointerDown = e => {
    if (blocked()) return
    const cell = cellAt(e)
    if (cell < 0) return
    e.preventDefault()
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* capture is a nicety */ }
    setCursor(cell)
    const mark = live.current.marks[cell]
    if (e.pointerType === 'mouse' || !e.pointerType) {
      const action = e.button === 2 ? (mark === CROSS ? 'erase' : 'cross') : actionFor(mark, live.current.mode)
      beginStroke(cell, action)
    } else {
      startPending(cell, e.pointerId)
    }
  }

  const onPointerMove = e => {
    const pd = pending.current
    if (pd && pd.pointerId === e.pointerId) {
      const cell = cellAt(e)
      if (cell < 0 || cell === pd.cell) return
      clearTimeout(pd.timer)
      pending.current = null
      beginStroke(pd.cell, actionFor(live.current.marks[pd.cell], live.current.mode))
      extendStroke(cell)
      return
    }
    if (stroke.current) extendStroke(cellAt(e))
  }

  const onPointerUp = e => {
    const pd = pending.current
    if (pd && pd.pointerId === e.pointerId) {
      clearTimeout(pd.timer)
      pending.current = null
      if (!blocked()) beginStroke(pd.cell, actionFor(live.current.marks[pd.cell], live.current.mode))
    }
    endStroke()
  }

  // ───── keyboard ─────
  const onKeyDown = e => {
    if (KEYS[e.key]) {
      e.preventDefault()
      const [dr, dc] = KEYS[e.key]
      const r = Math.floor(cursor / n) + dr, c = (cursor % n) + dc
      if (r >= 0 && r < n && c >= 0 && c < n) setCursor(r * n + c)
      return
    }
    if (blocked()) return
    const mark = live.current.marks[cursor]
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      beginStroke(cursor, mark === CROSS ? 'erase' : 'fill')
      endStroke()
    } else if (e.key === 'x' || e.key === 'X') {
      e.preventDefault()
      beginStroke(cursor, mark === CROSS ? 'erase' : 'cross')
      endStroke()
    } else if (e.key === 'm' || e.key === 'M') {
      setMode(m => (m === 'fill' ? 'cross' : 'fill'))
    }
  }

  // ───── hint and undo, driven by the shell's toolbar ─────
  useEffect(() => {
    session.bindActions({
      hint() {
        if (blocked()) return false
        const h = getHint({ ...p, marks: live.current.marks })
        if (!h) return false
        const before = live.current.marks
        const r = applyCell(p, before, h.cell, h.fill ? 'fill' : 'cross')
        if (r.marks === before) return false
        history.current.push({ before, lost: 0 })
        commitMarks(r.marks)
        setCursor(h.cell)
        setFlashLine(h.line)
        later(() => setFlashLine(f => (f === h.line ? null : f)), 2200)
        say(`Hint: ${h.text}`)
        checkWin(r.marks)
        return true
      },
      undo() {
        if (blocked()) return false
        const last = history.current.pop()
        if (!last) return false
        commitMarks(last.before)
        for (let i = 0; i < last.lost; i++) session.restoreLife()
        setMsg(null)
        return true
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, p, say, checkWin])

  // ───── drawing ─────
  const big = n >= 10
  const sp = big ? 0.68 : 0.62 // space per clue number
  const spV = 0.6
  const rowLen = Math.max(1, ...p.clues.rows.map(c => c.length))
  const colLen = Math.max(1, ...p.clues.cols.map(c => c.length))
  const L = rowLen * sp + 0.3
  const T = colLen * spV + 0.3
  const cr = Math.floor(cursor / n), cc = cursor % n

  const rowsDone = p.clues.rows.map((clue, r) => lineDone(clue, marks, rowCells(n, r)))
  const colsDone = p.clues.cols.map((clue, c) => lineDone(clue, marks, colCells(n, c)))
  const flashed = (type, i) => flashLine && flashLine.type === type && flashLine.index === i

  const label = i => {
    const where = `row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}`
    const m = marks[i]
    return `${where}: ${m === FILL ? 'filled' : m === CROSS ? 'marked empty' : m === MISTAKE ? 'empty (mistake)' : 'blank'}`
  }

  const guides = []
  for (let k = 0; k <= n; k++) {
    const major = k % 5 === 0 || k === n
    guides.push(<line key={`h${k}`} className={major ? 'px-line major' : 'px-line'} x1={0} y1={k} x2={n} y2={k} />)
    guides.push(<line key={`v${k}`} className={major ? 'px-line major' : 'px-line'} x1={k} y1={0} x2={k} y2={n} />)
  }

  return (
    <div className={`px-root${won ? ' won' : ''}`} style={{ '--n': n }}>
      <div className="px-stage">
        <svg
          ref={svgRef}
          className="px-grid"
          viewBox={`${-L} ${-T} ${L + n + 0.08} ${T + n + 0.08}`}
          preserveAspectRatio="xMidYMid meet"
          role="application"
          tabIndex={0}
          aria-label={`Pixel Reveal, ${n} by ${n}. Arrow keys move, Space fills, X marks empty. Cursor at ${label(cursor)}. Row clue ${p.clues.rows[cr].join(' ') || '0'}, column clue ${p.clues.cols[cc].join(' ') || '0'}.`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          onContextMenu={e => e.preventDefault()}
        >
          <rect className="px-board" x={0} y={0} width={n} height={n} rx={0.12} />

          {!won && (
            <g className="px-focus" aria-hidden="true">
              <rect x={-L} y={cr} width={L + n} height={1} />
              <rect x={cc} y={-T} width={1} height={T + n} />
            </g>
          )}
          {flashLine && !won && (
            <rect
              className="px-flash"
              x={flashLine.type === 'row' ? -L : flashLine.index}
              y={flashLine.type === 'row' ? flashLine.index : -T}
              width={flashLine.type === 'row' ? L + n : 1}
              height={flashLine.type === 'row' ? 1 : T + n}
            />
          )}

          {/* clues */}
          {p.clues.rows.map((clue, r) => {
            const nums = clue.length ? clue : [0]
            return (
              <g key={`rc${r}`} className={`px-clue${rowsDone[r] ? ' done' : ''}${r === cr ? ' on' : ''}${flashed('row', r) ? ' hint' : ''}`}>
                {nums.map((v, j) => (
                  <text key={j} x={-0.22 - (nums.length - 1 - j) * sp - sp / 2 + 0.1} y={r + 0.5} dy="0.18">{v}</text>
                ))}
              </g>
            )
          })}
          {p.clues.cols.map((clue, c) => {
            const nums = clue.length ? clue : [0]
            return (
              <g key={`cc${c}`} className={`px-clue${colsDone[c] ? ' done' : ''}${c === cc ? ' on' : ''}${flashed('col', c) ? ' hint' : ''}`}>
                {nums.map((v, j) => (
                  <text key={j} x={c + 0.5} y={-0.2 - (nums.length - 1 - j) * spV} dy="0">{v}</text>
                ))}
              </g>
            )
          })}

          {/* squares */}
          {marks.map((m, i) => {
            const x = i % n, y = Math.floor(i / n)
            if (won) {
              if (!p.colors[i]) return null
              return (
                <rect
                  key={i} className="px-pix" x={x} y={y} width={1.02} height={1.02}
                  style={{ fill: p.colors[i], '--d': `${(x + y) * (900 / (2 * n))}ms` }}
                />
              )
            }
            if (m === FILL) return <rect key={i} className="px-fill" x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={0.12} />
            if (m === CROSS || m === MISTAKE) {
              return (
                <path
                  key={i}
                  className={m === MISTAKE ? 'px-x bad' : 'px-x'}
                  d={`M${x + 0.3} ${y + 0.3}L${x + 0.7} ${y + 0.7}M${x + 0.7} ${y + 0.3}L${x + 0.3} ${y + 0.7}`}
                />
              )
            }
            return null
          })}

          <g className="px-lines" aria-hidden="true">{guides}</g>
          {!won && <rect className="px-cursor" x={cc + 0.04} y={cr + 0.04} width={0.92} height={0.92} rx={0.14} />}
        </svg>
      </div>

      {won ? (
        <p className="px-reveal" aria-hidden="true"><span>Picture revealed</span><b>{p.name}</b></p>
      ) : (
        <div className="px-controls">
          <div className="px-mode" role="group" aria-label="What a tap does">
            <button type="button" aria-pressed={mode === 'fill'} className={mode === 'fill' ? 'on' : ''} onClick={() => setMode('fill')}>
              <span className="px-swatch" aria-hidden="true" /> Fill
            </button>
            <button type="button" aria-pressed={mode === 'cross'} className={mode === 'cross' ? 'on' : ''} onClick={() => setMode('cross')}>
              <span aria-hidden="true">✕</span> Mark empty
            </button>
          </div>
          <p className="px-msg" aria-hidden="true">{msg || ' '}</p>
        </div>
      )}
    </div>
  )
}
