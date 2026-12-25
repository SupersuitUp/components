// THE TILE GRID'S APPROVED STATES (spec approved 2026-12-02, every open-question recommendation taken), each in both
// Maison themes: default, filled count, outlined count, over 99, something new (a dot), a long name, pressed, focus,
// the More folder, loading, no tiles, and the large form. Plus the rules: it reads the app shell's ShellTile list with
// the shell's own count rules and words (one shared module, so the phone and the desktop never disagree); it is a
// <nav> named after the app holding a <ul> of links; it is not drawn inside the app shell from 1024 px; a hold of
// 500 ms or a right-click calls onHold, and a drift past 10 px cancels it.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HOLD_MS, HOLD_SLOP, TileGrid } from '../../src/tile-grid/index.js'
import { AppShell, type ShellTile } from '../../src/app-shell/index.js'
import { countText, sortTiles, tileLabel, tileMark } from '../../src/app-shell/tiles.js'

const css = readFileSync(resolve(__dirname, '../../src/tile-grid/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

function windowWidth(px: number) {
  vi.stubGlobal('matchMedia', (q: string) => {
    const m = /min-width:\s*(\d+)px/.exec(q)
    return { matches: m ? px >= Number(m[1]) : false, media: q, addEventListener() {}, removeEventListener() {} }
  })
}

const ico = <svg />
const tiles: ShellTile[] = [
  { id: 'meetings', name: 'Meetings', href: '/meetings', icon: ico },
  { id: 'expenses', name: 'Expenses', href: '/expenses', icon: ico, count: 2, waiting: true },
  { id: 'agenda', name: 'Agenda', href: '/agenda', icon: ico, count: 4 },
  { id: 'inbox', name: 'Inbox', href: '/inbox', icon: ico, count: 140, waiting: true },
  { id: 'photos', name: 'Photos', href: '/photos', icon: ico, new: true },
  { id: 'long', name: 'Supersession examples for the whole team to read', href: '/long', icon: ico },
  { id: 'games', name: 'Games', href: '/games', icon: ico, off: true },
  { id: 'journey', name: 'Journey', href: '/journey', icon: ico, folder: 'more' },
  { id: 'notes', name: 'Notes', href: '/notes', icon: ico, folder: 'more' },
]
const grid = (p: Partial<Parameters<typeof TileGrid>[0]> = {}) => <TileGrid appName="Cofounders" tiles={tiles} {...p} />
const link = (name: RegExp) => within(screen.getByRole('navigation', { name: 'Cofounders' })).getByRole('link', { name })

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. default: a <nav> named after the app, a <ul> of links in order; square, icon, name, no count; an off tile absent', () => {
    windowWidth(390)
    render(<div className={theme}>{grid()}</div>)
    const nav = screen.getByRole('navigation', { name: 'Cofounders' })
    const list = within(nav).getByRole('list')
    expect(list.tagName).toBe('UL')
    const links = within(list).getAllByRole('link')
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/meetings', '/expenses', '/agenda', '/inbox', '/photos', '/long'])
    expect(within(nav).queryByText('Games')).toBeNull()
    const meetings = link(/^Meetings$/)
    expect(meetings).toHaveAccessibleName('Meetings')
    expect(meetings.closest('li')).not.toBeNull()
    expect(meetings.querySelector('.ss-tile-square .ss-tile-icon')).not.toBeNull()
    expect(meetings.querySelector('.ss-tile-count')).toBeNull()
    expect(rule('.ss-tiles-list')).toMatch(/grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/)
    expect(rule('.ss-tiles-list')).toMatch(/gap: 20px 16px/)
    expect(rule('.ss-tiles')).toMatch(/max-width: 26rem/)
    expect(rule('.ss-tile-square')).toMatch(/border-radius: 22px/)
    expect(rule('.ss-tile-square')).toMatch(/aspect-ratio: 1/)
  })

  it('2. filled count: "2" on Expenses, read "Expenses, 2 waiting", the count text hidden so it is not read twice', () => {
    render(<div className={theme}>{grid()}</div>)
    const expenses = link(/Expenses/)
    expect(expenses).toHaveAccessibleName('Expenses, 2 waiting')
    const count = expenses.querySelector('.ss-tile-count') as HTMLElement
    expect(count.dataset.waiting).toBe('')
    expect(count.textContent).toBe('2')
    expect(count.getAttribute('aria-hidden')).toBe('true')
    expect(rule('.ss-tile-count[data-waiting]')).toMatch(/background: var\(--primary/)
  })

  it('3. outlined count: "4" on Agenda, read "Agenda, 4"', () => {
    render(<div className={theme}>{grid()}</div>)
    const agenda = link(/Agenda/)
    expect(agenda).toHaveAccessibleName('Agenda, 4')
    const count = agenda.querySelector('.ss-tile-count') as HTMLElement
    expect(count.dataset.waiting).toBeUndefined()
    expect(count.textContent).toBe('4')
    expect(rule('.ss-tile-count')).toMatch(/height: 24px/)
    expect(rule('.ss-tile-count')).toMatch(/var\(--muted-foreground/)
  })

  it('4. over 99: the count reads "99+", the screen reader hears the real number', () => {
    render(<div className={theme}>{grid()}</div>)
    const inbox = link(/Inbox/)
    expect((inbox.querySelector('.ss-tile-count') as HTMLElement).textContent).toBe('99+')
    expect(inbox).toHaveAccessibleName('Inbox, 140 waiting')
  })

  it('5. something new: a 12 px accent-ink dot, read "{Name}, new"; a count wins over the dot', () => {
    render(<div className={theme}>{grid({ tiles: [...tiles, { id: 'both', name: 'Both', href: '/both', icon: ico, new: true, count: 3 }] })}</div>)
    const photos = link(/Photos/)
    expect(photos).toHaveAccessibleName('Photos, new')
    const dot = photos.querySelector('.ss-tile-dot') as HTMLElement
    expect(dot).not.toBeNull()
    expect(dot.getAttribute('aria-hidden')).toBe('true')
    expect(photos.querySelector('.ss-tile-count')).toBeNull()
    expect(link(/Both/)).toHaveAccessibleName('Both, 3')
    expect(link(/Both/).querySelector('.ss-tile-dot')).toBeNull()
    expect(rule('.ss-tile-dot')).toMatch(/width: 12px/)
    expect(rule('.ss-tile-dot')).toMatch(/var\(--accent-ink/)
  })

  it('6. long name: two lines, then an ellipsis', () => {
    render(<div className={theme}>{grid()}</div>)
    expect(link(/Supersession/)).toHaveAccessibleName('Supersession examples for the whole team to read')
    expect(rule('.ss-tile-name')).toMatch(/-webkit-line-clamp: 2/)
    expect(rule('.ss-tile-name')).toMatch(/font-size: 17px/)
  })

  it('7. pressed: the square shrinks to 97% with the muted fill; reduced motion keeps only the fill', () => {
    expect(rule('.ss-tile:active .ss-tile-square')).toMatch(/transform: scale\(0\.97\)/)
    expect(rule('.ss-tile:active .ss-tile-square')).toMatch(/background: var\(--muted/)
    // 120 ms since 2026-12-24 (spec, "Changed 2026-12-24"); the spec of 2026-12-02 said 150 ms.
    expect(rule('.ss-tile-square')).toMatch(/transition: transform 120ms/)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.ss-tile:active \.ss-tile-square \{ transform: none; \}/)
  })

  it('8. focus: a 2 px ring, 2 px outside the square; Tab follows the grid order', () => {
    render(<div className={theme}>{grid()}</div>)
    expect(rule('.ss-tile:focus-visible .ss-tile-square')).toMatch(/outline: 2px solid var\(--ring/)
    expect(rule('.ss-tile:focus-visible .ss-tile-square')).toMatch(/outline-offset: 2px/)
    const links = within(screen.getByRole('list')).getAllByRole('link')
    for (let i = 1; i < links.length; i++) expect(links[i - 1].compareDocumentPosition(links[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    for (const l of links) expect(l.getAttribute('tabindex')).toBeNull()
  })

  it('9. the More folder: up to four small icons, "More, 2 tiles", a dialog of the same grid; a waiting tile moves out of it, before the folder', () => {
    windowWidth(390)
    const { rerender } = render(<div className={theme}>{grid()}</div>)
    const more = screen.getByRole('button', { name: 'More, 2 tiles' })
    expect(more.getAttribute('aria-haspopup')).toBe('dialog')
    expect(more.getAttribute('aria-expanded')).toBe('false')
    expect(more).toHaveTextContent('More')
    expect(more.querySelectorAll('.ss-tile-mini')).toHaveLength(2)
    expect(more.querySelector('.ss-tile-count, .ss-tile-dot')).toBeNull()
    fireEvent.click(more)
    expect(more.getAttribute('aria-expanded')).toBe('true')
    const dialog = screen.getByRole('dialog', { name: 'More' })
    expect(within(dialog).getAllByRole('link').map((l) => l.textContent)).toEqual(['Journey', 'Notes'])
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    // Journey now waits: it leaves the folder for the home, at the end, before the folder; the folder holds one.
    rerender(<div className={theme}>{grid({ tiles: tiles.map((t) => (t.id === 'journey' ? { ...t, count: 1, waiting: true } : t)) })}</div>)
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(within(items[items.length - 2]).getByRole('link')).toHaveAccessibleName('Journey, 1 waiting')
    expect(within(items[items.length - 1]).getByRole('button')).toHaveAccessibleName('More, 1 tile')
    expect(within(items[items.length - 1]).getByRole('button').querySelectorAll('.ss-tile-mini')).toHaveLength(1)
    // With nothing left in it, the folder is not drawn.
    rerender(<div className={theme}>{grid({ tiles: tiles.filter((t) => t.folder !== 'more') })}</div>)
    expect(screen.queryByRole('button', { name: /More/ })).toBeNull()
    // At most four small icons.
    const many = [1, 2, 3, 4, 5].map((n): ShellTile => ({ id: `m${n}`, name: `M${n}`, href: `/m${n}`, icon: ico, folder: 'more' }))
    rerender(<div className={theme}>{grid({ tiles: many })}</div>)
    expect(screen.getByRole('button', { name: 'More, 5 tiles' }).querySelectorAll('.ss-tile-mini')).toHaveLength(4)
  })

  it('10. loading: six skeleton squares in the same grid, nothing to tap', () => {
    const { container } = render(<div className={theme}>{grid({ loading: true })}</div>)
    expect(container.querySelectorAll('.ss-tiles-list > li.ss-tile-skeleton')).toHaveLength(6)
    expect(screen.queryAllByRole('link')).toHaveLength(0)
    expect(rule('.ss-tile-skeleton .ss-tile-square')).toMatch(/background: var\(--skeleton/)
  })

  it('11. no tiles: the empty state says so', () => {
    render(<div className={theme}>{grid({ tiles: tiles.map((t) => ({ ...t, off: true })) })}</div>)
    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    expect(screen.getByText('No tiles are on for you. Ask the person who set up this app.')).toBeInTheDocument()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('12. large: 2 columns, 46 px icons, 20 px names, 28 px corners', () => {
    const { container } = render(<div className={theme}>{grid({ size: 'large' })}</div>)
    expect((container.querySelector('.ss-tiles') as HTMLElement).dataset.size).toBe('large')
    expect(rule('.ss-tiles[data-size="large"] .ss-tiles-list')).toMatch(/grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/)
    expect(rule('.ss-tiles[data-size="large"] .ss-tile-square')).toMatch(/border-radius: 28px/)
    expect(rule('.ss-tiles[data-size="large"] .ss-tile-icon svg')).toMatch(/width: 46px/)
    expect(rule('.ss-tiles[data-size="large"] .ss-tile-name')).toMatch(/font-size: 20px/)
  })
})

describe('one tile list, two drawings', () => {
  it('the grid and the side menu say the same count in the same words, from one shared module', () => {
    windowWidth(1440)
    render(<AppShell appName="Cofounders" tiles={tiles} />)
    const nav = screen.getByRole('navigation', { name: 'Cofounders' })
    expect(within(nav).getByRole('link', { name: /Inbox/ })).toHaveAccessibleName('Inbox, 140 waiting')
    expect((within(nav).getByRole('link', { name: /Inbox/ }).querySelector('.ss-shell-count') as HTMLElement).textContent).toBe('99+')
    expect(within(nav).getByRole('link', { name: /Photos/ })).toHaveAccessibleName('Photos, new')
    const words = { waiting: (n: number) => `${n} waiting`, new: 'new' }
    expect(tileLabel(tiles[1], words)).toBe('Expenses, 2 waiting')
    expect(tileLabel(tiles[2], words)).toBe('Agenda, 4')
    expect(countText(99)).toBe('99')
    expect(countText(100)).toBe('99+')
    expect(tileMark({ ...tiles[0], count: 0 })).toBeNull()
    expect(tileMark(tiles[1])).toEqual({ kind: 'filled', n: 2, text: '2' })
    const sorted = sortTiles(tiles.map((t) => (t.id === 'journey' ? { ...t, count: 1, waiting: true } : t)))
    expect(sorted.raised.map((t) => t.id)).toEqual(['journey'])
    expect(sorted.folder.map((t) => t.id)).toEqual(['notes'])
    // The app shell's code uses these, not a copy of them.
    const shellCode = readFileSync(resolve(__dirname, '../../src/app-shell/app-shell.tsx'), 'utf8')
    const gridCode = readFileSync(resolve(__dirname, '../../src/tile-grid/tile-grid.tsx'), 'utf8')
    for (const code of [shellCode, gridCode]) expect(code).toMatch(/from '\.\.\/app-shell\/tiles\.js'|from '\.\/tiles\.js'/)
    for (const code of [shellCode, gridCode]) expect(code).not.toMatch(/99\+/)
  })

  it('inside the app shell from 1024 px the grid is not drawn; the side menu takes its place', () => {
    windowWidth(1440)
    const { container } = render(<AppShell appName="Cofounders" tiles={tiles}><TileGrid appName="Cofounders" tiles={tiles} /></AppShell>)
    expect(container.querySelector('.ss-tiles')).toBeNull()
    expect(screen.getAllByRole('navigation')).toHaveLength(1)
  })

  it('outside the app shell the grid draws at every width; inside it below 1024 px it draws', () => {
    windowWidth(1440)
    const { container, unmount } = render(<TileGrid appName="Cofounders" tiles={tiles} />)
    expect(container.querySelector('.ss-tiles')).not.toBeNull()
    unmount()
    windowWidth(390)
    const r = render(<AppShell appName="Cofounders" tiles={tiles}><TileGrid appName="Cofounders" tiles={tiles} /></AppShell>)
    expect(r.container.querySelector('.ss-tiles')).not.toBeNull()
  })
})

describe('moving tiles: the hold', () => {
  it(`a press held ${500} ms calls onHold(tile), and the click after it does not open the tile`, () => {
    vi.useFakeTimers()
    const onHold = vi.fn()
    render(grid({ onHold }))
    const l = link(/Agenda/)
    expect(HOLD_MS).toBe(500)
    fireEvent.pointerDown(l, { clientX: 10, clientY: 10 })
    act(() => { vi.advanceTimersByTime(499) })
    expect(onHold).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1) })
    expect(onHold).toHaveBeenCalledWith(expect.objectContaining({ id: 'agenda' }))
    fireEvent.pointerUp(l)
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    l.dispatchEvent(click)
    expect(click.defaultPrevented).toBe(true)
  })

  it(`a drift of more than ${10} px cancels the hold, so a scroll never opens it`, () => {
    vi.useFakeTimers()
    const onHold = vi.fn()
    render(grid({ onHold }))
    const l = link(/Agenda/)
    expect(HOLD_SLOP).toBe(10)
    fireEvent.pointerDown(l, { clientX: 10, clientY: 10 })
    fireEvent.pointerMove(l, { clientX: 10, clientY: 22 })
    act(() => { vi.advanceTimersByTime(600) })
    expect(onHold).not.toHaveBeenCalled()
  })

  it('a right-click calls onHold', () => {
    const onHold = vi.fn()
    render(grid({ onHold }))
    fireEvent.contextMenu(link(/Meetings/))
    expect(onHold).toHaveBeenCalledWith(expect.objectContaining({ id: 'meetings' }))
  })
})

it('a picture fills the square instead of the icon, cut to its corners', () => {
  render(<TileGrid appName="Us" tiles={[{ id: 'album', name: 'Album', href: '/album', icon: ico, picture: '/album.jpg' }]} />)
  const l = screen.getByRole('link', { name: 'Album' })
  const img = l.querySelector('.ss-tile-square img') as HTMLImageElement
  expect(img.getAttribute('src')).toBe('/album.jpg')
  expect(img.getAttribute('alt')).toBe('')
  expect(l.querySelector('.ss-tile-icon')).toBeNull()
  expect(rule('.ss-tile-square img')).toMatch(/object-fit: cover/)
  expect(rule('.ss-tile-square')).toMatch(/overflow: hidden/)
})

it('every colour is a theme role; every tap target is the whole tile', () => {
  for (const role of ['--background', '--card', '--border', '--foreground', '--primary', '--primary-foreground', '--muted-foreground', '--muted', '--accent-ink', '--skeleton', '--ring']) {
    expect(css, role).toContain(`var(${role}`)
  }
  expect(rule('.ss-tile')).toMatch(/min-height: 44px/)
})

describe('Changed 2026-12-03: a More-folder tile marked new comes out of the folder (gap found moving the Us template)', () => {
  const folderNew: ShellTile[] = [
    { id: 'meetings', name: 'Meetings', href: '/meetings', icon: ico },
    { id: 'journey', name: 'Journey', href: '/journey', icon: ico, folder: 'more', new: true },
    { id: 'notes', name: 'Notes', href: '/notes', icon: ico, folder: 'more' },
  ]

  it('sortTiles raises a folder tile with the dot, as it raises one with a filled count; an outlined count stays in', () => {
    const sorted = sortTiles([...folderNew, { id: 'old', name: 'Old', href: '/old', icon: ico, folder: 'more', count: 4 }])
    expect(sorted.raised.map((t) => t.id)).toEqual(['journey'])
    expect(sorted.folder.map((t) => t.id)).toEqual(['notes', 'old'])
  })

  it('the grid draws it on the home, before the folder, read "Journey, new"; the folder keeps the rest', () => {
    render(<TileGrid appName="Cofounders" tiles={folderNew} />)
    const nav = screen.getByRole('navigation', { name: 'Cofounders' })
    expect(within(nav).getAllByRole('link').map((l) => l.getAttribute('aria-label'))).toEqual(['Meetings', 'Journey, new'])
    expect(within(nav).getByRole('button', { name: /More/ })).toBeInTheDocument()
  })

  it('the side menu draws it under the separator, read "Journey, new"', () => {
    windowWidth(1440)
    render(<AppShell appName="Cofounders" tiles={folderNew} />)
    const nav = screen.getByRole('navigation', { name: 'Cofounders' })
    expect(within(nav).getByRole('link', { name: 'Journey, new' })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: /Notes/ })).toBeNull()
  })
})

describe('Changed 2026-12-24 (proposed): depth, with the old look as the fallback', () => {
  it('a square takes the sheen and the first height, and the pressed shadow; with no depth set it keeps its inset edge', () => {
    expect(rule('.ss-tile-square')).toMatch(/background-image: var\(--sheen-surface, none\)/)
    expect(rule('.ss-tile-square')).toMatch(/box-shadow: var\(--elev-1, inset 0 0 0 1px var\(--border, #D9CDBB\)\)/)
    expect(rule('.ss-tile:active .ss-tile-square')).toMatch(/box-shadow: var\(--press, inset 0 0 0 1px var\(--border, #D9CDBB\)\)/)
  })
  it('the More folder\'s small squares read icon-ground, and a loading square takes no sheen', () => {
    expect(rule('.ss-tile-mini')).toMatch(/background: var\(--icon-ground, var\(--muted, #EFE4D6\)\)/)
    expect(rule('.ss-tile-skeleton .ss-tile-square')).toMatch(/background-image: none/)
  })
})
