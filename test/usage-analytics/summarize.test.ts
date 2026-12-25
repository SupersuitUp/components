// The Analytics screen's numbers (src/usage-analytics/summarize.ts): who used what, how often, for how long, which tiles
// nobody opened, and the members nobody saw.
import { summarizeUsage, formatDuration, type UsageEvent } from '../../src/usage-analytics/index.js'

const ev = (o: Partial<UsageEvent> & Pick<UsageEvent, 'kind' | 'at' | 'member'>): UsageEvent => ({ path: '/', tile: null, action: null, ms: null, device: 'phone', role: 'admin', ...o })
const now = new Date('2026-12-04T12:00:00.000Z')
const events: UsageEvent[] = [
  ev({ kind: 'view', member: 'ada', at: '2026-12-03T09:00:00.000Z', path: '/' }),
  ev({ kind: 'view', member: 'ada', at: '2026-12-03T09:00:10.000Z', path: '/cowitness', tile: 'cowitness' }),
  ev({ kind: 'view', member: 'ada', at: '2026-12-03T09:01:00.000Z', path: '/cowitness/1', tile: 'cowitness' }),
  ev({ kind: 'action', member: 'ada', at: '2026-12-03T09:01:05.000Z', path: '/cowitness/1', tile: 'cowitness', action: 'button: Witness' }),
  ev({ kind: 'leave', member: 'ada', at: '2026-12-03T09:03:00.000Z', path: '/cowitness/1', tile: 'cowitness', ms: 120_000 }),
  ev({ kind: 'view', member: 'bo', at: '2026-12-04T08:00:00.000Z', path: '/deals', tile: 'deals', device: 'desktop', role: 'guest' }),
  ev({ kind: 'view', member: 'bo', at: '2026-10-01T08:00:00.000Z', path: '/deals', tile: 'deals' }),
]

test('counts each member, each tile open (not each screen inside it) and the time in sight, inside the window', () => {
  const s = summarizeUsage(events, { now, days: 30, tiles: [{ id: 'cowitness', label: 'Cowitness' }, { id: 'deals', label: 'Deals' }, { id: 'sheets', label: 'Board' }], members: [{ key: 'ada', name: 'Ada' }, { key: 'bo', name: 'Bo' }, { key: 'cy', name: 'Cy' }] })
  expect(s.totals).toEqual({ views: 4, actions: 1, timeMs: 120_000, members: 2, membersOf: 3, opens: 2 })
  const ada = s.members.find((m) => m.key === 'ada')!
  expect(ada).toMatchObject({ name: 'Ada', views: 3, actions: 1, timeMs: 120_000, days: 1, topTile: 'Cowitness', devices: { phone: 3, desktop: 0 } })
  expect(s.tiles.find((t) => t.id === 'cowitness')).toMatchObject({ opens: 1, views: 2, actions: 1, members: 1, timeMs: 120_000 })
  expect(s.neverOpened).toEqual([{ id: 'sheets', label: 'Board' }])
  expect(s.quiet.map((m) => m.key)).toEqual(['cy'])
  expect(s.devices).toEqual({ phone: 3, desktop: 1 })
  expect(s.actions).toEqual([{ action: 'button: Witness', path: '/cowitness/1', count: 1, members: 1, who: ['ada'] }])
  expect(s.byDay.map((d) => d.day)).toEqual(['2026-12-03', '2026-12-04'])
})

test('coming back to a tile after a long gap is a new open', () => {
  const s = summarizeUsage([
    ev({ kind: 'view', member: 'ada', at: '2026-12-04T08:00:00.000Z', path: '/deals', tile: 'deals' }),
    ev({ kind: 'view', member: 'ada', at: '2026-12-04T10:00:00.000Z', path: '/deals', tile: 'deals' }),
  ], { now })
  expect(s.tiles[0].opens).toBe(2)
})

test('durations read at a glance', () => {
  expect(formatDuration(0)).toBe('0 min')
  expect(formatDuration(30_000)).toBe('under a minute')
  expect(formatDuration(12 * 60_000)).toBe('12 min')
  expect(formatDuration(185 * 60_000)).toBe('3 h 5 min')
})
