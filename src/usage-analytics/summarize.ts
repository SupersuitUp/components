// The Analytics screen's numbers, from stored usage events. Pure: the same events give the same summary, so the
// screen, the app's command line and a test all read the same thing.
import type { UsageDevice, UsageEvent } from './events.js'
import { staleTiles, STALE_DAYS } from './most-used.js'

/** A tile the app has, so a tile nobody opened is still named. */
export interface SummaryTile { id: string; label: string }
/** A member the app has, so a member who never came is still named. */
export interface SummaryMember { key: string; name: string; role?: string | null }

export interface MemberUsage {
  key: string
  name: string
  role: string | null
  views: number
  actions: number
  /** Time with a page in sight, in milliseconds. */
  timeMs: number
  /** The distinct days (UTC) they used the app. */
  days: number
  firstAt: string | null
  lastAt: string | null
  devices: Record<UsageDevice, number>
  /** Their most opened tile's label, or null. */
  topTile: string | null
}
export interface TileUsage {
  id: string
  label: string
  /** Times a member came into the tile from somewhere else. */
  opens: number
  views: number
  actions: number
  timeMs: number
  members: number
  lastAt: string | null
}
/** `who`: the keys of the members counted in `members`, so a screen that joins rows never counts a person twice. */
export interface PageUsage { path: string; views: number; timeMs: number; members: number; who?: string[] }
export interface ActionUsage { action: string; path: string; count: number; members: number; who?: string[] }
export interface DayUsage { day: string; views: number; actions: number; members: number }

export interface UsageSummary {
  since: string
  until: string
  days: number
  totals: { views: number; actions: number; timeMs: number; members: number; membersOf: number; opens: number }
  devices: Record<UsageDevice, number>
  members: MemberUsage[]
  /** Members of the app who used nothing in the window. */
  quiet: SummaryMember[]
  tiles: TileUsage[]
  /** Tiles no one opened in the window. */
  neverOpened: SummaryTile[]
  /** Tiles no one opened in the last STALE_DAYS (30) days, whatever the window: candidates to delete. Needs the
   *  events of those days, so an app reads at least 30 days. */
  deleteCandidates: SummaryTile[]
  pages: PageUsage[]
  actions: ActionUsage[]
  byDay: DayUsage[]
}

export interface SummarizeOptions {
  tiles?: readonly SummaryTile[]
  members?: readonly SummaryMember[]
  /** The window's end. Default now. */
  now?: Date
  /** The window's length in days. Default 30. */
  days?: number
  /** A visit to another tile within this long counts as moving on; longer, and coming back is a new open. Default 30 minutes. */
  sessionGapMs?: number
}

const dayOf = (iso: string) => iso.slice(0, 10)
const nameFor = (key: string) => (key ? key.charAt(0).toUpperCase() + key.slice(1) : key)

