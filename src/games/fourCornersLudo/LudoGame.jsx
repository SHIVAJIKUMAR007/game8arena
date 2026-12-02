import { useEffect, useRef, useState } from 'react'
import LobbyShell from '../../platform/multiplayer/LobbyShell'
import RoomMenu from '../../platform/multiplayer/RoomMenu'
import '../../platform/multiplayer/multiplayer.css'
import { vibrate } from '../../platform/haptics'
import { readJSON, writeJSON } from '../../platform/storage'
import { sfx, unlockAudio } from './audio'
import { SEAT_COLORS, SEAT_NAMES } from './board'
import { describe, nameOf } from './events'
import LudoBoard from './LudoBoard'
import { useLocalLudo } from './useLocalLudo'
import { useLudo } from './useLudo'
import './LudoGame.css'

const RECORD_KEY = 'ludo:record'
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
const s = n => (n === 1 ? '' : 's')

function Die({ value, rolling, onClick, disabled, label }) {
  return (
    <button type="button" className={`lu-die ${rolling ? 'rolling' : ''}`} disabled={disabled} onClick={onClick} aria-label={label}>
      <span className="lu-faces" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <i key={i} className={(PIPS[value] || []).includes(i) ? 'pip' : ''} />)}
      </span>
    </button>
  )
}

function useCountdown(view, receivedAt) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!view?.left) return undefined
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [view?.left, view?.event?.seq])
  return view?.left ? Math.max(0, view.left - Math.floor((Math.max(now, receivedAt) - receivedAt) / 1000)) : 0
}

function Over({ view, mode, onAgain, onLeave, leaveLabel }) {
  const mine = view.winnerId === view.youId
  const [record, setRecord] = useState(null)
  const saved = useRef(false)
  useEffect(() => {
    if (mode !== 'cpu' || saved.current) return
    saved.current = true
    const before = readJSON(RECORD_KEY, null)
    const played = (Number.isFinite(before?.played) ? before.played : 0) + 1
    const won = (Number.isFinite(before?.won) ? before.won : 0) + (mine ? 1 : 0)
    writeJSON(RECORD_KEY, { played, won })
    setRecord({ played, won }) // eslint-disable-line react-hooks/set-state-in-effect
  }, [mode, mine])
  const winner = nameOf(view, view.winnerId)
  const title = mode === 'pass' ? `${winner} wins!` : mine ? 'You win!' : `${winner} wins`
  return (
    <div className="lu-overlay" role="dialog" aria-modal="true" aria-label="Game over">
      <div className={`lu-over ${mine || mode === 'pass' ? 'won' : 'lost'}`}>
        <h2>{title}</h2>
        <ol className="lu-standings">
          {view.standings.map(r => (
            <li key={r.id}>
              <span className="lu-dot" style={{ background: SEAT_COLORS[view.seats.find(x => x.id === r.id).seat] }} />
              <span>{r.name}</span>
              <b>{r.home}/4 home</b>
            </li>
          ))}
        </ol>
        {record && <p className="mp-note">You have won {record.won} of {record.played} game{s(record.played)} against the computer.</p>}
        {onAgain ? <button type="button" className="mp-btn good" autoFocus onClick={onAgain}>Play again</button> : <p className="mp-note">Waiting for the host…</p>}
        <button type="button" className="mp-btn ghost" onClick={onLeave}>{leaveLabel}</button>
      </div>
    </div>
  )
}

