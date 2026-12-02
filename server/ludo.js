// Four Corners Ludo for 2 to 4 players, each seat a person or a computer. Pure rules, no sockets or timers: the hub (online)
// and the browser (against the computer, pass and play) both call act(), tick(now) and leave() and read view(id).
//
// The board is a ring of 52 squares. Every seat enters the ring on its own start square, 13 squares after the last one, and
// a token's `progress` says where it is on its own journey:
//   -1         in the base, waiting for a 6
//   0 .. 50    on the ring (0 is the seat's start square; the absolute square is (start + progress) mod 52)
//   51 .. 55   in the seat's home column, where nobody can be captured
//   56         home. A token needs the exact roll to land on 56.
// Rules: a 6 brings a token out of the base and gives another turn. Landing on an opponent's square sends their tokens
// home and also gives another turn, unless it is a star square (every start square and the square 8 after it), which is
// safe. Bringing a token home also gives another turn. Three 6s in a row cancel everything: the board goes back to how it
// stood before the first of the three, and the turn passes. The first seat with all four tokens home wins.
//
//   roll (the mover rolls) -> move (the mover picks a token, or nothing can move and the turn passes) -> roll ... -> over
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 4
export const TOKENS = 4
export const TRACK = 52
export const LAST_TRACK = 50
export const HOME = 56
export const BASE = -1
export const COLORS = ['red', 'green', 'yellow', 'blue']
export const START = [0, 13, 26, 39]
export const STARS = [0, 8, 13, 21, 26, 34, 39, 47]
export const BOT_ROLL_MS = 700
export const BOT_MOVE_MS = 850
export const PASS_MS = 1100
export const TURN_SECONDS = 30
const IDLE_TURN_MS = 5000 // after two idle turns in a row a person's turns are played for them after this long

export const defaultSettings = () => ({ bots: 0 })

/** Which of the four corners the seats use: two players sit opposite each other. */
export const seatsFor = n => (n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3])

/** Largest number of computer players a room with this many people can hold. */
export const maxBots = humans => Math.max(0, MAX_PLAYERS - humans)

/** Keeps a bots setting inside what the room can hold: at most four seats in all. */
export function clampBots(bots, humans) {
  const n = Number.isInteger(bots) ? bots : 0
  return Math.min(Math.max(0, n), maxBots(humans))
}

/** The ring square (0 to 51) a token stands on, or -1 when it is in the base, in the home column or home. */
export const trackSquare = (seat, progress) => (progress >= 0 && progress <= LAST_TRACK ? (START[seat] + progress) % TRACK : -1)
export const isStar = square => STARS.includes(square)

/** Token numbers that can move with this roll. */
export function legalTokens(tokens, roll) {
  const out = []
  tokens.forEach((p, i) => {
    if (p === BASE ? roll === 6 : p + roll <= HOME) out.push(i)
  })
  return out
}

export const landing = (progress, roll) => (progress === BASE ? 0 : progress + roll)

/** Opponent tokens a move to `to` would send home: [{ seat, token }] (seat is the corner index). */
export function capturesAt(seats, seat, to) {
  if (to < 0 || to > LAST_TRACK) return []
  const square = trackSquare(seat, to)
  if (isStar(square)) return []
  const out = []
  for (const o of seats) {
    if (o.seat === seat) continue
    o.tokens.forEach((p, token) => {
      if (trackSquare(o.seat, p) === square) out.push({ seat: o.seat, token })
    })
  }
  return out
}

/** Could an opponent reach this ring square with one roll of the dice? Stars and the home column are never at risk. */
function threatened(seats, seat, square) {
  if (square < 0 || isStar(square)) return false
  for (const o of seats) {
    if (o.seat === seat) continue
    for (const p of o.tokens) {
      if (p < 0 || p > LAST_TRACK) continue
      const d = (square - trackSquare(o.seat, p) + TRACK) % TRACK
      if (d >= 1 && d <= 6 && p + d <= LAST_TRACK) return true
    }
  }
  return false
}

/**
 * The computer's choice. It prefers a capture, then getting a token home or out of the base, then safety (a star or the
 * home column, escaping a threat, never stepping where an opponent can hit), and finally plain progress.
 * @param {{ seat: number, tokens: number[] }[]} seats every seat in the game
 * @param {number} seat the corner that is moving
 * @param {number} roll
 * @returns {number} a token number, or -1 when nothing can move
 */
