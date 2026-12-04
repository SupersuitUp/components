// "Most used": the row at the top of each person's home, worked out from their OWN usage over the last 30 days and
// recomputed once a week, never live, so the row does not shuffle under their thumb. The tile grid below it keeps its
// fixed order. A tile the person pinned holds its place at the front of the row, in the order they pinned it, and never
// moves; the rest of the row is their most opened tiles from the last weekly ranking.
//
// One record per member: `{ ranked, computedAt, pinned }`. `ranked` is rebuilt when it is MOST_USED_REFRESH_DAYS old;
// `pinned` changes the moment the person pins or unpins, and is laid over the ranking when the row is drawn.
import type { UsageEvent } from './events.js'

export const MOST_USED_DAYS = 30
export const MOST_USED_REFRESH_DAYS = 7
export const MOST_USED_LIMIT = 4
/** A tile nobody has opened in this many days is a candidate to delete, on the admins' Analytics screen. */
export const STALE_DAYS = 30

export interface MostUsedRecord {
  /** The member's tiles, most opened first, as of `computedAt`. */
  ranked: string[]
  /** ISO time of the last ranking, or null before the first. */
  computedAt: string | null
  /** The tiles the member pinned, in the order they pinned them. */
  pinned: string[]
}

export interface MostUsedStore {
  get(member: string): Promise<MostUsedRecord | null>
  set(member: string, record: MostUsedRecord): Promise<void>
}

const day = 86_400_000

/** How many times the member came into each tile from somewhere else in the last `days`, as [tile, opens], most first;
 *  ties keep the app's fixed tile order. Only `tiles` count, so a retired or hidden tile never ranks. */
export function rankTiles(events: readonly UsageEvent[], member: string, tiles: readonly string[], now: Date, days = MOST_USED_DAYS, gapMs = 30 * 60_000): [string, number][] {
  const since = new Date(now.getTime() - days * day).toISOString()
  const until = now.toISOString()
  const opens = new Map<string, number>()
  let prev: { tile: string | null; at: number } | null = null
  const mine = events.filter((e) => e.member === member && e.kind === 'view' && e.at >= since && e.at <= until).slice().sort((a, b) => (a.at < b.at ? -1 : 1))
  for (const e of mine) {
    const at = new Date(e.at).getTime()
    if (e.tile && tiles.includes(e.tile) && (!prev || prev.tile !== e.tile || at - prev.at > gapMs)) opens.set(e.tile, (opens.get(e.tile) ?? 0) + 1)
    prev = { tile: e.tile, at }
  }
  return tiles.filter((t) => opens.has(t)).map((t) => [t, opens.get(t)!] as [string, number]).sort((a, b) => b[1] - a[1] || tiles.indexOf(a[0]) - tiles.indexOf(b[0]))
}

/** True when the ranking is missing or MOST_USED_REFRESH_DAYS old. */
export function needsRanking(r: MostUsedRecord | null, now: Date, refreshDays = MOST_USED_REFRESH_DAYS): boolean {
  return !r?.computedAt || now.getTime() - new Date(r.computedAt).getTime() >= refreshDays * day
}

/** The row: pinned tiles first in pin order, then the ranking, only tiles the person can see, at most `limit`
 *  (pinned tiles are never cut to make room). */
export function mostUsedRow(r: MostUsedRecord | null, visible: readonly string[], limit = MOST_USED_LIMIT): { tile: string; pinned: boolean }[] {
  const pinned = (r?.pinned ?? []).filter((t, i, all) => visible.includes(t) && all.indexOf(t) === i)
  const rest = (r?.ranked ?? []).filter((t) => visible.includes(t) && !pinned.includes(t)).slice(0, Math.max(0, limit - pinned.length))
  return [...pinned.map((tile) => ({ tile, pinned: true })), ...rest.map((tile) => ({ tile, pinned: false }))]
}

export interface MostUsedOptions {
  member: string
  /** The tiles this person sees, in the app's fixed order. */
  tiles: readonly string[]
  store: MostUsedStore
  /** Reads the usage events since a time (the app's UsageStore.read). Called only when the weekly ranking is due. */
  readEvents(since: Date): Promise<readonly UsageEvent[]>
  now?: Date
  limit?: number
}

/** The member's Most used row, re-ranking from their own last 30 days when the weekly ranking is due (and saving it),
 *  otherwise from the saved ranking with no read of the events. */
export async function resolveMostUsed(o: MostUsedOptions): Promise<{ row: { tile: string; pinned: boolean }[]; record: MostUsedRecord; ranked: boolean }> {
  const now = o.now ?? new Date()
  let record = await o.store.get(o.member)
  let ranked = false
  if (needsRanking(record, now)) {
    const events = await o.readEvents(new Date(now.getTime() - MOST_USED_DAYS * day))
    record = { ranked: rankTiles(events, o.member, o.tiles, now).map(([t]) => t), computedAt: now.toISOString(), pinned: record?.pinned ?? [] }
    await o.store.set(o.member, record)
    ranked = true
  }
  return { row: mostUsedRow(record, o.tiles, o.limit), record: record!, ranked }
}

/** Pin a tile (to the end of the pinned list) or unpin it; the weekly ranking is left as it is. */
export async function setPinned(store: MostUsedStore, member: string, tile: string, pinned: boolean): Promise<MostUsedRecord> {
  const r = (await store.get(member)) ?? { ranked: [], computedAt: null, pinned: [] }
  const without = r.pinned.filter((t) => t !== tile)
  const next = { ...r, pinned: pinned ? [...without, tile] : without }
  await store.set(member, next)
  return next
}

/** Tiles nobody opened (no view at all) in the last `days`: the Analytics screen's candidates to delete. */
export function staleTiles<T extends { id: string }>(events: readonly UsageEvent[], tiles: readonly T[], now: Date, days = STALE_DAYS): T[] {
  const since = new Date(now.getTime() - days * day).toISOString()
  const seen = new Set(events.filter((e) => e.kind === 'view' && e.tile && e.at >= since && e.at <= now.toISOString()).map((e) => e.tile))
  return tiles.filter((t) => !seen.has(t.id))
}

/** The part of a Firestore handle the Most used store uses. */
export interface FirestoreDocsLike {
  collection(path: string): { doc(id: string): { get(): Promise<{ exists: boolean; data(): unknown }>; set(data: Record<string, unknown>): Promise<unknown> } }
}

/** One document per member in a collection of the app's own Firestore: `firestoreMostUsedStore(db, 'continents/acme/most_used')`. */
export function firestoreMostUsedStore(db: FirestoreDocsLike, collection: string): MostUsedStore {
  return {
    async get(member) {
      const s = await db.collection(collection).doc(member).get()
      return s.exists ? toRecord(s.data()) : null
    },
    async set(member, r) { await db.collection(collection).doc(member).set({ ranked: r.ranked, computedAt: r.computedAt, pinned: r.pinned }) },
  }
}

export function memoryMostUsedStore(initial: Record<string, MostUsedRecord> = {}): MostUsedStore & { records: Record<string, MostUsedRecord> } {
  const records = { ...initial }
  return { records, async get(m) { return records[m] ?? null }, async set(m, r) { records[m] = r } }
}

function toRecord(d: unknown): MostUsedRecord | null {
  if (!d || typeof d !== 'object') return null
  const r = d as Record<string, unknown>
  const list = (x: unknown) => (Array.isArray(x) ? x.filter((t): t is string => typeof t === 'string') : [])
  return { ranked: list(r.ranked), computedAt: typeof r.computedAt === 'string' ? r.computedAt : null, pinned: list(r.pinned) }
}
