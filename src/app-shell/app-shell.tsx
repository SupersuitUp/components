'use client'
// THE PAGE FRAME EVERY APP SITS IN (spec approved 2026-12-02). Below 1024 px: one phone column, at most 30rem,
// centred, with safe-area padding. From 1024 px (measured on the window): a 240 px side menu drawn from the app's
// tile list, and a wide main area holding one page (at most 52rem) or a 360 px list beside its open item. The layout
// is CSS (media queries), so it is right on the first paint in Next.js and Vite alike; the same 1024 px query, read
// in script, tells the parts inside (the page header, a sheet) which form to take.
import { useEffect, useId, useRef, type ElementType, type MouseEvent, type ReactNode } from 'react'
import { ShellContext, useDesktop } from '../page-header/shell-context.js'

export interface ShellTile {
  id: string
  name: string
  href: string
  icon: ReactNode
  /** A number, never a word from inside the tile. */
  count?: number
  /** The count is something waiting on this person (filled); else it is a plain total (outlined). */
  waiting?: boolean
  /** A tile from the More folder: shown at the end, under the separator, only while something in it waits. */
  folder?: 'more'
  /** Off for this app: not in the side menu. */
  off?: boolean
}

export interface AppShellWords {
  skip: string
  emptyTitle: string
  emptyLine: (thing: string) => string
  close: string
  /** A count's screen-reader text. A plain total is read as the number alone. */
  waiting: (n: number) => string
}
/** "a" or "an" by the sound a word starts with: an FYI (an acronym is read letter by letter), an expense, a meeting. */
export function article(word: string): 'a' | 'an' {
  const w = word.trim()
  const acronym = w.length > 1 && /^[A-Z]+$/.test(w.split(/\s/)[0])
  return (acronym ? /^[AEFHILMNORSX]/ : /^[aeiou]/i).test(w) ? 'an' : 'a'
}

export const defaultAppShellWords: AppShellWords = {
  skip: 'Skip to content',
  emptyTitle: 'Nothing open',
  emptyLine: (thing) => `Pick ${article(thing)} ${thing} on the left to see it here.`,
  close: 'Close',
  waiting: (n) => `${n} waiting`,
}

export interface AppShellProps {
  appName: string
  /** The app's mark in the side menu. Default: the first letter of its name. */
  mark?: ReactNode
  /** The home's tiles, in the home's order: the same list the launcher reads. */
  tiles: ShellTile[]
  /** The id of the tile this screen belongs to. */
  current?: string
  /** App-wide entries under the separator (Search). */
  extra?: ShellTile[]
  /** The signed-in person, at the foot of the side menu. */
  person?: { name: string; initials?: string }
  /** `single` (default): one page. `list-detail`: a list beside its open item. */
  layout?: 'single' | 'list-detail'
  /** The page, for a single screen. */
  children?: ReactNode
  /** List and detail: the list pane, its header (a PageHeader with pane="list"), and its name. */
  list?: ReactNode
  listHeader?: ReactNode
  listLabel?: string
  /** List and detail: the open item's body, its header (a PageHeader with pane="detail"), and its name. Absent: nothing open. */
  detail?: ReactNode
  detailHeader?: ReactNode
  detailLabel?: string
  /** Changes when another item opens: focus then goes to the detail pane's heading. Default: detailLabel. */
  detailKey?: string
  /** What the list holds, for "Pick a {thing} on the left to see it here." ("an" before a vowel sound.) */
  thing?: string
  /** Let this screen grow to 44rem from 768 px, inside the phone column. */
  grow?: boolean
  /** The link component, e.g. Next.js `Link`. Default `a`. */
  linkAs?: ElementType
  words?: Partial<AppShellWords>
  className?: string
}

function NavItem({ t, current, Link, w }: { t: ShellTile; current?: string; Link: ElementType; w: AppShellWords }) {
  const on = t.id === current
  const has = typeof t.count === 'number' && t.count > 0
  const name = has ? `${t.name}, ${t.waiting ? w.waiting(t.count!) : String(t.count)}` : t.name
  return (
    <li>
      <Link href={t.href} className="ss-shell-nav-link" aria-current={on ? 'page' : undefined} aria-label={name}>
        <span className="ss-shell-nav-icon" aria-hidden="true">{t.icon}</span>
        <span className="ss-shell-nav-name">{t.name}</span>
        {has && <span className="ss-shell-count" data-waiting={t.waiting ? '' : undefined} aria-hidden="true">{t.count}</span>}
      </Link>
    </li>
  )
}

