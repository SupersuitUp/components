// THE TOP OF AN APP'S HOME: its name, set large at the left edge everything else hangs from, one quiet line, and the bell,
// search and settings at the right. The name takes the room it needs and never wraps against the buttons: past two lines it
// steps down a size. Under it, the people (face/People). A screen below the home uses PageHeader.
import type { ElementType, ReactNode } from 'react'
import type { HeaderAction } from '../page-header/index.js'

export interface HomeHeaderProps {
  name: string
  /** One quiet line: the day, or what is new. */
  line?: ReactNode
  /** The library's `Bell`. */
  bell?: ReactNode
  /** Round 44 px icon links and buttons. `inMenu`: the app shell's side menu holds the same thing (Settings, Search), so on
   *  a desktop this one leaves; on a phone it stays. */
  actions?: (HeaderAction & { inMenu?: boolean })[]
  /** The app's own menu ("More"). Always the last of the buttons, in the corner. */
  more?: ReactNode
  linkAs?: ElementType
  /** Under the name: the people. */
  children?: ReactNode
  className?: string
}

/** A long name steps down, so it is read whole. */
export const nameSize = (name: string): 'large' | 'medium' | 'small' => {
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length), 0)
  return name.length > 30 || longest > 14 ? 'small' : name.length > 16 || longest > 11 ? 'medium' : 'large'
}

export function HomeHeader({ name, line, bell, actions, more, linkAs, children, className }: HomeHeaderProps) {
  const Link = linkAs ?? 'a'
  return (
    <header className={['ss-home', className].filter(Boolean).join(' ')}>
      <div className="ss-home-row">
        <div className="ss-home-text">
          <h1 className="ss-home-name" data-size={nameSize(name)}>{name}</h1>
          {line != null && <p className="ss-home-line">{line}</p>}
        </div>
        <div className="ss-home-end">
          {bell}
          {actions?.map((a) => a.href != null && a.external
            // A link that leaves the app: a plain <a> in a new tab, as the page header draws it.
            ? <a key={a.label} href={a.href} target="_blank" rel="noopener noreferrer" className="ss-home-action" data-in-menu={a.inMenu ? '' : undefined} aria-label={a.label} title={a.label} onClick={a.onClick}>{a.icon}</a>
            : a.href != null
            ? <Link key={a.label} href={a.href} className="ss-home-action" data-in-menu={a.inMenu ? '' : undefined} aria-label={a.label} title={a.label} onClick={a.onClick}>{a.icon}</Link>
            : <button key={a.label} type="button" className="ss-home-action" data-in-menu={a.inMenu ? '' : undefined} aria-label={a.label} title={a.label} onClick={a.onClick}>{a.icon}</button>)}
          {more}
        </div>
      </div>
      {children}
    </header>
  )
}
