// A reusable on-screen analog stick for touch screens. It knows nothing about any game: it reports a vector
// (x, y in -1…1, y down) and the four directions that vector crosses, and the game decides what they mean.
// Each stick tracks its own pointer, so two sticks (or a stick and buttons) can be held at once.
import { useRef } from 'react'
import { NEUTRAL, readStick } from '../joystick'

const same = (a, b) => a.left === b.left && a.right === b.right && a.up === b.up && a.down === b.down

/**
 * @param {{
 *   onChange: (state: { x: number, y: number, left: boolean, right: boolean, up: boolean, down: boolean }) => void,
 *   onDirections?: boolean,  call onChange only when a direction flips, not on every move
 *   label?: string,
 *   className?: string,
 *   deadzone?: number, threshold?: number, upThreshold?: number, downThreshold?: number,
 * }} props
 */
export default function Joystick({ onChange, onDirections = false, label = 'Movement stick', className = '', ...opts }) {
  const base = useRef(null)
  const knob = useRef(null)
  const state = useRef(NEUTRAL)
  const pointer = useRef(null)

  const emit = next => {
    const prev = state.current
    state.current = next
    if (!onDirections || !same(prev, next)) onChange?.(next)
  }
  const track = e => {
    const r = base.current.getBoundingClientRect()
    const radius = r.width / 2 || 1
    const next = readStick((e.clientX - (r.left + radius)) / radius, (e.clientY - (r.top + radius)) / radius, opts)
    if (knob.current) knob.current.style.transform = `translate(${next.x * 50}%, ${next.y * 50}%)`
    base.current.dataset.active = '1'
    emit(next)
  }
  const release = e => {
    if (e && pointer.current !== e.pointerId) return
    pointer.current = null
    if (knob.current) knob.current.style.transform = ''
    if (base.current) delete base.current.dataset.active
    emit(NEUTRAL)
  }

  return (
    <div
      ref={base}
      className={`gs-stick ${className}`}
      role="group"
      aria-label={label}
      onPointerDown={e => {
        e.preventDefault()
        e.stopPropagation()
        pointer.current = e.pointerId
        try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* capture is a nicety */ }
        track(e)
      }}
      onPointerMove={e => pointer.current === e.pointerId && track(e)}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={e => e.preventDefault()}
    >
      <span className="gs-stick-knob" ref={knob} />
    </div>
  )
}
