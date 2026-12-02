// Reaction Time Test for 1 to 8 players. Pure rules, no sockets or timers: the hub calls act(), leave() and tick(now)
// and sends each player view(id).
//
// Every attempt, all players get the same random wait before the box turns green. Each player's own device runs that
// wait and measures the reaction, so network lag never adds to anyone's time; the device reports the result here.
// The host still checks it: a reaction under MIN_HUMAN_MS, or a tap that reaches the host before the wait could have
// run out, counts as a false start.
//
//   ready (short countdown) -> round (attempt live) -> result (everyone's time) -> round ... -> over (standings)
export const MIN_PLAYERS = 1
export const MAX_PLAYERS = 8
export const ATTEMPTS = 5
export const DELAY_MIN_MS = 1500
export const DELAY_MAX_MS = 5000
export const MIN_HUMAN_MS = 100 // faster than this is a guess, not a reaction (the same line sprint starts use)
export const RESPONSE_MS = 1500 // no tap this long after green is a miss
export const PENALTY_MS = 1500 // what a false start or a miss adds to the average
export const READY_MS = 3000
export const RESULT_MS = 2500
const GRACE_MS = 2500 // extra time for a slow connection before the host gives up on a player
const EARLY_SLACK_MS = 100 // timer jitter allowed when checking that a tap could not have come before green

export const defaultSettings = () => ({})

/**
 * Scores one attempt: a tap time in ms, or the penalty for a false start or a miss.
 * @param {{ kind: 'tap'|'early'|'miss', ms?: number } | null} r
 */
export const attemptScore = r => (r?.kind === 'tap' ? r.ms : PENALTY_MS)

/** Average (penalties included), best tap, and the false-start and miss counts over the attempts played so far. */
export function summarize(results) {
  const played = results.filter(Boolean)
  const taps = played.filter(r => r.kind === 'tap').map(r => r.ms)
  return {
    average: played.length ? Math.round(played.reduce((sum, r) => sum + attemptScore(r), 0) / played.length) : null,
    best: taps.length ? Math.min(...taps) : null,
    early: played.filter(r => r.kind === 'early').length,
    missed: played.filter(r => r.kind === 'miss').length,
  }
}

/** Sorts players by average, then by best tap. Equal players share a place. */
export function rank(rows) {
  const key = r => [r.average ?? Infinity, r.best ?? Infinity]
  const sorted = rows.slice().sort((a, b) => {
    const [a1, a2] = key(a)
    const [b1, b2] = key(b)
    return a1 - b1 || a2 - b2
  })
  let place = 0
  return sorted.map((r, i) => {
    const prev = sorted[i - 1]
    if (!prev || key(prev)[0] !== key(r)[0] || key(prev)[1] !== key(r)[1]) place = i + 1
    return { ...r, place }
  })
}

/**
 * @param {{ players: {id: string, name: string}[], random?: () => number, now?: number }} opts  players[0] is the host.
 */
