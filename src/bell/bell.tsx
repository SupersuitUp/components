'use client'
// THE BELL (spec approved 2026-12-06 with the shared notification bell design): a 44 px round button at the top right
// of every screen, with the number of unread threads. The app counts; the bell draws. The count uses the library's one
// count rule (`countText` from the app shell's tiles), so the bell, the side menu and the tile grid never disagree.
// The count is the theme's accent, never red: it is news, not an alarm. Put it in `PageHeader`'s `bell` slot.
import type { ElementType } from 'react'
import { countText } from '../app-shell/tiles.js'

export interface BellWords {
  /** The bell's name. */
  name: string
  /** The name with the unread count. */
  unread: (name: string, n: number) => string
}
export const defaultBellWords: BellWords = {
  name: 'Notifications',
  unread: (name, n) => `${name}, ${n} unread`,
}

interface BellBase {
  /** Unread threads. 0 draws no count. */
  count: number
  /** Replaces "Notifications" in the name. */
  label?: string
  /** The link component, e.g. Next.js `Link`. Default `a`. */
  linkAs?: ElementType
  words?: Partial<BellWords>
  className?: string
}
/** A link with `href` (it may also call `onOpen`), else a button that calls `onOpen`. */
export type BellProps = BellBase & ({ href: string; onOpen?: () => void } | { href?: undefined; onOpen: () => void })

export const BellIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
)

export function Bell(p: BellProps) {
  const w = { ...defaultBellWords, ...p.words }
  const base = p.label ?? w.name
  const n = Math.max(0, Math.floor(p.count || 0))
  const name = n > 0 ? w.unread(base, n) : base
  const inner = <>
    <BellIcon />
    {n > 0 && <span className="ss-bell-count" aria-hidden="true">{countText(n)}</span>}
  </>
  const cls = ['ss-bell', p.className].filter(Boolean).join(' ')
  if (p.href != null) {
    const Link = p.linkAs ?? 'a'
    return <Link href={p.href} className={cls} aria-label={name} onClick={p.onOpen} data-unread={n > 0 ? '' : undefined}>{inner}</Link>
  }
  return <button type="button" className={cls} aria-label={name} onClick={p.onOpen} data-unread={n > 0 ? '' : undefined}>{inner}</button>
}