/** The game screen, the same for every mode: who is playing, the board, the die and a status line. */
function Match({ view, receivedAt, mode, onRoll, onMove, onAgain, onLeave, leaveLabel }) {
  const mover = view.seats.find(x => x.id === view.turnId)
  const over = view.phase === 'over'
  const myTurn = view.turnId === view.youId && !over
  const canRoll = myTurn && view.phase === 'roll'
  const canMove = myTurn && view.phase === 'move' && view.legal.length > 0
  const wait = useCountdown(view, receivedAt)
  const seq = view.event?.seq ?? 0
  const prev = useRef({ seq, mine: myTurn, over })

  // Sounds and a buzz for what just happened; skipped on the first render so joining mid-game is quiet.
  useEffect(() => {
    const before = prev.current
    prev.current = { seq, mine: myTurn, over }
    const e = view.event
    if (seq !== before.seq && e) {
      if (e.kind === 'roll') sfx('roll')
      else if (e.kind === 'capture') { sfx('capture'); vibrate(80) }
      else if (e.kind === 'move') sfx(e.home ? 'home' : e.from === -1 ? 'out' : 'move')
    }
    if (over && !before.over) sfx(view.winnerId === view.youId || mode === 'pass' ? 'win' : 'lose')
    else if (myTurn && !before.mine && !over && mode !== 'pass') { sfx('turn'); vibrate(30) }
  }, [seq, myTurn, over, view, mode])

  useEffect(() => {
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input, select, textarea')) return
      if ((e.key === 'r' || e.key === 'R') && canRoll) onRoll()
      else if (canMove && /^[1-4]$/.test(e.key) && view.legal.includes(Number(e.key) - 1)) onMove(Number(e.key) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canRoll, canMove, view.legal, onRoll, onMove])

  let status
  if (over) status = `${nameOf(view, view.winnerId)} brought all four tokens home.`
  else if (myTurn && view.phase === 'roll') status = mode === 'pass' ? `${mover.name}: roll the die.` : 'Your turn. Roll the die.'
  else if (myTurn) status = view.legal.length ? 'Tap a glowing token to move it.' : 'No token can move with this roll.'
  else status = `${mover.name} is ${view.phase === 'roll' ? 'about to roll' : 'choosing a move'}…`
  const said = describe(view)
  const rollLabel = canRoll ? 'Roll the die' : view.dice ? `Die shows ${view.dice}` : 'Die'

  return (
    <div className="lu-match">
      <ul className="lu-players" aria-label="Players">
        {view.seats.map(p => (
          <li key={p.id} className={`${p.id === view.turnId && !over ? 'turn' : ''} ${p.gone ? 'gone' : ''}`}>
            <span className="lu-dot" style={{ background: SEAT_COLORS[p.seat] }} aria-label={SEAT_NAMES[p.seat]} />
            <span className="lu-pname">{p.name}{p.id === view.youId && mode !== 'pass' ? ' (you)' : ''}{p.bot && !p.gone && mode === 'online' ? ' 🤖' : ''}{p.gone ? ' (left, computer plays)' : ''}</span>
            <b>{p.home}/4</b>
          </li>
        ))}
      </ul>
      <LudoBoard seats={view.seats} legal={view.legal} moverId={view.youId} onMove={onMove} />
      <div className="lu-controls">
        <Die key={seq} value={view.dice} rolling={view.event?.kind === 'roll'} onClick={() => { unlockAudio(); onRoll() }} disabled={!canRoll} label={rollLabel} />
        <div className="lu-say">
          <p className="lu-status" role="status">{status}{myTurn && wait > 0 && wait <= 10 ? ` (${wait}s)` : ''}</p>
          <p className="lu-last" aria-live="polite">{said}</p>
        </div>
      </div>
      {over && <Over view={view} mode={mode} onAgain={onAgain} onLeave={onLeave} leaveLabel={leaveLabel} />}
    </div>
  )
}

function LocalGame({ mode, count, onBack }) {
  const g = useLocalLudo({ mode, count })
  if (!g.view) return <p className="mp-note">Getting ready…</p>
  return (
    <Match
      view={g.view} receivedAt={g.receivedAt} mode={mode} onRoll={g.roll} onMove={g.move}
      onAgain={g.again} onLeave={onBack} leaveLabel="Back to modes"
    />
  )
}

function Lobby({ rt }) {
  const { room, me } = rt
  const isHost = room.hostId === me?.id
  const humans = room.players.length
  const bots = room.settings.bots ?? 0
  const maxBots = room.limits?.maxBots ?? 0
  const total = humans + bots
  return (
    <LobbyShell
      rt={rt} minPlayers={1} canStart={total >= 2}
      startNote={total < 2 && isHost ? 'Add a computer player, or wait for a friend to join.' : undefined}
      footer={
        <details className="mp-how">
          <summary>How to play</summary>
          <p>Two to four players race four tokens each around the board. Roll a 6 to bring a token out, and a 6 also gives you another turn.</p>
          <p>Land on an opponent to send their token home, unless it is on a star square. Get all four tokens into the middle to win.</p>
        </details>
      }
    >
      <label className="mp-field">
        <span>Computer players</span>
        {isHost ? (
          <select aria-label="Computer players" value={bots} onChange={e => rt.setSettings({ bots: Number(e.target.value) })}>
            {Array.from({ length: maxBots + 1 }, (_, n) => <option key={n} value={n}>{n === 0 ? 'None' : n}</option>)}
          </select>
        ) : <b>{bots === 0 ? 'None' : bots}</b>}
      </label>
      {bots > 0 && (
        <ul className="mp-players" aria-label="Computer players">
          {Array.from({ length: bots }, (_, i) => <li key={i}><span>🤖 Computer {i + 1}</span></li>)}
        </ul>
      )}
      <p className="mp-note">{total} of 4 seats filled. Seats fill with friends first, then computers. If a player leaves mid-game, the computer takes their seat.</p>
    </LobbyShell>
  )
}

function OnlineGame({ onBack }) {
  const rt = useLudo()
  if (!rt.room) {
    return (
      <>
        <button type="button" className="mp-btn ghost small lu-back" onClick={onBack}>← Modes</button>
        <RoomMenu rt={rt} nameKey="ludo:name" title="Play online" intro="Create a room and share the 4-letter code, or join a friend's room. Add computer players to fill empty seats. 2 to 4 players." />
      </>
    )
  }
  if (rt.room.phase === 'lobby' || !rt.view) return <Lobby rt={rt} />
  const isHost = rt.room.hostId === rt.me?.id
  return (
    <Match
      view={rt.view} receivedAt={rt.receivedAt} mode="online" onRoll={rt.roll} onMove={rt.move}
      onAgain={isHost ? rt.toLobby : null} onLeave={rt.leave} leaveLabel="Leave room"
    />
  )
}

function Chips({ label, options, value, onChange }) {
  return (
    <div className="lu-chips" role="radiogroup" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

/** The first screen: against the computer, pass and play on one device, or an online room. */
function Modes({ onStart }) {
  const [opponents, setOpponents] = useState(1)
  const [people, setPeople] = useState(2)
  return (
    <div className="mp-panel lu-modes">
      <h2>Four Corners Ludo</h2>
      <p className="mp-sub">Roll, race four tokens home and send your rivals back to base.</p>
      <section className="lu-mode">
        <h3>Play the computer</h3>
        <p className="mp-note">You against one to three computer players. Starts at once.</p>
        <Chips label="Computer opponents" value={opponents} onChange={setOpponents} options={[1, 2, 3].map(n => ({ value: n, label: `${n} opponent${s(n)}` }))} />
        <button type="button" className="mp-btn good" autoFocus onClick={() => onStart({ mode: 'cpu', count: opponents + 1 })}>Play vs computer</button>
      </section>
      <section className="lu-mode">
        <h3>Pass and play</h3>
        <p className="mp-note">Friends share one screen and take turns.</p>
        <Chips label="Players on this device" value={people} onChange={setPeople} options={[2, 3, 4].map(n => ({ value: n, label: `${n} players` }))} />
        <button type="button" className="mp-btn" onClick={() => onStart({ mode: 'pass', count: people })}>Start pass and play</button>
      </section>
      <section className="lu-mode">
        <h3>Online room</h3>
        <p className="mp-note">Play friends on their own phones with a 4-letter code. Fill empty seats with computers.</p>
        <button type="button" className="mp-btn" onClick={() => onStart({ mode: 'online' })}>Create or join a room</button>
      </section>
    </div>
  )
}

/** Four Corners Ludo: 2 to 4 players, people and computers, on one device or in online rooms. */
export default function LudoGame() {
  const [setup, setSetup] = useState(null) // null | { mode: 'cpu' | 'pass', count } | { mode: 'online' }
  const back = () => setSetup(null)
  let screen
  if (!setup) screen = <Modes onStart={setSetup} />
  else if (setup.mode === 'online') screen = <OnlineGame onBack={back} />
  else screen = <LocalGame mode={setup.mode} count={setup.count} onBack={back} />
  return <div className="mp-root lu-root">{screen}</div>
}
