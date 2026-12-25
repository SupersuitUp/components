// THE NOTICE LIST'S APPROVED STATES (spec approved 2026-12-06 with the shared notification bell design), each in both
// Maison themes: Today and Earlier, unread rows, nothing unread, only Earlier, For you, older rows, empty, and the
// desktop list pane. Plus the rules: built on the library's Row (unread dot, link or button), the sentence's markup
// drawn and its plain text read, Mark all read only while a row is unread and in the first heading, Show older only
// while there are older rows, the list never marks a row read, and no guilt words.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NoticeList, textOf, type NoticeRow } from '../../src/notice-list/index.js'
import { ShellContext } from '../../src/page-header/index.js'

const css = readFileSync(resolve(__dirname, '../../src/notice-list/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

const ana: NoticeRow = {
  id: 't1', avatar: { initials: 'AN' }, tileIcon: <svg data-testid="camera" />,
  sentence: <><b>Ana</b> and <b>2 others</b> replied to your moment</>, detail: 'Open to read their replies', forYou: true, when: '12m', unread: true,
}
const cal: NoticeRow = { id: 't2', avatar: { initials: 'CA' }, sentence: 'Cal shared a simulation', detail: '14 turns, 6 minutes to watch', when: '1h', unread: true }
const old: NoticeRow = { id: 't3', avatar: { src: '/ana.jpg' }, sentence: <><b>Ana</b> and <b>4 others</b> loved your moment</>, detail: 'On your moment from Thursday', when: 'Thu', unread: false }
const read = (r: NoticeRow): NoticeRow => ({ ...r, unread: false })
const noop = () => {}
const base = { onOpen: noop, onMarkAll: noop, hasOlder: false }

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. Today and Earlier: two named sections, each a list of rows', () => {
    render(<div className={theme}><NoticeList {...base} groups={{ today: [ana, cal], earlier: [old] }} /></div>)
    const today = screen.getByRole('region', { name: 'Today' })
    const earlier = screen.getByRole('region', { name: 'Earlier' })
    expect(within(today).getAllByRole('listitem')).toHaveLength(2)
    expect(within(earlier).getAllByRole('listitem')).toHaveLength(1)
    expect(within(today).getByRole('heading', { level: 2 }).textContent).toBe('Today')
  })

  it('2. unread rows: the row\'s dot, bold names drawn, plain sentence read; Mark all read in the first heading', () => {
    const onMarkAll = vi.fn()
    const { container } = render(<div className={theme}><NoticeList {...base} onMarkAll={onMarkAll} groups={{ today: [ana, cal], earlier: [old] }} /></div>)
    const first = container.querySelector('li.ss-row') as HTMLElement
    expect(first.dataset.unread).toBe('')
    expect(first.querySelector('.ss-row-dot')).not.toBeNull()
    expect(first.querySelectorAll('.ss-row-title b')).toHaveLength(2)
    expect(within(first).getByRole('button')).toHaveAccessibleName('Unread, Ana and 2 others replied to your moment, Open to read their replies, For you, 12m')
    const today = screen.getByRole('region', { name: 'Today' })
    fireEvent.click(within(today).getByRole('button', { name: 'Mark all read' }))
    expect(onMarkAll).toHaveBeenCalledOnce()
    expect(screen.getAllByRole('button', { name: 'Mark all read' })).toHaveLength(1)
  })

  it('3. nothing unread: no Mark all read', () => {
    render(<div className={theme}><NoticeList {...base} groups={{ today: [read(ana)], earlier: [old] }} /></div>)
    expect(screen.queryByRole('button', { name: 'Mark all read' })).toBeNull()
  })

  it('4. only Earlier: no Today heading; Mark all read moves to Earlier', () => {
    render(<div className={theme}><NoticeList {...base} groups={{ today: [], earlier: [{ ...old, unread: true }] }} /></div>)
    expect(screen.queryByRole('region', { name: 'Today' })).toBeNull()
    const earlier = screen.getByRole('region', { name: 'Earlier' })
    expect(within(earlier).getByRole('button', { name: 'Mark all read' })).toBeTruthy()
  })

  it('5. For you: the small line under the detail; the tile icon on the avatar', () => {
    const { container } = render(<div className={theme}><NoticeList {...base} groups={{ today: [ana, cal], earlier: [] }} /></div>)
    const [a, c] = [...container.querySelectorAll('li.ss-row')] as HTMLElement[]
    expect(a.querySelector('.ss-row-note')?.textContent).toBe('For you')
    expect(c.querySelector('.ss-row-note')).toBeNull()
    expect(within(a.querySelector('.ss-row-lead-badge') as HTMLElement).getByTestId('camera')).toBeTruthy()
    expect(a.querySelector('.ss-row-time')?.textContent).toBe('12m')
  })

  it('6. older rows: Show older calls onShowOlder; without them it is not drawn', () => {
    const onShowOlder = vi.fn()
    const { rerender } = render(<div className={theme}><NoticeList {...base} hasOlder onShowOlder={onShowOlder} groups={{ today: [ana], earlier: [old] }} /></div>)
    fireEvent.click(screen.getByRole('button', { name: 'Show older' }))
    expect(onShowOlder).toHaveBeenCalledOnce()
    rerender(<div className={theme}><NoticeList {...base} groups={{ today: [ana], earlier: [old] }} /></div>)
    expect(screen.queryByRole('button', { name: 'Show older' })).toBeNull()
  })

  it('7. empty: the library\'s empty state, with words that blame nobody', () => {
    const { container } = render(<div className={theme}><NoticeList {...base} groups={{ today: [], earlier: [] }} /></div>)
    expect(container.querySelector('.ss-empty')).not.toBeNull()
    expect(container.textContent).toContain('Nothing here yet')
    expect(container.textContent).toContain('When someone replies to you or shares something, it shows here.')
    expect(container.textContent).not.toMatch(/missed/i)
  })

  it('7b. empty may be the app\'s own', () => {
    render(<div className={theme}><NoticeList {...base} groups={{ today: [], earlier: [] }} empty={<p>All quiet</p>} /></div>)
    expect(screen.getByText('All quiet')).toBeTruthy()
  })

  it('8. desktop in the app shell: the rows fill the list pane (pane look); the open row is selected', () => {
    const { container } = render(<div className={theme}>
      <ShellContext.Provider value={{ inShell: true, desktop: true }}>
        <NoticeList {...base} selected="t2" groups={{ today: [ana, cal], earlier: [old] }} />
      </ShellContext.Provider>
    </div>)
    for (const ul of container.querySelectorAll('ul.ss-rows')) expect((ul as HTMLElement).dataset.look).toBe('pane')
    expect((container.querySelector('.ss-notices') as HTMLElement).dataset.look).toBe('pane')
    const rows = [...container.querySelectorAll('li.ss-row')] as HTMLElement[]
    expect(rows[1].dataset.selected).toBe('')
    expect(rows[0].dataset.selected).toBeUndefined()
  })

  it('a phone (or no shell) keeps the card look', () => {
    const { container } = render(<div className={theme}><NoticeList {...base} groups={{ today: [ana], earlier: [] }} /></div>)
    expect((container.querySelector('ul.ss-rows') as HTMLElement).dataset.look).toBe('card')
  })
})

