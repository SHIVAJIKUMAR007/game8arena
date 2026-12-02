// The Tile Trio board: absolutely positioned tiles (real buttons, so keyboard and screen readers work), a seven-slot
// tray, and a shuffle button. Rules live in logic.js, generation and hints in levels.js, the search in solver.js.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { playSound } from '../../platform/sound'
import { vibrate } from '../../platform/haptics'
import { prefersReducedMotion } from '../../platform/settings'
import { createRng } from '../../platform/rng'
import { generateLevel, getHint } from './levels'
import { MAX_SHUFFLES, TRAY_SIZE, freeTiles, replay, returnTray } from './logic'
import { solve } from './solver'
import './TileGame.css'

// Every face has its own picture, so colour is never the only clue.
const FACES = [
  { s: '🍎', n: 'apple', c: '#e11d48' }, { s: '🍋', n: 'lemon', c: '#ca8a04' }, { s: '🍇', n: 'grapes', c: '#7c3aed' },
  { s: '🐟', n: 'fish', c: '#0284c7' }, { s: '🌵', n: 'cactus', c: '#15803d' }, { s: '⭐', n: 'star', c: '#d97706' },
  { s: '🔔', n: 'bell', c: '#b45309' }, { s: '🍄', n: 'mushroom', c: '#be123c' }, { s: '🌙', n: 'moon', c: '#4338ca' },
  { s: '🎈', n: 'balloon', c: '#db2777' },
]
const face = t => FACES[t % FACES.length]
const DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const RETURN_MS = 750 // how long a full tray is shown before its tiles go back on the board
const WIN_MS = 450

export default function TileBoard({ level, seed, session }) {
  const ls = useMemo(() => generateLevel(seed, { level }), [seed, level])
  return <Pile key={ls.id} ls={ls} session={session} />
}

