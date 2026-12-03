// PIECE 2, SKELETON ROWS (spec approved 2026-12-03): placeholders that match Row exactly while a list is on its way.
// A 40 px circle or 12 px-corner square lead, a 12 px title bar in the 22 px title line, a 10 px second bar in the
// 19 px second line, an optional end bar, and the row's own divider. Widths are a fixed cycle. The words line is a
// status region from the first frame and shows after 1 s. Every row is aria-hidden; the list is aria-busy.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SKELETON_SECOND_WIDTHS, SKELETON_TITLE_WIDTHS, WORDLESS_MAX_MS } from '../../src/loading/timing.js'
import { SkeletonRows } from '../../src/loading/skeleton-rows.js'

const css = readFileSync(resolve(__dirname, '../../src/loading/styles.css'), 'utf8')
const row = readFileSync(resolve(__dirname, '../../src/row/styles.css'), 'utf8')
const rule = (text: string, sel: string) => { const i = text.indexOf(`${sel} {`); expect(i, `${sel} is in the stylesheet`).toBeGreaterThan(-1); return text.slice(i, text.indexOf('}', i)) }
const reduce = (on: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: on && q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. first second: the skeleton rows alone, with the shine; the words are heard but not seen', () => {
    reduce(false)
    vi.useFakeTimers()
    const { container } = render(<div className={theme}><SkeletonRows lead="avatar" words="Opening your people." /></div>)
    const list = container.querySelector('ul') as HTMLElement
    expect(list.getAttribute('aria-busy')).toBe('true')
    expect(list.dataset.motion).toBe('moving')
    const rows = list.querySelectorAll('li')
    expect(rows).toHaveLength(8)
    for (const r of rows) expect(r.getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByRole('status')).toHaveTextContent('Opening your people.')
    expect(screen.getByRole('status').dataset.shown).toBe('false')
    expect(screen.getAllByRole('listitem', { hidden: true })).toHaveLength(8)
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })

  it('2. after 1 s the words show above the list', () => {
    reduce(false)
    vi.useFakeTimers()
    const { container } = render(<div className={theme}><SkeletonRows words="Opening your people." /></div>)
    act(() => { vi.advanceTimersByTime(WORDLESS_MAX_MS - 1) })
    expect(screen.getByRole('status').dataset.shown).toBe('false')
    act(() => { vi.advanceTimersByTime(1) })
    expect(screen.getByRole('status').dataset.shown).toBe('true')
    // Above the list.
    expect(container.querySelector('.ss-skel')?.firstElementChild?.contains(screen.getByRole('status'))).toBe(true)
  })

  it('3. avatar lead: 40 px circles; the divider starts at 68 px', () => {
    const { container } = render(<div className={theme}><SkeletonRows lead="avatar" words="x" /></div>)
    const lead = container.querySelector('.ss-skel-lead') as HTMLElement
    expect(lead.dataset.lead).toBe('avatar')
    expect(rule(css, '.ss-skel-lead')).toMatch(/width: 40px; height: 40px; border-radius: 50%/)
    expect(css).toMatch(/\.ss-skel-rows\[data-lead\] \.ss-skel-row \+ \.ss-skel-row::before \{ left: 68px; \}/)
  })

  it('4. icon lead with a time: 12 px-corner squares and a 32 x 10 end bar; a count is 22 px round', () => {
    const { container } = render(<div className={theme}><SkeletonRows lead="icon" end="time" words="x" count={3} /></div>)
    expect((container.querySelector('.ss-skel-lead') as HTMLElement).dataset.lead).toBe('icon')
    expect(rule(css, '.ss-skel-lead[data-lead="icon"]')).toMatch(/border-radius: 12px/)
    expect(container.querySelectorAll('.ss-skel-end[data-end="time"]')).toHaveLength(3)
    expect(rule(css, '.ss-skel-end')).toMatch(/width: 32px; height: 10px/)
    expect(rule(css, '.ss-skel-end[data-end="count"]')).toMatch(/width: 22px; height: 22px; border-radius: 50%/)
  })

  it('5. no lead: bars only; the divider starts at 16 px', () => {
    const { container } = render(<div className={theme}><SkeletonRows words="x" /></div>)
    expect(container.querySelector('.ss-skel-lead')).toBeNull()
    expect((container.querySelector('ul') as HTMLElement).hasAttribute('data-lead')).toBe(false)
    expect(rule(css, '.ss-skel-row + .ss-skel-row::before')).toMatch(/left: 16px/)
  })

  it('6. reduced motion: still bars, no shine', () => {
    reduce(true)
    const { container } = render(<div className={theme}><SkeletonRows words="x" /></div>)
    expect((container.querySelector('ul') as HTMLElement).dataset.motion).toBe('still')
  })

  it('7. arrived: every height matches the Row, so nothing moves', () => {
    expect(rule(css, '.ss-skel-row')).toMatch(/min-height: 60px; padding: 8px 12px 8px 16px/)
    expect(rule(row, '.ss-row-target')).toMatch(/min-height: 60px; margin: 0; padding: 8px 12px 8px 16px/)
    expect(rule(css, '.ss-skel-title')).toMatch(/height: 22px/)
    expect(rule(row, '.ss-row-title')).toMatch(/line-height: 22px/)
    expect(rule(css, '.ss-skel-second')).toMatch(/height: 19px/)
    expect(rule(row, '.ss-row-second')).toMatch(/line-height: 19px/)
    expect(rule(css, '.ss-skel-text')).toMatch(/gap: 2px/)
    expect(rule(css, '.ss-skel-title > .ss-skel-bar')).toMatch(/height: 12px; border-radius: 6px/)
    expect(rule(css, '.ss-skel-second > .ss-skel-bar')).toMatch(/height: 10px; border-radius: 5px/)
    expect(rule(css, '.ss-skel-rows[data-look="card"]')).toMatch(/border-radius: 18px/)
  })

  it('8. away: the skeleton stays, still; the words change and Try again shows', () => {
    reduce(false)
    const onRetry = vi.fn()
    const { container } = render(<div className={theme}><SkeletonRows lead="avatar" words="Opening your people." wait="away" host="your Mac" device="This phone" onRetry={onRetry} /></div>)
    expect(screen.getByRole('status')).toHaveTextContent('Your Mac is not answering. It may be asleep or offline.')
    expect(screen.getByRole('status').dataset.shown).toBe('true')
    expect((container.querySelector('ul') as HTMLElement).dataset.motion).toBe('still')
    expect(container.querySelectorAll('li')).toHaveLength(8)
    screen.getByRole('button', { name: 'Try again' }).click()
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

it('the widths are the fixed cycle, never random, and at most 8 rows', () => {
  const draw = () => {
    const { container, unmount } = render(<SkeletonRows words="x" count={20} />)
    const out = [...container.querySelectorAll('li')].map((li) => [...li.querySelectorAll('.ss-skel-bar')].map((b) => (b as HTMLElement).style.getPropertyValue('--w')))
    unmount()
    return out
  }
  const a = draw()
  expect(a).toHaveLength(8)
  expect(a.map((r) => r[0])).toEqual(SKELETON_TITLE_WIDTHS.map((w) => `${w}%`))
  expect(a.map((r) => r[1])).toEqual(SKELETON_SECOND_WIDTHS.map((w) => `${w}%`))
  expect(draw()).toEqual(a)
})

it('the pane look: no card, on the background, edge to edge', () => {
  const { container } = render(<SkeletonRows words="x" look="pane" />)
  expect((container.querySelector('ul') as HTMLElement).dataset.look).toBe('pane')
  expect(rule(css, '.ss-skel-rows[data-look="pane"]')).toMatch(/background: transparent/)
})