export function chooseToken(seats, seat, roll) {
  const me = seats.find(s => s.seat === seat)
  const legal = legalTokens(me.tokens, roll)
  let best = -1
  let bestScore = -Infinity
  for (const i of legal) {
    const from = me.tokens[i]
    const to = landing(from, roll)
    const caught = capturesAt(seats, seat, to)
    let score = to // plain progress, 0 to 56
    if (caught.length) score += 1000 + caught.reduce((t, c) => t + seats.find(s => s.seat === c.seat).tokens[c.token], 0)
    if (to === HOME) score += 300
    else if (from === BASE) score += 200
    const dest = trackSquare(seat, to)
    const here = trackSquare(seat, from)
    const risky = to <= LAST_TRACK && threatened(seats, seat, dest)
    if (to > LAST_TRACK || isStar(dest)) score += 120
    else if (risky) score -= 150
    if (here >= 0 && threatened(seats, seat, here) && !risky) score += 160
    if (score > bestScore) { best = i; bestScore = score }
  }
  return best
}

/** Sorts seats by tokens home, then by distance travelled. The winner (if any) is first. */
export function standings(seats, winnerSeat = -1) {
  const key = s => (s.seat === winnerSeat ? 1e9 : 0) + s.tokens.filter(p => p === HOME).length * 1000 + s.tokens.reduce((t, p) => t + Math.max(p, 0), 0)
  return seats.slice().sort((a, b) => key(b) - key(a)).map((s, i) => ({ id: s.id, name: s.name, color: s.color, home: s.tokens.filter(p => p === HOME).length, place: i + 1 }))
}

/**
 * @param {{ players: { id: string, name: string, bot?: boolean }[], random?: () => number, now?: number, turnSeconds?: number }} opts
 *   turnSeconds 0 turns the idle timer off (a game on one device). The first player in the list is the host.
 *   tokens / turn set up a position (token progress per player, and whose turn it is) instead of a fresh game: used by tests.
 */
