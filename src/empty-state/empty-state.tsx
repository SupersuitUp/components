'use client'
// TWO SMALL PARTS EVERY SCREEN NEEDS (spec approved 2026-12-02; one part, two pieces).
// EmptyState says what a list will hold when it has nothing yet: compact (one left-aligned line inside a section),
// full (an optional icon, a title, an optional line and at most one button, centred), or the desktop pane size. Its
// title is a <p>, never a heading, so an empty list adds nothing to the page's outline. No results never has an icon.
// StatusLine sits under the button that started an action and says what happened. It is always in the page as a
// polite live region that keeps 44 px of height, so nothing moves when it speaks: working (a spinner and one word),
// done (a tick, gone after 4 s), failed (the alert icon, the words in `destructive` with role="alert", and a real
// 44 px Try again button that runs the same action). No toasts: a confirmation is a done line beside its button.
import { useEffect, useState, type ElementType, type ReactNode } from 'react'

export interface EmptyStateWords {
  /** The default title. */
  title: string
  /** The default compact line. */
  compact: string
  /** The default title for no results. */
  noResults: string
}
export const defaultEmptyStateWords: EmptyStateWords = {
  title: 'Nothing yet',
  compact: 'Nothing yet.',
  noResults: 'Nothing matches that yet',
}

export type EmptyStateAction = { label: string; onClick: () => void } | { label: string; href: string }

export interface EmptyStateProps {
  /** `compact`: one line inside a section. `full` (default): a whole list. `pane`: a desktop detail pane. */
  size?: 'compact' | 'full' | 'pane'
  /** `no-results` gives the "Nothing matches that yet" title and never draws an icon. */
  kind?: 'empty' | 'no-results'
  /** "No {things} yet" for a list. Default "Nothing yet" (compact: "Nothing yet."). */
  title?: string
  /** What will appear here, and how. Not drawn in compact. */
  line?: string
  /** An optional line icon, the app's tile icon when used. Not drawn in compact or for no results. */
  icon?: ReactNode
  /** One button at most: the first step ("Write a reflection"), never Refresh or Learn more. */
  action?: EmptyStateAction
  /** The link component for an action with `href`, e.g. Next.js `Link`. Default `a`. */
  linkAs?: ElementType
  words?: Partial<EmptyStateWords>
  className?: string
}

export function EmptyState(p: EmptyStateProps) {
  const w = { ...defaultEmptyStateWords, ...p.words }
  const size = p.size ?? 'full'
  const cls = ['ss-empty', p.className].filter(Boolean).join(' ')
  if (size === 'compact') return <p className={cls} data-size="compact">{p.title ?? w.compact}</p>
  const noResults = p.kind === 'no-results'
  const title = p.title ?? (noResults ? w.noResults : w.title)
  const Link = p.linkAs ?? 'a'
  const a = p.action
  return (
    <div className={cls} data-size={size} data-kind={noResults ? 'no-results' : undefined}>
      {p.icon && !noResults && <span className="ss-empty-icon" aria-hidden="true">{p.icon}</span>}
      <p className="ss-empty-title">{title}</p>
      {p.line && <p className="ss-empty-line">{p.line}</p>}
      {a && ('href' in a
        ? <Link href={a.href} className="ss-empty-action">{a.label}</Link>
        : <button type="button" className="ss-empty-action" onClick={a.onClick}>{a.label}</button>)}
    </div>
  )
}

export type StatusState = 'idle' | 'working' | 'done' | 'failed'

export interface StatusWords {
  working: string
  done: string
  failed: string
  offline: string
  retry: string
}
export const defaultStatusWords: StatusWords = {
  working: 'Saving',
  done: 'Saved.',
  failed: 'That did not save.',
  offline: 'No connection. Your words are still here.',
  retry: 'Try again',
}

/** A done line goes back to idle after this long. */
export const DONE_MS = 4000

export interface StatusLineProps {
  state: StatusState
  /** The words for this state: one word while working ("Sending"), a past-tense line when done ("Sent."),
   *  "That did not {verb}." when failed. Default: the save words. */
  text?: string
  /** A failure because the browser is offline or the request never reached the server. */
  offline?: boolean
  /** Try again: runs the same action again with the same input. */
  onRetry?: () => void
  /** Told when a done line has gone, so the app can set its state back to idle. */
  onHidden?: () => void
  words?: Partial<StatusWords>
  className?: string
}

const Spinner = () => <span className="ss-status-spin" aria-hidden="true" />
const Tick = () => (
  <svg className="ss-status-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
const Alert = () => (
  <svg className="ss-status-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5" /><path d="M12 16.5h.01" /></svg>
)

export function StatusLine(p: StatusLineProps) {
  const w = { ...defaultStatusWords, ...p.words }
  const [gone, setGone] = useState(false)
  const onHidden = p.onHidden
  // Each new done (a new state or new words) shows again and restarts the 4 s.
  useEffect(() => {
    setGone(false)
    if (p.state !== 'done') return
    const t = setTimeout(() => { setGone(true); onHidden?.() }, DONE_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.state, p.text])

  const state = p.state === 'done' && gone ? 'idle' : p.state
  const text = p.text ?? (state === 'working' ? w.working : state === 'done' ? w.done : state === 'failed' ? (p.offline ? w.offline : w.failed) : '')
  return (
    <div className={['ss-status', p.className].filter(Boolean).join(' ')} data-state={state} aria-live="polite">
      {state === 'working' && <><Spinner /><span className="ss-status-text">{text}</span></>}
      {state === 'done' && <><Tick /><span className="ss-status-text">{text}</span></>}
      {state === 'failed' && <>
        <Alert />
        <span className="ss-status-text" role="alert">{text}</span>
        {p.onRetry && <button type="button" className="ss-status-retry" onClick={p.onRetry}>{w.retry}</button>}
      </>}
    </div>
  )
}
