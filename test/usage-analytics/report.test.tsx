// The Analytics screen's body and the members' notice (src/usage-analytics/report).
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
