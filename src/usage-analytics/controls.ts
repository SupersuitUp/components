// The owners' controls: the app's admins own its usage data. They switch recording off and on, and delete every kept
// event, from the Analytics screen. Recording starts on; with it off the door (`createUsageIngest({ recording })`)
// keeps nothing. Each change records who made it and when.
//
//   // app/api/usage/controls/route.ts
//   export const POST = createUsageControl({ store, settings, authorize: adminOnly, back: '/analytics' })
//   // the Analytics screen
//   <UsageControls recording={(await settings.get()).recording} action="/api/usage/controls" />
import type { Who } from './events.js'
import type { UsageStore } from './server.js'

export interface UsageSettingsRecord {
  recording: boolean
  /** ISO time of the last change, or null when nobody has changed it. */
  changedAt: string | null
  /** The member who made the last change. */
  changedBy: string | null
}

export interface UsageSettings {
  get(): Promise<UsageSettingsRecord>
  set(r: UsageSettingsRecord): Promise<void>
}

const ON: UsageSettingsRecord = { recording: true, changedAt: null, changedBy: null }

export function memoryUsageSettings(initial: Partial<UsageSettingsRecord> = {}): UsageSettings {
  let r = { ...ON, ...initial }
  return { async get() { return { ...r } }, async set(n) { r = { ...n } } }
}

/** The part of a Firestore handle the settings use. */
export interface FirestoreDocLike {
  doc(path: string): { get(): Promise<{ exists: boolean; data(): unknown }>; set(data: Record<string, unknown>): Promise<unknown> }
}

/** One document of the app's own Firestore: `firestoreUsageSettings(db, 'continents/acme/usage_settings/recording')`. */
export function firestoreUsageSettings(db: FirestoreDocLike, path: string): UsageSettings {
  return {
    async get() {
      const s = await db.doc(path).get()
      const d = (s.exists ? s.data() : null) as Record<string, unknown> | null
      if (!d) return { ...ON }
      return { recording: d.recording !== false, changedAt: typeof d.changedAt === 'string' ? d.changedAt : null, changedBy: typeof d.changedBy === 'string' ? d.changedBy : null }
    },
    async set(r) { await db.doc(path).set({ recording: r.recording, changedAt: r.changedAt, changedBy: r.changedBy }) },
  }
}

export interface ControlOptions {
  store: UsageStore
  settings: UsageSettings
  /** The admin behind this request, or null for anyone else (who then changes nothing: 403). */
  authorize(req: Request): Promise<Who | null>
  /** Where the form returns to (303), relative to the request's own address. */
  back: string
  now?(): Date
}

/** The form door: `do=pause`, `do=resume`, or `do=delete` with `confirm=delete`. */
export function createUsageControl(o: ControlOptions): (req: Request) => Promise<Response> {
  const now = o.now ?? (() => new Date())
  return async (req: Request) => {
    if (req.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } })
    const who = await o.authorize(req)
    if (!who?.member) return new Response(null, { status: 403 })
    let f: URLSearchParams
    try { f = new URLSearchParams(await req.text()) } catch { return new Response(null, { status: 400 }) }
    const act = f.get('do')
    if (act === 'pause' || act === 'resume') {
      await o.settings.set({ recording: act === 'resume', changedAt: now().toISOString(), changedBy: who.member })
    } else if (act === 'delete' && f.get('confirm') === 'delete') {
      if (!o.store.clear) return new Response(null, { status: 501 })
      await o.store.clear()
    } else {
      return new Response(null, { status: 400 })
    }
    return new Response(null, { status: 303, headers: { location: new URL(o.back, req.url).toString() } })
  }
}
