// The Ludo board: a 15 x 15 SVG with the ring, the four bases and home columns, and the tokens on top. It only draws
// what the rules module reports (seats and their token progress) and says which token was tapped.
import { memo, useMemo } from 'react'
import { STARS, START } from '../../../server/ludo.js'
import { BASE_ORIGIN, BASE_SLOTS, HOME_COLUMN, RING, SEAT_COLORS, SEAT_NAMES, SIZE, spread, tokenPoint } from './board'

const SEAT_DARK = ['#a3262b', '#1c7a36', '#b58300', '#1f55b8']

/** The fixed board. It never changes during a game, so it is drawn once. */
const Grid = memo(function Grid() {
  const ringCells = RING.map(([r, c], i) => {
    const owner = START.indexOf(i)
    return (
      <g key={i}>
        <rect x={c + 0.04} y={r + 0.04} width={0.92} height={0.92} rx={0.12} className="lu-cell" style={owner >= 0 ? { fill: SEAT_COLORS[owner] } : undefined} />
        {STARS.includes(i) && (
          <text x={c + 0.5} y={r + 0.5} textAnchor="middle" dominantBaseline="central" className={owner >= 0 ? 'lu-star start' : 'lu-star'}>★</text>
        )}
      </g>
    )
  })
  return (
    <g aria-hidden="true">
      {BASE_ORIGIN.map(([r, c], seat) => (
        <g key={seat}>
          <rect x={c} y={r} width={6} height={6} fill={SEAT_COLORS[seat]} />
          <rect x={c + 1} y={r + 1} width={4} height={4} rx={0.5} className="lu-yard" />
          {BASE_SLOTS[seat].map(([y, x], slot) => (
            <circle key={slot} cx={x} cy={y} r={0.56} className="lu-slot" style={{ fill: SEAT_COLORS[seat] }} />
          ))}
        </g>
      ))}
      {ringCells}
      {HOME_COLUMN.map((col, seat) => col.map(([r, c]) => (
        <rect key={`${seat}-${r}-${c}`} x={c + 0.04} y={r + 0.04} width={0.92} height={0.92} rx={0.12} fill={SEAT_COLORS[seat]} opacity={0.85} />
      )))}
      <polygon points="6,6 7.5,7.5 6,9" fill={SEAT_COLORS[0]} />
      <polygon points="6,6 7.5,7.5 9,6" fill={SEAT_COLORS[1]} />
      <polygon points="9,6 7.5,7.5 9,9" fill={SEAT_COLORS[2]} />
      <polygon points="6,9 7.5,7.5 9,9" fill={SEAT_COLORS[3]} />
    </g>
  )
})

/**
 * @param {{
 *   seats: { id: string, name: string, seat: number, tokens: number[] }[],
 *   legal: number[],           token numbers the viewer may move now
 *   moverId: string,           whose tokens `legal` refers to
 *   onMove: (token: number) => void,
 * }} props
 */
export default function LudoBoard({ seats, legal, moverId, onMove }) {
  const placed = useMemo(() => {
    const items = seats.flatMap(s => s.tokens.map((progress, token) => ({ s, token, progress, p: tokenPoint(s.seat, progress, token) })))
    const spots = spread(items.map(i => i.p))
    return items.map((it, i) => ({ ...it, at: spots[i] }))
  }, [seats])

  // Tokens that can move are drawn last, so nothing covers them.
  const ordered = [...placed].sort((a, b) => Number(isLegal(a)) - Number(isLegal(b)))
  function isLegal(it) {
    return it.s.id === moverId && legal.includes(it.token)
  }

  return (
    <svg className="lu-svg" viewBox={`0 0 ${SIZE} ${SIZE}`} role="group" aria-label="Ludo board" preserveAspectRatio="xMidYMid meet">
      <Grid />
      {ordered.map(it => {
        const can = isLegal(it)
        const label = `${SEAT_NAMES[it.s.seat]} token ${it.token + 1}${it.progress === 56 ? ', home' : it.progress === -1 ? ', in base' : ''}`
        const props = can
          ? {
              role: 'button', tabIndex: 0, 'aria-label': `${label}. Move it.`,
              onClick: () => onMove(it.token),
              onKeyDown: e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onMove(it.token)
                }
              },
            }
          : { 'aria-hidden': true }
        return (
          <g key={`${it.s.id}-${it.token}`} className={`lu-token ${can ? 'can' : ''}`} style={{ transform: `translate(${it.at.x}px, ${it.at.y}px)` }} {...props}>
            {can && <circle r={0.52} className="lu-halo" />}
            <circle r={0.36} fill={SEAT_COLORS[it.s.seat]} stroke={SEAT_DARK[it.s.seat]} strokeWidth={0.07} />
            <circle r={0.26} className="lu-shine" />
            <text className="lu-num" textAnchor="middle" dominantBaseline="central">{it.token + 1}</text>
          </g>
        )
      })}
    </svg>
  )
}
