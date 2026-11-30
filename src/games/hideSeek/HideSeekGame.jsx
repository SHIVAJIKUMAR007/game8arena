import LobbyShell from '../../platform/multiplayer/LobbyShell'
import RoomMenu from '../../platform/multiplayer/RoomMenu'
import '../../platform/multiplayer/multiplayer.css'
import Arena from './Arena'
import { useRoom } from './useRoom'
import { maxMafia } from './vision'
import './HideSeekGame.css'

const DURATIONS = [
  [60, '1 minute'],
  [120, '2 minutes'],
  [180, '3 minutes'],
  [300, '5 minutes'],
]
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const mafiaOf = game => game.mafiaIds ?? [game.mafiaId]
const nameList = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`)
const mafiaNames = game => nameList(mafiaOf(game).map(id => game.players.find(p => p.id === id)?.name).filter(Boolean))

function Lobby({ rt }) {
  const { room, me } = rt
  const isHost = room.hostId === me?.id
  const mafia = room.settings.mafia ?? 1
  const mafiaLimit = room.limits?.maxMafia ?? 1
  const allowed = maxMafia(room.players.length)
  const tooMany = mafia > allowed
  return (
    <LobbyShell
      rt={rt}
      canStart={!tooMany}
      startNote={tooMany ? `${mafia} mafia need at least ${4 * mafia + 1} players. Villagers must outnumber the mafia more than 3 to 1.` : null}
      footer={
        <details className="mp-how">
          <summary>How to play</summary>
          <p>The host picks how many players are the <b>mafia</b> (villagers must outnumber them more than 3 to 1). The others get 15 seconds to hide, then the mafia are let loose.</p>
          <p>The mafia win by shooting everyone before the time runs out. If anyone is still alive at the end, the <b>villagers</b> win.</p>
          <p>Villagers see a short way all around them. The mafia only see a 120° cone in the direction they aim. Walls block everyone&apos;s view and the bullets.</p>
          <p>Every 30 seconds the mafia get a tip: an arrow pointing the way one villager is. That villager hears an alarm, so they know to move.</p>
          <p>Move with WASD or the arrow keys, aim with the mouse, click or press Space to shoot. On a phone, use the stick and tap to shoot.</p>
        </details>
      }
    >
      <label className="mp-field">
        <span>Map</span>
        {isHost ? (
          <select aria-label="Map" value={room.settings.map} onChange={e => rt.setMap(e.target.value)}>
            <option value="random">Random</option>
            {(room.maps || []).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        ) : (
          <b>{room.settings.map === 'random' ? 'Random' : (room.maps || []).find(m => m.id === room.settings.map)?.name}</b>
        )}
      </label>
      <label className="mp-field">
        <span>Round length</span>
        {isHost ? (
          <select aria-label="Round length" value={room.settings.duration} onChange={e => rt.setDuration(Number(e.target.value))}>
            {DURATIONS.map(([s, label]) => <option key={s} value={s}>{label}</option>)}
          </select>
        ) : (
          <b>{DURATIONS.find(([s]) => s === room.settings.duration)?.[1]}</b>
        )}
      </label>
      <label className="mp-field">
        <span>Mafia</span>
        {isHost && mafiaLimit > 1 ? (
          <select aria-label="Mafia" value={mafia} onChange={e => rt.setMafia(Number(e.target.value))}>
            {Array.from({ length: mafiaLimit }, (_, i) => i + 1).map(n => (
              <option key={n} value={n} disabled={n > allowed && n !== mafia}>
                {n} {n > allowed ? `(needs ${4 * n + 1}+ players)` : ''}
              </option>
            ))}
          </select>
        ) : (
          <b>{mafia}</b>
        )}
      </label>
    </LobbyShell>
  )
}

function Result({ rt }) {
  const { game, over, room, me } = rt
  const iAmMafia = mafiaOf(game).includes(game.you)
  const iWon = (over.winner === 'mafia') === iAmMafia
  const isHost = room?.hostId === me?.id
  return (
    <div className="hs-overlay" role="dialog" aria-modal="true" aria-label="Game over">
      <div className={`hs-result ${iWon ? 'won' : 'lost'}`}>
        <h2>{over.winner === 'mafia' ? 'Mafia wins!' : 'Villagers win!'}</h2>
        <p>
          {over.winner === 'mafia'
            ? `${mafiaNames(game)} got everyone.`
            : `${over.survivors} ${over.survivors === 1 ? 'villager' : 'villagers'} survived.`}
          {' '}{iWon ? 'You won!' : 'Better luck next round.'}
        </p>
        {isHost ? (
          <button type="button" className="mp-btn primary" autoFocus onClick={rt.toLobby}>Play again</button>
        ) : (
          <p className="mp-note">Waiting for the host…</p>
        )}
        <button type="button" className="mp-btn ghost" onClick={rt.leave}>Leave room</button>
      </div>
    </div>
  )
}

function Match({ rt }) {
  const { game, hud } = rt
  const iAmMafia = mafiaOf(game).includes(game.you)
  const partners = nameList(mafiaOf(game).filter(id => id !== game.you).map(id => game.players.find(p => p.id === id)?.name).filter(Boolean))
  let tipBanner = null
  if (hud?.meAlive && hud.tip === 'mafia') tipBanner = 'Tip! A villager is that way. Follow the red arrow.'
  else if (hud?.meAlive && hud.tip === 'you') tipBanner = 'Alarm! The mafia know which way you are. Move now!'
  else if (hud?.meAlive && hud.tip === 'other') tipBanner = 'The mafia got a tip about where a villager is hiding.'
  return (
    <div className="hs-match">
      <header className="hs-hud">
        <span className={`hs-role ${iAmMafia ? 'mafia' : ''}`}>{iAmMafia ? `You are the MAFIA${partners ? ` with ${partners}` : ''}` : `Hide! Mafia: ${mafiaNames(game)}`}</span>
        <span className="hs-time" aria-label="Time left">{hud ? clock(hud.phase === 'hide' ? game.duration : hud.left) : clock(game.duration)}</span>
        <span className="hs-alive">
          {game.mapName} · {hud ? `${hud.alive}/${hud.total} alive` : ''}
          {hud?.phase === 'play' && hud.nextTip !== null ? ` · tip in ${hud.nextTip}s` : ''}
        </span>
      </header>
      {hud?.phase === 'hide' && (
        <div className="hs-banner" role="status">
          {iAmMafia ? `Wait… the others are hiding (${hud.left}s)` : `Run and hide! The mafia is released in ${hud.left}s`}
        </div>
      )}
      {hud && !hud.meAlive && !rt.over && <div className="hs-banner dead" role="status">You are out. Watching the rest.</div>}
      {tipBanner && !rt.over && (
        <div className={`hs-banner tip ${hud.tip}`} role="alert">{tipBanner}</div>
      )}
      <Arena game={game} snapRef={rt.snapRef} shotsRef={rt.shotsRef} send={rt.send} />
      {rt.over && <Result rt={rt} />}
    </div>
  )
}

/** Mafia Hunt: multiplayer hide and seek. Rooms and the game itself run on the LAN server (server/). */
export default function HideSeekGame() {
  const rt = useRoom()
  let screen
  if (!rt.room) {
    screen = (
      <RoomMenu
        rt={rt} nameKey="hideseek:name" title="Mafia Hunt"
        intro="One player is the mafia with a gun. Everyone else hides and tries to survive until time runs out."
      />
    )
  } else if (rt.room.phase === 'lobby' || !rt.game) screen = <Lobby rt={rt} />
  else screen = <Match rt={rt} />
  return <div className="mp-root">{screen}</div>
}
