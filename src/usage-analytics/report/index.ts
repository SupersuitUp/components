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
  /** Show the members' notice at the top. Default true. */
  notice?: boolean
}

export function UsageReport({ summary: s, hrefForDays, notice = true }: UsageReportProps): ReactNode {
  const parts: ReactNode[] = []
  if (notice) parts.push(h(UsageNotice, { key: 'notice' }))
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
          ].filter(Boolean).join(' · ')))))
    : empty('Nobody has used the app in this window yet.')))

  if (s.quiet.length) parts.push(section('Not seen in this window', h('p', { className: 'ua-quiet' }, s.quiet.map((m) => m.name).join(', '))))

  parts.push(section('Tiles', h(Fragment, null,
    s.neverOpened.length ? h('p', { className: 'ua-warn', 'data-never-opened': '' }, `Never opened: ${s.neverOpened.map((x) => x.label).join(', ')}`) : null,
    s.tiles.length
      ? h('ul', { className: 'ua-list' }, s.tiles.map((x) => h('li', { className: 'ua-item', key: x.id, 'data-unused': x.opens === 0 ? '' : undefined },
          h('div', { className: 'ua-item-head' }, h('span', { className: 'ua-name' }, x.label), h('span', { className: 'ua-when' }, x.lastAt ? `last ${whenText(x.lastAt, s.until)}` : 'never opened')),
          h('div', { className: 'ua-item-meta' }, [plural(x.opens, 'open'), plural(x.members, 'member'), plural(x.actions, 'action'), formatDuration(x.timeMs)].join(' · ')))))
      : empty('No tiles yet.'))))

  const maxDay = Math.max(1, ...s.byDay.map((d) => d.views))
  parts.push(section('Each day', s.byDay.length
    ? h('ol', { className: 'ua-days' }, s.byDay.map((d) => h('li', { className: 'ua-day', key: d.day, title: `${d.day}: ${plural(d.members, 'member')}, ${plural(d.views, 'screen')}, ${plural(d.actions, 'action')}` },
        h('span', { className: 'ua-day-label' }, d.day.slice(5)),
        h('span', { className: 'ua-bar', style: { width: `${Math.max(4, Math.round((d.views / maxDay) * 100))}%` } }),
        h('span', { className: 'ua-day-n' }, `${d.members} · ${d.views}`))))
    : empty('No use yet.')))

  parts.push(section('Busiest screens', s.pages.length
    ? h('ul', { className: 'ua-list' }, s.pages.slice(0, 12).map((p) => h('li', { className: 'ua-item', key: p.path },
        h('div', { className: 'ua-item-head' }, h('span', { className: 'ua-name ua-mono' }, p.path), h('span', { className: 'ua-when' }, plural(p.views, 'view'))),
        h('div', { className: 'ua-item-meta' }, `${plural(p.members, 'member')} · ${formatDuration(p.timeMs)}`))))
    : empty('No screens seen yet.')))

  parts.push(section('Most used buttons and forms', s.actions.length
    ? h('ul', { className: 'ua-list' }, s.actions.slice(0, 12).map((a) => h('li', { className: 'ua-item', key: `${a.action} ${a.path}` },
        h('div', { className: 'ua-item-head' }, h('span', { className: 'ua-name' }, a.action), h('span', { className: 'ua-when' }, `${n(a.count)}×`)),
        h('div', { className: 'ua-item-meta' }, `${a.path} · ${plural(a.members, 'member')}`))))
    : empty('No buttons pressed yet.')))

  return h('div', { className: 'ua-report', 'data-usage-report': '' }, ...parts)
}
