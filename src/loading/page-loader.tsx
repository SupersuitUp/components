'use client'
// PIECE 1, THE PAGE LOADER (spec approved 2026-12-03): a drawing in the shape of a page, with one line of words under
// it, while a whole page is on its way. Three drawings, ported from Supertools' golden loaders (helm-template
// a59d32a2, helm2/src/golden/{sheets,ink,letter}-loading and the review's wide flat sheet):
//   sheets (the default): three sheets drop onto a stack and the top one lays out the page's lines;
//   ink: each line of a page-shaped skeleton fills with ink, left to right, with a nib at the tip;
//   letter: a letter folded in three, with a feather seal, opens in two folds, rests open, and folds again.
// The pen (option A of 2026-11-28) is retired and not shipped.
//
// The words are a role="status" region from the first frame, at opacity 0 until the drawing paints (or 4 s), so a
// screen reader hears them before they are seen. With no script (a cold load's server-drawn placeholder, which React
// never hydrates) the stylesheets bring them in with the drawing (SupersuitUp/components#3). Reduced motion: the finished picture, still, and the words at once.
// The loader reads its own width (page-loader.css): from 36rem one flat sheet, from 56rem a centred 42rem column.
// LoaderLine is the line size: the words alone, with the shine, for a section inside a screen.
// When `loaded` turns true the page replaces the loader and fades in over 220 ms; a page that was loaded from the
// first draw opens at once. Focus never moves to the loader.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { useArtShown, useMotion } from './timing.js'
import { WaitWords, type WaitWordsProps } from './wait.js'

export const DRAWINGS = ['sheets', 'ink', 'letter'] as const
export type Drawing = (typeof DRAWINGS)[number]

type LineKind = 'title' | 'title2' | 'badge' | 'heading' | 'gap'
/** The top sheet's lines: each line's kind, width and when it lays itself out (seconds into the loop). */
export const SHEET_LINES: { kind?: LineKind; width?: string; delay: number }[] = [
  { kind: 'title', width: '86%', delay: 0.3 },
  { kind: 'title2', width: '54%', delay: 0.38 },
  { kind: 'badge', delay: 0.46 },
  { kind: 'gap', width: '100%', delay: 0.54 },
  { width: '95%', delay: 0.6 },
  { width: '99%', delay: 0.66 },
  { width: '60%', delay: 0.72 },
  { kind: 'heading', width: '46%', delay: 0.8 },
  { width: '100%', delay: 0.86 },
  { width: '88%', delay: 0.92 },
  { width: '68%', delay: 0.98 },
]
const SHEETS = [{ n: 1, d: 0 }, { n: 2, d: 0.14 }, { n: 3, d: 0.28 }]

/** The ink skeleton's lines: kind, width and when its stroke starts (seconds into the loop). */
export const INK_LINES: { kind: 'title' | 'title2' | 'badge' | 'text' | 'heading'; width?: string; delay: number; gap?: boolean }[] = [
  { kind: 'title', width: '88%', delay: 0 },
  { kind: 'title2', width: '56%', delay: 0.25 },
  { kind: 'badge', delay: 0.45 },
  { kind: 'text', width: '100%', delay: 0.6, gap: true },
  { kind: 'text', width: '96%', delay: 0.8 },
  { kind: 'text', width: '99%', delay: 1 },
  { kind: 'text', width: '62%', delay: 1.2 },
  { kind: 'heading', width: '48%', delay: 1.4 },
  { kind: 'text', width: '100%', delay: 1.6 },
  { kind: 'text', width: '91%', delay: 1.8 },
  { kind: 'text', width: '70%', delay: 2 },
]

type LetterLine = { kind?: 'title' | 'title2' | 'badge' | 'heading'; width?: string; style?: CSSProperties }
const TOP: LetterLine[] = [{ kind: 'title', width: '86%' }, { kind: 'title2', width: '54%' }, { kind: 'badge', style: { marginTop: 12 } }, { width: '98%', style: { marginTop: 14 } }]
const MID: LetterLine[] = [{ width: '100%', style: { marginTop: 2 } }, { width: '64%' }, { kind: 'heading', width: '46%', style: { marginTop: 18 } }, { width: '97%' }, { width: '88%' }]
const BOTTOM: LetterLine[] = [{ width: '100%', style: { marginTop: 2 } }, { width: '93%' }, { width: '72%' }]
const letterLines = (ls: LetterLine[]) => ls.map((l, i) => <div key={i} className="ss-letter-l" data-kind={l.kind} style={{ width: l.width, ...l.style }} />)

