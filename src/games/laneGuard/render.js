// Lane Guard drawing: one canvas, no game rules. draw() reads the sim and paints it; createFx() holds the
// short-lived effects (shot lines, splash rings, kill puffs) that exist only on screen.
import { ENEMIES, TOWERS, towerStats } from './towers'

export const COLORS = {
  grass: '#1f3d2b', grass2: '#244733', path: '#c8a56a', pathEdge: '#8a6a3a',
  text: '#f4f7ff', cursor: '#ffd43b', select: '#ffffff', hint: '#4de2ff', bad: '#ff6b6b',
}

/** Fits the grid in the canvas: returns the cell size and the offset that centres it. */
export function fit(w, h, cols, rows) {
  const cell = Math.max(8, Math.floor(Math.min(w / cols, h / rows)))
  return { cell, ox: Math.floor((w - cell * cols) / 2), oy: Math.floor((h - cell * rows) / 2) }
}

/** Which cell a point (in canvas CSS pixels) is over, or -1. */
export function cellAtPoint(view, cols, rows, x, y) {
  const c = Math.floor((x - view.ox) / view.cell), r = Math.floor((y - view.oy) / view.cell)
  return c >= 0 && c < cols && r >= 0 && r < rows ? r * cols + c : -1
}

export function createFx(limit = 120) {
  const items = []
  return {
    items,
    add(item) { if (items.length < limit) items.push(item) },
    /** Turns a sim event into an effect. */
    event(ev) {
      if (ev.type === 'shot') {
        const life = ev.kind === 'arrow' ? 0.1 : 0.3
        this.add({ kind: ev.kind === 'arrow' ? 'line' : ev.kind, x: ev.x, y: ev.y, tx: ev.tx, ty: ev.ty, r: ev.splash || ev.range || 0, life, max: life, color: TOWERS[ev.kind].color })
      } else if (ev.type === 'kill') {
        this.add({ kind: 'puff', x: ev.x, y: ev.y, r: 0.2, life: 0.3, max: 0.3, color: ENEMIES[ev.kind].color })
      } else if (ev.type === 'leak') {
        this.add({ kind: 'puff', x: ev.x ?? 3.5, y: ev.y ?? 9.5, r: 0.5, life: 0.4, max: 0.4, color: COLORS.bad })
      }
    },
    update(dt) {
      for (let i = items.length - 1; i >= 0; i--) {
        items[i].life -= dt
        if (items[i].life <= 0) items.splice(i, 1)
      }
    },
    clear() { items.length = 0 },
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r)
  else ctx.rect(x, y, w, h)
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} sim
 * @param {{ w:number, h:number, dpr:number, cell:number, ox:number, oy:number }} view
 * @param {ReturnType<typeof createFx>} fx
 * @param {{ cursor:number, selected:number|null, hint:number|null, time:number }} ui
 */
