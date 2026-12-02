// Dot Duel rules: dots and boxes on an n×n grid of boxes (n+1 by n+1 dots). Pure functions, no React.
//
// Edges are numbered 0…E-1. The n·(n+1) horizontal edges come first (row r of dots, column c), then the n·(n+1)
// vertical edges. Box (r, c) is box number r·n + c. A state is a plain object so the AI can search it quickly:
//   { n, edges, boxes, sides, turn, score, drawn }
//   edges[e]  0 = undrawn, 1 / 2 = drawn by that player, 3 = a pre-drawn starting line
//   boxes[b]  0 = open, 1 / 2 = the player who took it
//   sides[b]  how many of the box's four sides are drawn (a box with 3 is ready to be taken)
//   turn      1 or 2, whose move it is; completing a box keeps the turn, otherwise it passes
//   score     [unused, player 1, player 2]
//   drawn     number of drawn edges (pre-drawn lines included)

export const PRE = 3 // edge value of a pre-drawn starting line

const cache = new Map()

/** Edge and box tables for an n×n board (cached). `pos` is each edge's place on a (2n+1)² lattice, for the cursor. */
export function geometry(n) {
  let g = cache.get(n)
  if (g) return g
  const H = n * (n + 1)
  const E = 2 * H
  const boxEdges = []
  const edgeBoxes = Array.from({ length: E }, () => [])
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const left = H + r * (n + 1) + c
      const edges = [r * n + c, (r + 1) * n + c, left, left + 1] // top, bottom, left, right
      const b = r * n + c
      boxEdges.push(edges)
      for (const e of edges) edgeBoxes[e].push(b)
    }
  }
  const pos = []
  for (let e = 0; e < E; e++) {
    if (e < H) pos.push({ type: 'h', r: Math.floor(e / n), c: e % n, x: 2 * (e % n) + 1, y: 2 * Math.floor(e / n) })
    else {
      const k = e - H
      pos.push({ type: 'v', r: Math.floor(k / (n + 1)), c: k % (n + 1), x: 2 * (k % (n + 1)), y: 2 * Math.floor(k / (n + 1)) + 1 })
    }
  }
  g = { n, H, E, boxEdges, edgeBoxes, pos }
  cache.set(n, g)
  return g
}

export const edgeCount = n => 2 * n * (n + 1)

/** A fresh board with optional pre-drawn starting lines. Player 1 moves first. */
export function createState(n, pre = []) {
  const g = geometry(n)
  const s = { n, edges: new Array(g.E).fill(0), boxes: new Array(n * n).fill(0), sides: new Array(n * n).fill(0), turn: 1, score: [0, 0, 0], drawn: 0 }
  for (const e of pre) {
    if (!Number.isInteger(e) || e < 0 || e >= g.E || s.edges[e]) continue
    s.edges[e] = PRE
    s.drawn++
    for (const b of g.edgeBoxes[e]) s.sides[b]++
  }
  return s
}

export const cloneState = s => ({ ...s, edges: s.edges.slice(), boxes: s.boxes.slice(), sides: s.sides.slice(), score: s.score.slice() })

/** Draws edge e for the player to move, in place. Returns the number of boxes it completed. */
export function apply(s, e) {
  const g = geometry(s.n)
  const who = s.turn
  s.edges[e] = who
  s.drawn++
  let done = 0
  for (const b of g.edgeBoxes[e]) {
    if (++s.sides[b] === 4) {
      s.boxes[b] = who
      s.score[who]++
      done++
    }
  }
  if (!done) s.turn = 3 - who
  return done
}

/** Takes back apply(s, e, …) exactly. `done` and `who` are what apply() returned and who was to move. */
export function revert(s, e, done, who) {
  const g = geometry(s.n)
  for (const b of g.edgeBoxes[e]) {
    if (s.sides[b] === 4) s.boxes[b] = 0
    s.sides[b]--
  }
  s.edges[e] = 0
  s.drawn--
  s.score[who] -= done
  s.turn = who
}

/** Pure version of apply: returns { state, completed } and leaves `s` alone. An illegal edge changes nothing. */
export function applyEdge(s, e) {
  const g = geometry(s.n)
  if (!Number.isInteger(e) || e < 0 || e >= g.E || s.edges[e]) return { state: s, completed: 0, illegal: true }
  const next = cloneState(s)
  const completed = apply(next, e)
  return { state: next, completed }
}

export const totalBoxes = s => s.n * s.n
export const isFinished = s => s.score[1] + s.score[2] === s.n * s.n
/** True once one player holds more than half the boxes: the result can no longer change. */
export const isDecided = s => Math.max(s.score[1], s.score[2]) * 2 > s.n * s.n || isFinished(s)
/** 1, 2, or 0 for a tie (only possible with an even number of boxes). */
export const winnerOf = s => (s.score[1] > s.score[2] ? 1 : s.score[2] > s.score[1] ? 2 : 0)

export const undrawn = s => {
  const out = []
  for (let e = 0; e < s.edges.length; e++) if (!s.edges[e]) out.push(e)
  return out
}

