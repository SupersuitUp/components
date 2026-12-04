// The door and the stores (src/usage-analytics/server.ts) and the event's cleaning (events.ts): who comes from the
// server, never the phone; nothing typed is kept; a stranger keeps nothing.
import { cleanEvent, cleanPath, createUsageIngest, deviceOf, firestoreUsageStore, memoryUsageStore, MAX_BATCH, MAX_LEAVE_MS, tileOfPath, type FirestoreLike } from '../../src/usage-analytics/index.js'

const at = new Date('2026-12-04T10:00:00.000Z')
const post = (body: unknown) => new Request('https://app.test/api/usage', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })
const tiles = [{ id: 'cowitness', paths: ['/cowitness'] }, { id: 'deals', paths: ['/deals'] }]

describe('cleanEvent', () => {
  test('keeps the path alone, never the query or the fragment', () => {
    expect(cleanPath('/deals/abc?q=secret#x')).toBe('/deals/abc')
    expect(cleanPath('https://app.test/search?q=my%20words')).toBe('/search')
    expect(cleanPath('deals')).toBeNull()
  })
  test('stamps the member and the time from the server, and drops fields it does not know', () => {
    const e = cleanEvent({ kind: 'view', path: '/deals/1?x=1', device: 'phone', member: 'mallory', value: 'typed words', t: 1 }, { member: 'ada', role: 'admin' }, at, (p) => tileOfPath(p, tiles))
    expect(e).toEqual({ kind: 'view', path: '/deals/1', tile: 'deals', action: null, ms: null, device: 'phone', member: 'ada', role: 'admin', at: at.toISOString() })
  })
  test('an action needs a name; a leave needs a time, capped', () => {
    expect(cleanEvent({ kind: 'action', path: '/', device: 'desktop' }, { member: 'ada' }, at)).toBeNull()
    expect(cleanEvent({ kind: 'action', path: '/', action: '  button:\n Save  ', device: 'desktop' }, { member: 'ada' }, at)?.action).toBe('button: Save')
    expect(cleanEvent({ kind: 'leave', path: '/', device: 'desktop' }, { member: 'ada' }, at)).toBeNull()
    expect(cleanEvent({ kind: 'leave', path: '/', ms: 9e9, device: 'desktop' }, { member: 'ada' }, at)?.ms).toBe(MAX_LEAVE_MS)
    expect(cleanEvent({ kind: 'typed', path: '/', device: 'desktop' }, { member: 'ada' }, at)).toBeNull()
  })
  test('the tile of a path matches its prefix or a page under it, never a longer word', () => {
    expect(tileOfPath('/cowitness', tiles)).toBe('cowitness')
    expect(tileOfPath('/cowitness/1', tiles)).toBe('cowitness')
    expect(tileOfPath('/cowitnesses', tiles)).toBeNull()
  })
  test('a phone is a phone', () => {
    expect(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148')).toBe('phone')
    expect(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('desktop')
    expect(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', true)).toBe('phone')
  })
})

describe('createUsageIngest', () => {
  test('keeps a member\'s batch as that member, and answers 204', async () => {
    const store = memoryUsageStore()
    const door = createUsageIngest({ store, identify: async () => ({ member: 'ada', role: 'admin' }), tileOf: (p) => tileOfPath(p, tiles), now: () => at })
    const r = await door(post({ events: [{ kind: 'view', path: '/cowitness', device: 'phone' }, { kind: 'bogus' }] }))
    expect(r.status).toBe(204)
    expect(store.events).toHaveLength(1)
    expect(store.events[0]).toMatchObject({ member: 'ada', tile: 'cowitness', device: 'phone' })
  })
  test('a visitor who is not a member keeps nothing (401)', async () => {
    const store = memoryUsageStore()
    const r = await createUsageIngest({ store, identify: async () => null })(post({ events: [{ kind: 'view', path: '/', device: 'phone' }] }))
    expect(r.status).toBe(401)
    expect(store.events).toHaveLength(0)
  })
  test('a body that is not a batch is a 400; a GET is a 405; a long batch keeps the first MAX_BATCH', async () => {
    const store = memoryUsageStore()
    const door = createUsageIngest({ store, identify: async () => ({ member: 'ada' }) })
    expect((await door(post('not json'))).status).toBe(400)
    expect((await door(post({ nope: 1 }))).status).toBe(400)
    expect((await door(new Request('https://app.test/api/usage'))).status).toBe(405)
    await door(post(Array.from({ length: MAX_BATCH + 10 }, () => ({ kind: 'view', path: '/', device: 'desktop' }))))
    expect(store.events).toHaveLength(MAX_BATCH)
  })
})

describe('firestoreUsageStore', () => {
  test('writes one document per event with expireAt, and reads them back oldest first', async () => {
    const docs: Record<string, unknown>[] = []
    let query: unknown[] = []
    const db: FirestoreLike = {
      collection: (path) => ({
        doc: () => ({ id: `${path}/${docs.length}` }),
        where: (f, op, v) => { query = [f, op, v]; return { orderBy: () => ({ limit: () => ({ get: async () => ({ docs: docs.map((d) => ({ data: () => d })) }) }) }) } },
      }),
      batch: () => { const staged: Record<string, unknown>[] = []; return { set: (_r, d) => staged.push(d), commit: async () => { docs.push(...staged) } } },
    }
    const store = firestoreUsageStore(db, 'continents/acme/usage_events')
    const e = cleanEvent({ kind: 'view', path: '/', device: 'phone' }, { member: 'ada' }, at)!
    await store.add([e])
    expect(docs[0].expireAt).toBeInstanceOf(Date)
    expect((await store.read({ since: new Date(0) }))[0]).toEqual(e)
    expect(query).toEqual(['at', '>=', new Date(0).toISOString()])
  })
})
