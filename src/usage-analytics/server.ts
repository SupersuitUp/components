// The server half: the door the tracker posts to, and where the events are kept. First party: every event goes to
// the app's own database, through a store the app hands in. No outside service is called, and nothing here needs one.
import { cleanEvent, MAX_BATCH, type UsageEvent, type Who } from './events.js'

/** Where an app keeps its usage events. `firestoreUsageStore` and `memoryUsageStore` are the two shipped. */
export interface UsageStore {
  add(events: readonly UsageEvent[]): Promise<void>
  /** Events at or after `since`, oldest first, at most `limit`. */
  read(o: { since: Date; limit?: number }): Promise<UsageEvent[]>
  /** Delete every kept event; answers how many went. The owners' delete on the Analytics screen calls it. */
  clear?(): Promise<number>
}

/** How long a stored event is meant to live; `expireAt` carries it so a database TTL policy can delete it. */
export const USAGE_KEEP_DAYS = 400
export const DEFAULT_READ_LIMIT = 20_000

export interface IngestOptions {
  store: UsageStore
  /** The signed-in member behind this request, from the app's own session cookie. Null answers 401 and keeps nothing. */
  identify(req: Request): Promise<Who | null>
  /** The tile a path belongs to. */
  tileOf?(path: string): string | null
  /** False while the app's owners have switched recording off (`UsageSettings`): the door then answers 204 and keeps nothing. */
  recording?(): Promise<boolean>
  now?(): Date
}

/**
 * The route handler the tracker posts to (`POST /api/usage` in a Next.js app):
 *   export const POST = createUsageIngest({ store, identify })
 * Answers 204 when it kept the batch, 401 for a visitor who is not a member, 400 for a body that is not a batch.
 * A batch over MAX_BATCH events keeps the first MAX_BATCH. An event that is not one is dropped, never stored.
 */
export function createUsageIngest(o: IngestOptions): (req: Request) => Promise<Response> {
  const now = o.now ?? (() => new Date())
  return async (req: Request) => {
    if (req.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } })
    const who = await o.identify(req)
    if (!who?.member) return new Response(null, { status: 401 })
    if (o.recording && !(await o.recording())) return new Response(null, { status: 204 })
    let body: unknown
    try { body = JSON.parse(await req.text()) } catch { return new Response(null, { status: 400 }) }
    const raw = Array.isArray(body) ? body : body && typeof body === 'object' ? (body as { events?: unknown }).events : null
    if (!Array.isArray(raw)) return new Response(null, { status: 400 })
    const at = now()
    const events = raw.slice(0, MAX_BATCH).map((e) => cleanEvent(e, who, at, o.tileOf)).filter((e): e is UsageEvent => e !== null)
    if (events.length) await o.store.add(events)
    return new Response(null, { status: 204 })
  }
}

/** The part of a Firestore handle the store uses (firebase-admin's `Firestore`, or a test double of it). */
export interface FirestoreLike {
  collection(path: string): {
    doc(): { id: string }
    limit(n: number): { get(): Promise<{ docs: { ref: unknown }[] }> }
    where(field: string, op: '>=', value: string): { orderBy(field: string, dir?: 'asc' | 'desc'): { limit(n: number): { get(): Promise<{ docs: { data(): unknown }[] }> } } }
  }
  batch(): { set(ref: unknown, data: Record<string, unknown>): unknown; delete(ref: unknown): unknown; commit(): Promise<unknown> }
}

/**
 * The events in one Firestore collection of the app's own project, one document per event:
 *   firestoreUsageStore(getAdminDb(), 'continents/acme/usage_events')
 * Each document carries `expireAt` (USAGE_KEEP_DAYS after it was kept), for a TTL policy on that field.
 */
export function firestoreUsageStore(db: FirestoreLike, collection: string): UsageStore {
  return {
    async add(events) {
      for (let i = 0; i < events.length; i += 400) {
        const batch = db.batch()
        for (const e of events.slice(i, i + 400)) {
          const expireAt = new Date(new Date(e.at).getTime() + USAGE_KEEP_DAYS * 86_400_000)
          batch.set(db.collection(collection).doc(), { ...e, expireAt })
        }
        await batch.commit()
      }
    },
    async read({ since, limit = DEFAULT_READ_LIMIT }) {
      const snap = await db.collection(collection).where('at', '>=', since.toISOString()).orderBy('at', 'asc').limit(limit).get()
      return snap.docs.map((d) => toEvent(d.data())).filter((e): e is UsageEvent => e !== null)
    },
    async clear() {
      let gone = 0
      for (;;) {
        const snap = await db.collection(collection).limit(400).get()
        if (!snap.docs.length) return gone
        const batch = db.batch()
        for (const d of snap.docs) batch.delete(d.ref)
        await batch.commit()
        gone += snap.docs.length
      }
    },
  }
}

/** Events held in memory: for tests, and for an app's demo mode. */
export function memoryUsageStore(initial: readonly UsageEvent[] = []): UsageStore & { events: UsageEvent[] } {
  const events = [...initial]
  return {
    events,
    async add(es) { events.push(...es) },
    async clear() { return events.splice(0, events.length).length },
    async read({ since, limit = DEFAULT_READ_LIMIT }) {
      const s = since.toISOString()
      return events.filter((e) => e.at >= s).sort((a, b) => (a.at < b.at ? -1 : 1)).slice(0, limit)
    },
  }
}

function toEvent(d: unknown): UsageEvent | null {
  if (!d || typeof d !== 'object') return null
  const r = d as Record<string, unknown>
  if (typeof r.member !== 'string' || typeof r.at !== 'string' || typeof r.path !== 'string') return null
  if (r.kind !== 'view' && r.kind !== 'leave' && r.kind !== 'action') return null
  return {
    kind: r.kind,
    path: r.path,
    tile: typeof r.tile === 'string' ? r.tile : null,
    action: typeof r.action === 'string' ? r.action : null,
    ms: typeof r.ms === 'number' ? r.ms : null,
    device: r.device === 'phone' ? 'phone' : 'desktop',
    member: r.member,
    role: typeof r.role === 'string' ? r.role : null,
    at: r.at,
  }
}
