// Neon Serpent drawing. Pure canvas code with no React: draw(ctx, sim, view, opts) paints one frame.
import { hazardCells } from './sim'

export const COLORS = {
  bg: '#05060f', grid: 'rgba(120, 140, 255, 0.07)', wall: '#2b3cff', wallEdge: '#7f8cff',
  head: '#b9fff0', body: '#19e6b4', tail: '#0b7f6a', orb: '#ffe45e', hazard: '#ff3b5c', hint: '#ffffff',
  portals: ['#ff4de2', '#4de2ff'],
}

/** Cell size and board offset that fit the grid into the view. */
export function layout(view, ls) {
  const cell = Math.max(4, Math.floor(Math.min(view.w / ls.w, view.h / ls.h)))
  return { cell, ox: Math.floor((view.w - cell * ls.w) / 2), oy: Math.floor((view.h - cell * ls.h) / 2) }
}

/** Pointer position to cell index, or −1 (used by tests and future touch targets). */
export function cellAt(view, ls, x, y) {
  const { cell, ox, oy } = layout(view, ls)
  const cx = Math.floor((x - ox) / cell), cy = Math.floor((y - oy) / cell)
  return cx >= 0 && cy >= 0 && cx < ls.w && cy < ls.h ? cy * ls.w + cx : -1
}

const mix = (a, b, t) => {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
  const [r1, g1, b1] = p(a), [r2, g2, b2] = p(b)
  return `rgb(${Math.round(r1 + (r2 - r1) * t)}, ${Math.round(g1 + (g2 - g1) * t)}, ${Math.round(b1 + (b2 - b1) * t)})`
}

function glow(ctx, color, blur, on) {
  ctx.shadowColor = color
  ctx.shadowBlur = on ? blur : 0
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} sim
 * @param {{ w: number, h: number, dpr: number }} view  CSS pixels
 * @param {{ time?: number, reduced?: boolean, hint?: { path: number[], dir: string } | null, particles?: Array }} [opts]
 */