export function createReaction({ players, random = Math.random, now = 0 }) {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) throw new Error(`Reaction Time Test needs 1 to ${MAX_PLAYERS} players.`)
  const seats = players.map(p => ({ id: p.id, name: p.name, gone: false, results: Array(ATTEMPTS).fill(null) }))
  const byId = new Map(seats.map(s => [s.id, s]))
  const g = {
    phase: 'ready', // 'ready' | 'round' | 'result' | 'over'
    attempt: 0, // 1-based once the first round starts
    delay: 0,
    startedAt: 0,
    deadline: 0,
    nextAt: now + READY_MS,
    now,
    dirty: true,
  }
  const active = () => seats.filter(s => !s.gone)
  const slot = () => g.attempt - 1

  function startRound() {
    g.attempt += 1
    g.delay = Math.round((DELAY_MIN_MS + random() * (DELAY_MAX_MS - DELAY_MIN_MS)) / 10) * 10
    g.startedAt = g.now
    g.deadline = g.now + g.delay + RESPONSE_MS + GRACE_MS
    g.phase = 'round'
    g.dirty = true
  }

  function endRound() {
    for (const s of active()) if (!s.results[slot()]) s.results[slot()] = { kind: 'miss' }
    if (g.attempt >= ATTEMPTS) g.phase = 'over'
    else {
      g.phase = 'result'
      g.nextAt = g.now + RESULT_MS
    }
    g.dirty = true
  }

  const everyoneIn = () => active().every(s => s.results[slot()])

  return {
    get phase() { return g.phase },
    get dirty() { return g.dirty },
    clearDirty() { g.dirty = false },

    /**
     * msg: { a: 'tap', attempt, ms } | { a: 'early', attempt } | { a: 'miss', attempt }
     * @returns {{ error?: string }}
     */
    act(id, msg, t = g.now) {
      g.now = t
      const seat = byId.get(id)
      if (!seat || seat.gone) return { error: 'You are not in this game.' }
      if (!msg || !['tap', 'early', 'miss'].includes(msg.a)) return { error: 'Unknown action.' }
      if (g.phase !== 'round' || msg.attempt !== g.attempt) return {} // a late message from the last attempt: ignore it
      if (seat.results[slot()]) return {}
      let result
      if (msg.a === 'tap') {
        const ms = Number(msg.ms)
        if (!Number.isFinite(ms) || ms < 0) return { error: 'That time is not valid.' }
        // Wait + reaction cannot have passed yet: the tap really came before green.
        const tooSoon = t - g.startedAt < g.delay + ms - EARLY_SLACK_MS
        if (ms < MIN_HUMAN_MS || tooSoon) result = { kind: 'early' }
        else if (ms > RESPONSE_MS) result = { kind: 'miss' }
        else result = { kind: 'tap', ms: Math.round(ms) }
      } else result = { kind: msg.a }
      seat.results[slot()] = result
      g.dirty = true
      if (everyoneIn()) endRound()
      return {}
    },

    /** Moves the countdown on, and fills in a miss for anyone who never answered. */
    tick(t) {
      g.now = t
      if ((g.phase === 'ready' || g.phase === 'result') && t >= g.nextAt) startRound()
      else if (g.phase === 'round' && t >= g.deadline) endRound()
    },

    /** A player left: their times stay on the board, and nobody waits for them. */
    leave(id, t = g.now) {
      g.now = t
      const seat = byId.get(id)
      if (!seat || seat.gone || g.phase === 'over') return
      seat.gone = true
      g.dirty = true
      if (!active().length) g.phase = 'over'
      else if (g.phase === 'round' && everyoneIn()) endRound()
    },

    abort() {
      if (g.phase === 'over') return
      g.phase = 'over'
      g.dirty = true
    },

    /**
     * What one player sees. During a live attempt the other players' times stay hidden (only "done" shows), so
     * nobody is distracted by someone else's number before their own tap.
     */
    view(id, t = g.now) {
      const live = g.phase === 'round'
      const rows = seats.map(s => {
        const results = s.results.map((r, i) => {
          if (!r) return null
          if (live && i === slot() && s.id !== id) return { kind: 'done' }
          return { ...r }
        })
        const finished = live ? s.results.slice(0, slot()) : s.results
        return { id: s.id, name: s.name, gone: s.gone, results, ...summarize(finished) }
      })
      return {
        t: 'rxstate',
        phase: g.phase,
        attempt: g.attempt,
        attempts: ATTEMPTS,
        delay: live ? g.delay : 0,
        left: g.phase === 'ready' || g.phase === 'result' ? Math.max(0, Math.ceil((g.nextAt - t) / 1000)) : 0,
        youId: id,
        players: rows,
        standings: g.phase === 'over' ? rank(rows) : null,
        rules: { responseMs: RESPONSE_MS, penaltyMs: PENALTY_MS, minHumanMs: MIN_HUMAN_MS },
      }
    },
  }
}
