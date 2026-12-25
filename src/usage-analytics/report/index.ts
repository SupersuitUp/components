// @supersuit/components/usage-analytics/report: the Analytics screen's body and the notice members read. No hooks and
// no state, so a server component renders it straight from a summary:
//   import '@supersuit/components/usage-analytics/report/styles.css'
//   import { UsageReport, UsageNotice } from '@supersuit/components/usage-analytics/report'
//   <UsageReport summary={summary} hrefForDays={(d) => `/analytics?days=${d}`} />
// The screen is assembled from plain parts in the library's theme roles (--card, --foreground, --muted-foreground,
// --border, --accent-ink), so it wears the app's theme with no part of its own to approve.
import { createElement as h, Fragment, type ReactNode } from 'react'
import { USAGE_NOTICE } from '../events.js'
import { formatDuration, type UsageSummary } from '../summarize.js'

export { USAGE_NOTICE }

export const REPORT_WINDOWS = [7, 30, 90] as const

/** The line every member can read: the app counts its use, and never keeps what anyone types. */
export function UsageNotice({ className }: { className?: string } = {}): ReactNode {
  return h('p', { className: ['ua-notice', className].filter(Boolean).join(' '), 'data-usage-notice': '' }, USAGE_NOTICE)
}

const n = (x: number) => x.toLocaleString('en-US')
const plural = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`

/** "today", "yesterday", "3 days ago" or the date, counted from the summary's end, in UTC. */
export function whenText(iso: string | null, until: string): string {
  if (!iso) return 'never'
  const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))
  const diff = Math.round((day(until) - day(iso)) / 86_400_000)
  if (diff <= 0) return 'today'
  if (diff === 1) return 'yesterday'
  if (diff < 14) return `${diff} days ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

function section(title: string, children: ReactNode, key?: string): ReactNode {
  return h('section', { className: 'ua-section', 'aria-label': title, key: key ?? title }, h('h2', { className: 'ua-h2' }, title), children)
}
function stat(label: string, value: string): ReactNode {
  return h('div', { className: 'ua-stat', key: label }, h('span', { className: 'ua-stat-value' }, value), h('span', { className: 'ua-stat-label' }, label))
}
function empty(text: string): ReactNode {
  return h('p', { className: 'ua-empty' }, text)
}

export interface UsageReportProps {
  summary: UsageSummary
  /** The address of the same screen over another window, for the 7, 30 and 90 day switch. Omit to hide the switch. */
  hrefForDays?: (days: number) => string
  /** Show the members' notice under the report. Default true. */
  notice?: boolean
}