/** The one undrawn side of a box that has three sides. */
export const missingEdge = (s, b) => geometry(s.n).boxEdges[b].find(e => !s.edges[e])

/** Edges that complete at least one box right now. */
export function captureMoves(s) {
  const out = new Set()
  for (let b = 0; b < s.sides.length; b++) if (!s.boxes[b] && s.sides[b] === 3) out.add(missingEdge(s, b))
  return [...out].sort((a, b) => a - b)
}

/** Edges that neither take a box nor leave one for the opponent: every box they touch has at most one side so far. */
export function safeMoves(s) {
  const g = geometry(s.n)
  return undrawn(s).filter(e => g.edgeBoxes[e].every(b => s.sides[b] <= 1))
}

/** Takes every box that is ready, one after another, in place. Returns how many it took. */
export function greedyCapture(s) {
  let taken = 0
  for (;;) {
    const b = s.sides.findIndex((v, i) => v === 3 && !s.boxes[i])
    if (b < 0) return taken
    taken += apply(s, missingEdge(s, b))
  }
}

/** Boxes the opponent could take straight away if the player to move draws e (0 when e takes a box itself). */
export function giveaway(s, e) {
  const c = cloneState(s)
  if (apply(c, e) > 0) return 0
  return greedyCapture(c)
}

/**
 * Chain counting. Looks at the open boxes with exactly two sides drawn and links boxes that share an undrawn side.
 * A group with a free end (the ground, or a box that is not in a group) is a chain; a closed ring is a loop.
 * @returns {{ chains: number[], loops: number[] }} sizes, longest first
 */
export function analyzeChains(s) {
  const g = geometry(s.n)
  const inGroup = b => !s.boxes[b] && s.sides[b] === 2
  const seen = new Set()
  const chains = []
  const loops = []
  for (let start = 0; start < s.boxes.length; start++) {
    if (!inGroup(start) || seen.has(start)) continue
    const stack = [start]
    seen.add(start)
    let size = 0
    let ends = 0
    while (stack.length) {
      const b = stack.pop()
      size++
      for (const e of g.boxEdges[b]) {
        if (s.edges[e]) continue
        const other = g.edgeBoxes[e].find(x => x !== b)
        if (other !== undefined && inGroup(other)) {
          if (!seen.has(other)) { seen.add(other); stack.push(other) }
        } else ends++
      }
    }
    ;(ends === 0 ? loops : chains).push(size)
  }
  const desc = (a, b) => b - a
  return { chains: chains.sort(desc), loops: loops.sort(desc) }
}

/** Boxes still open. */
export const openBoxes = s => s.n * s.n - s.score[1] - s.score[2]

/** The turns a player has taken as the runs of consecutive moves in `hist` (entries { state, player }). */
export function lastTurnStart(hist, skipPlayer = 0) {
  let i = hist.length - 1
  if (i < 0) return -1
  if (skipPlayer && hist[i].player === skipPlayer) {
    while (i > 0 && hist[i - 1].player === skipPlayer) i--
    i--
    if (i < 0) return -1
  }
  const who = hist[i].player
  while (i > 0 && hist[i - 1].player === who) i--
  return i
}

/**
 * Cursor movement for the keyboard. Moves to the nearest line in the direction (dx, dy), preferring lines of the same
 * kind and in the same row or column. Stays put when there is no line that way.
 */
export function moveCursor(n, e, dx, dy) {
  const { pos, E } = geometry(n)
  const p = pos[e]
  let best = e
  let bestCost = Infinity
  for (let j = 0; j < E; j++) {
    if (j === e) continue
    const along = (pos[j].x - p.x) * dx + (pos[j].y - p.y) * dy
    if (along <= 0) continue
    const across = dx ? Math.abs(pos[j].y - p.y) : Math.abs(pos[j].x - p.x)
    const cost = along * along + 4 * across * across
    if (cost < bestCost) { bestCost = cost; best = j }
  }
  return best
}

/** Cursor jump to the nearest line of the other kind (horizontal to vertical and back). */
export function flipCursor(n, e) {
  const { pos, E } = geometry(n)
  const p = pos[e]
  let best = e
  let bestCost = Infinity
  for (let j = 0; j < E; j++) {
    if (pos[j].type === p.type) continue
    const cost = (pos[j].x - p.x) ** 2 + (pos[j].y - p.y) ** 2
    if (cost < bestCost) { bestCost = cost; best = j }
  }
  return best
}

/** Plain-words name of a line, for screen readers. */
export function describeEdge(n, e, s) {
  const { pos } = geometry(n)
  const p = pos[e]
  const where = p.type === 'h'
    ? `horizontal line, dot row ${p.r + 1}, between dot columns ${p.c + 1} and ${p.c + 2}`
    : `vertical line, dot column ${p.c + 1}, between dot rows ${p.r + 1} and ${p.r + 2}`
  const v = s?.edges[e]
  return `${where}, ${v ? 'drawn' : 'open'}`
}
