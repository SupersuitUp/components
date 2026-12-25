'use client'
// A HEADING THAT OPENS WHAT IS UNDER IT, and may hold anything: a paragraph, a chart, a search box over rows. (Fold, in the
// row part, holds rows only.) Closed, its content leaves the page unless `keepMounted`, so nothing hidden is read or loaded.
import { useId, useState, type ReactNode } from 'react'

export interface DisclosureProps {
  label: ReactNode
  /** How many are inside, drawn quietly after the label. */
  count?: number
  /** Given with `onToggle`, the app keeps it. Else it keeps itself, from `startOpen`. */
  open?: boolean
  onToggle?: (open: boolean) => void
  startOpen?: boolean
  keepMounted?: boolean
  look?: 'plain' | 'card'
  level?: 2 | 3 | 4
  children: ReactNode
  className?: string
}

export function Disclosure(p: DisclosureProps) {
  const [own, setOwn] = useState(p.startOpen ?? false)
  const open = p.open ?? own
  const id = `ss-disc-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const H = `h${p.level ?? 2}` as 'h2' | 'h3' | 'h4'
  const toggle = () => { if (p.open === undefined) setOwn(!open); p.onToggle?.(!open) }
  return (
    <div className={['ss-disc', p.className].filter(Boolean).join(' ')} data-look={p.look ?? 'plain'} data-open={open ? '' : undefined}>
      <H className="ss-disc-heading">
        <button type="button" id={`${id}-b`} className="ss-disc-button" aria-expanded={open} aria-controls={open || p.keepMounted ? id : undefined} onClick={toggle}>
          <span className="ss-disc-label">{p.label}{typeof p.count === 'number' && <span className="ss-disc-count"> {p.count}</span>}</span>
          <svg className="ss-disc-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </H>
      {(open || p.keepMounted) && <div id={id} role="region" aria-labelledby={`${id}-b`} hidden={!open} className="ss-disc-body">{p.children}</div>}
    </div>
  )
}
