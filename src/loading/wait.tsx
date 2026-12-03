'use client'
// PIECE 5, SLOW AND OFFLINE (spec approved 2026-12-03): what a loader says when the answer is late, when the host is
// not answering, and when the device is offline. The loader that was showing stays in place; only its words change.
//
// Away is not busy, and neither is late (helm-template#198). Away: nothing answered (no answer, a 502 or a 504), which
// is the network or sleep. Busy: the host answered "not now", which a moment fixes. Late: the app stopped waiting, and
// the host may still be working. Each has its own words. Nothing here is role="alert": nothing the person did failed.
import { useCallback, useEffect, useRef, useState } from 'react'
import { BUSY_RETRY_MS, RETRY_MS, SLOW_MS } from './timing.js'
import { defaultLoadingWords, deviceWord, savedCopyWords, waitWords, type DeviceWord, type LoadingWords, type WaitState } from './words.js'

/** What the app's last request came back with. */
export type LoadFailure = 'away' | 'busy' | 'late'

export interface UseLoadWaitOptions {
  /** True while the request is out and nothing has come back. */
  loading: boolean
  /** The last request's failure, if it failed. */
  failure?: LoadFailure | null
  /** Ask again. Called by a Try again tap, on the `online` event, and by the away and busy timers. */
  onRetry: () => void
}

const isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false)

/** Which wait state a loader shows, and Try again. Offline wins, then the app's failure, then slow. */
export function useLoadWait({ loading, failure, onRetry }: UseLoadWaitOptions): { wait: WaitState; retry: () => void } {
  const [online, setOnline] = useState(isOnline)
  const [slow, setSlow] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const busyTries = useRef(0)
  const ask = useRef(onRetry)
  ask.current = onRetry

  const retry = useCallback(() => { setAttempt((a) => a + 1); ask.current() }, [])

  useEffect(() => {
    const off = () => setOnline(false)
    const on = () => { setOnline(true); setAttempt((a) => a + 1); ask.current() }
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on) }
  }, [])

  // Slow: 8 s after the request started (or after the last Try again), with no answer.
  useEffect(() => {
    setSlow(false)
    if (!loading || failure) return
    const t = setTimeout(() => setSlow(true), SLOW_MS)
    return () => clearTimeout(t)
  }, [loading, failure, attempt])

  // Try again by itself: every 15 s while away; a busy host after 3 s, then every 15 s.
  useEffect(() => {
    if (!online || (failure !== 'away' && failure !== 'busy')) return
    const first = failure === 'busy' && busyTries.current === 0 ? BUSY_RETRY_MS : RETRY_MS
    let every: ReturnType<typeof setInterval> | undefined
    const t = setTimeout(() => {
      if (failure === 'busy') busyTries.current++
      ask.current()
      every = setInterval(() => ask.current(), RETRY_MS)
    }, first)
    return () => { clearTimeout(t); if (every) clearInterval(every) }
  }, [online, failure, attempt])

  useEffect(() => { if (!loading && !failure) busyTries.current = 0 }, [loading, failure])

  const wait: WaitState = !online ? 'offline' : failure ? failure : slow ? 'slow' : 'waiting'
  return { wait, retry }
}

export interface WaitWordsProps {
  /** The loader's own words ("Opening the review from your Mac."). */
  own: string
  wait?: WaitState
  host?: string
  /** "This phone" or "This computer". Default: by the device's pointer. */
  device?: DeviceWord
  /** The app's words for late. */
  late?: string
  onRetry?: () => void
  /** Whether the words are in sight. A changed wait is always in sight. */
  shown: boolean
  /** True once a script is watching the drawing (`data-watch`). Until then, on a server-drawn page loader React never
   *  hydrates, the stylesheets bring the words in by themselves (SupersuitUp/components#3). */
  watched?: boolean
  motion: 'still' | 'moving'
  /** `page` under a drawing (17 px); `line` in a line or above skeleton rows (15 px). */
  size?: 'page' | 'line'
  /** Whether the loader's own words shine. Default true. */
  shine?: boolean
  words?: Partial<LoadingWords>
}

/** The loader's words line: a role="status" region from the first frame, then the second line and Try again. */
export function WaitWords(p: WaitWordsProps) {
  const w = { ...defaultLoadingWords, ...p.words }
  const state = p.wait ?? 'waiting'
  const [device] = useState<DeviceWord>(() => p.device ?? deviceWord())
  const ww = waitWords(state, { host: p.host, device: p.device ?? device, late: p.late ?? w.late })
  const own = state === 'waiting'
  const shown = own ? p.shown : true
  return (
    <div className="ss-load-wait">
      <p role="status" className="ss-load-words" data-size={p.size ?? 'line'} data-shown={shown ? 'true' : 'false'} data-motion={p.motion} data-watch={p.watched ? '' : undefined}
        data-shine={own && p.shine !== false ? '' : undefined}>{ww.words ?? p.own}</p>
      {ww.second && <p className="ss-load-second">{ww.second}</p>}
      {ww.retry && p.onRetry && <button type="button" className="ss-load-retry" onClick={p.onRetry}>{w.retry}</button>}
    </div>
  )
}

export interface SavedCopyNoteProps {
  /** When the copy was saved, in the app's own format ("9:41"). */
  time: string
  host?: string
  device?: DeviceWord
  onRetry?: () => void
  words?: Partial<LoadingWords>
  className?: string
}

/** Away or offline with an earlier copy: the copy shows, under this note. */
export function SavedCopyNote(p: SavedCopyNoteProps) {
  const w = { ...defaultLoadingWords, ...p.words }
  const [device] = useState<DeviceWord>(() => p.device ?? deviceWord())
  return (
    <div role="note" className={['ss-load-saved', p.className].filter(Boolean).join(' ')}>
      <span className="ss-load-saved-words">{savedCopyWords({ host: p.host, device: p.device ?? device, time: p.time })}</span>
      {p.onRetry && <button type="button" className="ss-load-retry" onClick={p.onRetry}>{w.retry}</button>}
    </div>
  )
}
