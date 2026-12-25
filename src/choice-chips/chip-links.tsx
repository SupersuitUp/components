// A FILTER WHOSE CHOICE IS IN THE ADDRESS (proposed 2026-12-24): links that look like chips. Choice chips are buttons and
// change something on the page; these are places, so they are links in a named nav, the open one is said, and a page
// that filters on the server needs no script. No hooks: a server component renders it.
import type { ElementType, ReactNode } from 'react'

export interface ChipLink {
  href: string
  label: ReactNode
  /** How many are there: read after the label. */
  count?: number
  /** Something there waits for a person: the count is drawn as a flag. */
  needsYou?: boolean
  /** The open one. */
  current?: boolean
}
export interface ChipLinksProps {
  /** What the links choose ("Whose", "Range"): the nav's name. Not drawn. */
  label: string
  links: ChipLink[]
  /** One line that scrolls sideways, edge to edge of the page, for a long set on a phone. Default: they wrap. */
  scroll?: boolean
  /** The link component, e.g. Next.js `Link`. Default `a`. */
  linkAs?: ElementType
  className?: string
}

export function ChipLinks({ label, links, scroll, linkAs, className }: ChipLinksProps) {
  const Link = linkAs ?? 'a'
  return (
    <nav aria-label={label} className={['ss-chip-links', className].filter(Boolean).join(' ')} data-scroll={scroll ? '' : undefined}>
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="ss-chip" aria-current={l.current ? 'page' : undefined}>
          <span>{l.label}</span>{l.count != null && <>{' '}<span className="ss-chip-count" data-needs-you={l.needsYou ? '' : undefined}>{l.count}</span></>}
        </Link>
      ))}
    </nav>
  )
}