export function AppShell(p: AppShellProps) {
  const w = { ...defaultAppShellWords, ...p.words }
  const desktop = useDesktop()
  const Link = p.linkAs ?? 'a'
  const mainId = `ss-shell-main-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const main = useRef<HTMLElement>(null)
  const detailPane = useRef<HTMLElement>(null)

  const home = p.tiles.filter((t) => !t.off && t.folder !== 'more')
  const folder = p.tiles.filter((t) => !t.off && t.folder === 'more' && t.waiting && (t.count ?? 0) > 0)
  const after = [...(p.extra ?? []).filter((t) => !t.off), ...folder]

  // Opening another item moves focus to the detail pane's heading; the list keeps its scroll position.
  const key = p.detailKey ?? p.detailLabel
  // Compared with the last key rather than a first-run flag: React's strict mode runs an effect twice on mount, and a
  // flag let the second run focus the heading on first load (Cofounders screen check, 2026-12-02).
  const lastKey = useRef(key)
  useEffect(() => {
    if (lastKey.current === key) return
    lastKey.current = key
    if (key == null) return
    const h = detailPane.current?.querySelector<HTMLElement>('h1, h2, h3')
    if (!h) return
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1')
    h.focus({ preventScroll: true })
  }, [key])

  const skip = (e: MouseEvent) => { e.preventDefault(); main.current?.focus() }
  const open = p.detail != null
  const layout = p.layout ?? 'single'

  return (
    <ShellContext.Provider value={{ inShell: true, desktop, appName: p.appName }}>
      <div className={['ss-shell', p.className].filter(Boolean).join(' ')} data-desktop={desktop ? '' : undefined} data-grow={p.grow ? '' : undefined}>
        <a className="ss-shell-skip" href={`#${mainId}`} onClick={skip}>{w.skip}</a>
        <nav className="ss-shell-side" aria-label={p.appName}>
          <div className="ss-shell-app">
            <span className="ss-shell-mark" aria-hidden="true">{p.mark ?? p.appName.slice(0, 1)}</span>
            <span className="ss-shell-app-name">{p.appName}</span>
          </div>
          <ul className="ss-shell-nav">{home.map((t) => <NavItem key={t.id} t={t} current={p.current} Link={Link} w={w} />)}</ul>
          {after.length > 0 && <>
            <div className="ss-shell-sep" role="presentation" />
            <ul className="ss-shell-nav">{after.map((t) => <NavItem key={t.id} t={t} current={p.current} Link={Link} w={w} />)}</ul>
          </>}
          {p.person && (
            <div className="ss-shell-who">
              <span className="ss-shell-who-av" aria-hidden="true">{p.person.initials ?? p.person.name.slice(0, 1)}</span>
              <span>{p.person.name}</span>
            </div>
          )}
        </nav>
        <main ref={main} id={mainId} tabIndex={-1} className="ss-shell-main" data-layout={layout}>
          {layout === 'single'
            ? <div className="ss-shell-page">{p.children}</div>
            : (
              <div className="ss-shell-ld" data-open={open ? '' : undefined}>
                <section className="ss-shell-list" aria-label={p.listLabel}>
                  {p.listHeader}
                  <div className="ss-shell-list-body">{p.list}</div>
                </section>
                <section ref={detailPane} className="ss-shell-detail" aria-label={open ? p.detailLabel : w.emptyTitle}>
                  {open
                    ? <>{p.detailHeader}<div className="ss-shell-detail-body">{p.detail}</div></>
                    : (
                      <div className="ss-shell-empty">
                        <span className="ss-shell-empty-icon" aria-hidden="true">
                          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></svg>
                        </span>
                        <b className="ss-shell-empty-title">{w.emptyTitle}</b>
                        <p>{w.emptyLine(p.thing ?? 'item')}</p>
                      </div>
                    )}
                </section>
              </div>
            )}
          {p.children && layout === 'list-detail' ? p.children : null}
        </main>
      </div>
    </ShellContext.Provider>
  )
}

/** The home on a desktop: its sections side by side as columns. On a phone they stack. */
export function HomeColumns({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={['ss-shell-columns', className].filter(Boolean).join(' ')}>{children}</div>
}
