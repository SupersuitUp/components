'use client'
// THE RULES EVERY LOADING PIECE FOLLOWS (spec approved 2026-12-03, "The rules every piece follows"). One module, never
// a copy: the page loader, skeleton rows, busy button, step progress, slow and offline, and the working indicator all
// read their numbers here. The stylesheets cannot import a number, so test/loading/conformance.test.tsx checks that
// styles.css and page-loader.css use these same values.
//
// Also here: whether the device asks for less motion, and "has the drawing painted yet". The words of a page loader
// wait for its picture (the owner, 2026-12-03): they are in the page from the first frame for a screen reader, at
// opacity 0, and come into sight on the first frame the drawing paints, or after ART_WAIT_MS if it never does.
// Ported from Supertools' helm2/src/lib/page-loading.tsx (helm-template a59d32a2).
import { useEffect, useState, type RefObject } from 'react'

/** A wait with no words lasts at most this long. After it, every wait shows words. */
export const WORDLESS_MAX_MS = 1000
/** The words show alone after this long if the drawing never paints (a failed stylesheet). */
export const ART_WAIT_MS = 4000
/** The words fade in over this long, on the frame the drawing paints. */
export const WORDS_FADE_MS = 400
/** One band of light across words and skeletons: one loop, of which it travels for SHINE_TRAVEL and rests the rest. */
export const SHINE_MS = 3600
export const SHINE_TRAVEL = 0.7
/** With no answer by now, the words change and Try again shows. */
export const SLOW_MS = 8000
/** Try again by itself this often while away (and at once when the device comes back online). */
export const RETRY_MS = 15000
/** A busy host is asked again after this long, then every RETRY_MS. */
export const BUSY_RETRY_MS = 3000
/** A page the loader waited for fades in over this long. A page the device already had opens at once. */
export const ARRIVE_MS = 220
/** A busy button's working word holds at least this long, so a fast save reads as a word and not a flicker. */
export const BUSY_MIN_MS = 400
/** A step bar's fill eases to each new value over this long. */
export const FILL_MS = 300
/** One pass of the unknown-count segment. */
export const SLIDE_MS = 1400
/** Step progress tells a screen reader at most once in this long (and always at the end). */
export const ANNOUNCE_MS = 10000
/** One loop of the running mark's ring. */
export const RING_MS = 2000
/** The working indicator's elapsed time updates this often. */
export const ELAPSED_TICK_MS = 30000
/** A running job with no output for this long is quiet. */
export const QUIET_MS = 10 * 60000
/** One loop of each page loader drawing. The pen (option A of 2026-11-28) is retired and not shipped. */
export const DRAWING_LOOP_MS = { sheets: 5600, ink: 5200, letter: 6400 } as const

/** Skeleton bar widths, % of the text column: a fixed cycle, so a screenshot is the same every time. */
export const SKELETON_TITLE_WIDTHS = [62, 48, 70, 54, 40, 66, 58, 44] as const
export const SKELETON_SECOND_WIDTHS = [38, 52, 30, 46, 56, 34, 42, 50] as const
/** As many skeleton rows as fill the first screen, at most this many. */
export const SKELETON_MAX_ROWS = 8

export const motionReduced = (): boolean => {
  try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches } catch { return false }
}

/** 'still' when the device asks for less motion, read once when the part first draws. */
export function useMotion(): 'still' | 'moving' {
  const [still] = useState(motionReduced)
  return still ? 'still' : 'moving'
}

/** True once `ms` has passed while `active`; false again as soon as it is not active. */
export function useAfter(ms: number, active = true): boolean {
  const [done, setDone] = useState(false)
  useEffect(() => {
    setDone(false)
    if (!active) return
    const t = setTimeout(() => setDone(true), ms)
    return () => clearTimeout(t)
  }, [ms, active])
  return active && done
}

const clear = (c: string) => !c || c === 'transparent' || /rgba\([^)]*,\s*0(\.0+)?\)$/.test(c) || /\/\s*0(\.0+)?\)$/.test(c)

/** Whether any part of a drawing is on screen now: it has a size, it paints a colour, and it is not see-through. */
export function artPainted(art: Element): boolean {
  const view = art.ownerDocument.defaultView
  if (!view) return false
  for (const el of [art, ...art.querySelectorAll('*')]) {
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) continue
    const cs = view.getComputedStyle(el)
    const paints = !clear(cs.backgroundColor) || (!!cs.backgroundImage && cs.backgroundImage !== 'none')
      || (el instanceof view.SVGElement && ((!!cs.stroke && cs.stroke !== 'none') || (!!cs.fill && cs.fill !== 'none')))
    if (!paints || cs.visibility === 'hidden') continue
    let opacity = 1
    for (let n: Element | null = el; n; n = n === art ? null : n.parentElement) {
      const o = parseFloat(view.getComputedStyle(n).opacity)
      opacity *= Number.isNaN(o) ? 1 : o
    }
    if (opacity > 0.05) return true
  }
  return false
}

/** True from the first frame the drawing in `art` is on screen (or after ART_WAIT_MS if it never is), and from then on. */
export function useArtShown(art: RefObject<Element | null>, skip = false): boolean {
  const [shown, setShown] = useState(skip)
  useEffect(() => {
    if (shown) return
    if (skip) { setShown(true); return }
    let frame = 0
    const raf = globalThis.requestAnimationFrame ?? ((f: FrameRequestCallback) => setTimeout(() => f(0), 16) as unknown as number)
    const caf = globalThis.cancelAnimationFrame ?? ((id: number) => clearTimeout(id))
    const late = setTimeout(() => setShown(true), ART_WAIT_MS)
    const look = () => {
      if (art.current && artPainted(art.current)) { clearTimeout(late); setShown(true); return }
      frame = raf(look)
    }
    // Look once now: on a hydrated server page the stylesheets may already have brought the words in, and a frame
    // marked watched but not shown would blink them out.
    look()
    return () => { caf(frame); clearTimeout(late) }
  }, [shown, art, skip])
  return shown
}

/** One complete Pluma gesture and the interval between visible lines. */
export const QUILL_LOOP_MS = { write: 3600, fill: 4200, float: 4800, skim: 4500, lift: 4000, leaf: 5400 } as const
export const QUILL_MOTIONS = Object.keys(QUILL_LOOP_MS) as (keyof typeof QUILL_LOOP_MS)[]
export const QUILL_LINE_MS = 2400