export function draw(ctx, sim, view, fx, ui) {
  const { cell, ox, oy, dpr } = view
  const { w: cols, h: rows } = sim
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, view.w, view.h)
  const X = x => ox + x * cell, Y = y => oy + y * cell

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 ? COLORS.grass : COLORS.grass2
      ctx.fillRect(X(c), Y(r), cell, cell)
    }
  }
  ctx.fillStyle = COLORS.path
  for (const p of sim.path) ctx.fillRect(X(p % cols), Y(Math.floor(p / cols)), cell, cell)

  ctx.font = `${Math.round(cell * 0.5)}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const first = sim.path[0], last = sim.path[sim.path.length - 1]
  ctx.fillStyle = COLORS.pathEdge
  ctx.fillText('▼', X((first % cols) + 0.5), Y(0.5))
  ctx.fillText('🏰', X((last % cols) + 0.5), Y(Math.floor(last / cols) + 0.5))

  // Range ring of the selected (or hovered) tower.
  const focus = ui.selected ?? ui.cursor
  const ft = sim.towers.find(t => t.cell === focus)
  if (ft) {
    ctx.beginPath()
    ctx.arc(X((ft.cell % cols) + 0.5), Y(Math.floor(ft.cell / cols) + 0.5), towerStats(ft.kind, ft.tier).range * cell, 0, Math.PI * 2)
    ctx.fillStyle = 'rgb(255 255 255 / 0.1)'
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgb(255 255 255 / 0.5)'
    ctx.stroke()
  }

  for (const t of sim.towers) {
    const cx = X((t.cell % cols) + 0.5), cy = Y(Math.floor(t.cell / cols) + 0.5)
    const info = TOWERS[t.kind]
    ctx.beginPath()
    ctx.arc(cx, cy, cell * 0.38, 0, Math.PI * 2)
    ctx.fillStyle = info.color
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = 'rgb(0 0 0 / 0.5)'
    ctx.stroke()
    ctx.fillStyle = COLORS.text
    ctx.font = `${Math.round(cell * 0.42)}px system-ui, sans-serif`
    ctx.fillText(info.icon, cx, cy + 1)
    ctx.fillStyle = '#ffd43b'
    for (let i = 0; i < t.tier; i++) {
      ctx.beginPath()
      ctx.arc(cx - (t.tier - 1) * cell * 0.07 + i * cell * 0.14, cy + cell * 0.34, cell * 0.045, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  for (const e of sim.enemies) {
    if (e.dead) continue
    const rad = cell * (e.kind === 'boss' ? 0.36 : e.kind === 'tank' ? 0.3 : e.kind === 'runner' ? 0.17 : 0.22)
    const cx = X(e.x), cy = Y(e.y)
    ctx.beginPath()
    ctx.arc(cx, cy, rad, 0, Math.PI * 2)
    ctx.fillStyle = ENEMIES[e.kind].color
    ctx.fill()
    ctx.lineWidth = e.slowF < 1 ? 3 : 1.5
    ctx.strokeStyle = e.slowF < 1 ? '#74c0fc' : 'rgb(0 0 0 / 0.55)'
    ctx.stroke()
    const bw = Math.max(cell * 0.5, rad * 2), bh = Math.max(3, cell * 0.07), frac = Math.max(0, e.hp / e.maxHp)
    ctx.fillStyle = 'rgb(0 0 0 / 0.55)'
    ctx.fillRect(cx - bw / 2, cy - rad - bh - 3, bw, bh)
    ctx.fillStyle = frac > 0.5 ? '#69db7c' : frac > 0.25 ? '#ffd43b' : COLORS.bad
    ctx.fillRect(cx - bw / 2, cy - rad - bh - 3, bw * frac, bh)
  }

  for (const f of fx.items) {
    const a = Math.max(0, f.life / f.max)
    ctx.globalAlpha = a
    if (f.kind === 'line') {
      ctx.strokeStyle = f.color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(X(f.x), Y(f.y))
      ctx.lineTo(X(f.tx), Y(f.ty))
      ctx.stroke()
    } else if (f.kind === 'cannon') {
      ctx.fillStyle = f.color
      ctx.beginPath()
      ctx.arc(X(f.tx), Y(f.ty), f.r * cell * (1.2 - a * 0.4), 0, Math.PI * 2)
      ctx.fill()
    } else if (f.kind === 'frost') {
      ctx.strokeStyle = f.color
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(X(f.x), Y(f.y), f.r * cell * (1.1 - a * 0.3), 0, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.fillStyle = f.color
      ctx.beginPath()
      ctx.arc(X(f.x), Y(f.y), f.r * cell * (2 - a), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  const box = (idx, color, width, inset = 2) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    roundRect(ctx, X(idx % cols) + inset, Y(Math.floor(idx / cols)) + inset, cell - inset * 2, cell - inset * 2, 6)
    ctx.stroke()
  }
  if (ui.hint != null) box(ui.hint, COLORS.hint, 3 + Math.sin(ui.time * 6) * 1.5)
  if (ui.selected != null) box(ui.selected, COLORS.select, 3)
  if (ui.cursor != null && ui.cursor >= 0) box(ui.cursor, COLORS.cursor, 2, 5)
}
