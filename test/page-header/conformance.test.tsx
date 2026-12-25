// THE PAGE HEADER'S APPROVED STATES (spec approved 2026-12-02, every open-question recommendation taken), each in
// both Maison themes: the phone back row with the title under it, the floating Back, the More menu open, the desktop
// title row with no Back, the detail pane's own header, and the "‹ Parent" crumb on a deeper desktop screen. Plus the
// rules: Back is a link to a fixed parent named "Back to {parent}", never history.back(); signed out there is no More;
// More is a menu button with arrow keys and Escape back to it; a screen at rest has exactly one Back; the floating
// Back is drawn only while shown and ignores small scrollers; outside the app shell the phone form is used at every
// width; the breakpoint is 1024 px.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PageHeader, ShellContext, DESKTOP_QUERY, useDesktop, type BackRevealRule } from '../../src/page-header/index.js'

const css = readFileSync(resolve(__dirname, '../../src/page-header/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

const Desk = ({ children }: { children: React.ReactNode }) => <ShellContext.Provider value={{ inShell: true, desktop: true, appName: 'Cofounders' }}>{children}</ShellContext.Provider>
const Phone = ({ children }: { children: React.ReactNode }) => <ShellContext.Provider value={{ inShell: true, desktop: false, appName: 'Cofounders' }}>{children}</ShellContext.Provider>
const edit = { label: 'Edit', icon: <svg data-testid="pen" /> }

// A stand-in for @supersuit/home-screen-app's backReveal: shown once past 100 px and then scrolling up.
type S = { y: number; shown: boolean }
const reveal: BackRevealRule<S> = {
  backRevealAt: (y) => ({ y, shown: false }),
  backReveal: (prev, y) => ({ y, shown: y > 100 && y < prev.y ? true : y > prev.y ? false : prev.shown }),
}
const scrollWindow = (y: number) => act(() => { Object.defineProperty(window, 'scrollY', { value: y, configurable: true }); window.dispatchEvent(new Event('scroll')) })

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. phone, default: Back to the fixed parent, the screen\'s buttons, More last, the title under the row', () => {
    const back = vi.spyOn(window.history, 'back')
    const { container } = render(<div className={theme}><Phone><PageHeader title="Lunch with Ada" back={{ href: '/expenses', label: 'Expenses' }} actions={[edit]} /></Phone></div>)
    const header = container.querySelector('header.ss-ph') as HTMLElement
    expect(header.dataset.form).toBe('phone')
    const link = within(header).getByRole('link', { name: 'Back to Expenses' })
    expect(link.getAttribute('href')).toBe('/expenses')
    expect(link.textContent).toContain('Expenses')
    fireEvent.click(link)
    expect(back).not.toHaveBeenCalled()
    const row = header.querySelector('.ss-ph-row') as HTMLElement
    const buttons = within(row).getAllByRole('button')
    expect(buttons.map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Edit', 'More'])
    const h1 = within(header).getByRole('heading', { level: 1, name: 'Lunch with Ada' })
    expect(row.contains(h1)).toBe(false)
    expect(row.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /^Back/ })).toHaveLength(1)
  })

  it('Back with no parent name says "Back"', () => {
    render(<div className={theme}><PageHeader title="Settings" back={{ href: '/' }} /></div>)
    const link = screen.getByRole('link', { name: 'Back' })
    expect(link.textContent).toContain('Back')
  })

  it('2. phone, floating Back: drawn only while shown, the same link, and a small scroller is ignored', () => {
    vi.stubGlobal('innerHeight', 800)
    const { container } = render(<div className={theme}><PageHeader title="Expenses" back={{ href: '/', label: 'Home' }} backReveal={reveal} /></div>)
    expect(container.querySelector('.ss-ph-float')).toBeNull()
    scrollWindow(600)
    expect(container.querySelector('.ss-ph-float')).toBeNull()
    scrollWindow(560)
    const float = container.querySelector('.ss-ph-float') as HTMLAnchorElement
    expect(float).not.toBeNull()
    expect(float.getAttribute('href')).toBe('/')
    expect(float).toHaveAccessibleName('Back to Home')
    scrollWindow(700)
    expect(container.querySelector('.ss-ph-float')).toBeNull()
    // A small scroller (a chip row) never moves it; a tall one (60% of the window or more) does.
    scrollWindow(560)
    expect(container.querySelector('.ss-ph-float')).not.toBeNull()
    const small = document.createElement('div'); document.body.appendChild(small)
    Object.defineProperty(small, 'clientHeight', { value: 40 }); Object.defineProperty(small, 'scrollTop', { value: 900, configurable: true })
    act(() => { small.dispatchEvent(new Event('scroll')) })
    expect(container.querySelector('.ss-ph-float')).not.toBeNull()
    const tall = document.createElement('div'); document.body.appendChild(tall)
    Object.defineProperty(tall, 'clientHeight', { value: 500 }); Object.defineProperty(tall, 'scrollTop', { value: 900, configurable: true })
    act(() => { tall.dispatchEvent(new Event('scroll')) })
    expect(container.querySelector('.ss-ph-float')).toBeNull()
    small.remove(); tall.remove()
  })

  it('3. phone, More open: Suggest a change and My suggestions at the bottom, app items above; arrows move, Escape returns to More', () => {
    const suggest = vi.fn(); const share = vi.fn()
    render(<div className={theme}><PageHeader title="Expenses" back={{ href: '/' }} menu={[{ label: 'Share', onSelect: share }]} onSuggest={suggest} onMySuggestions={() => {}} /></div>)
    const more = screen.getByRole('button', { name: 'More' })
    expect(more.getAttribute('aria-haspopup')).toBe('menu')
    expect(more.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(more)
    expect(more.getAttribute('aria-expanded')).toBe('true')
    const menu = screen.getByRole('menu')
    const items = within(menu).getAllByRole('menuitem')
    expect(items.map((i) => i.textContent)).toEqual(['Share', 'Suggest a change', 'My suggestions'])
    expect(document.activeElement).toBe(items[0])
    fireEvent.keyDown(items[0], { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[1])
    fireEvent.keyDown(items[1], { key: 'ArrowUp' })
    expect(document.activeElement).toBe(items[0])
    fireEvent.keyDown(items[0], { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(more)
    fireEvent.click(more)
    fireEvent.keyDown(screen.getAllByRole('menuitem')[0], { key: 'ArrowDown' })
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
    expect(suggest).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('signed out, there is no More: the row is Back alone', () => {
    render(<div className={theme}><PageHeader title="Sign in" back={{ href: '/' }} signedIn={false} /></div>)
    expect(screen.queryByRole('button', { name: 'More' })).toBeNull()
  })

  it('4. desktop, title row: the name in the row, the action as a filled pill with its word, More, and no Back', () => {
    const { container } = render(<div className={theme}><Desk><PageHeader title="Expenses" back={{ href: '/', label: 'Home' }} actions={[{ label: 'New expense', icon: <svg /> }]} /></Desk></div>)
    const header = container.querySelector('header.ss-ph') as HTMLElement
    expect(header.dataset.form).toBe('desktop')
    expect(screen.queryByRole('link', { name: /Back/ })).toBeNull()
    const row = header.querySelector('.ss-ph-row') as HTMLElement
    expect(within(row).getByRole('heading', { level: 1, name: 'Expenses' })).toBeInTheDocument()
    const act = within(row).getByRole('button', { name: 'New expense' })
    expect(act.classList.contains('ss-ph-action')).toBe(true)
    expect(act.querySelector('.ss-ph-action-word')?.textContent).toBe('New expense')
    const buttons = within(row).getAllByRole('button')
    expect(buttons[buttons.length - 1]).toHaveAccessibleName('More')
  })

  it('outside the app shell, the phone form is used at every width', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }))
    const { container } = render(<div className={theme}><PageHeader title="Expenses" back={{ href: '/' }} /></div>)
    expect((container.querySelector('header') as HTMLElement).dataset.form).toBe('phone')
    expect(screen.getByRole('link', { name: 'Back' })).toBeInTheDocument()
  })

  it('5. desktop, detail pane: the item title is an h2 with its own More; the list pane keeps the screen\'s h1', () => {
    render(<div className={theme}><Desk>
      <PageHeader title="Meetings" pane="list" back={{ href: '/' }} />
      <PageHeader title="Weekly sync with Ada and Bo" pane="detail" back={{ href: '/meetings' }} />
    </Desk></div>)
    expect(screen.getByRole('heading', { level: 1, name: 'Meetings' })).toBeInTheDocument()
    const h2 = screen.getByRole('heading', { level: 2, name: 'Weekly sync with Ada and Bo' })
    expect(h2.closest('header')?.getAttribute('data-pane')).toBe('detail')
    expect(screen.getAllByRole('button', { name: 'More' })).toHaveLength(2)
  })

  it('6. desktop, deeper screen: a "‹ Parent" crumb before the title, named "Back to {parent}"', () => {
    const { container, rerender } = render(<div className={theme}><Desk><PageHeader title="Lunch with Ada" deep back={{ href: '/expenses', label: 'Expenses' }} /></Desk></div>)
    const crumb = screen.getByRole('link', { name: 'Back to Expenses' })
    expect(crumb.classList.contains('ss-ph-crumb')).toBe(true)
    expect(crumb.textContent).toContain('Expenses')
    const h1 = screen.getByRole('heading', { level: 1 })
    expect(crumb.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    rerender(<div className={theme}><Desk><PageHeader title="Lunch with Ada" back={{ href: '/expenses', label: 'Expenses' }} /></Desk></div>)
    expect(container.querySelector('.ss-ph-crumb')).toBeNull()
  })

  it('a long title truncates on one line; the full title is its title attribute and its name', () => {
    const long = 'A very long screen name that cannot fit on one line at any width'
    render(<div className={theme}><Desk><PageHeader title={long} back={{ href: '/' }} /></Desk></div>)
    const h = screen.getByRole('heading', { level: 1, name: long })
    expect(h.getAttribute('title')).toBe(long)
    expect(rule('.ss-ph[data-form="desktop"] .ss-ph-title')).toMatch(/text-overflow: ellipsis/)
    expect(rule('.ss-ph[data-form="desktop"] .ss-ph-title')).toMatch(/white-space: nowrap/)
  })
})

it('the breakpoint is 1024 px, read from the window', () => {
  expect(DESKTOP_QUERY).toBe('(min-width: 1024px)')
  const seen: string[] = []
  let matches = false
  const listeners: Array<() => void> = []
  vi.stubGlobal('matchMedia', (q: string) => { seen.push(q); return { get matches() { return matches }, media: q, addEventListener: (_: string, f: () => void) => listeners.push(f), removeEventListener() {} } })
  function Probe() { return <span data-testid="d">{String(useDesktop())}</span> }
  render(<Probe />)
  expect(screen.getByTestId('d').textContent).toBe('false')
  matches = true
  act(() => listeners.forEach((f) => f()))
  expect(screen.getByTestId('d').textContent).toBe('true')
  expect(seen).toContain('(min-width: 1024px)')
})

it('sizes: a 44 px phone row and a 72 px desktop row, 44 px targets, a 2 px ring, the display face', () => {
  expect(rule('.ss-ph-row')).toMatch(/height: 44px/)
  expect(rule('.ss-ph[data-form="desktop"] .ss-ph-row')).toMatch(/height: 72px/)
  expect(rule('.ss-ph[data-form="desktop"] .ss-ph-row')).toMatch(/border-bottom: 1px solid var\(--border\b/)
  expect(rule('.ss-ph-back')).toMatch(/min-height: 44px; min-width: 44px/)
  expect(rule('.ss-ph-more')).toMatch(/width: 44px; height: 44px/)
  expect(rule('.ss-ph-float')).toMatch(/min-height: 44px/)
  expect(rule('.ss-ph-menu')).toMatch(/min-width: 220px/)
  expect(rule('.ss-ph-menu-item')).toMatch(/min-height: 44px/)
  expect(rule('.ss-ph-title')).toMatch(/var\(--font-display\b/)
  expect(css).toMatch(/:focus-visible \{ outline: 2px solid var\(--ring\b/)
})

describe('the floating Back never covers the screen (found 2026-12-04 on a phone: the bare pill sat on the People page rows)', () => {
  it('draws the floating Back inside a full-width bar, and the bar, not the link, is what is pinned', () => {
    vi.stubGlobal('innerHeight', 800)
    const { container } = render(<PageHeader title="Ada" back={{ href: '/people', label: 'People' }} backReveal={reveal} />)
    expect(container.querySelector('.ss-ph-floatbar')).toBeNull()
    scrollWindow(600); scrollWindow(560)
    const bar = container.querySelector('.ss-ph-floatbar') as HTMLElement
    expect(bar).not.toBeNull()
    const float = bar.querySelector('.ss-ph-float') as HTMLAnchorElement
    expect(float).toHaveAccessibleName('Back to People')
    expect(float.getAttribute('href')).toBe('/people')
  })
  it('the bar spans the width under the safe area, in the page background with a blur, with a line under it', () => {
    const bar = rule('.ss-ph-floatbar')
    expect(bar).toMatch(/position: fixed/)
    expect(bar).toMatch(/top: 0; left: 0; right: 0/)
    expect(bar).toMatch(/padding-top: calc\(env\(safe-area-inset-top, 0px\)/)
    expect(bar).toMatch(/background: var\(--background\b/)
    expect(bar).toMatch(/backdrop-filter: [^;]*blur\(/)
    expect(bar).toMatch(/-webkit-backdrop-filter: [^;]*blur\(/)
    expect(bar).toMatch(/var\(--border\b/)
    // The link itself is no longer a lone pinned pill floating over the content.
    expect(rule('.ss-ph-float')).not.toMatch(/position: fixed/)
    expect(rule('.ss-ph-float')).not.toMatch(/box-shadow/)
  })
})

describe('the list pane keeps its title readable (screenshot 2026-12-02: "Meetin…" beside "New meeting")', () => {
  it('draws the list pane action as a round icon with its word hidden but read', () => {
    const css = readFileSync(resolve(__dirname, '../../src/page-header/styles.css'), 'utf8')
    expect(css).toMatch(/\[data-pane="list"\] \.ss-ph-action \{ width: 44px; padding: 0; margin-left: 0; \}/)
    expect(css).toMatch(/\[data-pane="list"\] \.ss-ph-action-word \{ position: absolute;[^}]*clip: rect\(0 0 0 0\)/)
  })
})

describe('Changed 2026-12-03: actions may be links (gap found moving the Continent template)', () => {
  const NextLink = ({ href, ...rest }: any) => <a href={href} {...rest} data-next="" />

  it('an action with href is a link drawn with linkAs, named by its label; one without is a button', () => {
    render(<Phone><PageHeader title="Sheets" back={{ href: '/' }} linkAs={NextLink}
      actions={[{ label: 'Open the log', icon: <svg />, href: '/sheets?log=1' }, edit]} /></Phone>)
    const log = screen.getByRole('link', { name: 'Open the log' })
    expect(log.getAttribute('href')).toBe('/sheets?log=1')
    expect(log.hasAttribute('data-next')).toBe(true)
    expect(log.className).toContain('ss-ph-action')
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  })

  it('an external link opens in a new tab as a plain <a>, with rel="noopener noreferrer"', () => {
    render(<Desk><PageHeader title="Sheets" back={{ href: '/' }} linkAs={NextLink}
      actions={[{ label: 'Open the sheet', icon: <svg />, href: 'https://docs.example.com/sheet', external: true }]} /></Desk>)
    const sheet = screen.getByRole('link', { name: 'Open the sheet' })
    expect(sheet.getAttribute('target')).toBe('_blank')
    expect(sheet.getAttribute('rel')).toBe('noopener noreferrer')
    expect(sheet.hasAttribute('data-next')).toBe(false)
    expect(sheet).toHaveTextContent('Open the sheet')
  })
})

describe('Changed 2026-12-03: a quiet title (gap found moving the First Years template)', () => {
  it('quietTitle keeps the h1 for a screen reader and hides it from sight on a phone; the desktop title row keeps it', () => {
    const { container, unmount } = render(<Phone><PageHeader title="Moment" back={{ href: '/' }} quietTitle /></Phone>)
    expect(screen.getByRole('heading', { level: 1, name: 'Moment' })).toBeInTheDocument()
    expect(container.querySelector('.ss-ph')!.hasAttribute('data-quiet')).toBe(true)
    unmount()
    const desk = render(<Desk><PageHeader title="Moment" back={{ href: '/' }} quietTitle /></Desk>)
    expect(desk.container.querySelector('.ss-ph')!.hasAttribute('data-quiet')).toBe(false)
    desk.unmount()
    expect(rule('.ss-ph[data-quiet] .ss-ph-title')).toMatch(/position: absolute;[^}]*clip: rect\(0 0 0 0\)/)
    const plain = render(<Phone><PageHeader title="Notes" back={{ href: '/' }} /></Phone>)
    expect(plain.container.querySelector('.ss-ph')!.hasAttribute('data-quiet')).toBe(false)
  })
})

describe('the bell slot (Changed 2026-12-06)', () => {
  it('draws the bell first among the buttons, before the actions and More, on a phone and on a desktop', () => {
    for (const Wrap of [Phone, Desk]) {
      const { container, unmount } = render(<Wrap><PageHeader title="Day Ones" actions={[edit]} bell={<button type="button" className="ss-bell" aria-label="Notifications">b</button>} /></Wrap>)
      const end = container.querySelector('.ss-ph-end') as HTMLElement
      const names = [...end.querySelectorAll('button, a')].map((e) => e.getAttribute('aria-label'))
      expect(names).toEqual(['Notifications', 'Edit', 'More'])
      unmount()
    }
  })
})

// At 1440 px a thread page's title-row line spanned the whole 52rem page (about 830 px) while the thread is a 640 px
// column centered under it, so the line ran past the column on both sides (ContinentalWorks/cofounders-template#28;
// decided 2026-12-10: the shared header narrows the rule to the thread's own column).
describe('Changed 2026-12-13: the desktop line narrows to a column (gap found on the Cofounders snap thread)', () => {
  it('ruleWidth draws the line under the desktop title row at most that wide, centered; without it the line is the row', () => {
    const narrow = render(<Desk><PageHeader title="A moment" back={{ href: '/cowitness' }} deep ruleWidth="608px" /></Desk>)
    const header = narrow.container.querySelector('header.ss-ph') as HTMLElement
    expect(header.dataset.form).toBe('desktop')
    expect(header.hasAttribute('data-rule-width')).toBe(true)
    expect(header.style.getPropertyValue('--ss-ph-rule-width')).toBe('608px')
    narrow.unmount()
    const narrowed = rule('.ss-ph[data-form="desktop"][data-rule-width] .ss-ph-row')
    expect(narrowed).toMatch(/border-bottom: 0/)
    expect(narrowed).toMatch(/linear-gradient\(var\(--border, #D9CDBB\), var\(--border, #D9CDBB\)\) bottom center \/ min\(100%, var\(--ss-ph-rule-width\)\) 1px no-repeat/)
    const full = render(<Desk><PageHeader title="Expenses" /></Desk>)
    const plain = full.container.querySelector('header.ss-ph') as HTMLElement
    expect(plain.hasAttribute('data-rule-width')).toBe(false)
    expect(plain.style.getPropertyValue('--ss-ph-rule-width')).toBe('')
    full.unmount()
  })

  it('a phone has no line under its back row, so ruleWidth adds nothing there', () => {
    const { container } = render(<Phone><PageHeader title="A moment" back={{ href: '/cowitness' }} ruleWidth="608px" /></Phone>)
    const header = container.querySelector('header.ss-ph') as HTMLElement
    expect(header.dataset.form).toBe('phone')
    expect(header.hasAttribute('data-rule-width')).toBe(false)
  })
})

describe('Changed 2026-12-24 (proposed): one gutter and depth, with the old look as the fallback', () => {
  it('the phone title hangs from the page\'s gutter, 16 px when nothing sets one, with 14 px under it', () => {
    expect(rule('.ss-ph-title')).toMatch(/margin: 4px var\(--ss-gutter, 16px\) 14px/)
  })
  it('the desktop row starts at the gutter, 32 px when nothing sets one', () => {
    expect(rule('.ss-ph[data-form="desktop"] .ss-ph-row')).toMatch(/padding: 0 20px 0 var\(--ss-gutter, 32px\)/)
  })
  it('the More menu takes the third height, and keeps its old shadow when no depth is set', () => {
    expect(rule('.ss-ph-menu')).toMatch(/box-shadow: var\(--elev-3, 0 0 0 1px var\(--border, #D9CDBB\), 0 18px 36px -16px rgb\(0 0 0 \/ 0\.35\)\)/)
  })
  it('the desktop action button takes the main button\'s depth, and none when no depth is set', () => {
    expect(rule('.ss-ph[data-form="desktop"] .ss-ph-action')).toMatch(/background-image: var\(--sheen-primary, none\); box-shadow: var\(--btn-primary, none\)/)
    expect(rule('.ss-ph[data-form="desktop"] .ss-ph-action')).toMatch(/min-height: 44px/)
  })
})

describe('Changed 2026-12-24 (proposed): one filled button in a desktop title row', () => {
  const how = { label: 'How to update', icon: <i />, href: '/how' }
  const log = { label: 'Activity', icon: <i />, href: '/log' }
  const looks = () => screen.getAllByRole('link').filter((a) => a.classList.contains('ss-ph-action')).map((a) => [a.textContent, a.hasAttribute('data-quiet')])
  it('one action is quiet when the screen says it is not the main one, and in a list pane it is a plain icon', () => {
    render(<Desk><PageHeader title="A poem" actions={[{ label: 'Share a private link', icon: <svg />, href: '/share', main: false }]} /></Desk>)
    expect(looks()).toEqual([['Share a private link', true]])
    expect(rule('.ss-ph[data-form="desktop"][data-pane="list"] .ss-ph-action[data-quiet]')).toMatch(/background: transparent; box-shadow: none/)
    expect(rule('.ss-ph[data-form="phone"][data-in-shell][data-pane="list"] .ss-ph-action[data-quiet]')).toMatch(/background: transparent; box-shadow: none/)
  })
  it('a long title gives way to the buttons, and a button keeps clear of the bell\'s count', () => {
    expect(rule('.ss-ph[data-form="desktop"] .ss-ph-end')).toMatch(/flex: none/)
    expect(rule('.ss-ph[data-form="desktop"] .ss-ph-action')).toMatch(/margin-left: 10px/)
    expect(rule('.ss-ph[data-form="desktop"][data-pane="list"] .ss-ph-action')).toMatch(/margin-left: 0/)
  })
  it('one action is the main one, as before', () => {
    render(<Desk><PageHeader title="Projects" actions={[how]} /></Desk>)
    expect(looks()).toEqual([['How to update', false]])
  })
  it('of two or more, only the one marked main is filled; with none marked, all are quiet', () => {
    const { unmount } = render(<Desk><PageHeader title="Projects" actions={[how, log]} /></Desk>)
    expect(looks()).toEqual([['How to update', true], ['Activity', true]])
    unmount()
    render(<Desk><PageHeader title="Projects" actions={[how, { ...log, main: true }]} /></Desk>)
    expect(looks()).toEqual([['How to update', true], ['Activity', false]])
  })
  it('a quiet one is a raised key with ink words', () => {
    expect(rule('.ss-ph[data-form="desktop"] .ss-ph-action[data-quiet]')).toMatch(/background: var\(--raised, var\(--card, #FAF7F2\)\); background-image: var\(--sheen-quiet, none\); box-shadow: var\(--btn-quiet, inset 0 0 0 1px var\(--border, #D9CDBB\)\); color: var\(--foreground/)
  })
})

// Added 2026-12-25 (found on the Continent app: a slow load drew the phone's back row on a desktop, then jumped).
describe('the first paint on a desktop is already the title row', () => {
  const media = () => { const i = css.indexOf('@media (min-width: 1024px)'); expect(i, 'a desktop rule in styles.css').toBeGreaterThan(-1); return css.slice(i) }
  it('the server\'s header says it is in the shell, and what the title row will need', () => {
    const { container } = render(<Phone><PageHeader title="Lunch" back={{ href: '/expenses', label: 'Expenses' }} deep ruleWidth="608px" actions={[edit, { label: 'Share', icon: <svg />, main: true }]} /></Phone>)
    const h = container.querySelector('header.ss-ph') as HTMLElement
    expect(h.dataset.form).toBe('phone')
    expect(h.dataset.inShell).toBe('')
    expect(h.dataset.deep).toBe('')
    expect(h.style.getPropertyValue('--ss-ph-rule-width')).toBe('608px')
  })
  it('outside the shell nothing changes: the phone form at every width', () => {
    const { container } = render(<PageHeader title="Lunch" back={{ href: '/', label: 'Home' }} deep />)
    const h = container.querySelector('header.ss-ph') as HTMLElement
    expect(h.dataset.inShell).toBeUndefined()
    expect(h.dataset.deep).toBeUndefined()
  })
  it('from 1024 px the stylesheet draws that header as the title row: one row, the title first, no Back but a crumb', () => {
    const m = media()
    const sel = '.ss-ph[data-form="phone"][data-in-shell]'
    for (const s of [sel, `${sel} .ss-ph-row`, `${sel} .ss-ph-title`, `${sel} .ss-ph-back`, `${sel}[data-deep] .ss-ph-back`, `${sel} .ss-ph-action`]) expect(m, s).toContain(`${s} {`)
    expect(m).toMatch(/\[data-in-shell\] \.ss-ph-row \{[^}]*display: contents/)
    expect(m).toMatch(/\[data-in-shell\] \.ss-ph-back \{[^}]*display: none/)
  })
})

describe('one bell and one More on a desktop\'s two panes', () => {
  const css = readFileSync(resolve(__dirname, '../../src/page-header/styles.css'), 'utf8')
  it('the list pane holds them together, apart from the screen\'s own buttons, in the order a phone draws them', () => {
    const { container } = render(<PageHeader title="Meetings" pane="list" bell={<a href="/n">Bell</a>} actions={[{ label: 'New', icon: <i />, onClick: () => {} }]} />)
    const tools = container.querySelector('.ss-ph-tools')!
    expect(tools.querySelector('a')).toHaveTextContent('Bell'); expect(tools.querySelector('.ss-ph-more')).not.toBeNull()
    expect(tools.contains(screen.getByRole('button', { name: 'New' }))).toBe(false)
    expect(css).toMatch(/\.ss-ph-tools \{ display: contents; \}/)
    expect(css).toMatch(/\.ss-ph-tools > :not\(\.ss-ph-more-wrap\) \{ order: -1; \}/)
    cleanup()
    const other = render(<PageHeader title="Photos" bell={<a href="/n">Bell</a>} />)
    expect(other.container.querySelector('.ss-ph-tools')).toBeNull()
  })
  it('with an item open the item\'s header has them, and with none open the list\'s stand in that same corner', () => {
    const desktop = css.slice(css.indexOf('one bell and one More'))
    expect(desktop).toMatch(/@media \(min-width: 1024px\)/)
    expect(desktop).toMatch(/\.ss-shell-ld:has\(\.ss-ph\[data-pane="detail"\]\) \.ss-ph\[data-pane="list"\] \.ss-ph-tools \{ display: none; \}/)
    expect(desktop).toMatch(/\.ss-shell-ld:not\(\[data-open\]\) \.ss-ph\[data-pane="list"\] \.ss-ph-tools \{[^}]*position: absolute;[^}]*right: 20px/)
  })
})
