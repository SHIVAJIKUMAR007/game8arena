// Canvas drawing for Swarm Survivor. Everything is drawn from primitives (no image files), and every enemy type has
// its own silhouette so the swarm reads at a glance even for players who can't tell the colours apart.
// No shadowBlur (it is slow on phones); glows are a second, larger translucent shape.

export const COLORS = {
  crawler: '#5fd068',
  dart: '#ff9a3c',
  brute: '#9b7bff',
  spitter: '#2dd4bf',
  splitter: '#ff5fa2',
  boss: '#ef4058',
  hero: '#ffd166',
  bullet: '#fff1a8',
  shot: '#e879f9',
  blade: '#7dd3fc',
}
const GEM_COLORS = ['#4de2ff', '#6dff8a', '#c18bff']
const TAU = Math.PI * 2

/** World units → CSS pixels. About 960 × 600 world units fit on screen, never zoomed out past 0.45. */
export const worldScale = (cssW, cssH) => Math.max(0.45, Math.min(cssW / 960, cssH / 600))

/* ───────────── particles (visual only; the sim never sees them) ───────────── */

export function createFx(max = 260) {
  const parts = []
  return {
    parts,
    burst(x, y, color, n, speed = 140, size = 3) {
      for (let i = 0; i < n && parts.length < max; i++) {
        const a = Math.random() * TAU
        const v = speed * (0.35 + Math.random() * 0.65)
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45 + Math.random() * 0.3, max: 0.75, color, size })
      }
    },
    ring(x, y, color, radius) {
      if (parts.length < max) parts.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, color, size: 0, ring: radius })
    },
    update(dt) {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.life -= dt
        if (p.life <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue }
        p.x += p.vx * dt; p.y += p.vy * dt
        p.vx *= 0.9; p.vy *= 0.9
      }
    },
    clear() { parts.length = 0 },
  }
}

/* ───────────── shapes ───────────── */

function poly(ctx, x, y, r, n, rot, inner = 1) {
  ctx.beginPath()
  const pts = inner === 1 ? n : n * 2
  for (let i = 0; i < pts; i++) {
    const a = rot + (i / pts) * TAU
    const rr = inner === 1 || i % 2 === 0 ? r : r * inner
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py)
  }
  ctx.closePath()
}

function eyes(ctx, x, y, r, ang, size = 0.22) {
  const ex = Math.cos(ang), ey = Math.sin(ang)
  const px = -ey, py = ex
  for (const side of [-1, 1]) {
    const cx = x + ex * r * 0.35 + px * side * r * 0.32
    const cy = y + ey * r * 0.35 + py * side * r * 0.32
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(cx, cy, r * size, 0, TAU); ctx.fill()
    ctx.fillStyle = '#111'
    ctx.beginPath(); ctx.arc(cx + ex * r * 0.07, cy + ey * r * 0.07, r * size * 0.5, 0, TAU); ctx.fill()
  }
}

