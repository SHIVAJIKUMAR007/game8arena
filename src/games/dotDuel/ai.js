// Dot Duel computer players. Three tiers share one entry point, chooseMove(state, tier, rng).
//
//   easy    Takes a box most of the time (it skips one about one turn in four), plays a safe line when there is one,
//           and otherwise draws at random. It is random but never hands over a box while a safe line exists.
//   medium  Always takes a box and plays safe lines. When no safe line is left it opens the chain that gives the
//           opponent the fewest boxes.
//   hard    Everything medium does, plus the endgame: it counts chains, keeps control with the double-deal (leaving
//           the last two boxes of a chain so the opponent has to open the next one), steers the parity of the safe
//           lines, and solves small endgames exactly by search.
//
// Every choice that has a tie is made with the rng passed in, so a seeded game replays move for move.
import { createRng } from '../../platform/rng'
import {
  analyzeChains, apply, captureMoves, cloneState, geometry, giveaway, greedyCapture, missingEdge, openBoxes, revert,
  safeMoves, undrawn,
} from './logic'

/** Positions with this many undrawn lines or fewer are solved exactly by the hard computer. */
export const SEARCH_LIMIT = 16

// Positions are keyed by which lines are drawn, with a random 53-bit code per line XORed together (Zobrist hashing),
// so a key is updated in O(1) as the search draws and takes back a line.
const ZOBRIST = (() => {
  const rng = createRng('dots:zobrist')
  return Array.from({ length: 112 }, () => ({ hi: Math.floor(rng.next() * 4294967296) >>> 0, lo: Math.floor(rng.next() * 2097152) }))
})()
const rootKey = s => {
  let hi = 0
  let lo = 0
  for (let e = 0; e < s.edges.length; e++) if (s.edges[e]) { hi ^= ZOBRIST[e].hi; lo ^= ZOBRIST[e].lo }
  return { hi, lo }
}

/** Best (mover's boxes minus the other player's) from here to the end with perfect play. */
function solve(s, memo, hi, lo) {
  const key = (hi >>> 0) * 2097152 + lo
  const hit = memo.get(key)
  if (hit !== undefined) return hit
  let best = -Infinity
  if (s.drawn >= s.edges.length) best = 0
  else {
    for (let e = 0; e < s.edges.length; e++) {
      if (s.edges[e]) continue
      const who = s.turn
      const done = apply(s, e)
      const sub = solve(s, memo, hi ^ ZOBRIST[e].hi, lo ^ ZOBRIST[e].lo)
      const v = done > 0 ? done + sub : -sub
      revert(s, e, done, who)
      if (v > best) best = v
    }
  }
  memo.set(key, best)
  return best
}

/**
 * Exact value of a small position for the player to move: how many more boxes they take than the other player
 * under perfect play from both sides. Returns null when the position is too big to solve quickly.
 */
export function exactValue(s, limit = SEARCH_LIMIT) {
  if (undrawn(s).length > limit) return null
  const { hi, lo } = rootKey(s)
  return solve(cloneState(s), new Map(), hi, lo)
}

/** Every move with its exact value, best first. Null when the position is too big. */
export function exactMoves(s, limit = SEARCH_LIMIT) {
  const open = undrawn(s)
  if (!open.length || open.length > limit) return null
  const c = cloneState(s)
  const memo = new Map()
  const { hi, lo } = rootKey(s)
  const moves = open.map(e => {
    const who = c.turn
    const done = apply(c, e)
    const sub = solve(c, memo, hi ^ ZOBRIST[e].hi, lo ^ ZOBRIST[e].lo)
    const value = done > 0 ? done + sub : -sub
    revert(c, e, done, who)
    return { edge: e, value }
  })
  return moves.sort((a, b) => b.value - a.value || a.edge - b.edge)
}

function bestExact(s, rng) {
  const moves = exactMoves(s)
  const top = moves.filter(m => m.value === moves[0].value)
  return rng.pick(top).edge
}

/**
 * Hard computer with a box ready to take. Normally it takes it. At the end of a chain it can instead draw the far
 * line of the last two boxes (the double-deal): the opponent takes both with one stroke but then has to open the
 * next chain. It does that only in the endgame, when no safe line is left and everything that remains is a chain
 * or a loop of three boxes or more, because then keeping control is worth the two boxes.
 */
