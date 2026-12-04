// The usage event: what one signed-in person did in an app, and nothing they typed. Shared by the tracker (which
// sends it), the ingest (which cleans it and adds who and when) and the summary (which reads it back).
//
// WHAT IS KEPT. A screen was seen (`view`), how long it stayed in sight (`leave`, with `ms`), and that a control was
// used (`action`: a button pressed, a form sent, a search made), each with the page's path, the tile it belongs to,
// the device's kind (phone or desktop) and the time. The person is never taken from the phone: the ingest stamps the
// signed-in member from the server's own session.
//
// WHAT IS NEVER KEPT. A field's value, a search's words, a query string, a fragment. The tracker never reads an
// input's value, and `cleanEvent` drops the query and fragment of any path and refuses any field it does not know,
// so a later tracker that sends more is cut back to this shape on the server.

export const USAGE_KINDS = ['view', 'leave', 'action'] as const
export type UsageKind = (typeof USAGE_KINDS)[number]
export const USAGE_DEVICES = ['phone', 'desktop'] as const
export type UsageDevice = (typeof USAGE_DEVICES)[number]

/** One event as the tracker sends it. Every field is checked again on the server. */
export interface UsageEventIn {
  kind: UsageKind
  /** The page's path, no query and no fragment: `/cowitness`, `/deals/abc`. */
  path: string
  /** For `action`: what was used, a short name (`button: Save`, `form: reply`, `search`). Never what was typed. */
  action?: string
  /** For `leave`: how long the page was in sight, in milliseconds. */
  ms?: number
  device: UsageDevice
  /** When the browser saw it, as epoch milliseconds. The server keeps its own time beside it. */
  t?: number
}

/** One event as it is stored: the tracker's fields, cleaned, plus who and when from the server. */
export interface UsageEvent {
  kind: UsageKind
  path: string
  /** The tile the path belongs to, or null (the home, About, the Analytics screen itself). */
  tile: string | null
  action: string | null
  ms: number | null
  device: UsageDevice
  /** The member's key, from the server's session, never from the phone. */
  member: string
  role: string | null
  /** When the server received it, ISO 8601. */
  at: string
}

/** What every app tells its members, on its About page and on the Analytics screen (rule: members can see use is counted). */
export const USAGE_NOTICE =
  'This app counts how it is used, so its admins can make it better: which screens and tiles each member opens, for how long, which buttons they press, on a phone or a computer, and when. It never keeps what anyone types, searches for or writes.'

export const MAX_PATH = 200
export const MAX_ACTION = 60
/** A page in sight for longer than this is counted as this long (a tab left open overnight is not six hours of use). */
export const MAX_LEAVE_MS = 30 * 60_000
export const MAX_BATCH = 50

/** The path alone: no origin, no query, no fragment, at most MAX_PATH characters. Null when it is not a path. */
export function cleanPath(p: unknown): string | null {
  if (typeof p !== 'string') return null
  let s = p.trim()
  if (/^https?:\/\//i.test(s)) {
    try { s = new URL(s).pathname } catch { return null }
  }
  s = s.split(/[?#]/)[0]
  if (!s.startsWith('/')) return null
  // Control characters never belong in a path.
  if (/[\u0000-\u001f\u007f]/.test(s)) return null
  return s.slice(0, MAX_PATH)
}

/** A control's short name: one line, at most MAX_ACTION characters. */
export function cleanAction(a: unknown): string | null {
  if (typeof a !== 'string') return null
  const s = a.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()
  return s ? s.slice(0, MAX_ACTION) : null
}

/** The tile a path belongs to: the first whose prefix matches the path or a page under it. */
export function tileOfPath(path: string, tiles: readonly { id: string; paths: readonly string[] }[]): string | null {
  for (const t of tiles) {
    for (const p of t.paths) {
      if (p === '/' ? path === '/' : path === p || path.startsWith(p.endsWith('/') ? p : `${p}/`)) return t.id
    }
  }
  return null
}

export interface Who { member: string; role?: string | null }

/** One incoming event cleaned to the stored shape, or null when it cannot be one. `who` and `at` come from the server. */
export function cleanEvent(raw: unknown, who: Who, at: Date, tileOf: (path: string) => string | null = () => null): UsageEvent | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const kind = r.kind
  if (!(USAGE_KINDS as readonly unknown[]).includes(kind)) return null
  const path = cleanPath(r.path)
  if (!path) return null
  const device: UsageDevice = r.device === 'phone' ? 'phone' : 'desktop'
  let action: string | null = null
  let ms: number | null = null
  if (kind === 'action') {
    action = cleanAction(r.action)
    if (!action) return null
  }
  if (kind === 'leave') {
    const n = typeof r.ms === 'number' && Number.isFinite(r.ms) ? Math.round(r.ms) : NaN
    if (!(n >= 0)) return null
    ms = Math.min(n, MAX_LEAVE_MS)
  }
  if (!who.member) return null
  return { kind: kind as UsageKind, path, tile: tileOf(path), action, ms, device, member: who.member, role: who.role ?? null, at: at.toISOString() }
}

/** The device's kind from what the browser says about itself. A phone or a small tablet held like one is `phone`. */
export function deviceOf(userAgent: string, coarseNarrow = false): UsageDevice {
  if (/iPhone|iPod|Android.*Mobile|Mobile Safari|Windows Phone|Mobi/i.test(userAgent)) return 'phone'
  return coarseNarrow ? 'phone' : 'desktop'
}
