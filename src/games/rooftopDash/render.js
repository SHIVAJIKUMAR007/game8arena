// Rooftop Dash drawing: a city skyline at dusk, night, dawn or neon, two parallax layers behind the roofs, and the
// runner drawn from simple shapes. Pure canvas 2D, no images. Everything decorative is generated from hashes of a
// position, so the skyline never needs storing and looks the same every frame.
import { isSliding, lowerBound } from './sim'

export const PALETTES = {
  dusk: { sky: ['#20163f', '#7d3b6e', '#f08a5d'], far: '#3a2752', mid: '#271a3d', body: '#160f27', ledge: '#3d2b5c', win: '#ffcf7a', glow: '#f6a35b', orb: '#ffd9a0', stars: 0.2 },
  night: { sky: ['#050816', '#0f1838', '#25306a'], far: '#18214a', mid: '#111834', body: '#0a0f22', ledge: '#27325e', win: '#ffe28a', glow: '#7aa2ff', orb: '#e8ecff', stars: 1 },
  dawn: { sky: ['#1b3358', '#5f86b3', '#f6c08f'], far: '#4a6587', mid: '#2e4566', body: '#1b2a42', ledge: '#47618a', win: '#fff0c2', glow: '#ffd59a', orb: '#fff1d0', stars: 0 },
  neon: { sky: ['#0d0221', '#2a0845', '#7b1257'], far: '#2b0c49', mid: '#1c0733', body: '#11041f', ledge: '#3c1466', win: '#5ef2ff', glow: '#ff3ea5', orb: '#ff9bd2', stars: 0.6 },
}
const NEON = ['#ff3ea5', '#5ef2ff', '#ffe066', '#7cff8a']

const hash = n => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/**
 * A camera that keeps the runner a quarter of the way in from the left and eases up and down with the roofs.
 * The world is scaled so at least 9 m of height and 15 m of width are always visible: a wide screen sees further
 * ahead, a tall phone sees more sky but never less than 15 m of road.
 */
export function createCamera() {
  return { x: 0, y: 1, shake: 0, ready: false }
}

export function layout(w, h) {
  const ppu = Math.max(8, Math.min(h / 9, w / 15))
  const groundY = h - Math.max(2.6 * ppu, h * 0.3)
  return { ppu, groundY, leftX: w * 0.24 }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<import('./sim').createRun>} run
 * @param {{ w: number, h: number, dpr: number, cam: ReturnType<typeof createCamera>, reduced: boolean, accent: string }} view
 */