it('a tap opens the row and never marks it read by itself', () => {
  const onOpen = vi.fn()
  const { container } = render(<NoticeList {...base} onOpen={onOpen} groups={{ today: [ana], earlier: [] }} />)
  fireEvent.click(within(container.querySelector('li.ss-row') as HTMLElement).getByRole('button'))
  expect(onOpen).toHaveBeenCalledWith(ana)
  expect((container.querySelector('li.ss-row') as HTMLElement).dataset.unread).toBe('')
})

it('a row with href is a link to the app\'s door, and still calls onOpen', () => {
  const onOpen = vi.fn()
  render(<NoticeList {...base} onOpen={onOpen} groups={{ today: [{ ...cal, href: '/n/t2' }], earlier: [] }} />)
  const a = screen.getByRole('link')
  expect(a.getAttribute('href')).toBe('/n/t2')
  fireEvent.click(a)
  expect(onOpen).toHaveBeenCalledOnce()
})

it('0.7.10: Show older is not drawn without onShowOlder, even with hasOlder', () => {
  render(<NoticeList {...base} hasOlder groups={{ today: [ana], earlier: [] }} />)
  expect(screen.queryByRole('button', { name: 'Show older' })).toBeNull()
})

it('textOf reads a sentence\'s plain text through its markup', () => {
  expect(textOf(<><b>Bo</b> shared <i>3</i> snaps</>)).toBe('Bo shared 3 snaps')
  expect(textOf('plain')).toBe('plain')
  expect(textOf([1, ' ', null, false, 'x'])).toBe('1 x')
})

it('words can be replaced', () => {
  render(<NoticeList {...base} hasOlder onShowOlder={noop} groups={{ today: [ana], earlier: [old] }}
    words={{ today: 'Heute', earlier: 'Früher', markAll: 'Alle gelesen', showOlder: 'Ältere', forYou: 'Für dich' }} />)
  expect(screen.getByRole('region', { name: 'Heute' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Alle gelesen' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Ältere' })).toBeTruthy()
  expect(screen.getByText('Für dich')).toBeTruthy()
})

it('headings and the buttons follow the spec\'s sizes and roles', () => {
  // 15 px sentence case since 2026-12-24 (spec, "Changed 2026-12-24"); the spec of 2026-12-06 said 12 px capitals.
  expect(rule('.ss-notices-head')).toMatch(/font-size: 15px; font-weight: 600/)
  expect(rule('.ss-notices-link')).toMatch(/min-height: 44px/)
  expect(rule('.ss-notices-link')).toMatch(/var\(--accent-ink/)
})

describe('Changed 2026-12-24 (proposed): sentence-case headings', () => {
  it('"Today" and "Earlier" are 15 px semibold in sentence case, not small capitals', () => {
    expect(rule('.ss-notices-head')).toMatch(/font-size: 15px; font-weight: 600; color: var\(--muted-foreground\b/)
    expect(rule('.ss-notices-head')).not.toMatch(/text-transform|letter-spacing/)
  })
})