export function UsageReport({ summary: s, hrefForDays, notice = true }: UsageReportProps): ReactNode {
  const parts: ReactNode[] = []
  if (hrefForDays) {
    parts.push(h('nav', { className: 'ua-windows', 'aria-label': 'Window', key: 'windows' },
      REPORT_WINDOWS.map((d) => h('a', { key: d, href: hrefForDays(d), className: 'ua-window', 'aria-current': d === s.days ? 'page' : undefined }, `${d} days`))))
  }
  const t = s.totals
  const phone = s.devices.phone, desk = s.devices.desktop
  parts.push(section(`The last ${s.days} days`, h('div', { className: 'ua-stats' },
    stat('members active', `${n(t.members)} of ${n(t.membersOf)}`),
    stat('tile opens', n(t.opens)),
    stat('screens seen', n(t.views)),
    stat('buttons and forms', n(t.actions)),
    stat('time in the app', formatDuration(t.timeMs)),
    stat('on a phone', phone + desk ? `${Math.round((phone / (phone + desk)) * 100)}%` : '0%'),
  )))

  parts.push(section('Who used what', s.members.length
    ? h('ul', { className: 'ua-list' }, s.members.map((m) => h('li', { className: 'ua-item', key: m.key },
        h('div', { className: 'ua-item-head' }, h('span', { className: 'ua-name' }, m.name), h('span', { className: 'ua-when' }, `last ${whenText(m.lastAt, s.until)}`)),
        h('div', { className: 'ua-item-meta' },
          [plural(m.days, 'day'), plural(m.views, 'screen'), plural(m.actions, 'action'), formatDuration(m.timeMs),
            m.topTile ? `most in ${m.topTile}` : null,
            m.devices.phone && m.devices.desktop ? 'phone and computer' : m.devices.phone ? 'phone' : 'computer',
          ].filter(Boolean).join(', ')))))
    : empty('Nobody has used the app in this window yet.')))

  if (s.quiet.length) parts.push(section('Not seen in this window', h('p', { className: 'ua-quiet' }, s.quiet.map((m) => m.name).join(', '))))

  parts.push(section('Tiles', h(Fragment, null,
    s.deleteCandidates.length ? h('p', { className: 'ua-warn', 'data-delete-candidates': '' }, `Candidates to delete, nobody opened them in 30 days: ${s.deleteCandidates.map((x) => x.label).join(', ')}`) : null,
    s.neverOpened.length && s.days !== 30 ? h('p', { className: 'ua-warn', 'data-never-opened': '' }, `Never opened: ${s.neverOpened.map((x) => x.label).join(', ')}`) : null,
    s.tiles.length
      ? h('ul', { className: 'ua-list' }, s.tiles.map((x) => h('li', { className: 'ua-item', key: x.id, 'data-unused': x.opens === 0 ? '' : undefined },
          h('div', { className: 'ua-item-head' }, h('span', { className: 'ua-name' }, x.label), h('span', { className: 'ua-when' }, x.lastAt ? `last ${whenText(x.lastAt, s.until)}` : 'never opened')),
          h('div', { className: 'ua-item-meta' }, [plural(x.opens, 'open'), plural(x.members, 'member'), plural(x.actions, 'action'), formatDuration(x.timeMs)].join(', ')))))
      : empty('No tiles yet.'))))

  const maxDay = Math.max(1, ...s.byDay.map((d) => d.views))
  parts.push(section('Each day: people, and screens seen', s.byDay.length
    ? h('ol', { className: 'ua-days' }, s.byDay.map((d) => h('li', { className: 'ua-day', key: d.day, title: `${d.day}: ${plural(d.members, 'member')}, ${plural(d.views, 'screen')}, ${plural(d.actions, 'action')}` },
        h('span', { className: 'ua-day-label' }, d.day.slice(5)),
        h('span', { className: 'ua-bar', style: { width: `${Math.max(4, Math.round((d.views / maxDay) * 100))}%` } }),
        h('span', { className: 'ua-day-n' }, `${plural(d.members, 'person', 'people')}, ${n(d.views)}`))))
    : empty('No use yet.')))

  parts.push(section('Busiest screens', s.pages.length
    ? h('ul', { className: 'ua-list' }, s.pages.slice(0, 12).map((p) => h('li', { className: 'ua-item', key: p.path },
        h('div', { className: 'ua-item-head' }, h('span', { className: 'ua-name ua-mono' }, p.path), h('span', { className: 'ua-when' }, plural(p.views, 'view'))),
        h('div', { className: 'ua-item-meta' }, `${plural(p.members, 'member')}, ${formatDuration(p.timeMs)}`))))
    : empty('No screens seen yet.')))

  parts.push(section('Most used buttons and forms', s.actions.length
    ? h('ul', { className: 'ua-list' }, s.actions.slice(0, 12).map((a) => h('li', { className: 'ua-item', key: `${a.action} ${a.path}` },
        h('div', { className: 'ua-item-head' }, h('span', { className: 'ua-name' }, a.action), h('span', { className: 'ua-when' }, `${n(a.count)}×`)),
        h('div', { className: 'ua-item-meta' }, `${a.path}, ${plural(a.members, 'member')}`))))
    : empty('No buttons pressed yet.')))

  // What the counts are and are not, under the counts: a person comes here for the numbers.
  if (notice) parts.push(h(UsageNotice, { key: 'notice' }))
  return h('div', { className: 'ua-report', 'data-usage-report': '' }, ...parts)
}