export function draw(ctx, run, view) {
  const { w, h, dpr, cam, reduced } = view
  const c = run.course
  const pal = PALETTES[c.theme] || PALETTES.night
  const { ppu, groundY, leftX } = layout(w, h)

  // Camera: follow x exactly, ease y toward the roof the runner is on (or falling past).
  const targetY = run.dead ? cam.y : run.ground ? run.y : Math.min(cam.y + 0.5, Math.max(cam.y - 3, run.y))
  if (!cam.ready) Object.assign(cam, { y: run.y, ready: true })
  cam.y += (targetY - cam.y) * 0.08
  cam.x = run.x
  let shakeX = 0, shakeY = 0
  if (cam.shake > 0 && !reduced) {
    shakeX = (Math.random() - 0.5) * cam.shake * 10
    shakeY = (Math.random() - 0.5) * cam.shake * 10
  }
  cam.shake = Math.max(0, cam.shake - 0.05)

  const sx = x => leftX + (x - cam.x) * ppu + shakeX
  const sy = y => groundY - (y - cam.y) * ppu + shakeY
  const worldLeft = cam.x - leftX / ppu - 2
  const worldRight = cam.x + (w - leftX) / ppu + 2

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  // ── sky
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, pal.sky[0])
  g.addColorStop(0.55, pal.sky[1])
  g.addColorStop(1, pal.sky[2])
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  if (pal.stars) {
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 60; i++) {
      const x = ((hash(i * 7 + c.skyline) * w * 1.5 - cam.x * ppu * 0.02) % w + w) % w
      const y = hash(i * 13 + 1) * h * 0.55
      ctx.globalAlpha = pal.stars * (0.3 + 0.7 * hash(i * 3 + 5)) * (reduced ? 1 : 0.75 + 0.25 * Math.sin(run.t * 2 + i))
      ctx.fillRect(x, y, 1.5, 1.5)
    }
    ctx.globalAlpha = 1
  }
  // moon or sun
  ctx.fillStyle = pal.orb
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.arc(w * 0.78, h * 0.2, Math.max(16, ppu * 1.1), 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  // ── parallax skyline
  const layer = (factor, slot, minH, maxH, color, windows) => {
    const span = slot * ppu * 0.6 // screen pixels per building slot
    const off = cam.x * factor * ppu
    const first = Math.floor(off / span) - 2
    const base = groundY + (cam.y - 1) * ppu * factor * 0.3
    for (let i = first; i < first + Math.ceil(w / span) + 4; i++) {
      const r = hash(i * 31 + c.skyline)
      const bw = slot * (0.6 + 0.35 * r) * ppu * 0.6
      const bh = (minH + (maxH - minH) * hash(i * 17 + 3)) * ppu
      const x = i * span - off
      if (x + bw < 0 || x > w) continue
      ctx.fillStyle = color
      ctx.fillRect(x, base - bh, bw, h - base + bh)
      if (r > 0.75) { // antenna
        ctx.fillRect(x + bw * 0.5, base - bh - ppu * 0.9, 2, ppu * 0.9)
      }
      if (windows) {
        ctx.fillStyle = pal.win
        for (let wy = base - bh + ppu * 0.5; wy < h; wy += ppu * 0.7) {
          for (let wx = x + ppu * 0.3; wx < x + bw - ppu * 0.3; wx += ppu * 0.55) {
            const lit = hash(Math.floor(wx * 3) + Math.floor(wy) * 101 + i)
            if (lit > 0.78) {
              ctx.globalAlpha = 0.25 + 0.35 * lit
              ctx.fillRect(wx, wy, ppu * 0.2, ppu * 0.28)
            }
          }
        }
        ctx.globalAlpha = 1
        if (hash(i * 5 + 9) > 0.8) { // a neon sign
          const nc = NEON[Math.floor(hash(i * 11) * NEON.length)]
          const sw = Math.min(bw * 0.7, ppu * 2.2)
          const syy = base - bh + ppu * 0.8
          ctx.globalAlpha = 0.25
          ctx.fillStyle = nc
          ctx.fillRect(x + (bw - sw) / 2 - 4, syy - 4, sw + 8, ppu * 0.7 + 8)
          ctx.globalAlpha = reduced ? 0.9 : 0.75 + 0.25 * Math.sin(run.t * 6 + i)
          ctx.strokeStyle = nc
          ctx.lineWidth = 2
          ctx.strokeRect(x + (bw - sw) / 2, syy, sw, ppu * 0.7)
          ctx.globalAlpha = 1
        }
      }
    }
  }
  const pf = reduced ? 0.5 : 1
  layer(0.12 * pf, 5, 6, 12, pal.far, false)
  layer(0.35 * pf, 4, 3, 8, pal.mid, true)

  // ── roofs
  const roofs = c.roofs
  for (let i = Math.max(0, lowerBound(roofs, worldLeft, 'x0') - 1); i < roofs.length && roofs[i].x0 < worldRight; i++) {
    const r = roofs[i]
    if (r.x1 < worldLeft) continue
    const x = sx(r.x0), x2 = sx(r.x1), top = sy(r.h)
    ctx.fillStyle = pal.body
    ctx.fillRect(x, top, x2 - x, h - top + 20)
    // facade windows
    ctx.fillStyle = pal.win
    for (let wy = top + ppu * 0.9; wy < h; wy += ppu * 0.9) {
      for (let wx = x + ppu * 0.5; wx < x2 - ppu * 0.6; wx += ppu * 0.9) {
        const lit = hash(Math.round((wx - x) / ppu) * 7 + Math.round((wy - top) / ppu) * 131 + i * 977)
        if (lit > 0.7) {
          ctx.globalAlpha = 0.18 + 0.3 * lit
          ctx.fillRect(wx, wy, ppu * 0.35, ppu * 0.45)
        }
      }
    }
    ctx.globalAlpha = 1
    // ledge
    ctx.fillStyle = pal.ledge
    ctx.fillRect(x - 3, top, x2 - x + 6, Math.max(4, ppu * 0.22))
    ctx.fillStyle = pal.glow
    ctx.globalAlpha = 0.5
    ctx.fillRect(x - 3, top, x2 - x + 6, 2)
    ctx.globalAlpha = 1
    // background props: a water tower or antenna on some roofs, kept dim so they never read as obstacles
    const pr = hash(i * 37 + c.skyline)
    if (r.x1 - r.x0 > 9 && pr > 0.45) {
      const px = sx(r.x1 - 2.5)
      ctx.globalAlpha = 0.45
      ctx.fillStyle = pal.ledge
      if (pr > 0.72) {
        ctx.fillRect(px - ppu * 0.6, top - ppu * 2.6, ppu * 1.2, ppu * 1.4) // tank
        ctx.fillRect(px - ppu * 0.5, top - ppu * 1.2, 2, ppu * 1.2) // legs
        ctx.fillRect(px + ppu * 0.5, top - ppu * 1.2, 2, ppu * 1.2)
        ctx.beginPath()
        ctx.moveTo(px - ppu * 0.7, top - ppu * 2.6)
        ctx.lineTo(px, top - ppu * 3.1)
        ctx.lineTo(px + ppu * 0.7, top - ppu * 2.6)
        ctx.fill()
      } else {
        ctx.fillRect(px, top - ppu * 2.4, 2, ppu * 2.4)
        ctx.fillRect(px - ppu * 0.3, top - ppu * 1.8, ppu * 0.6, 2)
        ctx.globalAlpha = reduced ? 0.8 : 0.5 + 0.5 * Math.sin(run.t * 4 + i)
        ctx.fillStyle = '#ff4d4d'
        ctx.fillRect(px - 1.5, top - ppu * 2.4 - 3, 5, 5)
      }
      ctx.globalAlpha = 1
    }
  }

  // ── checkpoints and finish
  c.checkpoints.forEach((cp, i) => {
    if (i === 0 || cp < worldLeft || cp > worldRight) return
    const r = roofs[Math.max(0, lowerBound(roofs, cp + 0.001, 'x0') - 1)]
    const x = sx(cp), base = sy(r.h)
    ctx.fillStyle = '#c9d1e6'
    ctx.fillRect(x - 1.5, base - ppu * 2.4, 3, ppu * 2.4)
    ctx.fillStyle = i <= run.cp ? '#3ddc84' : '#8a93ad'
    ctx.beginPath()
    ctx.moveTo(x + 1.5, base - ppu * 2.4)
    ctx.lineTo(x + ppu * 1.1, base - ppu * 2.1)
    ctx.lineTo(x + 1.5, base - ppu * 1.8)
    ctx.fill()
  })
  if (c.finishX != null && c.finishX > worldLeft && c.finishX < worldRight) {
    const r = roofs.at(-1)
    const x = sx(c.finishX), base = sy(r.h), top = base - ppu * 3
    ctx.fillStyle = '#e8ecff'
    ctx.fillRect(x - 2, top, 4, base - top)
    ctx.fillRect(x + ppu * 2.6 - 2, top, 4, base - top)
    const cell = ppu * 0.32
    for (let k = 0; k < 8; k++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (k + j) % 2 ? '#111' : '#fff'
        ctx.fillRect(x + k * cell, top + j * cell, cell, cell)
      }
    }
  }

  // ── obstacles
  const obs = c.obstacles
  for (let i = Math.max(0, lowerBound(obs, worldLeft - 2, 'x')); i < obs.length && obs[i].x < worldRight; i++) {
    const o = obs[i]
    const x = sx(o.x), x2 = sx(o.x + o.w), top = sy(o.y1), bottom = sy(o.y0)
    if (o.type === 'drone') {
      const blink = reduced || Math.sin(run.t * 10 + i) > 0
      // warning glow on the roof below
      ctx.globalAlpha = 0.22
      ctx.fillStyle = '#ff4d6d'
      ctx.beginPath()
      ctx.moveTo(x + ppu * 0.2, bottom)
      ctx.lineTo(x2 - ppu * 0.2, bottom)
      ctx.lineTo(x2 + ppu * 0.2, sy(o.y0 - 1.05))
      ctx.lineTo(x - ppu * 0.2, sy(o.y0 - 1.05))
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.fillStyle = '#2b3044'
      roundRect(ctx, x, top + (bottom - top) * 0.3, x2 - x, (bottom - top) * 0.55, 6)
      ctx.fill()
      ctx.strokeStyle = '#c9d1e6'
      ctx.lineWidth = 2
      const spin = reduced ? 1 : Math.abs(Math.sin(run.t * 40 + i))
      ctx.beginPath()
      ctx.moveTo(x - ppu * 0.15, top + 2); ctx.lineTo(x - ppu * 0.15 + ppu * 0.6 * spin, top + 2)
      ctx.moveTo(x2 + ppu * 0.15, top + 2); ctx.lineTo(x2 + ppu * 0.15 - ppu * 0.6 * spin, top + 2)
      ctx.moveTo(x + ppu * 0.15, top + 2); ctx.lineTo(x + ppu * 0.15, top + (bottom - top) * 0.3)
      ctx.moveTo(x2 - ppu * 0.15, top + 2); ctx.lineTo(x2 - ppu * 0.15, top + (bottom - top) * 0.3)
      ctx.stroke()
      ctx.fillStyle = blink ? '#ff3b3b' : '#6b1d1d'
      ctx.beginPath()
      ctx.arc((x + x2) / 2, top + (bottom - top) * 0.58, Math.max(3, ppu * 0.12), 0, Math.PI * 2)
      ctx.fill()
    } else {
      const stacks = o.type === 'high' ? 2 : 1
      const bh = (bottom - top) / stacks
      for (let k = 0; k < stacks; k++) {
        const y = bottom - bh * (k + 1)
        ctx.fillStyle = '#8a5a2b'
        ctx.fillRect(x, y, x2 - x, bh - 1)
        ctx.strokeStyle = '#5c3a17'
        ctx.lineWidth = 2
        ctx.strokeRect(x + 1, y + 1, x2 - x - 2, bh - 3)
        ctx.beginPath()
        ctx.moveTo(x + 2, y + 2); ctx.lineTo(x2 - 2, y + bh - 3)
        ctx.stroke()
      }
      // hazard band on top so it reads as "jump this"
      const band = Math.max(4, ppu * 0.16)
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, top, x2 - x, band)
      ctx.clip()
      ctx.fillStyle = '#ffd43b'
      ctx.fillRect(x, top, x2 - x, band)
      ctx.fillStyle = '#1a1a1a'
      for (let k = -band; k < x2 - x; k += band * 2) {
        ctx.beginPath()
        ctx.moveTo(x + k, top + band); ctx.lineTo(x + k + band, top); ctx.lineTo(x + k + band * 1.8, top); ctx.lineTo(x + k + band * 0.8, top + band)
        ctx.fill()
      }
      ctx.restore()
    }
  }

  // ── coins
  const coins = c.coins
  for (let i = Math.max(0, lowerBound(coins, worldLeft, 'x')); i < coins.length && coins[i].x < worldRight; i++) {
    const coin = coins[i]
    if (run.got.has(coin)) continue
    const x = sx(coin.x), y = sy(coin.y), rad = Math.max(4, ppu * 0.26)
    const squash = reduced ? 1 : Math.max(0.2, Math.abs(Math.cos(run.t * 3 + coin.x)))
    ctx.fillStyle = '#ffcf3d'
    ctx.beginPath()
    ctx.ellipse(x, y, rad * squash, rad, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#c98a00'
    ctx.lineWidth = 2
    ctx.stroke()
    if (!reduced && hash(Math.floor(run.t * 3) * 131 + i) > 0.93) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(x + rad * 0.3, y - rad * 0.9, 2, rad * 0.8)
      ctx.fillRect(x + rad * 0.3 - rad * 0.35, y - rad * 0.55, rad * 0.8, 2)
    }
  }

  drawRunner(ctx, run, sx(run.x), sy(run.y), ppu, view.accent, reduced)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** The runner: a hooded figure with a scarf, posed for running, jumping, sliding or tumbling. */
