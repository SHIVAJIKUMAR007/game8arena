// The frame every game plays in on /play/:id. It adds what a phone needs on top of any game, without the game
// knowing: a full-screen mode, a way back out of it, and, for games registered with `orientation: 'landscape'`,
// a prompt to turn the phone sideways.
import { forwardRef, useEffect, useState } from 'react'
import { LANDSCAPE_PHONE, PORTRAIT_TOUCH, useMediaQuery } from '../viewport'

function ExpandIcon({ out = false }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {out
        ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
    </svg>
  )
}

/** The toolbar button that opens full screen. */
export function FullscreenButton({ fs }) {
  return (
    <button type="button" className="gs-fs-btn" onClick={fs.toggle} aria-pressed={fs.active}>
      <ExpandIcon out={fs.active} />
      <span>{fs.active ? 'Exit full screen' : 'Full screen'}</span>
    </button>
  )
}

function RotatePrompt({ title, onFullscreen, onDismiss, fullscreen }) {
  return (
    <div className="gs-rotate" role="dialog" aria-modal="true" aria-labelledby="gs-rotate-title">
      <div className="gs-rotate-card">
        <div className="gs-rotate-phone" aria-hidden="true"><span /></div>
        <h2 id="gs-rotate-title">Turn your phone sideways</h2>
        <p>{title} plays best in landscape: the whole arena fits and both thumbs get room.</p>
        {fullscreen ? null : (
          <button type="button" className="gs-rotate-go" onClick={onFullscreen} autoFocus>
            <ExpandIcon /> Play full screen
          </button>
        )}
        <button type="button" className="gs-rotate-skip" onClick={onDismiss}>Keep playing upright</button>
      </div>
    </div>
  )
}

/**
 * @param {{ game: { title: string, orientation?: 'landscape' | 'portrait' }, fs: ReturnType<import('../viewport').useFullscreen>, children: any }} props
 */
const GameScreen = forwardRef(function GameScreen({ game, fs, children }, ref) {
  const portraitTouch = useMediaQuery(PORTRAIT_TOUCH)
  const [dismissed, setDismissed] = useState(false)
  const landscapePhone = useMediaQuery(LANDSCAPE_PHONE)
  const askToRotate = game.orientation === 'landscape' && portraitTouch && !dismissed

  // Turned sideways: the screen is sized to the viewport height, so bring all of it into view.
  useEffect(() => {
    if (landscapePhone && !fs.active) ref?.current?.scrollIntoView?.({ block: 'end' })
  }, [landscapePhone, fs.active, ref])

  return (
    <div ref={ref} className="screen" data-fullscreen={fs.active ? fs.mode : undefined} data-orientation={game.orientation}>
      {children}
      {fs.active ? (
        <button type="button" className="gs-exit" onClick={fs.exit} aria-label="Exit full screen">
          <ExpandIcon out />
        </button>
      ) : null}
      {askToRotate ? (
        <RotatePrompt title={game.title} fullscreen={fs.active} onFullscreen={fs.enter} onDismiss={() => setDismissed(true)} />
      ) : null}
    </div>
  )
})

export default GameScreen
