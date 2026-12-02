// The reaction test's side of the connection: the latest state the host sent, and the one thing a player does,
// which is report how an attempt went. The timing itself happens in the Pad, on this device.
import { useCallback, useRef, useState } from 'react'
import { useRoomSocket } from '../../platform/multiplayer/useRoomSocket'
import { sfx } from './audio'

export function useReaction() {
  const [view, setView] = useState(null)
  const [at, setAt] = useState(0)
  const last = useRef(null)

  const onMessage = useCallback(m => {
    if (m.t === 'closed' || (m.t === 'room' && m.phase === 'lobby')) {
      last.current = null
      setView(null)
    } else if (m.t === 'rxstate') {
      const before = last.current
      if (m.phase === 'over' && before && before.phase !== 'over') {
        const mine = m.standings?.find(s => s.id === m.youId)
        sfx(m.players.length > 1 && mine?.place === 1 ? 'win' : 'done')
      }
      last.current = m
      setView(m)
      setAt(Date.now())
    }
  }, [])

  const sock = useRoomSocket({ game: 'reaction', onMessage })
  const { send } = sock
  return {
    ...sock,
    view,
    receivedAt: at,
    /** @param {number} attempt @param {{ kind: 'tap'|'early'|'miss', ms?: number }} result */
    report: useCallback((attempt, result) => send({ t: 'rx', a: result.kind, attempt, ...(result.kind === 'tap' ? { ms: result.ms } : {}) }), [send]),
  }
}
