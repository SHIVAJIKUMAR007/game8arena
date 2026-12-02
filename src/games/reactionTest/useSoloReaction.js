// Single-player side of the reaction test. It runs the same rules the room host runs (server/reaction.js), but in
// this browser tab with no connection, and hands the Match screen the same `rt` shape the room hook does, so the
// pad, the board and the results screen are shared between solo and multiplayer.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createReaction } from '../../../server/reaction.js'
import { sfx } from './audio'

const ME = 'me'
const TICK_MS = 100

/**
 * @param {{ name?: string, onExit?: () => void }} opts
 * @returns the room-hook shape used by Match and Over, plus `solo: true`
 */
export function useSoloReaction({ name = 'You', onExit } = {}) {
  const game = useRef(null)
  const [view, setView] = useState(null)
  const [at, setAt] = useState(0)
  const [round, setRound] = useState(0) // bumped by "play again" to start a fresh game
  const exit = useRef(onExit)
  useEffect(() => { exit.current = onExit })

  useEffect(() => {
    const g = createReaction({ players: [{ id: ME, name }], now: Date.now() })
    game.current = g
    let wasOver = false
    const publish = t => {
      const v = g.view(ME, t)
      g.clearDirty()
      setView(v)
      setAt(t)
      if (v.phase === 'over' && !wasOver) sfx('done')
      wasOver = v.phase === 'over'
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
  }, [round, name])

  const report = useCallback((attempt, result) => {
    const g = game.current
    if (!g) return
    const t = Date.now()
    g.act(ME, { a: result.kind, attempt, ...(result.kind === 'tap' ? { ms: result.ms } : {}) }, t)
    if (g.dirty) {
      setView(g.view(ME, t))
      g.clearDirty()
      setAt(t)
    }
  }, [])

  return {
    solo: true,
    view,
    receivedAt: at,
    report,
    room: { hostId: ME, players: [{ id: ME, name }] },
    me: { id: ME },
    toLobby: useCallback(() => { setView(null); setRound(r => r + 1) }, []),
    leave: useCallback(() => exit.current?.(), []),
  }
}