export function hardCapture(s, caps) {
  const g = geometry(s.n)
  const ready = []
  for (let b = 0; b < s.sides.length; b++) if (!s.boxes[b] && s.sides[b] === 3) ready.push(b)
  if (ready.length === 1) {
    const b = ready[0]
    const e = missingEdge(s, b)
    const b2 = g.edgeBoxes[e].find(x => x !== b)
    if (b2 !== undefined && !s.boxes[b2] && s.sides[b2] === 2) {
      const f = g.boxEdges[b2].find(x => !s.edges[x] && x !== e)
      const b3 = g.edgeBoxes[f].find(x => x !== b2)
      if (b3 === undefined || s.boxes[b3] || s.sides[b3] !== 2) {
        const after = cloneState(s)
        greedyCapture(after)
        if (shouldKeepControl(after)) return f
      }
    }
  }
  return caps[0]
}

/** True when the position (after every ready box is taken) is a pure chain endgame worth keeping control of. */
function shouldKeepControl(s) {
  if (safeMoves(s).length) return false
  const open = openBoxes(s)
  if (open < 3) return false
  for (let b = 0; b < s.sides.length; b++) if (!s.boxes[b] && s.sides[b] < 2) return false
  const { chains, loops } = analyzeChains(s)
  const parts = [...chains, ...loops]
  return parts.length > 0 && parts.every(len => len >= 3) && parts.reduce((t, v) => t + v, 0) === open
}

/**
 * Hard computer in the opening, with safe lines left: picks the line after which the number of safe lines still to
 * be played looks even, so the opponent is the one who runs out first and has to open a chain.
 */
function pickByParity(s, safe, rng) {
  const pool = safe.length > 24 ? rng.shuffle(safe.slice()).slice(0, 24) : safe
  let best = []
  let bestScore = -1
  for (const e of pool) {
    let even = 0
    for (let t = 0; t < 3; t++) {
      const c = cloneState(s)
      apply(c, e)
      let k = 0
      for (;;) {
        const moves = safeMoves(c)
        if (!moves.length) break
        apply(c, rng.pick(moves))
        k++
      }
      if (k % 2 === 0) even++
    }
    if (even > bestScore) { bestScore = even; best = [e] } else if (even === bestScore) best.push(e)
  }
  return rng.pick(best)
}

/**
 * The line the computer draws next.
 * @param {object} s a game state with the computer to move
 * @param {'easy'|'medium'|'hard'} [tier]
 * @param {{ next(): number, pick(a: any[]): any, shuffle(a: any[]): any[] }} [rng]
 * @returns {number} an undrawn edge, or -1 when the board is full
 */
export function chooseMove(s, tier = 'hard', rng = createRng(`dots:ai:${s.drawn}`)) {
  const open = undrawn(s)
  if (!open.length) return -1
  if (tier === 'hard' && open.length <= SEARCH_LIMIT) return bestExact(s, rng)

  const caps = captureMoves(s)
  if (caps.length && !(tier === 'easy' && rng.next() < 0.25)) return tier === 'hard' ? hardCapture(s, caps) : rng.pick(caps)

  const safe = safeMoves(s)
  if (safe.length) return tier === 'hard' ? pickByParity(s, safe, rng) : rng.pick(safe)

  if (tier === 'easy') return rng.pick(open)
  // Forced to open something: open where the opponent gets the fewest boxes.
  let least = Infinity
  let pool = []
  for (const e of open) {
    const cost = giveaway(s, e)
    if (cost < least) { least = cost; pool = [e] } else if (cost === least) pool.push(e)
  }
  return rng.pick(pool)
}

/**
 * Advice for the player to move: the strongest line and a sentence that says why.
 * @returns {{ edge: number, text: string } | null}
 */
export function suggestMove(s) {
  const open = undrawn(s)
  if (!open.length) return null
  const edge = chooseMove(s, 'hard', createRng(`dots:hint:${s.drawn}`))
  const c = cloneState(s)
  const took = apply(c, edge)
  let text
  if (took > 0) text = `This line completes ${took === 1 ? 'a box' : `${took} boxes`}, and you move again.`
  else if (safeMoves(s).includes(edge)) text = 'A safe line: it does not leave any box with three sides for your opponent.'
  else if (captureMoves(s).length) text = 'You can take a box here, but this line keeps control by leaving the last two boxes of the chain for your opponent.'
  else {
    const gift = giveaway(s, edge)
    text = gift > 0 ? `No safe lines are left. This one gives away the fewest boxes (${gift}).` : 'This is the strongest line here.'
  }
  return { edge, text }
}
