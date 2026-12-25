'use client'
// ONE LINE IN A LIST (spec approved 2026-12-02): an optional picture, a title, a quieter second line, and one item at
// the end (a count, a chevron or a time). The whole row is one target: a link when it opens something, else a
// button. An action is its own button beside the target, never inside it. A Fold groups rows and opens or closes;
// the app keeps whether it is open, and the app says when a row is unread or selected.
import { useId, useRef, useState, type ElementType, type PointerEvent, type ReactNode } from 'react'

export interface RowWords {
  /** Said before the name of an unread row. */
  unread: string
  /** Said for a count. */
  waiting: (n: number) => string
  /** The fold's label. */
  fold: (label: string, n: number) => string
}
export const defaultRowWords: RowWords = {
  unread: 'Unread',
  waiting: (n) => `${n} waiting`,
  fold: (label, n) => `${label} · ${n}`,
}

/** An avatar or photo lead may carry a `badge`: a small icon in a 20 px circle at its bottom right (2026-12-06, the
 *  notice list's tile icon). A `face` lead (2026-12-24) draws what the app hands in, at 40 px, with no ground of its
 *  own: pass `<Face person tone size={40} />`, so a person has the same face in a row as everywhere else. */
export type RowLead = { initials: string; tone?: 'primary' | 'accent'; badge?: ReactNode } | { src: string; alt?: string; badge?: ReactNode } | { icon: ReactNode } | { face: ReactNode; badge?: ReactNode }
export type RowEnd = { count: number } | { chevron: true } | { time: string; label?: string }

export interface RowProps {
  /** The plain title: the row's name for a screen reader, and its tooltip. */
  title: string
  /** The title drawn with markup (a notice's sentence with bold names). `title` stays the name. Added 2026-12-06. */
  titleContent?: ReactNode
  second?: string
  /** A small third line under the second line ("For you" on a notice). Added 2026-12-06. */
  note?: string
  lead?: RowLead
  /** One end item at most. */
  end?: RowEnd
  unread?: boolean
  /** The open item in a list beside its detail (desktop only). Sets aria-current="page". */
  selected?: boolean
  /** A link when given; else the row is a button. */
  href?: string
  onClick?: () => void
  /** The link component, e.g. Next.js `Link`. Default `a`. */
  linkAs?: ElementType
  /** An optional button after the end item, outside the row's own target. */
  action?: ReactNode
  /** Title lines before the ellipsis. Default: two on a phone, one from 1024 px and in a `pane` list. */
  titleLines?: 1 | 2
  words?: Partial<RowWords>
  className?: string
}

/** A drag past this many pixels is a scroll, and the press is dropped. */
export const PRESS_SLOP = 10

function Badge({ badge }: { badge?: ReactNode }) {
  return badge != null ? <span className="ss-row-lead-badge">{badge}</span> : null
}

function Lead({ lead }: { lead: RowLead }) {
  // The clip keeps the picture inside the round frame (an app may scale `.ss-row-lead img`); the badge sits outside it.
  const badged = 'badge' in lead && lead.badge != null ? '' : undefined
  if ('face' in lead) return <span className="ss-row-lead" data-lead="face" data-badge={badged} aria-hidden="true">{lead.face}<Badge badge={lead.badge} /></span>
  if ('initials' in lead) return <span className="ss-row-lead" data-lead="avatar" data-tone={lead.tone ?? 'primary'} data-badge={badged} aria-hidden="true"><span className="ss-row-lead-clip">{lead.initials}</span><Badge badge={lead.badge} /></span>
  if ('src' in lead) return <span className="ss-row-lead" data-lead="photo" data-badge={badged} aria-hidden="true"><span className="ss-row-lead-clip"><img src={lead.src} alt={lead.alt ?? ''} /></span><Badge badge={lead.badge} /></span>
  return <span className="ss-row-lead" data-lead="icon" aria-hidden="true">{lead.icon}</span>
}

export const Chevron = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
)

