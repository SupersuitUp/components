'use client'
// PIECE 2, SKELETON ROWS (spec approved 2026-12-03): placeholders that match the library's Row exactly while a list is
// on its way (People, Recurrents, Meetings). Every height is the Row's, so when the real rows take the same places
// nothing moves, and they replace the skeleton with no fade, so a fast list does not blink.
// The bar widths are a fixed cycle (timing.ts), never random, so a screenshot is the same every time.
// The words line ("Opening your people.") is a status region from the first frame, in sight after 1 s, so no wait
// goes past 1 s without words. Each skeleton row is aria-hidden, so a screen reader hears no empty rows.
// The shine is the words' own keyframes, on every bar in step. Away and offline keep the skeleton, still.
import { type CSSProperties } from 'react'
import { SKELETON_MAX_ROWS, SKELETON_SECOND_WIDTHS, SKELETON_TITLE_WIDTHS, WORDLESS_MAX_MS, useAfter, useMotion } from './timing.js'
import { WaitWords, type WaitWordsProps } from './wait.js'

export interface SkeletonRowsProps extends Pick<WaitWordsProps, 'wait' | 'host' | 'device' | 'late' | 'onRetry'> {
  /** The words shown after 1 s: "Opening your people." */
  words: string
  /** The real rows' lead: `avatar` (circles, as People and Meetings use) or `icon` (squares). None by default. */
  lead?: 'avatar' | 'icon'
  /** The real rows' end item: a `time` bar or a `count` circle. */
  end?: 'time' | 'count'
  /** How many rows fill the first screen. At most 8; default 8. */
  count?: number
  /** `card` (default): the phone's card list. `pane`: a desktop list pane, edge to edge, on the background. */
  look?: 'card' | 'pane'
  labels?: WaitWordsProps['words']
  className?: string
}

export function SkeletonRows(p: SkeletonRowsProps) {
  const motion = useMotion()
  const late = useAfter(WORDLESS_MAX_MS)
  const n = Math.max(1, Math.min(SKELETON_MAX_ROWS, p.count ?? SKELETON_MAX_ROWS))
  const stopped = p.wait === 'away' || p.wait === 'offline'
  return (
    <div className={['ss-skel', p.className].filter(Boolean).join(' ')}>
      <WaitWords own={p.words} size="line" shown={late} motion={motion} wait={p.wait} host={p.host} device={p.device} late={p.late} onRetry={p.onRetry} words={p.labels} />
      <ul className="ss-skel-rows" data-look={p.look ?? 'card'} data-lead={p.lead ? '' : undefined} data-motion={stopped ? 'still' : motion} aria-busy="true">
        {Array.from({ length: n }, (_, i) => (
          <li key={i} className="ss-skel-row" aria-hidden="true">
            {p.lead && <span className="ss-skel-lead ss-skel-bar" data-lead={p.lead} />}
            <span className="ss-skel-text">
              <span className="ss-skel-title"><i className="ss-skel-bar" style={{ '--w': `${SKELETON_TITLE_WIDTHS[i]}%` } as CSSProperties} /></span>
              <span className="ss-skel-second"><i className="ss-skel-bar" style={{ '--w': `${SKELETON_SECOND_WIDTHS[i]}%` } as CSSProperties} /></span>
            </span>
            {p.end && <span className="ss-skel-end ss-skel-bar" data-end={p.end} />}
          </li>
        ))}
      </ul>
    </div>
  )
}
