// Pixel Reveal: nonogram clues and a line solver.
//
// Cells are UNKNOWN (0), FILLED (1) or EMPTY (2). The line solver looks at one row or column at a time and works out
// every cell that is the same in all the ways the clue can fit around what is already known. Solving the whole grid
// repeats that until nothing changes. If line logic alone fills the whole grid from nothing, the puzzle has exactly
// one solution and can be solved without guessing, which is what every level must satisfy.

export const UNKNOWN = 0
export const FILLED = 1
export const EMPTY = 2

/** The clue for one line of 0/1 (or FILLED/other) cells: the lengths of its runs of filled cells. [] = none. */
export function lineClue(cells) {
  const out = []
  let run = 0
  for (const v of cells) {
    if (v === 1) run++
    else if (run) { out.push(run); run = 0 }
  }
  if (run) out.push(run)
  return out
}

/** Row and column clues for an n×n solution (array of 0/1, index r * n + c). */
export function cluesFor(solution, n) {
  const rows = [], cols = []
  for (let r = 0; r < n; r++) rows.push(lineClue(solution.slice(r * n, r * n + n)))
  for (let c = 0; c < n; c++) {
    const col = []
    for (let r = 0; r < n; r++) col.push(solution[r * n + c])
    cols.push(lineClue(col))
  }
  return { rows, cols }
}

/**
 * Everything one line's clue says about its cells, given what is known.
 * @param {number[]} clue  run lengths
 * @param {number[]} line  UNKNOWN / FILLED / EMPTY per cell
 * @returns {number[]|null} the line with every forced cell set, or null if the clue cannot fit at all
 */
export function solveLine(clue, line) {
  const n = line.length
  const k = clue.length
  // fits[j][i]: block j can sit on cells i..i+len-1 (none known empty) with a non-filled cell (or the edge) after it.
  // suffix[i][j]: cells i..n-1 can hold blocks j..k-1.
  const suffix = Array.from({ length: n + 2 }, () => new Uint8Array(k + 1))
  suffix[n][k] = 1
  suffix[n + 1][k] = 1
  const blockFits = (j, i) => {
    const len = clue[j]
    if (i + len > n) return false
    for (let x = i; x < i + len; x++) if (line[x] === EMPTY) return false
    if (i + len < n && line[i + len] === FILLED) return false
    return true
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = k; j >= 0; j--) {
      let ok = line[i] !== FILLED && suffix[i + 1][j]
      if (!ok && j < k && blockFits(j, i)) {
        const next = i + clue[j]
        ok = next >= n ? suffix[n][j + 1] : suffix[next + 1][j + 1]
      }
      suffix[i][j] = ok ? 1 : 0
    }
  }
  if (!suffix[0][0]) return null

  const canFill = new Uint8Array(n)
  const canEmpty = new Uint8Array(n)
  const reach = Array.from({ length: n + 2 }, () => new Uint8Array(k + 1))
  reach[0][0] = 1
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= k; j++) {
      if (!reach[i][j]) continue
      if (line[i] !== FILLED && suffix[i + 1][j]) {
        canEmpty[i] = 1
        reach[i + 1][j] = 1
      }
      if (j < k && blockFits(j, i)) {
        const next = i + clue[j]
        const tail = next >= n ? suffix[n][j + 1] : suffix[next + 1][j + 1]
        if (tail) {
          for (let x = i; x < next; x++) canFill[x] = 1
          if (next < n) {
            canEmpty[next] = 1
            reach[next + 1][j + 1] = 1
          } else {
            reach[n][j + 1] = 1
          }
        }
      }
    }
  }
  const out = line.slice()
  for (let i = 0; i < n; i++) {
    if (canFill[i] && !canEmpty[i]) out[i] = FILLED
    else if (canEmpty[i] && !canFill[i]) out[i] = EMPTY
  }
  return out
}

const rowOf = (g, n, r) => g.slice(r * n, r * n + n)
const colOf = (g, n, c) => { const out = []; for (let r = 0; r < n; r++) out.push(g[r * n + c]); return out }

/**
 * Solves as far as line logic goes.
 * @param {{rows:number[][], cols:number[][]}} clues
 * @param {number} n
 * @param {number[]} [start] known cells to start from
 * @returns {{ grid: number[], solved: boolean, contradiction: boolean, passes: number }}
 *   passes = full sweeps over the rows and columns that changed something
 */
export function solveGrid(clues, n, start) {
  const g = start ? start.slice() : new Array(n * n).fill(UNKNOWN)
  let passes = 0
  let dirtyRows = new Set(Array.from({ length: n }, (_, i) => i))
  let dirtyCols = new Set(Array.from({ length: n }, (_, i) => i))
  while (dirtyRows.size || dirtyCols.size) {
    passes++
    const nextRows = new Set(), nextCols = new Set()
    for (const r of dirtyRows) {
      const line = rowOf(g, n, r)
      const out = solveLine(clues.rows[r], line)
      if (!out) return { grid: g, solved: false, contradiction: true, passes }
      for (let c = 0; c < n; c++) if (out[c] !== line[c]) { g[r * n + c] = out[c]; nextCols.add(c) }
    }
    for (const c of dirtyCols) nextCols.add(c)
    dirtyCols = nextCols
    for (const c of dirtyCols) {
      const line = colOf(g, n, c)
      const out = solveLine(clues.cols[c], line)
      if (!out) return { grid: g, solved: false, contradiction: true, passes }
      for (let r = 0; r < n; r++) if (out[r] !== line[r]) { g[r * n + c] = out[r]; nextRows.add(r) }
    }
    dirtyRows = nextRows
    dirtyCols = new Set()
  }
  return { grid: g, solved: g.every(v => v !== UNKNOWN), contradiction: false, passes }
}

/** One cell that line logic can deduce from `known`, preferring filled cells. null when nothing follows. */
export function nextDeduction(clues, n, known) {
  let fallback = null
  for (let r = 0; r < n; r++) {
    const line = rowOf(known, n, r)
    const out = solveLine(clues.rows[r], line)
    if (!out) continue
    for (let c = 0; c < n; c++) {
      if (line[c] !== UNKNOWN || out[c] === UNKNOWN) continue
      const d = { cell: r * n + c, value: out[c], line: { type: 'row', index: r } }
      if (out[c] === FILLED) return d
      fallback ??= d
    }
  }
  for (let c = 0; c < n; c++) {
    const line = colOf(known, n, c)
    const out = solveLine(clues.cols[c], line)
    if (!out) continue
    for (let r = 0; r < n; r++) {
      if (line[r] !== UNKNOWN || out[r] === UNKNOWN) continue
      const d = { cell: r * n + c, value: out[r], line: { type: 'col', index: c } }
      if (out[r] === FILLED) return d
      fallback ??= d
    }
  }
  return fallback
}
