// Ludo on one device: against the computer, or passing the device between friends. It runs the same rules as the room
// host (server/ludo.js) inside this tab, so nothing is sent anywhere, and it returns the same shape as the online hook.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createLudo } from '../../../server/ludo.js'

const TICK_MS = 100

/** The seats for a local game: you plus computers, or a row of people sharing the device. */
export function localPlayers(mode, count) {
  const n = Math.min(4, Math.max(2, Number(count) || 2))
  if (mode === 'pass') return Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }))
  return [{ id: 'you', name: 'You' }, ...Array.from({ length: n - 1 }, (_, i) => ({ id: `bot${i + 1}`, name: `Computer ${i + 1}`, bot: true }))]
}

/**
 * @param {{ mode: 'cpu' | 'pass', count: number, random?: () => number }} opts count is the number of seats, 2 to 4
 */
export function useLocalLudo({ mode, count, random }) {
  const game = useRef(null)
  const [view, setView] = useState(null)
  const [at, setAt] = useState(0)
  const [round, setRound] = useState(0)

  useEffect(() => {
    const g = createLudo({ players: localPlayers(mode, count), random, now: Date.now(), turnSeconds: 0 })
    game.current = g
    // On a shared device the screen always shows the board from the point of view of whoever has the turn.
    const viewer = () => (mode === 'pass' ? g.turnId : 'you')
    const publish = t => {
      g.clearDirty()
      setView(g.view(viewer(), t))
      setAt(t)
    }
    publish(Date.now())
    const id = setInterval(() => {
      const t = Date.now()
      g.tick(t)
      if (g.dirty) publish(t)
    }, TICK_MS)
    return () => {
      clearInterval(id)
      game.current = null
    }
  }, [mode, count, random, round])

  const act = useCallback(msg => {
    const g = game.current
    if (!g) return
    const t = Date.now()
    // On a shared device the mover is whoever holds it. Against the computer only "you" may act, so a tap during a
    // computer's turn is refused by the rules.
    g.act(mode === 'pass' ? g.turnId : 'you', msg, t)
    if (g.dirty) {
      g.clearDirty()
      setView(g.view(mode === 'pass' ? g.turnId : 'you', t))
      setAt(t)
    }
  }, [mode])

  return {
    view,
    receivedAt: at,
    roll: useCallback(() => act({ a: 'roll' }), [act]),
    move: useCallback(token => act({ a: 'move', token }), [act]),
    again: useCallback(() => { setView(null); setRound(r => r + 1) }, []),
  }
}
