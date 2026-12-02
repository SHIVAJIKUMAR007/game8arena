// The Word Ladder Climb board: the target word, the ladder of steps so far, the word being typed and an on-screen
// keyboard. Rules and level generation live in levels.js and graph.js; this file only turns input into steps and
// talks to the shell (lives as stars, combo for steps toward the target, hint, undo, win).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { playSound } from '../../platform/sound'
import { vibrate } from '../../platform/haptics'
import { changedIndex, distance, isWord } from './graph'
import { generateLevel, getHint, lossesFor } from './levels'
import './LadderGame.css'

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
const WIN_DELAY_MS = 900
const up = w => w.toUpperCase()

/** Tiles for a word. `against` is the previous word, so the letter that changed can be highlighted. */
function Tiles({ word, length, against, tone = '' }) {
  return (
    <span className={`wl-tiles ${tone}`} aria-hidden="true">
      {Array.from({ length }, (_, i) => {
        const ch = word[i] || ''
        const changed = against && ch && against[i] !== ch
        return <span key={i} className={`wl-tile${ch ? ' filled' : ''}${changed ? ' chg' : ''}`}>{ch}</span>
      })}
    </span>
  )
}

/** One on-screen key. mousedown is cancelled so the button never keeps focus (a later Enter would press it again). */
function Key({ label, aria, wide = false, disabled, onPress }) {
  return (
    <button type="button" className={`wl-key${wide ? ' wide' : ''}`} aria-label={aria} disabled={disabled}
      onMouseDown={e => e.preventDefault()} onClick={onPress}>{label}</button>
  )
}

export default function LadderBoard({ level, seed, session }) {
  const puzzle = useMemo(() => generateLevel(seed, { level }), [seed, level])
  return <Ladder key={puzzle.id} p={puzzle} session={session} />
}

