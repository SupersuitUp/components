'use client'
// THE TOP OF EVERY SCREEN BELOW THE HOME (spec approved 2026-12-02). On a phone: the back row (Back to a fixed
// parent, the screen's own buttons, then More) with the title under it, and a copy of Back on a full-width bar that
// floats in when the screen scrolls up (a bar, so the screen passes under it and is never covered: 2026-12-04). On a desktop inside the app shell: a 72 px title row with no Back, because the side menu
// shows where you are; a deeper screen gets a small "‹ Parent" crumb. Back is always a link to a fixed parent,
// never history.back(): a screen opened from a notification or a link has no history.
import { useEffect, useId, useRef, useState, type CSSProperties, type ElementType, type KeyboardEvent, type ReactNode } from 'react'
import { useShell } from './shell-context.js'

export interface PageHeaderWords {
  back: string
  backTo: (parent: string) => string
  more: string
  suggest: string
  mySuggestions: string
}
export const defaultPageHeaderWords: PageHeaderWords = {
  back: 'Back',
  backTo: (parent) => `Back to ${parent}`,
  more: 'More',
  suggest: 'Suggest a change',
  mySuggestions: 'My suggestions',
}

/** The floating Back's rule: `backRevealAt` and `backReveal` from `@supersuit/home-screen-app`, passed as is. */
export interface BackRevealRule<S extends { shown: boolean } = { shown: boolean }> {
  backRevealAt: (y: number) => S
  backReveal: (prev: S, y: number) => S
}
export interface HeaderAction {
  label: string
  icon: ReactNode
  /** A link, drawn with `linkAs`, in place of a button (2026-12-03: the Continent and Sheets screens wanted links). */
  href?: string
  /** The link leaves the app: a plain `<a>` that opens in a new tab, with `rel="noopener noreferrer"`. */
  external?: boolean
  onClick?: () => void
  /** On a desktop, the filled one of two or more. With none marked, all are quiet. A single action is the main one, unless
   *  the screen says `main: false`: Share on a page of prose must not be its loudest thing. */
  main?: boolean
}
export interface MenuItem {
  label: string
  onSelect: () => void
}

export interface PageHeaderProps {
  /** The screen's name: the h1 (the h2 of a detail pane). */
  title: string
  /** The screen's fixed parent. `label` is the parent's name ("Home", "Expenses"); without it Back says "Back". */
  back?: { href: string; label?: string }
  /** The screen's own buttons: icon buttons on a phone, pills with their word on a desktop, at most one of them filled. */
  actions?: HeaderAction[]
  /** The library's `Bell`, drawn first among the buttons and kept a round 44 px button on a desktop too. Added
   *  2026-12-06 (the shared notification bell). */
  bell?: ReactNode
  /** Signed out, there is no More. Default true. */
  signedIn?: boolean
  /** The app's own items, drawn above Suggest a change and My suggestions. */
  menu?: MenuItem[]
  onSuggest?: () => void
  onMySuggestions?: () => void
  /** In a list-and-detail screen: the list pane keeps the screen's name (h1), the detail pane names the item (h2). */
  pane?: 'list' | 'detail'
  /** A screen deeper than its tile with no list beside it: on a desktop, a "‹ Parent" crumb before the title. */
  deep?: boolean
  /** The title is read by a screen reader but not drawn under the back row on a phone (a photo, a welcome screen). The
   *  desktop title row keeps it. Added 2026-12-03 (found moving the First Years template). */
  quietTitle?: boolean
  /** On a desktop, the line under the title row is drawn at most this wide, centered, for a page whose body is a
   *  narrower centered column (a thread at 640 px): a CSS length such as `'608px'`. Without it the line spans the row.
   *  A phone has no line. Added 2026-12-13 (cofounders-template#28: at 1440 px the line ran past the thread column). */
  ruleWidth?: string
  /** The floating Back's rule. Pass `@supersuit/home-screen-app` (or its two functions). Without it, nothing floats. */
  backReveal?: BackRevealRule<any>
  /** The link component, e.g. Next.js `Link`. Default `a`. */
  linkAs?: ElementType
  words?: Partial<PageHeaderWords>
  className?: string
}

const ChevronLeft = ({ size = 22 }: { size?: number }) => (
  <svg className="ss-ph-chevron" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
)
const Dots = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
)

/** A scroller at least this share of the window tall moves the floating Back; a smaller one (a chip row) never does. */
export const TALL_SCROLLER = 0.6

function useFloatingBack(rule: BackRevealRule<any> | undefined, on: boolean) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!rule || !on || typeof window === 'undefined') { setShown(false); return }
    let state = rule.backRevealAt(window.scrollY || 0)
    const step = (y: number) => { state = rule.backReveal(state, y); setShown(!!state.shown) }
    const onWindow = () => step(window.scrollY || 0)
    const onElement = (e: Event) => {
      const t = e.target
      if (!(t instanceof HTMLElement)) return
      if (t.clientHeight < TALL_SCROLLER * window.innerHeight) return
      step(t.scrollTop)
    }
    window.addEventListener('scroll', onWindow, { passive: true })
    document.addEventListener('scroll', onElement, { capture: true, passive: true })
    return () => { window.removeEventListener('scroll', onWindow); document.removeEventListener('scroll', onElement, { capture: true }) }
  }, [rule, on])
  return shown
}