function Sheets({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="ss-sheets" aria-hidden="true">
      {SHEETS.map((s) => (
        <div key={s.n} className={`ss-sheets-sheet ss-sheets-s${s.n}`} style={{ '--d': `${s.d}s` } as CSSProperties}>
          {s.n === 3 && SHEET_LINES.map((l, i) => (
            <div key={i} className="ss-sheets-l" data-kind={l.kind} style={{ width: l.width, '--ld': `${l.delay}s` } as CSSProperties} />
          ))}
        </div>
      ))}
    </div>
  )
}

function Ink({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="ss-ink" aria-hidden="true">
      {INK_LINES.map((l, i) => (
        <div key={i} className="ss-ink-l" data-kind={l.kind} data-gap={l.gap ? '' : undefined} style={{ width: l.width, '--d': `${l.delay}s` } as CSSProperties}>
          <i />{l.kind !== 'badge' && <b />}
        </div>
      ))}
    </div>
  )
}

function Letter({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="ss-letter" aria-hidden="true">
      <div className="ss-letter-panel ss-letter-mid"><div className="ss-letter-face ss-letter-front">{letterLines(MID)}</div></div>
      <div className="ss-letter-panel ss-letter-top">
        <div className="ss-letter-face ss-letter-front">{letterLines(TOP)}</div>
        <div className="ss-letter-face ss-letter-back">
          <div className="ss-letter-seal">
            <svg width="26" height="26" viewBox="-4 -26 30 30" focusable="false"><path d="M0,0 L 20,-22 M1,-1 C 2,-9 9,-19 20,-22 C 20,-15 15,-7 4,-3 Z M8,-9 l4,0 M12,-14 l4,-1" /></svg>
          </div>
        </div>
      </div>
      <div className="ss-letter-panel ss-letter-bottom">
        <div className="ss-letter-face ss-letter-front">{letterLines(BOTTOM)}</div>
        <div className="ss-letter-face ss-letter-back" />
      </div>
    </div>
  )
}

const ART = { sheets: Sheets, ink: Ink, letter: Letter }

type WaitPassThrough = Pick<WaitWordsProps, 'wait' | 'host' | 'device' | 'late' | 'onRetry'> & {
  /** Override "Try again" or the default late words. */
  labels?: WaitWordsProps['words']
}

export interface PageLoaderProps extends WaitPassThrough {
  /** One line: "Opening the review from your Mac." (openingWords). */
  words: string
  /** Default `sheets`. */
  drawing?: Drawing
  /** When true, the page (children) replaces the loader. */
  loaded?: boolean
  children?: ReactNode
  className?: string
}

/** The page loader, and the page once it has arrived. */
export function PageLoader(p: PageLoaderProps) {
  const waited = useRef(!p.loaded)
  if (p.loaded) return waited.current ? <div className="ss-load-arrive">{p.children}</div> : <>{p.children}</>
  waited.current = true
  return <Loader {...p} />
}

function Loader(p: PageLoaderProps) {
  const motion = useMotion()
  const art = useRef<HTMLDivElement>(null)
  const shown = useArtShown(art, motion === 'still')
  // Server HTML has no data-watch, so the stylesheets bring the words in with no script (a cold load's Suspense
  // placeholder is never hydrated). Once this runs, the script decides, as the spec's states say.
  const [watched, setWatched] = useState(false)
  useEffect(() => setWatched(true), [])
  const stopped = p.wait === 'away' || p.wait === 'offline'
  const Art = ART[p.drawing ?? 'sheets']
  return (
    <div className={['ss-loader-frame', p.className].filter(Boolean).join(' ')}>
      <div className="ss-loader" data-drawing={p.drawing ?? 'sheets'} data-motion={stopped ? 'still' : motion} aria-busy="true">
        <Art ref={art} />
        <WaitWords own={p.words} size="page" shown={shown} watched={watched} motion={motion} wait={p.wait} host={p.host} device={p.device} late={p.late} onRetry={p.onRetry} words={p.labels} />
      </div>
    </div>
  )
}

export interface LoaderLineProps extends WaitPassThrough {
  /** "Reading what this world runs." (readingWords). Never "Opening…". */
  words: string
  className?: string
}

/** The line size: the words alone, with the shine, at a section's place. */
export function LoaderLine(p: LoaderLineProps) {
  const motion = useMotion()
  return (
    <div className={['ss-load-line', p.className].filter(Boolean).join(' ')} aria-busy="true">
      <WaitWords own={p.words} size="line" shown motion={motion} wait={p.wait} host={p.host} device={p.device} late={p.late} onRetry={p.onRetry} words={p.labels} />
    </div>
  )
}
