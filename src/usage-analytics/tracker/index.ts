'use client'
// @supersuit/components/usage-analytics/tracker: counts what a signed-in member does in the app and posts it to the
// app's own door. Draws nothing. Put it once in the layout, inside the signed-in branch only:
//   import { UsageTracker } from '@supersuit/components/usage-analytics/tracker'
//   <UsageTracker endpoint="/api/usage" />
// It hears the router through the history calls, so it needs nothing from Next.js. `path` may be handed in too.
// A control that should not be counted, or whose words are a person's own writing, carries `data-usage-ignore` or a
// `data-usage="<short name>"` of its own.
import { createElement, useEffect, useRef, type ReactNode } from 'react'
import { browserSend, startTracker } from './core.js'

export { startTracker, browserSend, controlName, formName, type TrackerEnv, type TrackerOptions } from './core.js'

export interface UsageTrackerProps {
  /** The app's own door. Default `/api/usage`. */
  endpoint?: string
  /** The current path, when the app's router hands it in. Optional: the tracker hears the history calls itself. */
  path?: string
  /** Off for this render (a demo, a signed-out page). Default on. */
  disabled?: boolean
  flushMs?: number
}

export function UsageTracker({ endpoint = '/api/usage', path, disabled = false, flushMs }: UsageTrackerProps): ReactNode {
  const tracker = useRef<ReturnType<typeof startTracker> | null>(null)
  useEffect(() => {
    if (disabled || typeof window === 'undefined') return
    const t = startTracker({
      window, document,
      now: () => Date.now(),
      send: browserSend(window),
      setInterval: (fn, ms) => window.setInterval(fn, ms),
      clearInterval: (id) => window.clearInterval(id as number),
    }, { endpoint, flushMs })
    tracker.current = t
    return () => { t.stop(); tracker.current = null }
  }, [endpoint, disabled, flushMs])
  useEffect(() => { if (path) tracker.current?.navigate(path) }, [path])
  return createElement('span', { hidden: true, 'data-usage-tracker': endpoint })
}
