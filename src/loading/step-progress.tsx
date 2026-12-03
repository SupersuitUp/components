'use client'
// PIECE 4, STEP PROGRESS (spec approved 2026-12-03): how far a job with steps has got, "4 of 12" with a thin bar, and
// what it is doing. A job with no known count says "Working" (then "Working. 4 done so far.") over a sliding 30%
// segment. When it ends: a tick and "12 of 12. Done.", which stays until the person leaves (a job is not a toast), or
// "11 of 12 done. 1 did not finish." in `destructive` with "Try the 1 again".
// The bar is role="progressbar". The line is told to a screen reader through one polite live region, at most once
// each 10 s (so 200 small steps are not 200 announcements), and always at the end. Reduced motion: the fill jumps and
// the unknown segment stands still at the left; the words carry the change.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ANNOUNCE_MS, useMotion } from './timing.js'
import { stepWords } from './words.js'

export interface StepProgressProps {
  /** How many steps are done. */
  done: number
  /** How many there are. Leave out when the count is not known. */
  total?: number
  /** What it is doing now: "Reading transcripts". */
  doing?: string
  /** True once the job has ended. */
  ended?: boolean
  /** How many did not finish, at the end. */
  failed?: number
  /** Try the failed ones again. */
  onRetryFailed?: () => void
  className?: string
}

const Tick = () => (
  <svg className="ss-steps-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
const Alert = () => (
  <svg className="ss-steps-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5" /><path d="M12 16.5h.01" /></svg>
)

/** The text a screen reader hears now, updated at most once each `every` ms, and at once when `now` is true. */
function useThrottled(text: string, now: boolean, every: number): string {
  const [said, setSaid] = useState(text)
  const last = useRef(Date.now())
  const latest = useRef(text)
  latest.current = text
  useEffect(() => {
    if (text === said) return
    if (now) { last.current = Date.now(); setSaid(text); return }
    const wait = Math.max(0, last.current + every - Date.now())
    const t = setTimeout(() => { last.current = Date.now(); setSaid(latest.current) }, wait)
    return () => clearTimeout(t)
  }, [text, said, now, every])
  return said
}

export function StepProgress(p: StepProgressProps) {
  const motion = useMotion()
  const w = stepWords(p)
  const known = p.total !== undefined
  const line = [w.count, w.rest].filter(Boolean).join(' ')
  const doing = w.state === 'running' && p.doing ? p.doing : undefined
  const spoken = useThrottled(doing ? `${line}, ${doing.charAt(0).toLowerCase()}${doing.slice(1)}` : line, w.state !== 'running', ANNOUNCE_MS)
  const pct = known ? (w.state === 'done' ? 100 : Math.min(100, (p.done / Math.max(1, p.total!)) * 100)) : 0
  return (
    <div className={['ss-steps', p.className].filter(Boolean).join(' ')} data-state={w.state}>
      <div className="ss-steps-line" aria-hidden="true">
        {w.state === 'done' && <Tick />}
        {w.state === 'failed' && <Alert />}
        <span className="ss-steps-count">{w.count}</span>
        {w.rest && <>{' '}<span className="ss-steps-rest">{w.rest}</span></>}
        {doing && <span className="ss-steps-doing">{doing}</span>}
      </div>
      <span className="ss-steps-live" aria-live="polite">{spoken}</span>
      <div className="ss-steps-bar" role="progressbar" data-motion={motion} data-unknown={known ? undefined : ''}
        aria-valuemin={0} aria-valuemax={known ? p.total : undefined} aria-valuenow={known ? p.done : undefined}
        aria-valuetext={doing ? `${line}, ${doing.charAt(0).toLowerCase()}${doing.slice(1)}` : line}>
        <i style={{ '--p': `${pct}%` } as CSSProperties} />
      </div>
      {w.retry && p.onRetryFailed && <button type="button" className="ss-load-retry" onClick={p.onRetryFailed}>{w.retry}</button>}
    </div>
  )
}
