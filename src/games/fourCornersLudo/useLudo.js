// The online side of Ludo: the latest state the room host sent, and the two things a player can do.
import { useCallback, useRef, useState } from 'react'
import { useRoomSocket } from '../../platform/multiplayer/useRoomSocket'

export function useLudo() {
  const [view, setView] = useState(null)
  const [at, setAt] = useState(0)
  const last = useRef(null)

  const onMessage = useCallback(m => {
    if (m.t === 'closed' || (m.t === 'room' && m.phase === 'lobby')) {
      last.current = null
      setView(null)
    } else if (m.t === 'lstate') {
      last.current = m
      setView(m)
      setAt(Date.now())
    }
  }, [])

  const sock = useRoomSocket({ game: 'ludo', onMessage })
  const { send } = sock
  return {
    ...sock,
    view,
    receivedAt: at,
    roll: useCallback(() => send({ t: 'ludo', a: 'roll' }), [send]),
    move: useCallback(token => send({ t: 'ludo', a: 'move', token }), [send]),
  }
}