function More({ w, items }: { w: PageHeaderWords; items: MenuItem[] }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const id = `ss-ph-menu-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const itemsOf = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
  const close = (refocus: boolean) => { setOpen(false); if (refocus) button.current?.focus() }
  useEffect(() => { if (open) itemsOf()[0]?.focus() }, [open])
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { const t = e.target as Node; if (!menu.current?.contains(t) && !button.current?.contains(t)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  const key = (e: KeyboardEvent, i: number) => {
    const all = itemsOf()
    if (e.key === 'ArrowDown') { e.preventDefault(); all[(i + 1) % all.length]?.focus() }
    else if (e.key === 'ArrowUp') { e.preventDefault(); all[(i - 1 + all.length) % all.length]?.focus() }
    else if (e.key === 'Home') { e.preventDefault(); all[0]?.focus() }
    else if (e.key === 'End') { e.preventDefault(); all[all.length - 1]?.focus() }
    else if (e.key === 'Escape') { e.preventDefault(); close(true) }
    else if (e.key === 'Tab') setOpen(false)
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); items[i]?.onSelect(); close(true) }
  }
  return (
    <span className="ss-ph-more-wrap">
      <button ref={button} type="button" className="ss-ph-more" aria-label={w.more} aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? id : undefined} data-open={open ? '' : undefined} onClick={() => setOpen((o) => !o)}>
        <Dots />
      </button>
      {open && (
        <div ref={menu} id={id} role="menu" aria-label={w.more} className="ss-ph-menu">
          {items.map((it, i) => (
            <div key={i} role="menuitem" tabIndex={-1} className="ss-ph-menu-item" onKeyDown={(e) => key(e, i)}
              onClick={() => { it.onSelect(); close(true) }}>{it.label}</div>
          ))}
        </div>
      )}
    </span>
  )
}

function Action({ a, Link, quiet }: { a: HeaderAction; Link: ElementType; quiet: boolean }) {
  const q = quiet ? '' : undefined
  const inner = <>{a.icon}<span className="ss-ph-action-word">{a.label}</span></>
  if (a.href != null && a.external) {
    return <a href={a.href} target="_blank" rel="noopener noreferrer" className="ss-ph-action" data-quiet={q} aria-label={a.label} onClick={a.onClick}>{inner}</a>
  }
  return a.href != null
    ? <Link href={a.href} className="ss-ph-action" data-quiet={q} aria-label={a.label} onClick={a.onClick}>{inner}</Link>
    : <button type="button" className="ss-ph-action" data-quiet={q} aria-label={a.label} onClick={a.onClick}>{inner}</button>
}

export function PageHeader(p: PageHeaderProps) {
  const w = { ...defaultPageHeaderWords, ...p.words }
  const shell = useShell()
  const desktop = shell.inShell && shell.desktop
  const Link = p.linkAs ?? 'a'
  const signedIn = p.signedIn ?? true
  const floating = useFloatingBack(p.backReveal, !desktop && !!p.back)
  const backName = p.back?.label ? w.backTo(p.back.label) : w.back
  const items: MenuItem[] = [
    ...(p.menu ?? []),
    { label: w.suggest, onSelect: () => p.onSuggest?.() },
    { label: w.mySuggestions, onSelect: () => p.onMySuggestions?.() },
  ]
  const H = p.pane === 'detail' ? 'h2' : 'h1'
  const title = <H className="ss-ph-title" title={p.title}>{p.title}</H>
  const end = (
    <span className="ss-ph-end">
      {p.pane !== 'list' && p.bell}
      {p.actions?.map((a, i) => <Action key={i} a={a} Link={Link} quiet={a.main === undefined ? p.actions!.length > 1 : !a.main} />)}
      {/* Two panes on a desktop need one bell and one More, so the list's are kept together for the stylesheet to place. */}
      {p.pane === 'list' ? <span className="ss-ph-tools">{p.bell}{signedIn && <More w={w} items={items} />}</span> : signedIn && <More w={w} items={items} />}
    </span>
  )
  const cls = ['ss-ph', p.className].filter(Boolean).join(' ')
  const rule = (attr: string) => (p.ruleWidth ? { [attr]: '', style: { '--ss-ph-rule-width': p.ruleWidth } as CSSProperties } : {})

  if (desktop) {
    return (
      <header className={cls} data-form="desktop" data-pane={p.pane}
        {...rule('data-rule-width')}>
        <div className="ss-ph-row">
          {p.deep && p.back && (
            <Link href={p.back.href} className="ss-ph-crumb" aria-label={backName}><ChevronLeft size={18} />{p.back.label ?? w.back}</Link>
          )}
          {title}
          {end}
        </div>
      </header>
    )
  }
  // The server cannot know the window's width, so inside the shell it always sends this form. `data-in-shell` lets the
  // stylesheet draw it as the title row from 1024 px, so the first paint on a desktop is already the final one.
  return (
    <header className={cls} data-form="phone" data-pane={p.pane} data-quiet={p.quietTitle ? '' : undefined}
      {...(shell.inShell ? { 'data-in-shell': '', 'data-deep': p.deep && p.back ? '' : undefined, ...rule('data-desktop-rule') } : {})}>
      <div className="ss-ph-row">
        {p.back
          ? <Link href={p.back.href} className="ss-ph-back" aria-label={backName}><ChevronLeft />{p.back.label ?? w.back}</Link>
          : <span />}
        {end}
      </div>
      {title}
      {floating && p.back && (
        <div className="ss-ph-floatbar">
          <Link href={p.back.href} className="ss-ph-float" aria-label={backName}><ChevronLeft />{p.back.label ?? w.back}</Link>
        </div>
      )}
    </header>
  )
}