export function createLudo({ players, random = Math.random, now = 0, turnSeconds = TURN_SECONDS, tokens, turn }) {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) throw new Error(`Ludo needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players.`)
  if (new Set(players.map(p => p.id)).size !== players.length) throw new Error('Every player needs a different id.')
  const layout = seatsFor(players.length)
  const seats = players.map((p, i) => ({
    id: p.id, name: p.name, seat: layout[i], color: COLORS[layout[i]], bot: Boolean(p.bot), gone: false, idle: 0, tokens: tokens?.[i] ? [...tokens[i]] : Array(TOKENS).fill(BASE),
  }))
  const byId = new Map(seats.map(s => [s.id, s]))
  const turnMs = turnSeconds > 0 ? turnSeconds * 1000 : 0
  const g = {
    phase: 'roll', // 'roll' | 'move' | 'over'
    turn: Number.isInteger(turn) ? turn : Math.min(seats.length - 1, Math.floor(random() * seats.length)),
    dice: 0,
    legal: [],
    sixes: 0, // 6s rolled in a row by the player on turn
    before: null, // every seat's tokens as they were before the first of those 6s, so three in a row can be undone
    cancelled: false, // the roll in play was a third 6: it moves nothing and the turn passes
    nextAt: 0, // when the next automatic action (a computer's roll or move, or a pass) happens
    deadline: 0, // when a person's idle turn is played for them
    seq: 0,
    event: null,
    winnerId: null,
    now,
    dirty: true,
  }

  const mover = () => seats[g.turn]

  function schedule() {
    g.nextAt = 0
    g.deadline = 0
    if (g.phase === 'over') return
    const s = mover()
    const idleMs = s.idle >= 2 ? Math.min(turnMs, IDLE_TURN_MS) : turnMs
    if (g.phase === 'move' && !g.legal.length) g.nextAt = g.now + PASS_MS
    else if (s.bot) g.nextAt = g.now + (g.phase === 'roll' ? BOT_ROLL_MS : BOT_MOVE_MS)
    else if (idleMs) g.deadline = g.now + idleMs
  }

  function note(event) {
    g.seq += 1
    g.event = { seq: g.seq, ...event }
    g.dirty = true
  }

  function endTurn(again) {
    if (!again) {
      g.turn = (g.turn + 1) % seats.length
      g.sixes = 0
      g.before = null
    }
    g.cancelled = false
    g.phase = 'roll'
    g.legal = []
    schedule()
  }

  function doRoll() {
    const s = mover()
    g.dice = 1 + Math.floor(random() * 6)
    if (g.dice === 6) {
      if (g.sixes === 0) g.before = seats.map(x => [...x.tokens]) // the position before the first 6 moves anything
      g.sixes += 1
    } else {
      g.sixes = 0
      g.before = null
    }
    g.phase = 'move'
    if (g.sixes === 3) {
      // Three 6s in a row: everything the streak did is cancelled, captures included, and the turn is lost.
      seats.forEach((x, i) => { x.tokens = [...g.before[i]] })
      g.sixes = 0
      g.before = null
      g.cancelled = true
      g.legal = []
      note({ kind: 'triple', id: s.id, roll: 6, canMove: false })
    } else {
      g.legal = legalTokens(s.tokens, g.dice)
      note({ kind: 'roll', id: s.id, roll: g.dice, canMove: g.legal.length > 0 })
    }
    schedule()
  }

  function doPass() {
    const s = mover()
    note({ kind: 'pass', id: s.id, roll: g.dice })
    endTurn(g.dice === 6 && !g.cancelled)
  }

  function doMove(token) {
    const s = mover()
    const from = s.tokens[token]
    const to = landing(from, g.dice)
    const caught = capturesAt(seats, s.seat, to)
    s.tokens[token] = to
    const captured = caught.map(c => {
      const o = seats.find(x => x.seat === c.seat)
      o.tokens[c.token] = BASE
      return { id: o.id, token: c.token }
    })
    const again = g.dice === 6 || captured.length > 0 || to === HOME // a 6, a capture or a token home earns another roll
    note({ kind: captured.length ? 'capture' : 'move', id: s.id, token, from, to, roll: g.dice, captured, home: to === HOME, again })
    if (s.tokens.every(p => p === HOME)) {
      g.phase = 'over'
      g.winnerId = s.id
      g.legal = []
      schedule()
      return
    }
    endTurn(again)
  }

  /** The computer's (or the idle timer's) play for whoever's turn it is. */
  function autoplay() {
    if (g.phase === 'roll') doRoll()
    else if (!g.legal.length) doPass()
    else doMove(chooseToken(seats, mover().seat, g.dice))
  }

  schedule()
  return {
    get phase() { return g.phase },
    get turnId() { return mover().id },
    get dirty() { return g.dirty },
    clearDirty() { g.dirty = false },

    /**
     * msg: { a: 'roll' } | { a: 'move', token }
     * @returns {{ error?: string }}
     */
    act(id, msg, t = g.now) {
      g.now = t
      const s = byId.get(id)
      if (!s || s.gone) return { error: 'You are not in this game.' }
      if (!msg || (msg.a !== 'roll' && msg.a !== 'move')) return { error: 'Unknown action.' }
      if (g.phase === 'over') return { error: 'The game is over.' }
      if (mover().id !== id) return { error: 'It is not your turn.' }
      if (msg.a === 'roll') {
        if (g.phase !== 'roll') return { error: 'Pick a token to move.' }
        s.idle = 0
        doRoll()
        return {}
      }
      if (g.phase !== 'move') return { error: 'Roll the dice first.' }
      if (!Number.isInteger(msg.token) || !g.legal.includes(msg.token)) return { error: 'That token cannot move.' }
      s.idle = 0
      doMove(msg.token)
      return {}
    },

    /** Plays whatever is due: a computer's turn, a pass, or an idle person's turn. */
    tick(t) {
      g.now = t
      if (g.phase === 'over') return
      if (g.nextAt && t >= g.nextAt) autoplay()
      else if (g.deadline && t >= g.deadline) {
        mover().idle += 1
        autoplay()
      }
    },

    /** A player left: their seat is played by the computer from now on. */
    leave(id, t = g.now) {
      g.now = t
      const s = byId.get(id)
      if (!s || s.gone || g.phase === 'over') return
      s.gone = true
      s.bot = true
      if (mover().id === id) schedule()
      g.dirty = true
    },

    abort() {
      if (g.phase === 'over') return
      g.phase = 'over'
      g.legal = []
      g.nextAt = 0
      g.deadline = 0
      g.dirty = true
    },

    /** What one player sees: the whole board is public. `legal` lists tokens only for the player whose move it is. */
    view(id, t = g.now) {
      const mine = g.phase === 'move' && mover().id === id
      const winner = seats.find(s => s.id === g.winnerId)
      return {
        t: 'lstate',
        phase: g.phase,
        turnId: mover().id,
        youId: id,
        dice: g.dice,
        legal: mine ? [...g.legal] : [],
        seats: seats.map(s => ({
          id: s.id, name: s.name, seat: s.seat, color: s.color, bot: s.bot, gone: s.gone, tokens: [...s.tokens], home: s.tokens.filter(p => p === HOME).length,
        })),
        event: g.event,
        winnerId: g.winnerId,
        left: g.deadline ? Math.max(0, Math.ceil((g.deadline - t) / 1000)) : 0,
        standings: g.phase === 'over' ? standings(seats, winner?.seat ?? -1) : null,
      }
    },
  }
}
