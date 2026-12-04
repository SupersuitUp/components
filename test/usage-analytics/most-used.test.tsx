// "Most used" (src/usage-analytics/most-used.ts and MostUsedRow): each person's own top tiles over 30 days, re-ranked
// once a week and never live, pinned tiles first and never moved, and the tiles nobody opened in 30 days named as
// candidates to delete.
import { render, screen } from '@testing-library/react'
import {
  rankTiles, needsRanking, mostUsedRow, resolveMostUsed, setPinned, staleTiles, memoryMostUsedStore, firestoreMostUsedStore,
  summarizeUsage, type UsageEvent, type FirestoreDocsLike,
} from '../../src/usage-analytics/index.js'
import { MostUsedRow, UsageReport } from '../../src/usage-analytics/report/index.js'

const now = new Date('2026-12-04T12:00:00.000Z')
const TILES = ['usage', 'cowitness', 'deals', 'sheets', 'artifacts']
const view = (member: string, tile: string, daysAgo: number, hour = 9): UsageEvent => ({
  kind: 'view', path: `/${tile}`, tile, action: null, ms: null, device: 'phone', member, role: 'admin',
  at: new Date(now.getTime() - daysAgo * 86_400_000 + (hour - 12) * 3_600_000).toISOString(),
})

test('ranks a person\'s own tile opens over the last 30 days, most first, ties in the fixed order', () => {
  const ev = [view('ada', 'deals', 1), view('ada', 'deals', 2), view('ada', 'sheets', 3), view('ada', 'cowitness', 4), view('bo', 'usage', 1), view('bo', 'usage', 2), view('ada', 'usage', 40)]
  expect(rankTiles(ev, 'ada', TILES, now)).toEqual([['deals', 2], ['cowitness', 1], ['sheets', 1]])
})

test('the row puts pinned tiles first, in pin order, and never cuts one; only tiles the person sees', () => {
  const r = { ranked: ['deals', 'sheets', 'cowitness', 'usage'], computedAt: now.toISOString(), pinned: ['artifacts', 'sheets'] }
  expect(mostUsedRow(r, TILES, 4)).toEqual([
    { tile: 'artifacts', pinned: true }, { tile: 'sheets', pinned: true }, { tile: 'deals', pinned: false }, { tile: 'cowitness', pinned: false },
  ])
  expect(mostUsedRow(r, ['sheets', 'deals'], 4).map((x) => x.tile)).toEqual(['sheets', 'deals'])
})

test('re-ranks once a week, never live: a fresh ranking is reused without reading the events', async () => {
  const store = memoryMostUsedStore()
  let reads = 0
  const readEvents = async () => { reads++; return [view('ada', 'deals', 1), view('ada', 'sheets', 2), view('ada', 'sheets', 3)] }
  const first = await resolveMostUsed({ member: 'ada', tiles: TILES, store, readEvents, now })
  expect(first.ranked).toBe(true)
  expect(first.row.map((x) => x.tile)).toEqual(['sheets', 'deals'])
  const sixDays = new Date(now.getTime() + 6 * 86_400_000)
  const again = await resolveMostUsed({ member: 'ada', tiles: TILES, store, readEvents: async () => { reads++; return [view('ada', 'usage', 0)] }, now: sixDays })
  expect(again.ranked).toBe(false)
  expect(again.row.map((x) => x.tile)).toEqual(['sheets', 'deals'])
  expect(reads).toBe(1)
  expect(needsRanking(store.records.ada, new Date(now.getTime() + 7 * 86_400_000))).toBe(true)
})

test('pinning holds a tile at the front at once, and the weekly ranking is left alone', async () => {
  const store = memoryMostUsedStore({ ada: { ranked: ['deals', 'sheets'], computedAt: now.toISOString(), pinned: [] } })
  await setPinned(store, 'ada', 'usage', true)
  const r = await resolveMostUsed({ member: 'ada', tiles: TILES, store, readEvents: async () => { throw new Error('not due') }, now })
  expect(r.row).toEqual([{ tile: 'usage', pinned: true }, { tile: 'deals', pinned: false }, { tile: 'sheets', pinned: false }])
  await setPinned(store, 'ada', 'usage', false)
  expect(store.records.ada).toEqual({ ranked: ['deals', 'sheets'], computedAt: now.toISOString(), pinned: [] })
})

test('a tile nobody opened in 30 days is a candidate to delete, on the summary and the Analytics screen', () => {
  const tiles = TILES.map((id) => ({ id, label: id.toUpperCase() }))
  const ev = [view('ada', 'deals', 1), view('bo', 'sheets', 29), view('ada', 'cowitness', 31)]
  expect(staleTiles(ev, tiles, now).map((t) => t.id)).toEqual(['usage', 'cowitness', 'artifacts'])
  const s = summarizeUsage(ev, { now, days: 7, tiles })
  expect(s.deleteCandidates.map((t) => t.id)).toEqual(['usage', 'cowitness', 'artifacts'])
  render(<UsageReport summary={s} notice={false} />)
  expect(screen.getByText(/Candidates to delete, nobody opened them in 30 days: USAGE, COWITNESS, ARTIFACTS/)).toBeInTheDocument()
})

test('the row draws pinned tiles marked, links each tile, and says what it is before there is any use', () => {
  const { rerender } = render(<MostUsedRow editHref="/pins" items={[{ id: 'deals', name: 'Deals', href: '/deals', pinned: true }, { id: 'sheets', name: 'Board', href: '/sheets', pinned: false }]} />)
  expect(screen.getByRole('region', { name: 'Most used' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Deals/ })).toHaveAttribute('href', '/deals')
  expect(screen.getByText('Pinned')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Pin tiles to Most used' })).toHaveAttribute('href', '/pins')
  rerender(<MostUsedRow items={[]} editHref="/pins" />)
  expect(screen.getByText('Your most used tiles show here after a week of use.')).toBeInTheDocument()
})

test('the Firestore store keeps one document per member', async () => {
  const docs = new Map<string, Record<string, unknown>>()
  const db: FirestoreDocsLike = { collection: (c) => ({ doc: (id) => ({ get: async () => ({ exists: docs.has(`${c}/${id}`), data: () => docs.get(`${c}/${id}`) }), set: async (d) => { docs.set(`${c}/${id}`, d) } }) }) }
  const store = firestoreMostUsedStore(db, 'continents/acme/most_used')
  expect(await store.get('ada')).toBeNull()
  await store.set('ada', { ranked: ['deals'], computedAt: now.toISOString(), pinned: ['usage'] })
  expect(await store.get('ada')).toEqual({ ranked: ['deals'], computedAt: now.toISOString(), pinned: ['usage'] })
})
