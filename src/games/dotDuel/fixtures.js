// Hand-built positions shared by the tests.

/**
 * A 3×3 position where player 1 can take box 0 and then box 1 (a chain of two). Everything else is a three-box chain
 * (boxes 2, 5, 8) and a four-box loop (boxes 3, 4, 6, 7) with no safe line left, so keeping control with a
 * double-deal is the strong play.
 */
export function loonyEndgame() {
  const n = 3
  const H = n * (n + 1)
  const T = (r, c) => r * n + c
  const B = (r, c) => (r + 1) * n + c
  const L = (r, c) => H + r * (n + 1) + c
  const R = (r, c) => L(r, c) + 1
  return [
    T(0, 0), L(0, 0), B(0, 0), // box 0: three sides, ready to take
    B(0, 1), R(0, 1), // box 1: two sides
    T(0, 2), // box 2
    L(1, 0), R(1, 1), R(1, 2), // boxes 3, 4, 5
    L(2, 0), B(2, 0), B(2, 1), R(2, 1), R(2, 2), // boxes 6, 7, 8
  ]
}