/** One tile in a person's Most used row: the app's own icon and name, and whether they pinned it. */
export interface MostUsedItem { id: string; name: string; href: string; icon?: ReactNode; pinned: boolean }

export interface MostUsedRowProps {
  items: readonly MostUsedItem[]
  /** Where the person pins and unpins tiles. Omit to hide the link. */
  editHref?: string
  /** The app's link component (Next.js `Link`), so a tap is a client navigation. Default a plain anchor. */
  linkAs?: (props: { href: string; className?: string; children?: ReactNode; 'aria-label'?: string }) => ReactNode
  title?: string
  className?: string
}

/** The Most used row at the top of a home: worked out weekly from the person's own use, pinned tiles first (marked),
 *  above the tile grid, which keeps its fixed order. Draws nothing when there is nothing to show yet. */
export function MostUsedRow({ items, editHref, linkAs, title = 'Most used', className }: MostUsedRowProps): ReactNode {
  if (!items.length && !editHref) return null
  const link = (href: string, cls: string, children: ReactNode, label?: string) =>
    linkAs ? h(linkAs, { href, className: cls, 'aria-label': label }, children) : h('a', { href, className: cls, 'aria-label': label }, children)
  return h('section', { className: ['ua-most', className].filter(Boolean).join(' '), 'aria-label': title, 'data-most-used': '' },
    h('div', { className: 'ua-most-head' }, h('h2', { className: 'ua-most-title' }, title), editHref ? link(editHref, 'ua-most-edit', 'Pin', 'Pin tiles to Most used') : null),
    items.length
      ? h('ul', { className: 'ua-most-row' }, items.map((t) => h('li', { key: t.id, className: 'ua-most-item', 'data-pinned': t.pinned ? '' : undefined },
          link(t.href, 'ua-most-link', h(Fragment, null,
            h('span', { className: 'ua-most-icon', 'aria-hidden': true }, t.icon ?? t.name.charAt(0)),
            h('span', { className: 'ua-most-name' }, t.name),
            t.pinned ? h('span', { className: 'ua-most-pin' }, 'Pinned') : null)))))
      : h('p', { className: 'ua-most-empty' }, 'Your most used tiles show here after a week of use.'))
}

export interface UsageControlsProps {
  /** Whether recording is on now (`UsageSettings.get()`). */
  recording: boolean
  /** The control door's address (`createUsageControl`). */
  action: string
  className?: string
}

/** The owners' controls on the Analytics screen: switch recording off or on, and delete all usage data (with a
 *  confirmation box). Plain forms, so they work with no script. */
export function UsageControls({ recording, action, className }: UsageControlsProps): ReactNode {
  return h('section', { className: ['ua-controls', className].filter(Boolean).join(' '), 'aria-label': 'Your usage data', 'data-usage-controls': '' },
    h('h2', { className: 'ua-h' }, 'Your usage data'),
    h('p', { className: 'ua-controls-state' }, recording ? 'Recording is on.' : 'Recording is off. Nothing new is kept.'),
    h('form', { method: 'post', action, className: 'ua-controls-form' },
      h('input', { type: 'hidden', name: 'do', value: recording ? 'pause' : 'resume' }),
      h('button', { type: 'submit', className: 'ua-controls-button' }, recording ? 'Switch recording off' : 'Switch recording on')),
    h('form', { method: 'post', action, className: 'ua-controls-form' },
      h('input', { type: 'hidden', name: 'do', value: 'delete' }),
      h('label', { className: 'ua-controls-confirm' }, h('input', { type: 'checkbox', name: 'confirm', value: 'delete', required: true }), ' Yes, delete all usage data'),
      h('button', { type: 'submit', className: 'ua-controls-button ua-controls-delete' }, 'Delete all usage data')))
}
