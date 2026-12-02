// Pure maths for the on-screen stick in ui/Joystick.jsx, kept apart so it can be tested and reused without React.

export const NEUTRAL = Object.freeze({ x: 0, y: 0, left: false, right: false, up: false, down: false })

/**
 * Turns a raw offset from the stick centre (in radii) into the stick state.
 * @param {number} dx horizontal offset, 1 = one radius to the right
 * @param {number} dy vertical offset, 1 = one radius down
 * @param {{ deadzone?: number, threshold?: number, upThreshold?: number, downThreshold?: number }} [opts]
 */
export function readStick(dx, dy, { deadzone = 0.12, threshold = 0.35, upThreshold = threshold, downThreshold = threshold } = {}) {
  let x = Number.isFinite(dx) ? dx : 0
  let y = Number.isFinite(dy) ? dy : 0
  const len = Math.hypot(x, y)
  if (len > 1) {
    x /= len
    y /= len
  }
  if (Math.hypot(x, y) < deadzone) return NEUTRAL
  return { x, y, left: x < -threshold, right: x > threshold, up: y < -upThreshold, down: y > downThreshold }
}
