// Pixel Reveal: what the player has marked and how strokes change it. Pure functions, no React.
//
// marks[i]: BLANK (0), FILL (1, always correct: a wrong fill never sticks), CROSS (2, the player's own ✕, never
// checked) or MISTAKE (3, the ✕ the game puts on a square that was filled by mistake; it can't be removed).
import { lineClue } from './solver'

export const BLANK = 0
export const FILL = 1
export const CROSS = 2
export const MISTAKE = 3

export const emptyMarks = n => new Array(n * n).fill(BLANK)

/** The action a stroke takes, chosen from the square it starts on and the current mode. */
export function actionFor(mark, mode) {
  if (mark === CROSS) return 'erase'
  return mode === 'cross' ? 'cross' : 'fill'
}

/**
 * Applies one action to one square.
 * @returns {{ marks: number[], result: 'fill'|'mistake'|'cross'|'erase'|'none' }} new marks (same array when nothing changed)
 */
export function applyCell(puzzle, marks, cell, action) {
  const m = marks[cell]
  let next = null
  let result = 'none'
  if (action === 'fill' && m === BLANK) {
    if (puzzle.solution[cell] === 1) { next = FILL; result = 'fill' } else { next = MISTAKE; result = 'mistake' }
  } else if (action === 'cross' && m === BLANK) {
    next = CROSS; result = 'cross'
  } else if (action === 'erase' && m === CROSS) {
    next = BLANK; result = 'erase'
  }
  if (next === null) return { marks, result }
  const out = marks.slice()
  out[cell] = next
  return { marks: out, result }
}

/** Which way a drag runs: along the start's row or its column, whichever the pointer moved further along. */
export function strokeAxis(n, start, cell) {
  if (cell === start) return null
  const dr = Math.abs(Math.floor(cell / n) - Math.floor(start / n))
  const dc = Math.abs((cell % n) - (start % n))
  return dc >= dr ? 'row' : 'col'
}

/** Squares from `start` toward `cell`, kept on the stroke's row or column. */
export function strokePath(n, start, cell, axis) {
  const r0 = Math.floor(start / n), c0 = start % n
  if (!axis) return [start]
  const out = []
  if (axis === 'row') {
    const c1 = cell % n, step = Math.sign(c1 - c0) || 1
    for (let c = c0; c !== c1 + step; c += step) out.push(r0 * n + c)
  } else {
    const r1 = Math.floor(cell / n), step = Math.sign(r1 - r0) || 1
    for (let r = r0; r !== r1 + step; r += step) out.push(r * n + c0)
  }
  return out
}

const filledLine = (marks, cells) => cells.map(i => (marks[i] === FILL ? 1 : 0))
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])
export const rowCells = (n, r) => Array.from({ length: n }, (_, c) => r * n + c)
export const colCells = (n, c) => Array.from({ length: n }, (_, r) => r * n + c)

/** True when a line's filled squares already match its clue. */
export function lineDone(clue, marks, cells) {
  return same(lineClue(filledLine(marks, cells)), clue)
}

/** Filled squares so far and how many the picture has. */
export function progressOf(puzzle, marks) {
  let filled = 0, total = 0
  puzzle.solution.forEach((v, i) => {
    if (v === 1) { total++; if (marks[i] === FILL) filled++ }
  })
  return { filled, total, solved: filled === total }
}
