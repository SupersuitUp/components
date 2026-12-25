'use client'
// THE NOTIFICATIONS PAGE'S LIST (spec approved 2026-12-06 with the shared notification bell design): one row for each
// thread, grouped as Today and Earlier, with Mark all read and Show older. Built on the library's Row: the unread dot,
// the link or button, the name a screen reader hears. The app groups the notices and writes each sentence (names in
// bold); the list draws them, and never marks a row read: the app says when a row is unread. Inside the app shell on a
// desktop the rows take the row's `pane` look, because the app puts this list in the shell's list-detail layout.
import { Children, isValidElement, useId, type ElementType, type ReactNode } from 'react'
import { Row, RowList } from '../row/row.js'
import { Face } from '../face/face.js'
import { EmptyState } from '../empty-state/empty-state.js'
import { useShell } from '../page-header/shell-context.js'

export interface NoticeRow {
  id: string
  /** The person who did it: initials, or a photo. Drawn as the library's `Face` (2026-12-24), so import
   *  `face/styles.css` too. Its colour comes from `id` when the notice has one, else from `name`, else the initials. */
  avatar: ({ initials: string } | { src: string; alt?: string }) & { id?: string; name?: string }
  /** The tile's icon, in a small circle on the avatar. */
  tileIcon?: ReactNode
  /** The sentence, with the names bolded by the app ("<b>Ana</b> and <b>2 others</b> replied to your moment"). */
  sentence: ReactNode
  /** The sentence as plain text, for a screen reader. Default: the sentence's own text. */
  label?: string
  /** The second line ("Open to read their replies"). */
  detail?: string
  /** News addressed to this person: a small "For you" line. */
  forYou?: boolean
  /** When, in the app's own format ("12m", "Thu"). */
  when: string
  unread: boolean
  /** The app's door for this notice (`/n/<id>`). With it the row is a link; without it a button. */
  href?: string
}

export interface NoticeListWords {
  today: string
  earlier: string
  markAll: string
  showOlder: string
  forYou: string
  emptyTitle: string
  emptyLine: string
}
export const defaultNoticeListWords: NoticeListWords = {
  today: 'Today',
  earlier: 'Earlier',
  markAll: 'Mark all read',
  showOlder: 'Show older',
  forYou: 'For you',
  emptyTitle: 'Nothing here yet',
  emptyLine: 'When someone replies to you or shares something, it shows here.',
}

export interface NoticeListProps {
  groups: { today: NoticeRow[]; earlier: NoticeRow[] }
  /** A tap on a row. The app opens the thing and marks the thread read. */
  onOpen: (row: NoticeRow) => void
  onMarkAll: () => void
  onShowOlder?: () => void
  /** There are older rows to load: Show older is drawn. */
  hasOlder: boolean
  /** Drawn in place of the library's empty state when no row is in either section. */
  empty?: ReactNode
  /** Each person's colour by id (the face part's `faceTones` of everyone in the app), so a face here matches the
   *  same person everywhere else. Without it a face takes the colour of its own id. */
  tones?: Record<string, number>
  /** The open row's id, in a desktop list beside its detail. */
  selected?: string
  /** `card` on a phone, `pane` in a desktop list pane. Default: `pane` inside the app shell on a desktop, else `card`. */
  look?: 'card' | 'pane'
  /** The link component for rows with `href`, e.g. Next.js `Link`. Default `a`. */
  linkAs?: ElementType
  words?: Partial<NoticeListWords>
  className?: string
}

/** A notice's avatar as a face: the same circle, colour and letters the person has in the rest of the app. */
function avatarFace(a: NoticeRow['avatar'], tones?: Record<string, number>): ReactNode {
  const letters = 'initials' in a ? a.initials : undefined
  const who = a.id ?? a.name ?? letters ?? ('src' in a ? a.src : '')
  return <Face size={40} tone={tones?.[who]} person={{ id: who, name: a.name ?? letters ?? '', initials: letters, src: 'src' in a ? a.src : undefined }} />
}

/** A sentence's plain text, read through its markup. */
export function textOf(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return Children.toArray(node.props.children).map(textOf).join('')
  return ''
}

function Section({ id, title, rows, markAll, p, w, look }: {
  id: string; title: string; rows: NoticeRow[]; markAll: boolean; p: NoticeListProps; w: NoticeListWords; look: 'card' | 'pane'
}) {
  const headId = `ss-notices-${id}`
  return (
    <section className="ss-notices-section" aria-labelledby={headId}>
      <div className="ss-notices-headrow">
        <h2 id={headId} className="ss-notices-head">{title}</h2>
        {markAll && <button type="button" className="ss-notices-link" onClick={p.onMarkAll}>{w.markAll}</button>}
      </div>
      <RowList look={look}>
        {rows.map((r) => (
          <Row key={r.id}
            title={r.label ?? textOf(r.sentence)} titleContent={r.sentence}
            second={r.detail} note={r.forYou ? w.forYou : undefined}
            lead={{ face: avatarFace(r.avatar, p.tones), badge: r.tileIcon }}
            end={{ time: r.when }} unread={r.unread} selected={p.selected === r.id}
            href={r.href} linkAs={p.linkAs} onClick={() => p.onOpen(r)} />
        ))}
      </RowList>
    </section>
  )
}

export function NoticeList(p: NoticeListProps) {
  const w = { ...defaultNoticeListWords, ...p.words }
  const shell = useShell()
  const look = p.look ?? (shell.inShell && shell.desktop ? 'pane' : 'card')
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const { today, earlier } = p.groups
  const anyUnread = today.some((r) => r.unread) || earlier.some((r) => r.unread)
  const cls = ['ss-notices', p.className].filter(Boolean).join(' ')
  if (!today.length && !earlier.length) {
    return <div className={cls} data-look={look}>
      {p.empty ?? <EmptyState size={look === 'pane' ? 'pane' : 'full'} title={w.emptyTitle} line={w.emptyLine} />}
    </div>
  }
  return (
    <div className={cls} data-look={look}>
      {today.length > 0 && <Section id={`${uid}-today`} title={w.today} rows={today} markAll={anyUnread} p={p} w={w} look={look} />}
      {earlier.length > 0 && <Section id={`${uid}-earlier`} title={w.earlier} rows={earlier} markAll={anyUnread && !today.length} p={p} w={w} look={look} />}
      {p.hasOlder && p.onShowOlder && <button type="button" className="ss-notices-link ss-notices-older" onClick={p.onShowOlder}>{w.showOlder}</button>}
    </div>
  )
}