export function summarizeUsage(events: readonly UsageEvent[], o: SummarizeOptions = {}): UsageSummary {
  const until = o.now ?? new Date()
  const days = o.days ?? 30
  const since = new Date(until.getTime() - days * 86_400_000)
  const gap = o.sessionGapMs ?? 30 * 60_000
  const inWindow = events
    .filter((e) => e.at >= since.toISOString() && e.at <= until.toISOString())
    .slice()
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))

  const tileLabel = new Map((o.tiles ?? []).map((t) => [t.id, t.label]))
  const knownMembers = new Map((o.members ?? []).map((m) => [m.key, m]))

  const members = new Map<string, MemberUsage & { _days: Set<string>; _tiles: Map<string, number> }>()
  const tiles = new Map<string, TileUsage & { _members: Set<string> }>()
  const pages = new Map<string, PageUsage & { _members: Set<string> }>()
  const actions = new Map<string, ActionUsage & { _members: Set<string> }>()
  const byDay = new Map<string, DayUsage & { _members: Set<string> }>()
  const devices: Record<UsageDevice, number> = { phone: 0, desktop: 0 }
  const lastView = new Map<string, { tile: string | null; at: number }>()
  let opens = 0

  const member = (e: UsageEvent) => {
    let m = members.get(e.member)
    if (!m) {
      const k = knownMembers.get(e.member)
      m = { key: e.member, name: k?.name ?? nameFor(e.member), role: k?.role ?? e.role ?? null, views: 0, actions: 0, timeMs: 0, days: 0, firstAt: null, lastAt: null, devices: { phone: 0, desktop: 0 }, topTile: null, _days: new Set(), _tiles: new Map() }
      members.set(e.member, m)
    }
    return m
  }
  const tile = (id: string) => {
    let t = tiles.get(id)
    if (!t) { t = { id, label: tileLabel.get(id) ?? nameFor(id), opens: 0, views: 0, actions: 0, timeMs: 0, members: 0, lastAt: null, _members: new Set() }; tiles.set(id, t) }
    return t
  }
  const page = (path: string) => {
    let p = pages.get(path)
    if (!p) { p = { path, views: 0, timeMs: 0, members: 0, _members: new Set() }; pages.set(path, p) }
    return p
  }
  const day = (d: string) => {
    let x = byDay.get(d)
    if (!x) { x = { day: d, views: 0, actions: 0, members: 0, _members: new Set() }; byDay.set(d, x) }
    return x
  }

  for (const e of inWindow) {
    const m = member(e)
    m.firstAt ??= e.at
    m.lastAt = e.at
    m._days.add(dayOf(e.at))
    const d = day(dayOf(e.at))
    d._members.add(e.member)
    if (e.kind === 'view') {
      m.views++
      m.devices[e.device]++
      devices[e.device]++
      d.views++
      const p = page(e.path)
      p.views++
      p._members.add(e.member)
      const t = new Date(e.at).getTime()
      const prev = lastView.get(e.member)
      if (e.tile) {
        const tu = tile(e.tile)
        tu.views++
        tu._members.add(e.member)
        tu.lastAt = e.at
        const isOpen = !prev || prev.tile !== e.tile || t - prev.at > gap
        if (isOpen) { tu.opens++; opens++; m._tiles.set(e.tile, (m._tiles.get(e.tile) ?? 0) + 1) }
      }
      lastView.set(e.member, { tile: e.tile, at: t })
    } else if (e.kind === 'leave') {
      const ms = e.ms ?? 0
      m.timeMs += ms
      page(e.path).timeMs += ms
      if (e.tile) tile(e.tile).timeMs += ms
    } else {
      m.actions++
      d.actions++
      if (e.tile) { const tu = tile(e.tile); tu.actions++; tu._members.add(e.member); tu.lastAt = e.at }
      const key = `${e.action}\u0000${e.path}`
      let a = actions.get(key)
      if (!a) { a = { action: e.action ?? '', path: e.path, count: 0, members: 0, _members: new Set() }; actions.set(key, a) }
      a.count++
      a._members.add(e.member)
    }
  }

  for (const t of o.tiles ?? []) tile(t.id)

  const memberList: MemberUsage[] = [...members.values()].map(({ _days, _tiles, ...m }) => {
    const top = [..._tiles.entries()].sort((a, b) => b[1] - a[1])[0]
    return { ...m, days: _days.size, topTile: top ? tileLabel.get(top[0]) ?? nameFor(top[0]) : null }
  }).sort((a, b) => b.views + b.actions - (a.views + a.actions) || a.name.localeCompare(b.name))
  const tileList: TileUsage[] = [...tiles.values()].map(({ _members, ...t }) => ({ ...t, members: _members.size }))
    .sort((a, b) => b.opens - a.opens || a.label.localeCompare(b.label))
  const quiet = (o.members ?? []).filter((m) => !members.has(m.key))
  const neverOpened = tileList.filter((t) => t.opens === 0 && t.views === 0).map((t) => ({ id: t.id, label: t.label }))
  return {
    since: since.toISOString(),
    until: until.toISOString(),
    days,
    totals: {
      views: memberList.reduce((n, m) => n + m.views, 0),
      actions: memberList.reduce((n, m) => n + m.actions, 0),
      timeMs: memberList.reduce((n, m) => n + m.timeMs, 0),
      members: memberList.length,
      membersOf: Math.max(o.members?.length ?? 0, memberList.length),
      opens,
    },
    devices,
    members: memberList,
    quiet,
    tiles: tileList,
    neverOpened,
    deleteCandidates: staleTiles(events, o.tiles ?? [], until, STALE_DAYS).map((t) => ({ id: t.id, label: t.label })),
    pages: [...pages.values()].map(({ _members, ...p }) => ({ ...p, members: _members.size, who: [..._members] })).sort((a, b) => b.views - a.views || a.path.localeCompare(b.path)),
    actions: [...actions.values()].map(({ _members, ...a }) => ({ ...a, members: _members.size, who: [..._members] })).sort((a, b) => b.count - a.count || a.action.localeCompare(b.action)),
    byDay: [...byDay.values()].map(({ _members, ...d }) => ({ ...d, members: _members.size })).sort((a, b) => a.day.localeCompare(b.day)),
  }
}

/** A duration in words a person reads at a glance: `under a minute`, `12 min`, `3 h 5 min`. */
export function formatDuration(ms: number): string {
  if (ms < 60_000) return ms <= 0 ? '0 min' : 'under a minute'
  const min = Math.round(ms / 60_000)
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const rest = min % 60
  return rest ? `${h} h ${rest} min` : `${h} h`
}
