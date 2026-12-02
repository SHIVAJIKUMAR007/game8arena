// Viewport helpers shared by every game page: full screen, orientation lock and media queries.
// Nothing here knows about a particular game. Games opt in through their registry entry
// (`orientation: 'landscape'` in src/games/<name>/index.js).
//
// Full screen has two modes:
//   'native'    – the Fullscreen API (desktop, Android, iPad). Orientation lock is tried on top of it.
//   'immersive' – a CSS fallback for browsers without element full screen (iPhone Safari): the game screen is pinned
//                 over the whole viewport and the page behind it stops scrolling.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

const hasDocument = () => typeof document !== 'undefined'

/** The element currently shown full screen by the Fullscreen API, or null. */
export function fullscreenElement() {
  if (!hasDocument()) return null
  return document.fullscreenElement || document.webkitFullscreenElement || null
}

/** True when `el` can be shown full screen with the Fullscreen API. */
export function canUseNativeFullscreen(el) {
  if (!el || !hasDocument()) return false
  const request = el.requestFullscreen || el.webkitRequestFullscreen
  const enabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? false
  return Boolean(request) && Boolean(enabled)
}

/** Where portals (modals, toasts) must render so they stay visible while a game is full screen. */
export function portalTarget() {
  if (!hasDocument()) return null
  return fullscreenElement() || document.body
}

function subscribeFullscreen(cb) {
  if (!hasDocument()) return () => {}
  document.addEventListener('fullscreenchange', cb)
  document.addEventListener('webkitfullscreenchange', cb)
  return () => {
    document.removeEventListener('fullscreenchange', cb)
    document.removeEventListener('webkitfullscreenchange', cb)
  }
}

/** portalTarget() as a hook: moves the portal into and out of the full-screen element as it changes. */
export function usePortalTarget() {
  return useSyncExternalStore(subscribeFullscreen, portalTarget, () => null)
}

async function requestNative(el) {
  if (el.requestFullscreen) return el.requestFullscreen({ navigationUI: 'hide' })
  return el.webkitRequestFullscreen()
}

async function exitNative() {
  if (!fullscreenElement()) return
  if (document.exitFullscreen) return document.exitFullscreen()
  return document.webkitExitFullscreen?.()
}

/** Tries to lock the screen orientation. Most desktop browsers and iOS refuse, which is fine: the game still runs. */
export async function lockOrientation(orientation) {
  if (!orientation || typeof screen === 'undefined') return false
  try {
    await screen.orientation?.lock?.(orientation)
    return Boolean(screen.orientation?.lock)
  } catch {
    return false
  }
}

export function unlockOrientation() {
  try { screen.orientation?.unlock?.() } catch { /* nothing was locked */ }
}

/**
 * Full screen for one element.
 * @param {{ current: HTMLElement | null }} ref the element to show full screen
 * @param {{ orientation?: 'landscape' | 'portrait' }} [options] orientation to lock while full screen, where allowed
 * @returns {{ mode: 'off' | 'native' | 'immersive', active: boolean, enter: () => Promise<void>, exit: () => Promise<void>, toggle: () => Promise<void> }}
 */
export function useFullscreen(ref, { orientation } = {}) {
  const [mode, setMode] = useState('off')

  // Leaving native full screen with Esc, the back gesture or the browser UI.
  useEffect(() => {
    if (!hasDocument()) return undefined
    const onChange = () => {
      if (fullscreenElement() === ref.current && ref.current) return
      setMode(m => {
        if (m !== 'native') return m
        unlockOrientation()
        return 'off'
      })
    }
    document.addEventListener('fullscreenchange', onChange)
    document.addEventListener('webkitfullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      document.removeEventListener('webkitfullscreenchange', onChange)
    }
  }, [ref])

  // The CSS fallback: stop the page scrolling behind the game and let Esc leave it.
  useEffect(() => {
    if (mode !== 'immersive') return undefined
    const root = document.documentElement
    root.classList.add('gs-scroll-lock')
    const onKey = e => e.key === 'Escape' && setMode('off')
    window.addEventListener('keydown', onKey)
    return () => {
      root.classList.remove('gs-scroll-lock')
      window.removeEventListener('keydown', onKey)
    }
  }, [mode])

  // Leaving the page while full screen.
  useEffect(() => () => {
    if (fullscreenElement()) exitNative().catch(() => {})
    unlockOrientation()
  }, [])

  const enter = useCallback(async () => {
    const el = ref.current
    if (!el) return
    if (canUseNativeFullscreen(el)) {
      try {
        await requestNative(el)
        setMode('native')
        await lockOrientation(orientation)
        return
      } catch {
        // Refused (no user gesture, permissions policy…): fall through to the CSS version.
      }
    }
    setMode('immersive')
  }, [ref, orientation])

  const exit = useCallback(async () => {
    unlockOrientation()
    try { await exitNative() } catch { /* already out */ }
    setMode('off')
  }, [])

  const toggle = useCallback(() => (mode === 'off' ? enter() : exit()), [mode, enter, exit])

  return { mode, active: mode !== 'off', enter, exit, toggle }
}

/** Live result of a CSS media query. False during server rendering and where matchMedia is missing. */
export function useMediaQuery(query) {
  const subscribe = useCallback(cb => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {}
    const mq = window.matchMedia(query)
    mq.addEventListener?.('change', cb)
    return () => mq.removeEventListener?.('change', cb)
  }, [query])
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false)
  return useSyncExternalStore(subscribe, get, () => false)
}

/** A phone or tablet held upright: the case where landscape games ask to be turned sideways. */
export const PORTRAIT_TOUCH = '(pointer: coarse) and (orientation: portrait)'

/** A phone turned on its side: short and wide, where the page chrome would eat the game's height. */
export const LANDSCAPE_PHONE = '(pointer: coarse) and (orientation: landscape) and (max-height: 540px)'
