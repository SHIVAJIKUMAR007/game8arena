// Plain-language sentences for what just happened in a game, for the status line and screen readers.
export const nameOf = (view, id) => view.seats.find(s => s.id === id)?.name ?? 'Someone'

/** One sentence for what just happened, for the status line and screen readers. */
export function describe(view) {
  const e = view.event
  if (!e) return ''
  const who = nameOf(view, e.id)
  if (e.kind === 'roll') return `${who} rolled a ${e.roll}${e.canMove ? '.' : ' and cannot move.'}`
  if (e.kind === 'triple') return `${who} rolled three 6s in a row. Everything those rolls did is cancelled and the turn passes.`
  if (e.kind === 'pass') return `${who} passes.`
  const act = e.from === -1 ? `brought token ${e.token + 1} out` : e.home ? `got token ${e.token + 1} home` : `moved token ${e.token + 1}`
  const again = e.again ? ' Rolls again.' : ''
  if (e.kind === 'capture') return `${who} ${act} and sent ${e.captured.map(c => `${nameOf(view, c.id)}'s token ${c.token + 1}`).join(' and ')} back to base!${again}`
  return `${who} ${act}.${again}`
}
