'use client'
import { memo, useEffect, useId, useRef, useState } from 'react'
import type { PageLoaderProps } from './page-loader.js'
import { quillMark as mark } from './quill-mark.js'
import { laptop, laptopDefs, sheets } from './quill-laptop.js'
import { QUILL_READING_LINES, quillLine, type QuillText } from './quill-lines.js'
import { QUILL_LINE_MS, type QUILL_LOOP_MS, useArtShown, useMotion } from './timing.js'
import { WaitWords } from './wait.js'

export type QuillMotion = keyof typeof QUILL_LOOP_MS
/** The default gesture: Lift, picked by the owner on 2026-12-14 (spec section 7). */
export const DEFAULT_QUILL_MOTION: QuillMotion = 'lift'
export interface QuillLoaderProps extends Omit<PageLoaderProps, 'drawing' | 'words'> {
  /** Default `lift`. The other five stay as named options. */
  motion?: QuillMotion
  size?: 'page' | 'inline'
  lines?: readonly QuillText[]
  seed?: number
  /** Pin the visible and spoken line for the whole wait. */
  words?: string
}

function isReading(motion: QuillMotion): motion is keyof typeof sheets {
  return Object.hasOwn(sheets, motion)
}

// Only generated SVG literals go into the markup. All app copy stays in React text nodes.
function artwork(id: string, motion: QuillMotion) {
  const vane = [...mark.left, ...mark.right]
  const parts = vane.map((path, i) =>
    `<g class="ss-q-part" style="--i:${i % 6}">${path}</g>`).join('')
  const shine = motion === 'fill' || motion === 'float' || motion === 'lift'
  const defs = mark.gradients.join('') + mark.mask + (shine ? `
    <clipPath id="vane">${vane.join('')}</clipPath>
    <linearGradient id="glint" x2="0" y2="1">
      <stop stop-color="white" stop-opacity="0"/><stop offset=".55" stop-color="white" stop-opacity=".58"/>
      <stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient>` : '')
  const sweep = shine ? `<g clip-path="url(#vane)"><rect class="ss-q-shine" x="-60" y="0" width="190" height="112" fill="url(#glint)"/></g>` : ''
  // The kit places (1.5,68) at (215.2184,612.2133). Put that point at the motion origin.
  const pen = `<g class="ss-q-pen">
    <g transform="translate(-215.2184 -612.2133)"><g mask="url(#lm)"><g transform="${mark.transform}">
      ${parts}${sweep}${mark.shaft}${mark.nib}
    </g></g></g>
    ${motion === 'float' ? '<circle class="ss-q-drop" r="10" fill="#B98A47"/>' : ''}
  </g>`
  if (isReading(motion)) {
    return `<defs>${defs}${laptopDefs}</defs>${laptop}${sheets[motion]}${pen}`
      .replace(/(id="|url\(#)/g, prefix => prefix + id)
  }
  // Each streak arrives at the centre of its pair of vanes.
  const streaks = motion !== 'fill' ? [] : mark.right.map((_, i) => {
    const x = [81, 128, 167, 205, 236, 274][i]
    const y = [-78, -131, -188, -246, -310, -375][i]
    const start = [-110, 385, -25, 430, 84, 392][i]
    const colour = mark.gradients[i].match(/offset="1" stop-color="(#[A-F0-9]+)"/i)?.[1]
    return `<path class="ss-q-streak" style="--i:${i}" d="M${start} -554 C${start} ${y-70} ${x-25} ${y-95} ${x} ${y}"
      fill="none" stroke="${colour}" stroke-width="10" stroke-linecap="round" pathLength="100"/>`
  })
  const effect = motion === 'write'
    ? '<path class="ss-q-ink" d="M-114 2 C-52 5 45 -115 0 -88 C-30 -70 -88 44 -8 0 C29 -21 67 -69 46 -61 C23 -52 -17 34 55 0 C92 -18 117 -31 166 -24" fill="none" stroke="#B98A47" stroke-width="8" stroke-linecap="round"/>'
    : motion === 'fill' ? streaks.join('')
    : '<ellipse class="ss-q-ring" cx="0" cy="63" rx="94" ry="15" stroke="#B98A47" stroke-width="5" fill="none"/>'
  const drawing = motion === 'float' ? `<g class="ss-q-bob">${pen}</g>` : pen
  return `<defs>${defs}</defs><g transform="translate(175 600)">${effect}${drawing}</g>`
    .replace(/(id="|url\(#)/g, prefix => prefix + id)
}

const Art = memo(function Art({ motion }: { motion: QuillMotion }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, c => '_' + c.charCodeAt(0) + '_')
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 650 700"
    dangerouslySetInnerHTML={{ __html: artwork(`q-${id}-`, motion) }} />
})

// The dots never start a row of their own: they share one unbroken piece with the last word.
function Line({ text }: { text: string }) {
  const cut = text.lastIndexOf(' ') + 1
  return <>{text.slice(0, cut)}<span className="ss-q-end">{text.slice(cut)}<span className="ss-q-dots" aria-hidden="true"><i /><i /><i /></span></span></>
}

function Caption(p: QuillLoaderProps & { moving: boolean }) {
  const [turn, setTurn] = useState(0)
  const [reduced, setReduced] = useState(false)
  const rotate = p.moving && !reduced && p.words == null && p.lines?.length !== 1
  useEffect(() => {
    if (!p.moving) return
    const media = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(!!media?.matches)
    media?.addEventListener?.('change', update)
    return () => media?.removeEventListener?.('change', update)
  }, [p.moving])
  useEffect(() => {
    if (!rotate) return
    const timer = setInterval(() => setTurn(t => t + 1), QUILL_LINE_MS)
    return () => clearInterval(timer)
  }, [rotate])
  const reading = isReading(p.motion ?? DEFAULT_QUILL_MOTION)
  const lines = p.lines ?? (reading ? QUILL_READING_LINES : undefined)
  const host = p.host ?? (reading ? 'your computer' : undefined)
  const text = (i: number) => (p.words ?? quillLine(i, p.seed, host, lines).text).replace(/[.…]+$/, '')
  const current = rotate ? turn : 0
  return <>
    <span className="ss-q-status" role="status" aria-live="polite">{text(0)}</span>
    <span className="ss-q-copy" aria-hidden="true">
      {(current ? [current - 1, current] : [0]).map(i =>
        <span key={i} data-phase={i !== current ? 'out' : current ? 'in' : 'first'}>
          <Line text={text(i)} />
        </span>)}
    </span>
  </>
}

function Waiting(p: QuillLoaderProps) {
  const preference = useMotion()
  const motion = p.wait === 'away' || p.wait === 'offline' ? 'still' : preference
  const art = useRef<HTMLDivElement>(null)
  const shown = useArtShown(art, motion === 'still')
  const [watched, setWatched] = useState(false)
  useEffect(() => setWatched(true), [])
  const size = p.size ?? 'page'
  const gesture = p.motion ?? DEFAULT_QUILL_MOTION
  const wordSize = size === 'page' ? 'page' : 'line'
  return <div className={['ss-quill', p.className].filter(Boolean).join(' ')} data-size={size} data-quill={gesture} data-motion={motion}>
    <div className="ss-q-art" ref={art} aria-busy="true"><Art motion={gesture} /></div>
    {p.wait && p.wait !== 'waiting'
      ? <WaitWords own="" wait={p.wait} host={p.host} device={p.device} late={p.late} onRetry={p.onRetry}
          words={p.labels} motion={motion} size={wordSize} shown />
      : <div className="ss-load-words" data-size={wordSize} data-motion={motion} data-shown={shown} data-watch={watched ? '' : undefined}>
          <Caption {...p} moving={motion === 'moving'} />
        </div>}
  </div>
}

export function QuillLoader(p: QuillLoaderProps) {
  const waited = useRef(!p.loaded)
  if (p.loaded) return waited.current ? <div className="ss-load-arrive">{p.children}</div> : <>{p.children}</>
  waited.current = true
  return <Waiting {...p} />
}

export function QuillLine(p: Omit<QuillLoaderProps, 'size'>) {
  return <QuillLoader {...p} size="inline" />
}
