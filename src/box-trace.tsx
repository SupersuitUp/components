'use client'
// THE BOX TRACE: while a mic drawn as a rounded square is opening, or the words are being written down, a
// short gradient comet runs around the mic's own edge (asked for 2026-11-29: "a beautiful, animated, maybe
// gradient, snaking around the rounded square", and then "around just the microphone"). It draws round
// whatever element holds it.
//
// Nothing here rotates: a turning square swings its corners outside the mic and across the box's edge. The
// comet is a dash on a rounded rectangle the size of its holder, moved along the edge by its dash offset, so
// it follows the corners at one speed on every side. Each layer of the tail is its own shade, fading from a
// quiet tail into the bright head. Lengths are measured in pixels from the box (a ResizeObserver), never with
// `pathLength`, so the dash is the same in Safari and Chrome. With reduced motion the whole edge is drawn still.
//
// Colours come from the theme: --vf-trace-tail and --vf-trace-head for the computer answering, and
// --vf-trace-rec-tail and --vf-trace-rec-head while the microphone is opening.
import { useEffect, useRef, useState } from 'react'

export type TraceTone = 'on' | 'rec'

/** The length of a rounded rectangle's edge. */
export function roundedRectPerimeter(w: number, h: number, r: number): number {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  return 2 * (w - 2 * rr) + 2 * (h - 2 * rr) + 2 * Math.PI * rr
}

/** The comet: TAIL_STEPS thin layers that all end at the same head, each shorter than the last and a step nearer
 *  the head's colour; then a soft glow and a bright tip. `mix` is how far a layer has moved from the tail's shade
 *  to the head's (0..1). `len` is its dash length in px, never more than half the edge. */
export const TAIL_STEPS = 9
export function cometLayers(perimeter: number) {
  const comet = Math.min(Math.max(perimeter * 0.3, 60), 280, perimeter / 2)
  const tail = Array.from({ length: TAIL_STEPS }, (_, i) => ({ len: comet * (1 - i / TAIL_STEPS), opacity: 0.15, width: 2.5, mix: i / (TAIL_STEPS - 1) }))
  return [...tail, { len: comet * 0.22, opacity: 0.3, width: 5, mix: 1 }, { len: comet * 0.1, opacity: 1, width: 3, mix: 1 }]
    .map((l) => ({ ...l, len: Math.min(l.len, perimeter / 2) }))
}

/** One lap, in ms: the same speed on a short box and a long one, held between 1.4 s and 2.6 s. */
export function lapMs(perimeter: number): number {
  return Math.round(Math.min(Math.max((perimeter / 520) * 1000, 1400), 2600))
}

const SHADES: Record<TraceTone, { tail: string; head: string }> = {
  on: { tail: 'var(--vf-trace-tail, #22324A)', head: 'var(--vf-trace-head, #58E1D1)' },
  rec: { tail: 'var(--vf-trace-rec-tail, #2B3B50)', head: 'var(--vf-trace-rec-head, #DE6152)' },
}
const shade = (tone: TraceTone, mix: number) => {
  const { tail, head } = SHADES[tone]
  return mix <= 0 ? tail : mix >= 1 ? head : `color-mix(in srgb, ${head} ${Math.round(mix * 100)}%, ${tail})`
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function BoxTrace({ tone }: { tone: TraceTone }) {
  const holder = useRef<HTMLSpanElement>(null)
  const [size, setSize] = useState<{ w: number; h: number; r: number } | null>(null)

  useEffect(() => {
    const box = holder.current?.parentElement
    if (!box) return
    const read = () => {
      const w = box.clientWidth, h = box.clientHeight
      const r = parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0
      setSize((s) => (s && s.w === w && s.h === h && s.r === r ? s : { w, h, r }))
    }
    read()
    if (typeof ResizeObserver !== 'function') return
    const ro = new ResizeObserver(read)
    ro.observe(box)
    return () => ro.disconnect()
  }, [])

  // The widest layer (the glow, 5 px) sits wholly inside the box: its centre line is 2.5 px in from the edge.
  const inset = 2.5
  const w = size ? Math.max(0, size.w - inset * 2) : 0
  const h = size ? Math.max(0, size.h - inset * 2) : 0
  const r = size ? Math.max(0, Math.min(size.r - inset, w / 2, h / 2)) : 0
  const perimeter = roundedRectPerimeter(w, h, r)
  const still = reducedMotion()
  const layers = still ? [{ len: perimeter, opacity: 0.9, width: 2.5, mix: 0.6 }] : cometLayers(perimeter)

  useEffect(() => {
    if (still || !perimeter) return
    const svg = holder.current?.querySelector('svg')
    if (!svg) return
    const anims = [...svg.querySelectorAll<SVGRectElement>('rect[data-layer]')].flatMap((el) => {
      if (typeof el.animate !== 'function') return []
      const len = Number(el.dataset.len)
      return [el.animate([{ strokeDashoffset: `${len}px` }, { strokeDashoffset: `${len - perimeter}px` }], { duration: lapMs(perimeter), iterations: Infinity, easing: 'linear' })]
    })
    return () => anims.forEach((a) => a.cancel())
  }, [perimeter, still, layers.length])

  return (
    <span ref={holder} data-box-trace="" data-tone={tone} aria-hidden="true"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: 'inherit' }}>
      {size && perimeter > 0 ? (
        <svg width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {layers.map((l, i) => (
            <rect key={i} data-layer="" data-len={l.len} x={inset} y={inset} width={w} height={h} rx={r} ry={r} fill="none"
              stroke={shade(tone, l.mix)} strokeWidth={l.width} strokeLinecap="round" opacity={l.opacity}
              style={{ strokeDasharray: still ? 'none' : `${l.len}px ${perimeter - l.len}px`, strokeDashoffset: `${l.len}px` }} />
          ))}
        </svg>
      ) : null}
    </span>
  )
}