function Ladder({ p, session }) {
  const { length, goal, par } = p
  const [chain, setChain] = useState([p.start])
  const [typed, setTyped] = useState('')
  const [msg, setMsg] = useState(null) // { text, kind: 'error' | 'hint' | 'info', id }
  const [shake, setShake] = useState(0)
  const [won, setWon] = useState(false)

  const live = useRef({ chain, typed, won: false })
  useLayoutEffect(() => { live.current.chain = chain; live.current.typed = typed })
  const lost = useRef(0) // lives this ladder has taken so far
  const timers = useRef([])
  const endRef = useRef(null)
  const idRef = useRef(0)
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const steps = chain.length - 1
  useEffect(() => { session.setInfo({ label: 'Steps', value: `${steps} · par ${par}` }) }, [steps, par, session])
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: 'nearest' }) }, [chain.length])

  const say = useCallback((text, kind = 'info') => {
    setMsg({ text, kind, id: ++idRef.current })
    session.announce(text)
  }, [session])
  const blocked = () => session.locked || session.paused || live.current.won

  /** Keeps the lives lost equal to what the step count deserves, so undo gives lives back. */
  const syncLives = count => {
    const want = lossesFor(count, par)
    while (lost.current < want) {
      lost.current++
      session.loseLife()
    }
    while (lost.current > want) {
      lost.current--
      session.restoreLife()
    }
  }

  const reject = text => {
    setShake(s => s + 1)
    say(text, 'error')
    vibrate(40)
  }

  const type = useCallback(letter => {
    if (blocked() || live.current.typed.length >= length) return
    playSound('tap')
    setTyped(t => (t.length < length ? t + letter : t))
    setMsg(m => (m?.kind === 'error' ? null : m))
  }, [length]) // eslint-disable-line react-hooks/exhaustive-deps

  const erase = useCallback(() => {
    if (blocked()) return
    setTyped(t => t.slice(0, -1))
    setMsg(m => (m?.kind === 'error' ? null : m))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = useCallback(() => {
    if (blocked()) return
    const { chain: cur, typed: word } = live.current
    const last = cur[cur.length - 1]
    if (word.length < length) return reject(`Type a ${length} letter word first.`)
    if (!isWord(word)) return reject(`${up(word)} is not a word.`)
    if (word === last) return reject(`That is the word you are on. Change one letter.`)
    if (cur.includes(word)) return reject(`${up(word)} is already on your ladder.`)
    if (changedIndex(last, word) < 0) return reject('Change exactly one letter.')

    const next = [...cur, word]
    const closer = distance(word, goal) < distance(last, goal)
    live.current.chain = next
    setChain(next)
    setTyped('')
    live.current.typed = ''
    session.noteMove(closer)
    syncLives(next.length - 1)
    if (word === goal) {
      live.current.won = true
      setWon(true)
      playSound('win')
      say(`${up(word)} reached in ${next.length - 1} ${next.length - 1 === 1 ? 'step' : 'steps'}. Par is ${par}.`, 'info')
      timers.current.push(setTimeout(() => session.win(), WIN_DELAY_MS))
      return
    }
    say(closer ? `${up(word)}. Closer to ${up(goal)}.` : `${up(word)}. That moves away from ${up(goal)}.`, 'info')
  }, [length, goal, par, session, say]) // eslint-disable-line react-hooks/exhaustive-deps

  // Hint: names the next word on a shortest route from the word the player is on now.
  const hint = useCallback(() => {
    if (blocked()) return false
    const cur = live.current.chain
    const h = getHint({ ...p, current: cur[cur.length - 1] })
    if (!h) return false
    say(`💡 Try ${up(h.word)}: change letter ${h.index + 1} of ${up(h.from)}. ${h.remaining - 1 ? `${h.remaining - 1} more after that.` : 'That reaches the target.'}`, 'hint')
    return true
  }, [p, say]) // eslint-disable-line react-hooks/exhaustive-deps

  // Undo: takes back the last step (and the life it cost).
  const undo = useCallback(() => {
    if (blocked() || live.current.chain.length <= 1) return false
    const next = live.current.chain.slice(0, -1)
    live.current.chain = next
    setChain(next)
    setTyped('')
    live.current.typed = ''
    syncLives(next.length - 1)
    say(`Back to ${up(next[next.length - 1])}.`, 'info')
    return true
  }, [say]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { session.bindActions({ hint, undo }) }, [session, hint, undo])

  // Physical keyboard.
  useEffect(() => {
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (document.querySelector('[role="dialog"]')) return
      if (/^[a-zA-Z]$/.test(e.key)) type(e.key.toLowerCase())
      else if (e.key === 'Backspace') { e.preventDefault(); erase() }
      else if (e.key === 'Enter') { e.preventDefault(); submit() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [type, erase, submit])

  const last = chain[chain.length - 1]

  return (
    <div className="wl-root" style={{ '--len': length }} role="group" aria-label={`Word Ladder Climb: ${up(p.start)} to ${up(goal)} in ${par} steps`}>
      <div className="wl-goal">
        <span className="wl-goal-label">Reach</span>
        <Tiles word={goal} length={length} tone="goal" />
        <span className="wl-par" aria-label={`Shortest route ${par} steps`}>Par {par}</span>
      </div>

      <ol className="wl-ladder" aria-label="Your ladder">
        {chain.map((w, i) => (
          <li key={w} className={i === chain.length - 1 && won ? 'win' : ''} aria-label={i === 0 ? `Start: ${up(w)}` : `Step ${i}: ${up(w)}, letter ${changedIndex(chain[i - 1], w) + 1} changed`}>
            <span className="wl-n" aria-hidden="true">{i === 0 ? '▲' : i}</span>
            <Tiles word={w} length={length} against={i ? chain[i - 1] : null} tone={i === 0 ? 'start' : ''} />
          </li>
        ))}
        {!won && (
          <li className={`current${shake ? ' shake' : ''}`} key={`typing-${shake}`} aria-label={`Typing: ${typed ? up(typed) : 'empty'}`}>
            <span className="wl-n" aria-hidden="true">{chain.length}</span>
            <Tiles word={typed} length={length} against={last} />
          </li>
        )}
        <li ref={endRef} className="wl-end" aria-hidden="true" />
      </ol>

      <p className={`wl-msg ${msg?.kind || ''}`} aria-hidden="true">{msg ? <span key={msg.id}>{msg.text}</span> : null}</p>

      <div className="wl-kb" role="group" aria-label="Keyboard">
        {KEY_ROWS.map((row, ri) => (
          <div className="wl-kb-row" key={ri}>
            {ri === 2 && <Key wide label="Enter" aria="Enter, add word" disabled={won} onPress={submit} />}
            {[...row].map(c => <Key key={c} label={c} aria={c.toUpperCase()} disabled={won} onPress={() => type(c)} />)}
            {ri === 2 && <Key wide label="⌫" aria="Delete letter" disabled={won} onPress={erase} />}
          </div>
        ))}
      </div>
    </div>
  )
}
