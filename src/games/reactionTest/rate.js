/** A word for a single tap, so a number means something to someone who has never measured it. */
export function rate(ms) {
  if (ms < 180) return 'Exceptional'
  if (ms < 220) return 'Very fast'
  if (ms < 270) return 'Fast'
  if (ms < 330) return 'Average'
  return 'Keep practising'
}
