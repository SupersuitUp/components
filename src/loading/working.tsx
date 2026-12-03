'use client'
// PIECE 6, THE WORKING INDICATOR (spec approved 2026-12-03): a small live mark and the time it has run, for a
// background job or a supersession that is running. It sits at the end of a Row (it never shrinks; the row's title
// gives way first), so it fits the planned "What is running" tab.
//   starting: an accent-ink ring;  running: a dot with a ring that grows from 8 to 20 px and fades, 2 s a loop;
//   waiting on you: a ring with a 2 px dot;  quiet: a still placeholder dot, after 10 minutes with no output;
//   finished: a 14 px tick;  stopped: a 14 px alert circle in destructive.
// The live mark is accent-ink (slate in Dawn, bronze in Night): Maison has no green (open question 4).
// The mark is aria-hidden; the words are text in the row, so the row's name ends with them. The ticking time is never
// announced; WorkingLiveRegion, one per list, announces a change of state once.
import { useEffect, useRef, useState } from 'react'
import { ELAPSED_TICK_MS, QUIET_MS, useMotion } from './timing.js'
import { elapsed } from './words.js'

export type WorkingState = 'starting' | 'running' | 'waiting' | 'quiet' | 'finished' | 'stopped'

export interface WorkingIndicatorProps {
  state: WorkingState
  /** When the state's clock started (epoch ms): the start for running and waiting, the last output for quiet. */
  since?: number
  /** When it last wrote output (epoch ms). A running job with none for 10 minutes shows as quiet. */
  lastOutput?: number
  /** The finish or stop time, in the app's own format ("9:41", "Tue"). */
  at?: string
  /** The host word for starting: "your Mac". */
  host?: string
  /** `row` (default): the row's end item. `bar`: a screen header that is a size container; below 360 px of room only
   *  the mark shows, and the words are in its title. */
  in?: 'row' | 'bar'
  className?: string
}

/** Now, updated every ELAPSED_TICK_MS while `on`. */
function useNow(on: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!on) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), ELAPSED_TICK_MS)
    return () => clearInterval(t)
  }, [on])
  return now
}

const Tick = () => (
  <svg className="ss-working-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
const Alert = () => (
  <svg className="ss-working-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5" /><path d="M12 16.5h.01" /></svg>
)

/** The words for a state: "Running · 4 min". */
export function workingWords(state: WorkingState, o: { since?: number; at?: string; host?: string; now: number }): string {
  const run = elapsed(Math.max(0, o.now - (o.since ?? o.now)))
  switch (state) {
    case 'starting': return o.host ? `Starting on ${o.host}` : 'Starting'
    case 'running': return `Running · ${run}`
    case 'waiting': return `Waiting on you · ${run}`
    case 'quiet': return `No word for ${run}`
    case 'finished': return o.at ? `Finished ${o.at}` : 'Finished'
    case 'stopped': return o.at ? `Stopped ${o.at}` : 'Stopped'
  }
}

export function WorkingIndicator(p: WorkingIndicatorProps) {
  const motion = useMotion()
  const ticking = p.state === 'running' || p.state === 'waiting' || p.state === 'quiet'
  const now = useNow(ticking)
  const quiet = p.state === 'running' && p.lastOutput !== undefined && now - p.lastOutput >= QUIET_MS
  const state: WorkingState = quiet ? 'quiet' : p.state
  const words = workingWords(state, { since: quiet ? p.lastOutput : p.since, at: p.at, host: p.host, now })
  return (
    <span className={['ss-working', p.className].filter(Boolean).join(' ')} data-state={state} data-motion={motion} data-in={p.in ?? 'row'}
      title={p.in === 'bar' ? words : undefined}>
      {state === 'finished' ? <Tick /> : state === 'stopped' ? <Alert /> : <span className="ss-working-mark" aria-hidden="true" />}
      <span className="ss-working-words">{words}</span>
    </span>
  )
}

export interface WorkingLiveRegionProps {
  /** Every job in the list, by a stable id, with the name a person knows it by. */
  items: { id: string; name: string; state: WorkingState }[]
  className?: string
}

const STATE_WORDS: Record<WorkingState, string> = {
  starting: 'starting', running: 'running', waiting: 'waiting on you', quiet: 'no word', finished: 'finished', stopped: 'stopped',
}

/** One polite live region for a list: it says a job's change of state once ("Weekly review, finished"). */
export function WorkingLiveRegion({ items, className }: WorkingLiveRegionProps) {
  const seen = useRef<Map<string, WorkingState> | null>(null)
  const [said, setSaid] = useState('')
  useEffect(() => {
    const before = seen.current
    seen.current = new Map(items.map((i) => [i.id, i.state]))
    if (!before) return
    const changed = items.filter((i) => before.has(i.id) && before.get(i.id) !== i.state)
    if (changed.length) setSaid(changed.map((i) => `${i.name}, ${STATE_WORDS[i.state]}`).join('. '))
  }, [items])
  return <span className={['ss-load-sr', className].filter(Boolean).join(' ')} aria-live="polite">{said}</span>
}
