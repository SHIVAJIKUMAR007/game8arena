import { Suspense, useEffect, useRef } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { games } from '../data/games'
import { gameCategories } from '../data/gameCategories'
import ErrorBoundary from '../platform/ui/ErrorBoundary'
import GameScreen, { FullscreenButton } from '../platform/ui/GameScreen'
import { useFullscreen } from '../platform/viewport'
import { totalStars, useProgress } from '../platform/progress'
import { pickDaily } from '../platform/daily'
import { recordPlay } from '../platform/plays'
import Seo from '../seo/Seo'
import { landingPath, playPath } from '../seo/site'
import NotFound from './NotFound'

export default function GamePage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const game = games.find(g => g.id === id)
  const progress = useProgress(id)
  const known = Boolean(game)
  const screenRef = useRef(null)
  const fs = useFullscreen(screenRef, { orientation: game?.orientation })
  useEffect(() => {
    if (known) recordPlay(id)
  }, [id, known])

  if (!game) return <NotFound />

  const Game = game.component // plug a real game component in via games.js

  return (
    <div className="game-page" style={{ '--accent': game.color }}>
      {/* The landing page (/games/:id) is the one we want ranked; the bare game screen stays out of the index
          so the two don't compete for the same searches. */}
      <Seo title={`Play ${game.title} free online`} description={game.description} path={playPath(id)} noindex />
      <div className="game-bar">
        <Link to="/" className="back">← All games</Link>
        {Game ? <FullscreenButton fs={fs} /> : null}
      </div>
      <div className="game-layout">
        <GameScreen ref={screenRef} game={game} fs={fs}>
          {Game ? (
            <ErrorBoundary key={game.id}>
              <Suspense fallback={<div className="loading">Loading {game.title}…</div>}>
                <Game initialMode={params.get('mode')} dailyPicks={pickDaily(games.filter(g => g.daily).map(g => g.id))} />
              </Suspense>
            </ErrorBoundary>
          ) : (
            <div className="coming">
              <div className="big">{game.emoji}</div>
              <h2>{game.title}</h2>
              <p>Coming soon!</p>
            </div>
          )}
        </GameScreen>
        <aside className="side">
          <h2>{game.title}</h2>
          {gameCategories(game).map(c => <span className="tag" key={c}>{c}</span>)}
          <p>{game.description}</p>
          {game.controls && <><h4>Controls</h4><p>{game.controls}</p></>}
          <h4>Your progress</h4>
          <p>Best level <b>{progress.best}</b> · ★ <b>{totalStars(progress)}</b></p>
          <h4>High score</h4>
          <p className="score">{progress.highScore}</p>
          <p><Link to={landingPath(game.id)} className="side-link">How to play, tips &amp; FAQ →</Link></p>
        </aside>
      </div>
    </div>
  )
}
