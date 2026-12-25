// THE APP SHELL'S APPROVED STATES (spec approved 2026-12-02, every open-question recommendation taken), each in both
// Maison themes: the phone home, a phone inner screen, a phone sheet; the desktop single main area, list and detail
// with nothing open and with an item open, a sheet that becomes a centred dialog, and the side menu with its counts.
// Plus the rules: one breakpoint at 1024 px on the window; the side menu is a <nav> named after the app, drawn by
// the shell from the tile list, the current tile aria-current="page", an off tile absent, the More folder's tiles
// only while something in them waits; counts are numbers; "Skip to content" first; focus goes to the detail heading
// when an item opens; a dialog traps focus, closes on Escape and the scrim, and gives focus back.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { StrictMode, useState } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppShell, HomeColumns, ShellBody, ShellSheet, type ShellTile } from '../../src/app-shell/index.js'
import { PageHeader } from '../../src/page-header/index.js'

const css = readFileSync(resolve(__dirname, '../../src/app-shell/styles.css'), 'utf8')
const rule = (sel: string, from = 0) => { const i = css.indexOf(`${sel} {`, from); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
const desktopBlock = () => { const i = css.indexOf('@media (min-width: 1024px) {'); expect(i).toBeGreaterThan(-1); return css.slice(i) }
afterEach(() => { vi.unstubAllGlobals() })

/** The window's width, as matchMedia reports it for min-width queries. */
function windowWidth(px: number) {
  vi.stubGlobal('matchMedia', (q: string) => {
    const m = /min-width:\s*(\d+)px/.exec(q)
    return { matches: m ? px >= Number(m[1]) : false, media: q, addEventListener() {}, removeEventListener() {} }
  })
}

const ico = <svg />
const tiles: ShellTile[] = [
  { id: 'waiting', name: 'Waiting on you', href: '/waiting', icon: ico, count: 3, waiting: true },
  { id: 'meetings', name: 'Meetings', href: '/meetings', icon: ico, count: 12 },
  { id: 'expenses', name: 'Expenses', href: '/expenses', icon: ico },
  { id: 'games', name: 'Games', href: '/games', icon: ico, off: true },
  { id: 'journey', name: 'Journey', href: '/journey', icon: ico, folder: 'more', count: 2, waiting: true },
  { id: 'notes', name: 'Notes', href: '/notes', icon: ico, folder: 'more', count: 0 },
]
const extra: ShellTile[] = [{ id: 'search', name: 'Search', href: '/search', icon: ico }]
const shell = { appName: 'Cofounders', tiles, extra, person: { name: 'Ada Lovelace', initials: 'AL' } }

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. phone, home: the phone column holds the home, the skip link comes first', () => {
    windowWidth(390)
    const { container } = render(<div className={theme}><AppShell {...shell}><h1>Cofounders</h1></AppShell></div>)
    const frame = container.querySelector('.ss-shell') as HTMLElement
    expect(frame.dataset.desktop).toBeUndefined()
    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { name: 'Cofounders' })).toBeInTheDocument()
    const first = frame.querySelector('a, button, [tabindex]:not([tabindex="-1"])') as HTMLElement
    expect(first).toHaveTextContent('Skip to content')
    expect(first.getAttribute('href')).toBe(`#${main.id}`)
    fireEvent.click(first)
    expect(document.activeElement).toBe(main)
  })

  it('2. phone, inner screen: the page header takes the phone form inside the shell', () => {
    windowWidth(390)
    render(<div className={theme}><AppShell {...shell} current="expenses"><PageHeader title="Expenses" back={{ href: '/', label: 'Home' }} /></AppShell></div>)
    expect(screen.getByRole('link', { name: 'Back to Home' })).toBeInTheDocument()
    expect((document.querySelector('header') as HTMLElement).dataset.form).toBe('phone')
  })

  it('3. phone, a sheet: it rises from the bottom over the scrim, with a grab handle', () => {
    windowWidth(390)
    const { container } = render(<div className={theme}><AppShell {...shell}>
      <ShellSheet open title="New expense" onClose={() => {}}><p>Amount</p></ShellSheet>
    </AppShell></div>)
    const dialog = screen.getByRole('dialog', { name: 'New expense' })
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.dataset.form).toBe('sheet')
    expect(dialog.querySelector('.ss-sheet-grab')).not.toBeNull()
    expect(container.querySelector('.ss-sheet-scrim')).not.toBeNull()
  })

  it('4. desktop, single: the side menu named after the app, tiles in order, the current one selected, an off tile absent', () => {
    windowWidth(1440)
    const { container } = render(<div className={theme}><AppShell {...shell} current="expenses">
      <PageHeader title="Expenses" back={{ href: '/', label: 'Home' }} />
    </AppShell></div>)
    expect((container.querySelector('.ss-shell') as HTMLElement).dataset.desktop).toBe('')
    const nav = screen.getByRole('navigation', { name: 'Cofounders' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((l) => l.textContent?.replace(/\d+ waiting|\d+$/, '').trim())).toEqual(['Waiting on you', 'Meetings', 'Expenses', 'Search', 'Journey'])
    expect(within(nav).queryByText('Games')).toBeNull()
    expect(links[2].getAttribute('aria-current')).toBe('page')
    expect(links.filter((l) => l.hasAttribute('aria-current'))).toHaveLength(1)
    // The page header inside drops Back on a desktop: the side menu shows where you are.
    expect(screen.queryByRole('link', { name: 'Back to Home' })).toBeNull()
    expect((container.querySelector('header') as HTMLElement).dataset.form).toBe('desktop')
    expect(screen.getByRole('main').querySelector('.ss-shell-page')).not.toBeNull()
    expect(within(nav).getByText('Ada Lovelace')).toBeInTheDocument()
  })

  it('the home on a desktop shows its sections as columns', () => {
    windowWidth(1440)
    const { container } = render(<div className={theme}><AppShell {...shell}><HomeColumns>
      <section aria-label="Waiting on you" /><section aria-label="Signals" /><section aria-label="News" />
    </HomeColumns></AppShell></div>)
    expect(container.querySelectorAll('.ss-shell-columns > section')).toHaveLength(3)
    expect(desktopBlock()).toMatch(/\.ss-shell-columns \{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/)
  })

  it('5. desktop, list and detail, nothing open: the list pane and an empty pane that says so', () => {
    windowWidth(1440)
    const { container } = render(<div className={theme}><AppShell {...shell} current="meetings" layout="list-detail" thing="meeting"
      listLabel="Meetings" list={<ul><li><a href="/meetings/1">Weekly sync</a></li></ul>} /></div>)
    const list = screen.getByRole('region', { name: 'Meetings' })
    expect(list.tagName).toBe('SECTION')
    const empty = screen.getByRole('region', { name: 'Nothing open' })
    expect(within(empty).getByText('Nothing open')).toBeInTheDocument()
    expect(within(empty).getByText('Pick a meeting on the left to see it here.')).toBeInTheDocument()
    expect((container.querySelector('.ss-shell-ld') as HTMLElement).dataset.open).toBeUndefined()
  })

  it('6. desktop, an item open: the detail pane named after it; opening another moves focus to its heading, the list keeps its place', () => {
    windowWidth(1440)
    function Screen() {
      const [open, setOpen] = useState('1')
      return <AppShell {...shell} current="meetings" layout="list-detail" thing="meeting" listLabel="Meetings"
        list={<ul><li><button type="button" onClick={() => setOpen('2')}>Hiring</button></li></ul>}
        detailKey={open} detailLabel={open === '1' ? 'Weekly sync' : 'Hiring'}
        detail={<h2>{open === '1' ? 'Weekly sync' : 'Hiring'}</h2>} />
    }
    const { container } = render(<div className={theme}><Screen /></div>)
    expect((container.querySelector('.ss-shell-ld') as HTMLElement).dataset.open).toBe('')
    expect(screen.getByRole('region', { name: 'Weekly sync' })).toBeInTheDocument()
    const opener = screen.getByRole('button', { name: 'Hiring' })
    opener.focus()
    fireEvent.click(opener)
    const pane = screen.getByRole('region', { name: 'Hiring' })
    expect(document.activeElement).toBe(within(pane).getByRole('heading', { name: 'Hiring' }))
    // Tab order: skip link, side menu, list pane, detail pane.
    const nav = screen.getByRole('navigation')
    const list = screen.getByRole('region', { name: 'Meetings' })
    expect(nav.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(list.compareDocumentPosition(pane) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('a phone shows the open item alone and the list alone when nothing is open', () => {
    expect(rule('.ss-shell-ld[data-open] .ss-shell-list')).toMatch(/display: none/)
    expect(rule('.ss-shell-ld:not([data-open]) .ss-shell-detail')).toMatch(/display: none/)
  })

  it('6b. phone, a person who cannot swipe or press Escape (a screen reader, a switch) still has a Close, last in the sheet and not drawn', () => {
    windowWidth(390)
    const onClose = vi.fn()
    render(<AppShell {...shell}><ShellSheet open title="New expense" onClose={onClose}><button type="button">Save</button></ShellSheet></AppShell>)
    const dialog = screen.getByRole('dialog', { name: 'New expense' })
    const buttons = within(dialog).getAllByRole('button')
    expect(buttons.map((b) => b.textContent)).toEqual(['Save', 'Close'])
    expect(buttons[0]).toHaveFocus()
    expect(buttons[1].className).toBe('ss-sheet-close-said')
    fireEvent.click(buttons[1])
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('7. desktop, a sheet becomes a centred dialog: Close, Escape and the scrim close it, focus is trapped and given back', () => {
    windowWidth(1440)
    const onClose = vi.fn()
    function Screen() {
      const [open, setOpen] = useState(false)
      return <AppShell {...shell}>
        <button type="button" onClick={() => setOpen(true)}>New expense</button>
        <ShellSheet open={open} title="New expense" onClose={() => { onClose(); setOpen(false) }}>
          <input aria-label="Amount" /><button type="button">Save</button>
        </ShellSheet>
      </AppShell>
    }
    const { container } = render(<div className={theme}><Screen /></div>)
    const opener = screen.getByRole('button', { name: 'New expense' })
    opener.focus()
    fireEvent.click(opener)
    const dialog = screen.getByRole('dialog', { name: 'New expense' })
    expect(dialog.dataset.form).toBe('dialog')
    expect(dialog.contains(document.activeElement)).toBe(true)
    const close = within(dialog).getByRole('button', { name: 'Close' })
    const save = within(dialog).getByRole('button', { name: 'Save' })
    save.focus()
    fireEvent.keyDown(save, { key: 'Tab' })
    expect(document.activeElement).toBe(close)
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(save)
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
    fireEvent.click(opener)
    fireEvent.click(container.querySelector('.ss-sheet-scrim') as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(2)
    fireEvent.click(opener)
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(3)
    expect(rule('.ss-sheet[data-form="dialog"]')).toMatch(/width: min\(560px/)
    // 22 px since 2026-12-24 (spec, "Changed 2026-12-24"); the spec of 2026-12-02 drew 18 px.
    expect(rule('.ss-sheet[data-form="dialog"]')).toMatch(/border-radius: 22px/)
  })

  it('8. side menu with counts: filled when something waits, outlined for a total, numbers only; the More folder only while it waits', () => {
    windowWidth(1440)
    const { rerender } = render(<div className={theme}><AppShell {...shell} current="waiting" /></div>)
    const nav = screen.getByRole('navigation', { name: 'Cofounders' })
    const waiting = within(nav).getByRole('link', { name: /Waiting on you/ })
    expect(waiting).toHaveAccessibleName('Waiting on you, 3 waiting')
    const filled = waiting.querySelector('.ss-shell-count') as HTMLElement
    expect(filled.dataset.waiting).toBe('')
    expect(filled.textContent).toBe('3')
    const total = within(nav).getByRole('link', { name: /Meetings/ }).querySelector('.ss-shell-count') as HTMLElement
    expect(total.dataset.waiting).toBeUndefined()
    expect(total.textContent).toBe('12')
    // The More folder's tiles: under the separator, only while something in them waits.
    const sep = nav.querySelector('.ss-shell-sep') as HTMLElement
    const journey = within(nav).getByRole('link', { name: /Journey/ })
    expect(sep.compareDocumentPosition(journey) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(nav).queryByRole('link', { name: /Notes/ })).toBeNull()
    rerender(<div className={theme}><AppShell {...shell} tiles={tiles.map((t) => (t.id === 'journey' ? { ...t, count: 0, waiting: false } : t))} current="waiting" /></div>)
    expect(within(screen.getByRole('navigation')).queryByRole('link', { name: /Journey/ })).toBeNull()
    expect(rule('.ss-shell-count')).toMatch(/height: 22px/)
    expect(rule('.ss-shell-nav-link')).toMatch(/min-height: 44px/)
    expect(rule('.ss-shell-nav-link[aria-current="page"]::before')).toMatch(/width: 3px/)
  })
})

it('one breakpoint, 1024 px on the window: a 30rem phone column below it; side menu 240 px, page 52rem, list 360 px, detail text 44rem from it', () => {
  expect(rule('.ss-shell-main')).toMatch(/max-width: 30rem/)
  expect(rule('.ss-shell-main')).toMatch(/env\(safe-area-inset-top/)
  expect(rule('.ss-shell-side')).toMatch(/display: none/)
  const d = desktopBlock()
  expect(d).toMatch(/\.ss-shell \{[^}]*grid-template-columns: 240px minmax\(0, 1fr\)/)
  expect(d).toMatch(/\.ss-shell-side \{[^}]*display: flex/)
  expect(d).toMatch(/\.ss-shell-page \{[^}]*max-width: 52rem/)
  expect(d).toMatch(/\.ss-shell-ld \{[^}]*grid-template-columns: 360px minmax\(0, 1fr\)/)
  expect(d).toMatch(/\.ss-shell-detail-body \{[^}]*max-width: 44rem/)
  // A screen may grow to 44rem from 768 px, only inside the phone column.
  expect(css).toMatch(/@media \(min-width: 768px\) and \(max-width: 1023\.98px\) \{\s*\.ss-shell\[data-grow\] \.ss-shell-main \{ max-width: 44rem/)
  for (const role of ['--background', '--card', '--popover', '--foreground', '--muted-foreground', '--border', '--secondary', '--muted', '--accent-ink', '--primary', '--scrim', '--ring']) {
    expect(css, role).toContain(`var(${role}`)
  }
})

it('a window narrowed below 1024 px gets the phone column, whatever the device', () => {
  windowWidth(1023)
  const { container } = render(<AppShell {...shell}><p>Home</p></AppShell>)
  expect((container.querySelector('.ss-shell') as HTMLElement).dataset.desktop).toBeUndefined()
  act(() => {})
})

describe('first load leaves focus alone (Cofounders screen check, 2026-12-02: a ring round the title on load)', () => {
  it('under strict mode, the open item\'s heading is not focused until another item opens', () => {
    windowWidth(390)
    render(<StrictMode><div>
      <AppShell {...shell} current="meetings" layout="list-detail" thing="meeting" listLabel="Meetings"
        list={<ul><li>Weekly sync</li></ul>} detailKey="1" detailLabel="Weekly sync" detail={<h2>Weekly sync</h2>} />
    </div></StrictMode>)
    expect(document.activeElement).not.toBe(screen.getByRole('heading', { name: 'Weekly sync' }))
  })
  it('a heading focused for a screen reader draws no ring', () => {
    expect(css).toContain('.ss-shell :is(h1, h2, h3)[tabindex="-1"]:focus-visible { outline: none; }')
  })
})

describe('words that read right (Cofounders screen check, 2026-12-02)', () => {
  it('the empty pane says "an" before a vowel sound: an FYI, an expense, a meeting', () => {
    windowWidth(1440)
    for (const [thing, line] of [['FYI', 'Pick an FYI on the left to see it here.'], ['expense', 'Pick an expense on the left to see it here.'],
      ['meeting', 'Pick a meeting on the left to see it here.'], ['deal', 'Pick a deal on the left to see it here.']]) {
      const { unmount } = render(<AppShell {...shell} current="meetings" layout="list-detail" thing={thing} listLabel="List" list={<ul />} />)
      expect(screen.getByText(line)).toBeInTheDocument()
      unmount()
    }
  })
  it('the app\'s own name in the side menu wraps too, never "Liberty Isla..." with a whole window beside it', () => {
    const r = css.match(/\.ss-shell-app-name \{[^}]*\}/)![0]
    expect(r).not.toMatch(/ellipsis|nowrap/)
    expect(r).toMatch(/overflow-wrap: anywhere/)
  })
  it('a long tile name in the side menu wraps onto a second line instead of being cut off ("Supersession exampl...")', () => {
    const r = rule('.ss-shell-nav-name')
    expect(r).not.toMatch(/ellipsis|nowrap/)
    expect(r).toMatch(/overflow-wrap: anywhere/)
  })
})

describe('counts shared with the tile grid (tile-grid spec approved 2026-12-02)', () => {
  it('a count over 99 reads "99+" in the side menu, and the screen reader hears the real number', () => {
    windowWidth(1440)
    render(<AppShell appName="Cofounders" tiles={[{ id: 'inbox', name: 'Inbox', href: '/inbox', icon: ico, count: 140, waiting: true }]} />)
    const l = within(screen.getByRole('navigation')).getByRole('link', { name: /Inbox/ })
    expect(l).toHaveAccessibleName('Inbox, 140 waiting')
    expect((l.querySelector('.ss-shell-count') as HTMLElement).textContent).toBe('99+')
  })
  it('"new" with no number is a dot in the side menu too, read "{Name}, new"', () => {
    windowWidth(1440)
    render(<AppShell appName="Us" tiles={[{ id: 'photos', name: 'Photos', href: '/photos', icon: ico, new: true }]} />)
    const l = within(screen.getByRole('navigation')).getByRole('link', { name: /Photos/ })
    expect(l).toHaveAccessibleName('Photos, new')
    expect(l.querySelector('.ss-shell-dot')).not.toBeNull()
    expect(l.querySelector('.ss-shell-count')).toBeNull()
  })
})

describe('Changed 2026-12-03: a tile may give the side menu its own icon (gap found moving the First Years template)', () => {
  it('the side menu draws menuIcon when it is given, else icon; the tile grid keeps icon', async () => {
    const { TileGrid } = await import('../../src/tile-grid/index.js')
    const two: ShellTile[] = [
      { id: 'family', name: 'Family', href: '/family', icon: <svg data-testid="grid-family" />, menuIcon: <svg data-testid="menu-family" /> },
      { id: 'notes', name: 'Notes', href: '/notes', icon: <svg data-testid="grid-notes" /> },
    ]
    windowWidth(1440)
    const r = render(<AppShell appName="Cofounders" tiles={two} />)
    const nav = screen.getByRole('navigation', { name: 'Cofounders' })
    expect(within(nav).getByTestId('menu-family')).toBeInTheDocument()
    expect(within(nav).queryByTestId('grid-family')).toBeNull()
    expect(within(nav).getByTestId('grid-notes')).toBeInTheDocument()
    r.unmount()
    windowWidth(390)
    render(<TileGrid appName="Cofounders" tiles={two} />)
    expect(screen.getByTestId('grid-family')).toBeInTheDocument()
    expect(screen.queryByTestId('menu-family')).toBeNull()
  })
})

describe('Changed 2026-12-24 (proposed): a wide page, the page body, one gutter, depth', () => {
  it('`wide` lets a desktop page grow to 78rem; without it a page keeps 52rem', () => {
    windowWidth(1440)
    const { container, rerender } = render(<AppShell {...shell} wide><h1>Photos</h1></AppShell>)
    const frame = container.querySelector('.ss-shell') as HTMLElement
    expect(frame.dataset.wide).toBe('')
    rerender(<AppShell {...shell}><h1>Photos</h1></AppShell>)
    expect(frame.dataset.wide).toBeUndefined()
    expect(desktopBlock()).toMatch(/\.ss-shell-page \{ max-width: 52rem; margin: 0;/)
    expect(desktopBlock()).toMatch(/\.ss-shell\[data-wide\] \.ss-shell-page \{ max-width: 78rem; \}/)
  })

  it('every page starts at the same left edge, and its header is as wide on a narrow page as on a wide one', () => {
    // A page of prose used to sit in the middle, so a title and the bell moved sideways from screen to screen.
    expect(desktopBlock()).not.toMatch(/\.ss-shell-page \{[^}]*margin: 0 auto/)
    expect(desktopBlock()).toMatch(/\.ss-shell-page > \.ss-ph \{ width: min\(78rem, calc\(100vw - 240px\)\); \}/)
    // A page that is only an empty state shows it in the middle of the window, not of the prose column.
    expect(desktopBlock()).toMatch(/\.ss-shell-page:has\(\[data-empty-page\]\),\s*\.ss-shell-page:has\(> \.ss-ph \+ \.ss-empty:last-child\)[^{]*\{ max-width: 78rem; \}/)
    expect(desktopBlock()).toMatch(/\.ss-shell-main \{[^}]*overflow-x: hidden/) // a scrollbar that takes room is not in 100vw
  })

  it('what a page draws inside the detail pane starts at the pane\'s own edge, under its title', () => {
    expect(desktopBlock()).toMatch(/\.ss-shell-detail-body \{ --ss-gutter: 0px;/)
  })

  it('ShellBody holds what is under a header: the page\'s gutter, and one distance between things', () => {
    windowWidth(390)
    const { container } = render(<AppShell {...shell}><ShellBody className="own"><p>One</p><p>Two</p></ShellBody></AppShell>)
    const body = container.querySelector('.ss-shell-body') as HTMLElement
    expect(body.classList.contains('own')).toBe(true)
    expect(body.children).toHaveLength(2)
    expect(rule('.ss-shell-body')).toMatch(/gap: 20px; padding: 0 var\(--ss-gutter, 16px\) 32px/)
    expect(desktopBlock()).toMatch(/\.ss-shell-body \{ gap: 24px; padding-top: 24px; \}/)
  })

  it('the shell sets the gutter once: 16 px, and 32 px from 1024 px', () => {
    expect(rule('.ss-shell')).toMatch(/--ss-gutter: 16px/)
    expect(desktopBlock()).toMatch(/\.ss-shell \{ --ss-gutter: 32px;/)
  })

  it('the sheet and the dialog take the depth, and keep their old shadow when no depth is set', () => {
    expect(rule('.ss-sheet')).toMatch(/box-shadow: var\(--elev-3, 0 -12px 30px -16px rgb\(0 0 0 \/ 0\.35\)\)/)
    expect(rule('.ss-sheet[data-form="dialog"]')).toMatch(/box-shadow: var\(--elev-3, 0 0 0 1px var\(--border, #D9CDBB\), 0 30px 60px -20px rgb\(0 0 0 \/ 0\.4\)\)/)
  })

  it('the person at the foot of the menu can be drawn as their face, in the colour the app gives them', () => {
    windowWidth(1440)
    const { container } = render(<AppShell {...shell} person={{ name: 'Ada Lovelace', face: <i data-testid="ada" /> }}><p>Home</p></AppShell>)
    const who = container.querySelector('.ss-shell-who') as HTMLElement
    expect(within(who).getByTestId('ada')).toBeTruthy()
    expect(who.querySelector('.ss-shell-who-av')).toBeNull()
    expect(who.textContent).toBe('Ada Lovelace')
  })
})
