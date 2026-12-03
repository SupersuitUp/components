// THE RULES EVERY LOADING PIECE FOLLOWS (spec approved 2026-12-03, every open-question recommendation taken). One
// part, `loading`, holds six pieces; they share one module of timings (src/loading/timing.ts) and one of words
// (src/loading/words.ts), never a copy. This file checks the shared rules: the numbers, the words, and that both
// stylesheets use the same timings and only theme roles. Each piece has its own test file beside this one.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as timing from '../../src/loading/timing.js'
import * as words from '../../src/loading/words.js'

const small = readFileSync(resolve(__dirname, '../../src/loading/styles.css'), 'utf8')
const drawings = readFileSync(resolve(__dirname, '../../src/loading/page-loader.css'), 'utf8')
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('the timings', () => {
  it('match the spec table', () => {
    expect(timing.WORDLESS_MAX_MS).toBe(1000)
    expect(timing.ART_WAIT_MS).toBe(4000)
    expect(timing.WORDS_FADE_MS).toBe(400)
    expect(timing.SHINE_MS).toBe(3600)
    expect(timing.SHINE_TRAVEL).toBe(0.7)
    expect(timing.SLOW_MS).toBe(8000)
    expect(timing.RETRY_MS).toBe(15000)
    expect(timing.BUSY_RETRY_MS).toBe(3000)
    expect(timing.ARRIVE_MS).toBe(220)
    expect(timing.BUSY_MIN_MS).toBe(400)
    expect(timing.FILL_MS).toBe(300)
    expect(timing.SLIDE_MS).toBe(1400)
    expect(timing.ANNOUNCE_MS).toBe(10000)
    expect(timing.RING_MS).toBe(2000)
    expect(timing.ELAPSED_TICK_MS).toBe(30000)
    expect(timing.QUIET_MS).toBe(10 * 60000)
    expect(timing.DRAWING_LOOP_MS).toEqual({ sheets: 5600, ink: 5200, letter: 6400 })
  })

  it('the skeleton widths are a fixed cycle of 8, never random', () => {
    expect(timing.SKELETON_TITLE_WIDTHS).toEqual([62, 48, 70, 54, 40, 66, 58, 44])
    expect(timing.SKELETON_SECOND_WIDTHS).toEqual([38, 52, 30, 46, 56, 34, 42, 50])
    expect(timing.SKELETON_MAX_ROWS).toBe(8)
  })

  it('the stylesheets use the same numbers as the module: one shine, the loops, the fades', () => {
    const s = (ms: number) => `${ms / 1000}s`
    const both = small + drawings
    // One shine keyframe, in the small stylesheet only, 70% travel then rest.
    expect(small).toMatch(/@keyframes ss-load-shine \{ 0% \{ background-position: 100% 0; \} 70%, 100% \{ background-position: 0% 0; \} \}/)
    expect(drawings).not.toMatch(/@keyframes ss-load-shine/)
    for (const m of both.match(/ss-load-shine [\d.]+s/g) ?? []) expect(m).toBe(`ss-load-shine ${s(timing.SHINE_MS)}`)
    expect(both).toContain(`ss-load-shine ${s(timing.SHINE_MS)} ease-in-out infinite`)
    expect(drawings).toContain(`ss-sheets-drop ${s(timing.DRAWING_LOOP_MS.sheets)}`)
    expect(drawings).toContain(`ss-ink-in ${s(timing.DRAWING_LOOP_MS.ink)}`)
    expect(drawings).toContain(`ss-letter-top ${s(timing.DRAWING_LOOP_MS.letter)}`)
    expect(drawings).toContain(`ss-letter-settle ${s(timing.DRAWING_LOOP_MS.letter)}`)
    // With no script, the words fade in over WORDS_FADE_MS, after ART_WAIT_MS (SupersuitUp/components#3).
    for (const m of small.match(/ss-load-words-in \d+ms ease-out [\d.]+s/g) ?? []) expect(m).toBe(`ss-load-words-in ${timing.WORDS_FADE_MS}ms ease-out ${s(timing.ART_WAIT_MS)}`)
    expect(small).toContain(`ss-load-words-in ${timing.WORDS_FADE_MS}ms ease-out ${s(timing.ART_WAIT_MS)} both`)
    expect(small).toContain(`ss-load-shine ${s(timing.SHINE_MS)} ease-in-out ${s(timing.ART_WAIT_MS)} infinite`)
    // Skeleton rows with no script: the same fade after WORDLESS_MAX_MS; with reduced motion one step then (SupersuitUp/components#5).
    expect(small).toMatch(new RegExp(`\\.ss-skel > \\.ss-load-wait > \\.ss-load-words[^{]*:not\\(\\[data-watch\\]\\) \\{ animation-delay: ${s(timing.WORDLESS_MAX_MS)}; \\}`))
    expect(small).toContain(`animation: ss-load-words-in 0s linear ${s(timing.WORDLESS_MAX_MS)} both !important`)
    expect(both).toContain(`opacity ${timing.WORDS_FADE_MS}ms ease-out`)
    expect(both).toContain(`ss-load-arrive ${timing.ARRIVE_MS}ms ease-out`)
    expect(small).toContain(`width ${timing.FILL_MS}ms ease-out`)
    expect(small).toContain(`ss-load-slide ${s(timing.SLIDE_MS)} ease-in-out infinite`)
    expect(small).toContain(`ss-load-ring ${s(timing.RING_MS)} ease-out infinite`)
  })
})