function Pile({ ls, session }) {
  const n = ls.tiles.length
  const [types, setTypes] = useState(() => ls.tiles.map(t => t.type))
  const [picks, setPicks] = useState([])
  const [shuffles, setShuffles] = useState(MAX_SHUFFLES)
  const [hintId, setHintId] = useState(null)
  const [burst, setBurst] = useState(null) // { ids, type } the trio that just cleared
  const [msg, setMsg] = useState('Tap an uncovered tile.')
  const [focusId, setFocusId] = useState(null)
  const [overfull, setOverfull] = useState(false)

  const live = useRef({ types, picks, busy: false, won: false, streak: 0, shuffleNo: 0 })
  const timers = useRef([])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const tileRefs = useRef(new Map())

  const state = useMemo(() => replay(types, picks), [types, picks])
  const freeSet = useMemo(() => new Set(freeTiles(ls.above, state.picked)), [ls, state])
  const onBoard = n - state.picked.size
  useEffect(() => { session.setInfo({ label: 'Tiles', value: onBoard }) }, [onBoard, session])

  const commit = useCallback((nextPicks, nextTypes = live.current.types) => {
    live.current.picks = nextPicks
    live.current.types = nextTypes
    setPicks(nextPicks)
    setTypes(nextTypes)
  }, [])
  const say = useCallback(text => { setMsg(text); session.announce(text) }, [session])
  const blocked = () => session.locked || session.paused || live.current.busy || live.current.won

  const pick = useCallback(id => {
    const L = live.current
    if (blocked() || L.picks.includes(id)) return
    const cur = replay(L.types, L.picks)
    if (!freeTiles(ls.above, cur.picked).includes(id)) { playSound('blocked'); say('That tile is covered.'); return }
    const next = [...L.picks, id]
    const r = replay(L.types, next)
    commit(next)
    setHintId(null)
    const name = face(L.types[id]).n
    if (r.lastMatch) {
      L.streak++
      playSound('combo', L.streak)
      vibrate(25)
      session.noteMove(true)
      if (!prefersReducedMotion()) {
        setBurst({ ids: r.lastMatch, type: L.types[id], k: next.length })
        later(() => setBurst(b => (b && b.k === next.length ? null : b)), 520)
      }
      say(`Three ${name}s cleared.`)
    } else {
      playSound('tap')
      say(`${name} to the tray, ${r.tray.length} of ${TRAY_SIZE} slots used.`)
    }
    if (r.full >= 0) {
      L.busy = true
      L.streak = 0
      setOverfull(true)
      session.noteMove(false)
      const left = session.loseLife()
      if (left > 0) {
        say(`The tray is full. ${left} ${left === 1 ? 'life' : 'lives'} left. The tray tiles go back on the board.`)
        later(() => {
          commit(returnTray(L.types, next))
          L.busy = false
          setOverfull(false)
        }, RETURN_MS)
      } else {
        say('The tray is full.')
      }
      return
    }
    if (r.picked.size === n && !r.tray.length) {
      L.won = true
      say('Board cleared!')
      later(() => session.win(), WIN_MS)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ls, session, commit, say, n])

  const undo = useCallback(() => {
    const L = live.current
    if (blocked() || !L.picks.length) return false
    commit(L.picks.slice(0, -1))
    L.streak = 0
    setHintId(null)
    say('Last tile taken back.')
    return true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commit, say])

  const hint = useCallback(() => {
    const L = live.current
    if (blocked()) return false
    const h = getHint({ ...ls, tiles: ls.tiles.map((t, i) => ({ ...t, type: L.types[i] })), picks: L.picks })
    if (!h) return false
    say(h.text)
    if (h.tile == null) return false
    setHintId(h.tile)
    setFocusId(h.tile)
    return true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ls, say])

  const shuffle = () => {
    const L = live.current
    if (blocked() || shuffles <= 0) return
    const rest = ls.tiles.map(t => t.id).filter(id => !L.picks.includes(id))
    if (rest.length < 3) { say('Nothing left to shuffle.'); return }
    for (let attempt = 0; attempt < 30; attempt++) {
      const rng = createRng(`${ls.id}:shuffle:${L.shuffleNo}:${attempt}`)
      const faces = rng.shuffle(rest.map(id => L.types[id]))
      const next = L.types.slice()
      rest.forEach((id, i) => { next[id] = faces[i] })
      if (rest.every(id => next[id] === L.types[id])) continue
      if (solve(ls, { picks: L.picks, types: next, budget: 30000 }).status !== 'solved') continue
      L.shuffleNo++
      commit(L.picks, next)
      setShuffles(s => s - 1)
      setHintId(null)
      playSound('launch')
      say('Tiles shuffled.')
      return
    }
    say('No better deal found. Try undo or a hint.')
  }
  useEffect(() => { session.bindActions({ hint, undo }) }, [session, hint, undo])

  // Keep one tile in the tab order, and move focus between free tiles with the arrow keys.
  const tabId = focusId != null && freeSet.has(focusId) ? focusId : [...freeSet][0] ?? null
  const onKeyDown = e => {
    const d = DIRS[e.key]
    if (!d || tabId == null) return
    e.preventDefault()
    const from = ls.tiles[document.activeElement?.dataset?.tile != null ? Number(document.activeElement.dataset.tile) : tabId]
    let best = null
    let bestScore = Infinity
    for (const id of freeSet) {
      const t = ls.tiles[id]
      const dx = t.x - from.x, dy = t.y - from.y
      const along = dx * d[0] + dy * d[1]
      if (id === from.id || along <= 0) continue
      const across = Math.abs(d[0] ? dy : dx)
      const score = along + across * 2
      if (score < bestScore) { best = id; bestScore = score }
    }
    if (best != null) { setFocusId(best); tileRefs.current.get(best)?.focus() }
  }

  const W = ls.cols * 2, H = ls.rows * 2
  const burstFace = burst ? face(burst.type) : null
  const slots = Array.from({ length: TRAY_SIZE }, (_, i) => state.tray[i] ?? null)

  return (
    <div className="tt-root" data-full={overfull ? '1' : undefined}>
      <div className="tt-stage">
        <div
          className="tt-board" role="group" aria-label={`Tile Trio board, ${onBoard} tiles left`}
          style={{ '--w2': W, '--ratio': W / H }} onKeyDown={onKeyDown}
        >
          {ls.tiles.map(t => {
            if (state.picked.has(t.id)) return null
            const f = face(types[t.id])
            const free = freeSet.has(t.id)
            return (
              <button
                key={t.id} type="button" data-tile={t.id}
                ref={el => { if (el) tileRefs.current.set(t.id, el); else tileRefs.current.delete(t.id) }}
                className={`tt-tile${free ? '' : ' covered'}${hintId === t.id ? ' hint' : ''}`}
                style={{ left: `${(t.x / W) * 100}%`, top: `${(t.y / H) * 100}%`, width: `${(2 / W) * 100}%`, height: `${(2 / H) * 100}%`, zIndex: t.z * 10 + 1, '--face': f.c }}
                aria-label={`${f.n}, layer ${t.z + 1}${free ? '' : ', covered'}`}
                aria-disabled={free ? undefined : 'true'}
                tabIndex={t.id === tabId ? 0 : -1}
                onClick={() => pick(t.id)}
                onFocus={() => setFocusId(t.id)}
              >
                <span aria-hidden="true">{f.s}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="tt-tray" role="list" aria-label={`Tray, ${state.tray.length} of ${TRAY_SIZE} slots used`}>
        {slots.map((id, i) => {
          const f = id == null ? null : face(types[id])
          return (
            <div
              key={i} role="listitem" className={`tt-slot${f ? ' on' : ''}${f && id === picks[picks.length - 1] ? ' new' : ''}`}
              style={f ? { '--face': f.c } : undefined} aria-label={f ? f.n : 'empty slot'}
            >
              {f && <span aria-hidden="true">{f.s}</span>}
            </div>
          )
        })}
        {burst && (
          <div className="tt-burst" aria-hidden="true" style={{ '--face': burstFace.c }}>
            {[0, 1, 2].map(i => <span key={i}>{burstFace.s}</span>)}
          </div>
        )}
      </div>

      <div className="tt-controls">
        <p className="tt-msg" role="status">{msg}</p>
        <button type="button" className="lg-btn small" onClick={shuffle} disabled={shuffles <= 0} aria-label={`Shuffle, ${shuffles} left`}>
          🔀 Shuffle {shuffles}
        </button>
      </div>
    </div>
  )
}