function drawRunner(ctx, run, x, feet, ppu, accent, reduced) {
  if (run.inv > 0 && !run.dead && Math.floor(run.t * 12) % 2 === 0) return // blink while protected
  const u = ppu
  const sliding = isSliding(run)
  const phase = run.started && run.ground && !run.finished ? run.x * 1.7 : run.started ? 0.6 : 0
  const swing = Math.sin(phase)
  ctx.save()
  ctx.translate(x, feet)
  if (run.dead) ctx.rotate(reduced ? 0.6 : run.t * 9)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const limb = Math.max(3, u * 0.17)
  const skin = '#f1c27d'
  const pants = '#22263a'

  if (sliding) {
    // lying back, feet first
    ctx.strokeStyle = pants
    ctx.lineWidth = limb
    ctx.beginPath()
    ctx.moveTo(-u * 0.2, -u * 0.25); ctx.lineTo(u * 0.55, -u * 0.12); ctx.lineTo(u * 0.95, -u * 0.08)
    ctx.stroke()
    ctx.fillStyle = accent
    roundRect(ctx, -u * 0.85, -u * 0.62, u * 0.8, u * 0.42, u * 0.18)
    ctx.fill()
    ctx.fillStyle = skin
    ctx.beginPath(); ctx.arc(-u * 0.9, -u * 0.62, u * 0.24, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = accent
    ctx.beginPath(); ctx.arc(-u * 0.95, -u * 0.68, u * 0.25, Math.PI, Math.PI * 2.1); ctx.fill()
    // spark trail
    if (!reduced) {
      ctx.fillStyle = '#ffd43b'
      for (let k = 0; k < 3; k++) ctx.fillRect(-u * (1.2 + k * 0.3), -2 - (k % 2) * 3, 3, 2)
    }
    ctx.restore()
    return
  }

  const air = !run.ground && !run.dead
  const hip = -u * 0.82
  const shoulder = -u * 1.3
  // legs
  ctx.strokeStyle = pants
  ctx.lineWidth = limb
  const leg = (s, back) => {
    ctx.beginPath()
    ctx.moveTo(0, hip)
    if (air) {
      ctx.lineTo(u * (0.3 + s * 0.15), hip + u * 0.3)
      ctx.lineTo(u * (0.05 + s * 0.1), hip + u * 0.62)
    } else {
      ctx.lineTo(s * u * 0.28, hip + u * 0.42)
      ctx.lineTo(s * u * 0.42 - (back ? u * 0.12 : 0), 0)
    }
    ctx.stroke()
  }
  leg(swing, false)
  leg(-swing, true)
  // body
  ctx.fillStyle = accent
  ctx.save()
  ctx.translate(0, shoulder)
  ctx.rotate(air ? -0.1 : 0.18)
  roundRect(ctx, -u * 0.24, 0, u * 0.48, u * 0.6, u * 0.16)
  ctx.fill()
  ctx.restore()
  // scarf streaming behind
  ctx.strokeStyle = '#ffd43b'
  ctx.lineWidth = Math.max(2, u * 0.1)
  ctx.beginPath()
  ctx.moveTo(-u * 0.05, shoulder + u * 0.05)
  ctx.quadraticCurveTo(-u * 0.5, shoulder + (reduced ? 0 : Math.sin(run.t * 14) * u * 0.12), -u * 0.85, shoulder + u * 0.1)
  ctx.stroke()
  // arms
  ctx.strokeStyle = skin
  ctx.lineWidth = limb * 0.85
  const arm = s => {
    ctx.beginPath()
    ctx.moveTo(u * 0.05, shoulder + u * 0.12)
    if (air) {
      ctx.lineTo(u * 0.35 * s, shoulder - u * 0.2)
    } else {
      ctx.lineTo(-s * u * 0.25, shoulder + u * 0.38)
      ctx.lineTo(-s * u * 0.12 + u * 0.15, shoulder + u * 0.55)
    }
    ctx.stroke()
  }
  arm(swing)
  arm(-swing)
  // head with hood
  ctx.fillStyle = skin
  ctx.beginPath(); ctx.arc(u * 0.06, shoulder - u * 0.22, u * 0.24, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = accent
  ctx.beginPath(); ctx.arc(u * 0.02, shoulder - u * 0.26, u * 0.26, Math.PI * 0.95, Math.PI * 2.05); ctx.fill()
  ctx.fillStyle = '#22263a'
  ctx.fillRect(u * 0.16, shoulder - u * 0.26, Math.max(2, u * 0.07), Math.max(2, u * 0.07))
  ctx.restore()
}