function drawEnemy(ctx, e, hero, t) {
  const ang = Math.atan2(hero.y - e.y, hero.x - e.x)
  const c = COLORS[e.type] || COLORS.crawler
  const { x, y, r } = e
  if (e.elite) {
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, TAU); ctx.stroke()
  }
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : c
  ctx.strokeStyle = 'rgba(0,0,0,.45)'
  ctx.lineWidth = 2
  switch (e.type) {
    case 'dart': {
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(ang) * r * 1.5, y + Math.sin(ang) * r * 1.5)
      ctx.lineTo(x + Math.cos(ang + 2.5) * r, y + Math.sin(ang + 2.5) * r)
      ctx.lineTo(x + Math.cos(ang + Math.PI) * r * 0.35, y + Math.sin(ang + Math.PI) * r * 0.35)
      ctx.lineTo(x + Math.cos(ang - 2.5) * r, y + Math.sin(ang - 2.5) * r)
      ctx.closePath(); ctx.fill(); ctx.stroke()
      break
    }
    case 'brute': {
      poly(ctx, x, y, r * 1.2, 4, Math.PI / 4 + Math.sin(t * 2 + e.wob) * 0.1)
      ctx.fill(); ctx.stroke()
      if (e.flash <= 0) {
        ctx.fillStyle = 'rgba(30,10,70,.35)'
        poly(ctx, x, y, r * 0.7, 4, Math.PI / 4); ctx.fill()
      }
      eyes(ctx, x, y, r, ang, 0.16)
      break
    }
    case 'spitter': {
      poly(ctx, x, y, r * 1.3, 4, ang)
      ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#0b2b28'
      ctx.beginPath(); ctx.arc(x + Math.cos(ang) * r * 0.3, y + Math.sin(ang) * r * 0.3, r * 0.38, 0, TAU); ctx.fill()
      ctx.fillStyle = COLORS.shot
      ctx.beginPath(); ctx.arc(x + Math.cos(ang) * r * 0.3, y + Math.sin(ang) * r * 0.3, r * 0.18, 0, TAU); ctx.fill()
      break
    }
    case 'splitter': {
      poly(ctx, x, y, r * 1.3, 5, t * 2 + e.wob, 0.55)
      ctx.fill(); ctx.stroke()
      eyes(ctx, x, y, r * 0.8, ang, 0.2)
      break
    }
    case 'boss': {
      const windup = e.mode === 'windup'
      ctx.fillStyle = e.flash > 0 || (windup && Math.floor(t * 12) % 2) ? '#ffffff' : c
      poly(ctx, x, y, r * 1.25, 10, t * 0.8, 0.78)
      ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#3b0710'
      ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, TAU); ctx.fill()
      ctx.fillStyle = '#ffd34d'
      ctx.beginPath(); ctx.arc(x + Math.cos(ang) * r * 0.25, y + Math.sin(ang) * r * 0.25, r * 0.3, 0, TAU); ctx.fill()
      ctx.fillStyle = '#111'
      ctx.beginPath(); ctx.arc(x + Math.cos(ang) * r * 0.36, y + Math.sin(ang) * r * 0.36, r * 0.13, 0, TAU); ctx.fill()
      break
    }
    default: { // crawler: round bug with scuttling legs
      ctx.strokeStyle = e.flash > 0 ? '#fff' : '#2f7a3a'
      ctx.lineWidth = 2
      const step = Math.sin(t * 14 + e.wob) * 0.25
      for (let i = 0; i < 3; i++) {
        for (const side of [-1, 1]) {
          const a = ang + side * (1.1 + i * 0.5) + side * step * (i % 2 ? 1 : -1)
          ctx.beginPath()
          ctx.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7)
          ctx.lineTo(x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45)
          ctx.stroke()
        }
      }
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : c
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
      eyes(ctx, x, y, r, ang)
    }
  }
}

function drawHero(ctx, h, t) {
  if (h.invuln > 0.55 && Math.floor(t * 12) % 2) ctx.globalAlpha = 0.45
  const ang = Math.atan2(h.fy, h.fx)
  // cape
  ctx.fillStyle = '#e76f51'
  ctx.beginPath()
  ctx.moveTo(h.x + Math.cos(ang + 2.4) * h.r, h.y + Math.sin(ang + 2.4) * h.r)
  ctx.lineTo(h.x + Math.cos(ang + Math.PI) * h.r * (1.7 + (h.moving ? Math.sin(t * 16) * 0.15 : 0)), h.y + Math.sin(ang + Math.PI) * h.r * 1.7)
  ctx.lineTo(h.x + Math.cos(ang - 2.4) * h.r, h.y + Math.sin(ang - 2.4) * h.r)
  ctx.closePath(); ctx.fill()
  // glow + body
  ctx.fillStyle = 'rgba(255,209,102,.18)'
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 1.9, 0, TAU); ctx.fill()
  ctx.fillStyle = h.hurt > 0 ? '#ff8a8a' : COLORS.hero
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.5
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill(); ctx.stroke()
  // visor showing where it aims
  ctx.fillStyle = '#1d2540'
  ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.62, ang - 0.7, ang + 0.7); ctx.lineTo(h.x, h.y); ctx.closePath(); ctx.fill()
  ctx.globalAlpha = 1
}

/**
 * Draws one frame.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} s     the sim state
 * @param {{ w: number, h: number, dpr: number, scale: number }} view  css size, pixel ratio, world scale
 * @param {ReturnType<typeof createFx>} fx
 * @param {number} t     seconds, for animation
 */