export function draw(ctx, sim, view, { time = 0, reduced = false, hint = null, particles = [] } = {}) {
  const { ls } = sim
  const { cell, ox, oy } = layout(view, ls)
  const pos = i => [ox + (i % ls.w) * cell, oy + Math.floor(i / ls.w) * cell]
  const fx = !reduced

  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, view.w, view.h)

  // Board floor and faint grid.
  ctx.fillStyle = '#080b1c'
  ctx.fillRect(ox, oy, cell * ls.w, cell * ls.h)
  ctx.strokeStyle = COLORS.grid
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 0; i <= ls.w; i++) { ctx.moveTo(ox + i * cell + 0.5, oy); ctx.lineTo(ox + i * cell + 0.5, oy + ls.h * cell) }
  for (let j = 0; j <= ls.h; j++) { ctx.moveTo(ox, oy + j * cell + 0.5); ctx.lineTo(ox + ls.w * cell, oy + j * cell + 0.5) }
  ctx.stroke()

  // Walls.
  glow(ctx, COLORS.wall, cell * 0.5, fx)
  for (let i = 0; i < ls.walls.length; i++) {
    if (!ls.walls[i]) continue
    const [x, y] = pos(i)
    ctx.fillStyle = COLORS.wall
    ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2)
    ctx.strokeStyle = COLORS.wallEdge
    ctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3)
  }
  glow(ctx, '', 0, false)

  // Board frame: the edge is a wall too.
  ctx.strokeStyle = COLORS.wallEdge
  ctx.lineWidth = 2
  ctx.strokeRect(ox - 1, oy - 1, cell * ls.w + 2, cell * ls.h + 2)

  // Hint route, under everything that moves.
  if (hint?.path?.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    for (const c of hint.path) {
      const [x, y] = pos(c)
      ctx.fillRect(x + cell * 0.3, y + cell * 0.3, cell * 0.4, cell * 0.4)
    }
  }

  // Portals.
  ls.portals.forEach(([a, b], k) => {
    const color = COLORS.portals[k % COLORS.portals.length]
    glow(ctx, color, cell * 0.6, fx)
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(2, cell * 0.12)
    for (const c of [a, b]) {
      const [x, y] = pos(c)
      const spin = fx ? Math.sin(time * 3 + k) * 0.08 : 0
      ctx.beginPath()
      ctx.ellipse(x + cell / 2, y + cell / 2, cell * (0.36 + spin), cell * (0.36 - spin), 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x + cell / 2, y + cell / 2, cell * 0.14, 0, Math.PI * 2)
      ctx.stroke()
    }
  })

  // Hazard lanes (faint) and hazards.
  ctx.fillStyle = 'rgba(255, 59, 92, 0.08)'
  for (const hz of ls.hazards) for (const c of hz.path) { const [x, y] = pos(c); ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4) }
  glow(ctx, COLORS.hazard, cell * 0.7, fx)
  ctx.fillStyle = COLORS.hazard
  for (const c of hazardCells(sim)) {
    const [x, y] = pos(c)
    ctx.beginPath()
    ctx.moveTo(x + cell / 2, y + cell * 0.08)
    ctx.lineTo(x + cell * 0.92, y + cell / 2)
    ctx.lineTo(x + cell / 2, y + cell * 0.92)
    ctx.lineTo(x + cell * 0.08, y + cell / 2)
    ctx.closePath()
    ctx.fill()
  }

  // Orb.
  if (sim.orb >= 0) {
    const [x, y] = pos(sim.orb)
    const pulse = fx ? 1 + Math.sin(time * 6) * 0.1 : 1
    glow(ctx, COLORS.orb, cell * 0.9, fx)
    ctx.fillStyle = COLORS.orb
    ctx.beginPath()
    ctx.arc(x + cell / 2, y + cell / 2, cell * 0.28 * pulse, 0, Math.PI * 2)
    ctx.fill()
  }

  // Snake, bright head to dark tail.
  const n = sim.snake.length
  glow(ctx, COLORS.body, cell * 0.6, fx)
  for (let i = n - 1; i >= 0; i--) {
    const [x, y] = pos(sim.snake[i])
    const t = n > 1 ? i / (n - 1) : 0
    ctx.fillStyle = i === 0 ? COLORS.head : mix(COLORS.body, COLORS.tail, t)
    const inset = cell * (i === 0 ? 0.08 : 0.14 + t * 0.06)
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(x + inset, y + inset, cell - inset * 2, cell - inset * 2, cell * 0.28)
    else ctx.rect(x + inset, y + inset, cell - inset * 2, cell - inset * 2)
    ctx.fill()
  }
  glow(ctx, '', 0, false)
  if (n) {
    const [hx, hy] = pos(sim.snake[0])
    const [dx, dy] = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[sim.dir]
    ctx.fillStyle = '#05060f'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.arc(hx + cell / 2 + dx * cell * 0.16 - dy * side * cell * 0.17, hy + cell / 2 + dy * cell * 0.16 + dx * side * cell * 0.17, cell * 0.07, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Hint arrow beside the head.
  if (hint?.dir && n) {
    const [hx, hy] = pos(sim.snake[0])
    const [dx, dy] = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[hint.dir]
    const cx = hx + cell / 2 + dx * cell * 0.9, cy = hy + cell / 2 + dy * cell * 0.9
    ctx.fillStyle = COLORS.hint
    ctx.beginPath()
    ctx.moveTo(cx + dx * cell * 0.3, cy + dy * cell * 0.3)
    ctx.lineTo(cx - dx * cell * 0.2 - dy * cell * 0.25, cy - dy * cell * 0.2 + dx * cell * 0.25)
    ctx.lineTo(cx - dx * cell * 0.2 + dy * cell * 0.25, cy - dy * cell * 0.2 - dx * cell * 0.25)
    ctx.closePath()
    ctx.fill()
  }

  // Particles (screen space, already in CSS pixels).
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max)
    ctx.fillStyle = p.color
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4)
  }
  ctx.globalAlpha = 1
}

/** A few short-lived sparks for eating and crashing. Skipped for people who prefer less motion. */
export function createFx(limit = 120) {
  let list = []
  return {
    get list() { return list },
    burst(x, y, color, count = 8, speed = 90) {
      for (let i = 0; i < count && list.length < limit; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random()
        list.push({ x, y, vx: Math.cos(a) * speed * (0.4 + Math.random()), vy: Math.sin(a) * speed * (0.4 + Math.random()), life: 0.45, max: 0.45, color })
      }
    },
    update(dt) {
      for (const p of list) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt }
      list = list.filter(p => p.life > 0)
    },
  }
}