function endWords(end: RowEnd | undefined, w: RowWords): string | null {
  if (!end) return null
  if ('count' in end) return w.waiting(end.count)
  if ('time' in end) return end.label ?? end.time
  return null
}

export function Row(p: RowProps) {
  const w = { ...defaultRowWords, ...p.words }
  const [pressed, setPressed] = useState(false)
  const from = useRef<{ x: number; y: number } | null>(null)
  const down = (e: PointerEvent) => { from.current = { x: e.clientX, y: e.clientY }; setPressed(true) }
  const move = (e: PointerEvent) => {
    const f = from.current
    if (!f) return
    if (Math.hypot(e.clientX - f.x, e.clientY - f.y) > PRESS_SLOP) { from.current = null; setPressed(false) }
  }
  const up = () => { from.current = null; setPressed(false) }

  const name = [p.unread ? w.unread : null, p.title, p.second ?? null, p.note ?? null, endWords(p.end, w)].filter(Boolean).join(', ')
  const end = p.end
  const inner = <>
    {p.unread && <span className="ss-row-dot" aria-hidden="true" />}
    {p.lead && <Lead lead={p.lead} />}
    <span className="ss-row-text" aria-hidden="true">
      <span className="ss-row-title" title={p.title}>{p.titleContent ?? p.title}</span>
      {p.second && <span className="ss-row-second">{p.second}</span>}
      {p.note && <span className="ss-row-note">{p.note}</span>}
    </span>
    {end && <span className="ss-row-end" aria-hidden="true">
      {'count' in end && <span className="ss-row-count">{end.count}</span>}
      {'chevron' in end && <Chevron className="ss-row-chevron" />}
      {'time' in end && <span className="ss-row-time">{end.time}</span>}
    </span>}
  </>
  const shared = {
    className: 'ss-row-target',
    'aria-label': name,
    'aria-current': p.selected ? ('page' as const) : undefined,
    onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onPointerLeave: up,
  }
  const Link = p.linkAs ?? 'a'
  return (
    <li className={['ss-row', p.className].filter(Boolean).join(' ')}
      data-lead={p.lead ? '' : undefined} data-unread={p.unread ? '' : undefined} data-selected={p.selected ? '' : undefined}
      data-pressed={pressed ? '' : undefined} data-title-lines={p.titleLines}>
      {p.href != null
        ? <Link href={p.href} onClick={p.onClick} {...shared}>{inner}</Link>
        : <button type="button" onClick={p.onClick} {...shared}>{inner}</button>}
      {p.action && <span className="ss-row-action">{p.action}</span>}
    </li>
  )
}

export interface RowListProps {
  children: ReactNode
  /** `card` (default): a card with 18 px corners, as on a phone. `pane`: edge to edge, as in a desktop list pane. */
  look?: 'card' | 'pane'
  id?: string
  hidden?: boolean
  className?: string
  'aria-label'?: string
}

export function RowList({ children, look = 'card', className, ...rest }: RowListProps) {
  return <ul className={['ss-rows', className].filter(Boolean).join(' ')} data-look={look} {...rest}>{children}</ul>
}

export interface FoldProps {
  label: string
  /** How many rows it holds. */
  count: number
  open: boolean
  onToggle: (open: boolean) => void
  children: ReactNode
  look?: 'card' | 'pane'
  words?: Partial<RowWords>
  className?: string
}

export function Fold(p: FoldProps) {
  const w = { ...defaultRowWords, ...p.words }
  const id = useId()
  const listId = `ss-fold-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <div className={['ss-fold', p.className].filter(Boolean).join(' ')} data-open={p.open ? '' : undefined}>
      <button type="button" className="ss-fold-button" aria-expanded={p.open} aria-controls={listId} onClick={() => p.onToggle(!p.open)}>
        <span className="ss-fold-label">{w.fold(p.label, p.count)}</span>
        <svg className="ss-fold-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <RowList id={listId} look={p.look} hidden={!p.open}>{p.children}</RowList>
    </div>
  )
}