export function draw(ctx, s, view, fx, t) {
  const { w, h, dpr, scale } = view
  const hero = s.hero
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = '#090d18'
  ctx.fillRect(0, 0, w, h)

  const halfW = w / 2 / scale, halfH = h / 2 / scale
  const left = hero.x - halfW, top = hero.y - halfH, right = hero.x + halfW, bottom = hero.y + halfH
  const inView = (x, y, m) => x > left - m && x < right + m && y > top - m && y < bottom + m

  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.scale(scale, scale)
  ctx.translate(-hero.x, -hero.y)

  // Arena floor, tiles and wall.
  const A = s.arena
  ctx.fillStyle = '#131b2e'
  ctx.fillRect(0, 0, A.w, A.h)
  ctx.strokeStyle = 'rgba(120,150,220,.08)'
  ctx.lineWidth = 1
  ctx.beginPath()
  const g = 80
  for (let x = Math.max(0, Math.floor(left / g) * g); x <= Math.min(A.w, right); x += g) { ctx.moveTo(x, Math.max(0, top)); ctx.lineTo(x, Math.min(A.h, bottom)) }
  for (let y = Math.max(0, Math.floor(top / g) * g); y <= Math.min(A.h, bottom); y += g) { ctx.moveTo(Math.max(0, left), y); ctx.lineTo(Math.min(A.w, right), y) }
  ctx.stroke()
  ctx.strokeStyle = '#ffb347'
  ctx.lineWidth = 6
  ctx.setLineDash([26, 18])
  ctx.strokeRect(-3, -3, A.w + 6, A.h + 6)
  ctx.setLineDash([])

  // Gems.
  for (const gem of s.gems) {
    if (!inView(gem.x, gem.y, 10)) continue
    const tier = gem.value >= 4 ? 2 : gem.value >= 2 ? 1 : 0
    const r = 4 + Math.min(gem.value, 10) * 0.5
    ctx.fillStyle = GEM_COLORS[tier]
    poly(ctx, gem.x, gem.y, r, 4, 0)
    ctx.fill()
  }

  // Enemy shots.
  for (const o of s.shots) {
    if (!inView(o.x, o.y, 12)) continue
    ctx.fillStyle = 'rgba(232,121,249,.3)'
    ctx.beginPath(); ctx.arc(o.x, o.y, 10, 0, TAU); ctx.fill()
    ctx.fillStyle = COLORS.shot
    ctx.beginPath(); ctx.arc(o.x, o.y, 5.5, 0, TAU); ctx.fill()
  }

  // Enemies (boss last, on top).
  for (const e of s.enemies) if (!e.boss && inView(e.x, e.y, e.r * 2)) drawEnemy(ctx, e, hero, t)
  if (s.boss) drawEnemy(ctx, s.boss, hero, t)

  // Projectiles.
  ctx.strokeStyle = COLORS.bullet
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (const b of s.bullets) {
    const sp = Math.hypot(b.vx, b.vy) || 1
    ctx.moveTo(b.x, b.y)
    ctx.lineTo(b.x - (b.vx / sp) * 10, b.y - (b.vy / sp) * 10)
  }
  ctx.stroke()

  // Blades.
  if (hero.blades > 0) {
    ctx.strokeStyle = COLORS.blade
    ctx.lineWidth = 4
    for (let k = 0; k < hero.blades; k++) {
      const a = s.bladeAngle + (k / hero.blades) * TAU
      const bx = hero.x + Math.cos(a) * 66, by = hero.y + Math.sin(a) * 66
      ctx.beginPath(); ctx.arc(bx, by, 10, a + 0.4, a + 0.4 + Math.PI * 1.3); ctx.stroke()
    }
  }

  drawHero(ctx, hero, t)

  // Particles.
  for (const p of fx.parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.max)
    if (p.ring) {
      ctx.strokeStyle = p.color; ctx.lineWidth = 4
      ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1 - p.life / p.max) + 10, 0, TAU); ctx.stroke()
    } else {
      ctx.fillStyle = p.color
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    }
  }
  ctx.globalAlpha = 1
  ctx.restore()

  // Fog: only a circle around the hero is visible.
  if (s.stage.fog) {
    const r = 260 * scale
    const grad = ctx.createRadialGradient(w / 2, h / 2, r * 0.6, w / 2, h / 2, r * 1.4)
    grad.addColorStop(0, 'rgba(9,13,24,0)')
    grad.addColorStop(1, 'rgba(9,13,24,.93)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  }

  // Boss off screen: an arrow on the edge pointing at it.
  if (s.boss && !inView(s.boss.x, s.boss.y, 0)) {
    const a = Math.atan2(s.boss.y - hero.y, s.boss.x - hero.x)
    const ex = w / 2 + Math.cos(a) * (w / 2 - 22), ey = h / 2 + Math.sin(a) * (h / 2 - 22)
    ctx.fillStyle = COLORS.boss
    ctx.beginPath()
    ctx.moveTo(ex + Math.cos(a) * 12, ey + Math.sin(a) * 12)
    ctx.lineTo(ex + Math.cos(a + 2.4) * 10, ey + Math.sin(a + 2.4) * 10)
    ctx.lineTo(ex + Math.cos(a - 2.4) * 10, ey + Math.sin(a - 2.4) * 10)
    ctx.closePath(); ctx.fill()
  }

  // Took a hit: a red edge (no screen shake).
  if (hero.hurt > 0) {
    ctx.strokeStyle = `rgba(239,68,68,${(hero.hurt / 0.25) * 0.55})`
    ctx.lineWidth = 14
    ctx.strokeRect(0, 0, w, h)
  }
}
