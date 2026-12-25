// The Analytics screen's body and the members' notice (src/usage-analytics/report).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { UsageReport, UsageNotice, USAGE_NOTICE, whenText } from '../../src/usage-analytics/report/index.js'
import { summarizeUsage, type UsageEvent } from '../../src/usage-analytics/index.js'

const now = new Date('2026-12-04T12:00:00.000Z')
const e = (o: Partial<UsageEvent>): UsageEvent => ({ kind: 'view', path: '/', tile: null, action: null, ms: null, device: 'phone', member: 'ada', role: 'admin', at: '2026-12-04T09:00:00.000Z', ...o })
const summary = summarizeUsage([e({ path: '/cowitness', tile: 'cowitness' }), e({ kind: 'action', action: 'button: Witness', path: '/cowitness', tile: 'cowitness' })], {
  now, tiles: [{ id: 'cowitness', label: 'Cowitness' }, { id: 'deals', label: 'Deals' }], members: [{ key: 'ada', name: 'Ada' }, { key: 'bo', name: 'Bo' }],
})

test('names who used what, the tiles nobody opened, and the members not seen', () => {
  render(<UsageReport summary={summary} hrefForDays={(d) => `/analytics?days=${d}`} />)
  expect(screen.getByText('Ada')).toBeInTheDocument()
  expect(screen.getByText('Candidates to delete, nobody opened them in 30 days: Deals')).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Not seen in this window' })).toHaveTextContent('Bo')
  expect(screen.getByText('1 of 2')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '30 days' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByText(USAGE_NOTICE)).toBeInTheDocument()
})

test('renders on the server with no hooks', () => {
  expect(renderToString(<UsageReport summary={summary} />)).toContain('data-usage-report')
  expect(renderToString(<UsageNotice />)).toContain('never keeps what anyone types')
})

test('an empty window says so', () => {
  render(<UsageReport summary={summarizeUsage([], { now })} notice={false} />)
  expect(screen.getByText('Nobody has used the app in this window yet.')).toBeInTheDocument()
})

test('when reads as a person says it', () => {
  expect(whenText('2026-12-04T01:00:00Z', now.toISOString())).toBe('today')
  expect(whenText('2026-12-03T01:00:00Z', now.toISOString())).toBe('yesterday')
  expect(whenText('2026-11-30T01:00:00Z', now.toISOString())).toBe('4 days ago')
  expect(whenText(null, now.toISOString())).toBe('never')
})

describe('Changed 2026-12-24 (proposed)', () => {
  test('the report comes first and the members\' notice last', () => {
    const { container } = render(<UsageReport summary={summary} hrefForDays={(d) => `/a?days=${d}`} />)
    const kids = Array.from(container.querySelector('.ua-report')!.children).map((c) => c.className)
    expect(kids[0]).toBe('ua-windows')
    expect(kids.at(-1)).toBe('ua-notice')
  })
  test('facts about one thing are joined by commas, never middle dots', () => {
    const { container } = render(<UsageReport summary={summary} />)
    expect(container.textContent).not.toContain('·')
    expect(container.textContent).toContain('1 day, 1 screen, 1 action, ')
  })
  test('sections are raised cards, the windows are chips 44 px tall, and nothing is under 13 px', () => {
    const css = readFileSync(resolve(__dirname, '../../src/usage-analytics/report/styles.css'), 'utf8')
    expect(css).toMatch(/\.ua-section \{[^}]*background-image: var\(--sheen-surface, none\)[^}]*box-shadow: var\(--elev-1, 0 0 0 1px var\(--border, #D9CDBB\)\)/)
    expect(css).toMatch(/\.ua-window \{[^}]*min-height: 44px/)
    for (const m of css.matchAll(/font-size: (\d+)px/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(13)
  })
})