describe('motion', () => {
  it('reads reduced motion once, and reports still or moving', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
    expect(timing.motionReduced()).toBe(true)
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    expect(timing.motionReduced()).toBe(false)
    vi.stubGlobal('matchMedia', undefined)
    expect(timing.motionReduced()).toBe(false)
  })

  it('useAfter turns true after its time, and only while active', () => {
    vi.useFakeTimers()
    const seen: boolean[] = []
    function Probe({ on }: { on: boolean }) { seen.push(timing.useAfter(timing.WORDLESS_MAX_MS, on)); return null }
    const { rerender } = render(<Probe on />)
    act(() => { vi.advanceTimersByTime(999) })
    expect(seen.at(-1)).toBe(false)
    act(() => { vi.advanceTimersByTime(1) })
    expect(seen.at(-1)).toBe(true)
    rerender(<Probe on={false} />)
    expect(seen.at(-1)).toBe(false)
  })

  it('every drawing stops for reduced motion, and the shine is off', () => {
    for (const css of [small, drawings]) {
      expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
      // Every animation runs only under data-motion="moving", which the parts never set when motion is reduced.
      const animated = [...css.matchAll(/([^{}]+)\{[^{}]*\banimation: ss-/g)].map((m) => m[1].trim())
      expect(animated.length).toBeGreaterThan(0)
      for (const sel of animated) expect(sel, sel).toMatch(/data-motion="moving"|ss-load-arrive|\.ss-busy|@keyframes/)
    }
  })
})

describe('the words', () => {
  const all = () => {
    const out: string[] = []
    for (const host of [undefined, 'your Mac']) for (const device of ['This phone', 'This computer'] as const) {
      for (const state of words.WAIT_STATES) {
        const w = words.waitWords(state, { host, device })
        out.push(w.words, w.second ?? '')
      }
      out.push(words.savedCopyWords({ host, device, time: '9:41' }))
    }
    out.push(words.openingWords('review', 'your Mac'), words.openingWords('review'), words.readingWords('what this world runs'))
    return out.filter(Boolean)
  }

  it('are Simplified Technical English: "did not", no ellipsis, no exclamation marks', () => {
    for (const w of all()) expect(w, w).not.toMatch(/n't|…|\.\.\.|!/)
  })

  it('the page loader and line words', () => {
    expect(words.openingWords('review', 'your Mac')).toBe('Opening the review from your Mac.')
    expect(words.openingWords('review')).toBe('Opening the review.')
    expect(words.readingWords('what this world runs')).toBe('Reading what this world runs.')
  })

  it('slow, away, busy, offline and late, with a host and with a server', () => {
    const mac = { host: 'your Mac', device: 'This phone' as const }
    expect(words.waitWords('slow', mac)).toEqual({ words: 'Still opening. Your Mac may be asleep.', retry: true, still: false })
    expect(words.waitWords('away', mac)).toEqual({ words: 'Your Mac is not answering. It may be asleep or offline.', second: 'This phone tries again every 15 seconds.', retry: true, still: true })
    expect(words.waitWords('busy', mac)).toEqual({ words: 'Your Mac is busy. This phone tries again in a moment.', retry: false, still: false })
    expect(words.waitWords('offline', mac)).toEqual({ words: 'This phone is offline. The page opens when the connection comes back.', retry: false, still: true })
    expect(words.waitWords('late', mac).words).toBe('That needs more than a quick answer.')
    expect(words.waitWords('late', { ...mac, late: 'This needs a longer look.' }).words).toBe('This needs a longer look.')
    const server = { device: 'This computer' as const }
    expect(words.waitWords('slow', server).words).toBe('Still opening. The connection may be slow.')
    expect(words.waitWords('away', server).words).toBe('This did not load. The server is not answering.')
    expect(words.waitWords('away', server).second).toBe('This computer tries again every 15 seconds.')
    expect(words.waitWords('busy', server).words).toBe('The server is busy. This computer tries again in a moment.')
    expect(words.waitWords('waiting', server)).toEqual({ words: undefined, retry: false, still: false })
    expect(words.savedCopyWords({ ...mac, time: '9:41' })).toBe('Showing what this phone saved at 9:41. Your Mac is not answering.')
    expect(words.savedCopyWords({ ...server, time: '9:41' })).toBe('Showing what this computer saved at 9:41.')
    expect(words.defaultLoadingWords.retry).toBe('Try again')
  })

  it('the device word: "This phone" on a touch screen, "This computer" on a desktop browser', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(pointer: coarse)' }))
    expect(words.deviceWord()).toBe('This phone')
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    expect(words.deviceWord()).toBe('This computer')
  })

  it('elapsed time: "just started", whole minutes, then hours', () => {
    expect(words.elapsed(59_999)).toBe('just started')
    expect(words.elapsed(4 * 60_000 + 59_000)).toBe('4 min')
    expect(words.elapsed(60 * 60_000)).toBe('1 h')
    expect(words.elapsed(72 * 60_000)).toBe('1 h 12 min')
  })
})

describe('the stylesheets', () => {
  it('use only theme roles for colour, each with its Maison Dawn fallback', () => {
    for (const role of ['--card', '--skeleton', '--foreground', '--muted-foreground', '--secondary', '--accent-ink', '--primary', '--primary-foreground', '--border', '--placeholder', '--destructive', '--sheen-color']) {
      expect(small + drawings, role).toContain(`var(${role}`)
    }
    // Supertools' fixed Dawn-only line colour is gone: every drawing works in Night.
    expect(drawings).not.toMatch(/#a88f6c/i)
  })
})
