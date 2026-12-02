// A fixed-timestep game loop for real-time games (Swarm Survivor, Rooftop Dash, …).
//
// The simulation always advances in equal steps (default 1/60 s), whatever the display's refresh rate, so a run
// plays the same on a 60 Hz phone and a 144 Hz monitor, and a slow frame never makes things tunnel through walls.
// `advance` is the pure accounting and is unit tested; `createLoop` wires it to requestAnimationFrame.

/**
 * Splits elapsed time into whole simulation steps.
 * @param {number} acc     time carried over from the last frame, in seconds
 * @param {number} frameDt time since the last frame, in seconds
 * @param {number} step    length of one simulation step, in seconds
 * @param {number} [maxSteps=5] cap on steps per frame: after a long stall (tab switch, debugger) the game skips
 *   ahead instead of running hundreds of catch-up steps
 * @returns {{ steps: number, acc: number, alpha: number }} steps to run now, the leftover time, and how far
 *   (0…1) the display sits between the last step and the next, for smooth drawing
 */
export function advance(acc, frameDt, step, maxSteps = 5) {
  const dt = Number.isFinite(frameDt) && frameDt > 0 ? frameDt : 0
  let total = (Number.isFinite(acc) && acc > 0 ? acc : 0) + dt
  let steps = Math.floor(total / step)
  if (steps > maxSteps) {
    steps = maxSteps
    total = steps * step // drop the backlog
  }
  const left = total - steps * step
  return { steps, acc: left, alpha: Math.min(1, left / step) }
}

/**
 * @param {{
 *   update: (dt: number) => void,         one simulation step of `step` seconds
 *   render: (alpha: number) => void,      draw; called once per animation frame
 *   isPaused?: () => boolean,             while true, time does not pass (render still runs)
 *   step?: number, maxSteps?: number,
 * }} opts
 * @returns {{ start(): void, stop(): void, readonly running: boolean }}
 */
export function createLoop({ update, render, isPaused = () => false, step = 1 / 60, maxSteps = 5 }) {
  let raf = 0
  let last = 0
  let acc = 0
  let running = false
  const raff = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : fn => setTimeout(() => fn(Date.now()), 16)
  const caf = typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : clearTimeout

  const frame = now => {
    if (!running) return
    const dt = last ? (now - last) / 1000 : 0
    last = now
    if (isPaused()) {
      acc = 0
    } else {
      const r = advance(acc, dt, step, maxSteps)
      acc = r.acc
      for (let i = 0; i < r.steps; i++) update(step)
    }
    render(isPaused() ? 0 : Math.min(1, acc / step))
    raf = raff(frame)
  }

  return {
    start() {
      if (running) return
      running = true
      last = 0
      acc = 0
      raf = raff(frame)
    },
    stop() {
      running = false
      caf(raf)
    },
    get running() { return running },
  }
}
