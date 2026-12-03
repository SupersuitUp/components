// PIECE 1, THE PAGE LOADER (spec approved 2026-12-03): a drawing in the shape of a page (sheets by default, ink or
// letter; the pen is retired), with one line of words under it. The words are a role="status" region from the first
// frame at opacity 0, and come into sight on the first frame the drawing paints, or after 4 s if it never does. With
// reduced motion the drawing is still and finished and the words show at once, plain. From a 36rem container one
// flat sheet; from 56rem the 42rem column is centred. The line size is the words alone, for a section. A page the
// loader waited for fades in over 220 ms; a page the device already had opens at once.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ART_WAIT_MS, WORDS_FADE_MS } from '../../src/loading/timing.js'
import { artPainted } from '../../src/loading/timing.js'
import { DRAWINGS, INK_LINES, LoaderLine, PageLoader, SHEET_LINES } from '../../src/loading/page-loader.js'

const css = readFileSync(resolve(__dirname, '../../src/loading/page-loader.css'), 'utf8')
const small = readFileSync(resolve(__dirname, '../../src/loading/styles.css'), 'utf8')
const rule = (text: string, sel: string) => { const i = text.indexOf(`${sel} {`); expect(i, `${sel} is in the stylesheet`).toBeGreaterThan(-1); return text.slice(i, text.indexOf('}', i)) }
const reduce = (on: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: on && q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.head.querySelectorAll('style[data-test]').forEach((s) => s.remove()) })
const words = 'Opening the review from your Mac.'

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. before the picture paints: the words are heard at once, out of sight; the drawing is hidden from screen readers', () => {
    reduce(false)
    const { container } = render(<div className={theme}><PageLoader words={words} /></div>)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(words)
    expect(status.tagName).toBe('P')
    expect(status.dataset.shown).toBe('false')
    expect(rule(small, '.ss-load-words[data-shown="false"]')).toMatch(/opacity: 0/)
    expect(small).not.toMatch(/\.ss-load-words[^{]*\{[^}]*(display: none|visibility: hidden)/)
    const block = container.querySelector('.ss-loader') as HTMLElement
    expect(block.getAttribute('aria-busy')).toBe('true')
    expect(block.querySelector('.ss-sheets')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('2. moving: the words come into sight on the first frame the drawing paints, then shine', () => {
    reduce(false)
    vi.useFakeTimers()
    const style = document.createElement('style'); style.dataset.test = ''
    style.textContent = '.ss-sheets-sheet { background-color: rgb(250, 247, 242); }'
    document.head.appendChild(style)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 300, height: 376, x: 0, y: 0, top: 0, left: 0, right: 300, bottom: 376, toJSON() {} } as DOMRect)
    render(<div className={theme}><PageLoader words={words} /></div>)
    act(() => { vi.advanceTimersByTime(50) })
    const status = screen.getByRole('status')
    expect(status.dataset.shown).toBe('true')
    expect(status.dataset.motion).toBe('moving')
    expect(status.hasAttribute('data-shine')).toBe(true)
    expect(rule(small, '.ss-load-words[data-size="page"]')).toMatch(/font-size: 17px/)
    expect(rule(small, '.ss-load-words[data-size="page"]')).toMatch(/max-width: 42rem/)
  })

  it('3. the picture never paints: after 4 s the words show alone', () => {
    reduce(false)
    vi.useFakeTimers()
    render(<div className={theme}><PageLoader words={words} /></div>)
    act(() => { vi.advanceTimersByTime(ART_WAIT_MS - 20) })
    expect(screen.getByRole('status').dataset.shown).toBe('false')
    act(() => { vi.advanceTimersByTime(20) })
    expect(screen.getByRole('status').dataset.shown).toBe('true')
  })

  it('4. reduced motion: the drawing is still and finished, the words show at once with no shine', () => {
    reduce(true)
    const { container } = render(<div className={theme}><PageLoader words={words} /></div>)
    expect((container.querySelector('.ss-loader') as HTMLElement).dataset.motion).toBe('still')
    const status = screen.getByRole('status')
    expect(status.dataset.shown).toBe('true')
    expect(status.dataset.motion).toBe('still')
    // The still picture is the finished one: no rule outside data-motion="moving" hides a sheet or a line.
    expect(rule(css, '.ss-sheets-l')).not.toMatch(/scaleX\(0\)/)
  })

  it('5. wide: from a 36rem container one flat sheet, its lines from 0 ms; from 56rem the 42rem column is centred', () => {
    const { container } = render(<div className={theme}><PageLoader words={words} /></div>)
    expect(container.querySelector('.ss-loader-frame')).not.toBeNull()
    expect(rule(css, '.ss-loader-frame')).toMatch(/container-type: inline-size/)
    expect(css).toMatch(/@container \(min-width: 36rem\) \{\s*\.ss-loader \{ max-width: 42rem; \}\s*\.ss-loader \.ss-sheets-s1, \.ss-loader \.ss-sheets-s2 \{ display: none; \}/)
    expect(css).toMatch(/@keyframes ss-sheets-grow-wide \{ 0% \{ transform: scaleX\(0\); \} 12%, 100%/)
    expect(css).toMatch(/@container \(min-width: 56rem\) \{ \.ss-loader \{ margin-inline: auto; \} \}/)
    // The flat sheet beats the moving drop: its selector is at least as specific and comes later.
    expect(css).toMatch(/@container \(min-width: 36rem\) \{[^@]*\.ss-loader\[data-motion\] \.ss-sheets-s3 \{[^}]*animation: none/)
    expect(rule(css, '.ss-loader')).toMatch(/padding-top: 18px/)
    expect(rule(css, '.ss-loader')).toMatch(/gap: 16px/)
  })

  it('6. line size: the words only, with the shine, for a section', () => {
    reduce(false)
    const { container } = render(<div className={theme}><LoaderLine words="Reading what this world runs." /></div>)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Reading what this world runs.')
    expect(status.dataset.shown).toBe('true')
    expect(status.dataset.size).toBe('line')
    expect(status.hasAttribute('data-shine')).toBe(true)
    expect(container.querySelector('svg, .ss-sheets')).toBeNull()
    expect(rule(small, '.ss-load-line')).toMatch(/padding: 14px 16px/)
  })

  it('7. arrived: a page it waited for fades in over 220 ms; a page it already had opens at once', () => {
    const { container, rerender } = render(<div className={theme}><PageLoader words={words} loaded={false}><h1>Spring launch plan</h1></PageLoader></div>)
    rerender(<div className={theme}><PageLoader words={words} loaded><h1>Spring launch plan</h1></PageLoader></div>)
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByRole('heading').closest('.ss-load-arrive')).not.toBeNull()
    expect(rule(small, '.ss-load-arrive')).toMatch(/220ms/)
    const had = render(<div className={theme}><PageLoader words={words} loaded><h2>Had it</h2></PageLoader></div>)
    expect(had.getByRole('heading', { level: 2 }).closest('.ss-load-arrive')).toBeNull()
    expect(container).toBeTruthy()
  })

  it('8. slow, away, offline: the loader stays and its words change; away and offline stop the drawing', () => {
    reduce(false)
    const { container, rerender } = render(<div className={theme}><PageLoader words={words} wait="slow" host="your Mac" device="This phone" onRetry={() => {}} /></div>)
    expect(screen.getByRole('status')).toHaveTextContent('Still opening. Your Mac may be asleep.')
    expect((container.querySelector('.ss-loader') as HTMLElement).dataset.motion).toBe('moving')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    rerender(<div className={theme}><PageLoader words={words} wait="away" host="your Mac" device="This phone" onRetry={() => {}} /></div>)
    expect((container.querySelector('.ss-loader') as HTMLElement).dataset.motion).toBe('still')
    expect(container.querySelector('.ss-sheets')).not.toBeNull()
  })
})

// A cold page load (SupersuitUp/components#3): the loader arrives as server HTML inside a Suspense or route loading
// placeholder that React never hydrates, so no script ever marks the drawing as painted. The stylesheets alone must
// bring the words in: with the drawing's stylesheet, as the drawing paints; without it, after ART_WAIT_MS. Once a
// script runs, it marks the words data-watch and decides itself, as before.
const topRules = (text: string) => {
  const flat = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@(media|container)[^{]*\{([^{}]*\{[^}]*\})*\s*\}/g, '').replace(/@keyframes[^{]*\{([^{}]*\{[^}]*\})*\s*\}/g, '')
  return [...flat.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }))
}
const reducedRules = (text: string) => {
  const m = text.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/)
  return m ? [...m[1].matchAll(/([^{}]+)\{([^}]*)\}/g)].map((r) => ({ sel: r[1].trim(), body: r[2] })) : []
}
const specificity = (sel: string) => (sel.match(/\.[\w-]+|\[[^\]]+\]/g) ?? []).length
const matching = (el: Element, rules: { sel: string; body: string }[]) =>
  rules.flatMap((r) => r.sel.split(/,(?![^(]*\))/).map((s) => s.trim()).filter((s) => el.matches(s)).map((s) => ({ sel: s, body: r.body })))
const fromServer = (html: string) => { const host = document.createElement('div'); host.innerHTML = html; document.body.appendChild(host); return host }

describe('a cold load: server HTML that React never hydrates', () => {
  afterEach(() => { document.body.innerHTML = '' })

  it.each(DRAWINGS)('%s: the words come in with no script, with the drawing, or after 4 s if the drawing stylesheet is missing', async (drawing) => {
    const { renderToString } = await import('react-dom/server')
    const host = fromServer(renderToString(<PageLoader words={words} drawing={drawing} />))
    const status = host.querySelector('[role="status"]') as HTMLElement
    expect(status.dataset.shown).toBe('false')
    expect(status.hasAttribute('data-watch')).toBe(false)
    // Every rule that sets the words' animation on the server HTML brings them in, so none can override the fade.
    const fade = `ss-load-words-in ${WORDS_FADE_MS}ms ease-out`
    const small_ = matching(status, topRules(small)).filter((r) => /(^|;)\s*animation:/.test(r.body))
    expect(small_.length, 'styles.css brings the words in on its own').toBeGreaterThan(0)
    for (const r of small_) expect(r.body, r.sel).toContain(`${fade} ${ART_WAIT_MS / 1000}s both`)
    expect(small).toMatch(/@keyframes ss-load-words-in \{ from \{ opacity: 0; \} to \{ opacity: 1; \} \}/)
    // With page-loader.css, which paints the drawing, the words start fading in on the first frame: delay 0.
    const now = matching(status, topRules(css)).filter((r) => /animation-delay: 0s/.test(r.body))
    expect(now.length, 'page-loader.css starts the fade at once').toBeGreaterThan(0)
    expect(Math.max(...now.map((r) => specificity(r.sel)))).toBeGreaterThan(Math.max(...small_.map((r) => specificity(r.sel))))
    // Reduced motion kills every animation, so the words must still show, at once.
    expect(matching(status, reducedRules(small)).some((r) => /opacity: 1/.test(r.body)), 'reduced motion shows the words').toBe(true)
  })

  it('once a script runs, it marks the words data-watch and the no-script rules no longer apply', () => {
    reduce(false)
    render(<PageLoader words={words} drawing="letter" />)
    const status = screen.getByRole('status')
    expect(status.hasAttribute('data-watch')).toBe(true)
    expect(status.dataset.shown).toBe('false')
    expect(matching(status, [...topRules(small), ...topRules(css)]).filter((r) => /ss-load-words-in|animation-delay/.test(r.body))).toEqual([])
  })
})

describe('the three drawings', () => {
  it('ships sheets, ink and letter; the pen is retired', () => {
    expect([...DRAWINGS]).toEqual(['sheets', 'ink', 'letter'])
  })

  it('sheets: three sheets drop 0, 0.14 s, 0.28 s apart; the top one lays out its eleven lines', () => {
    const { container } = render(<PageLoader words={words} />)
    const sheets = container.querySelectorAll('.ss-sheets-sheet')
    expect(sheets).toHaveLength(3)
    expect([...sheets].map((s) => (s as HTMLElement).style.getPropertyValue('--d'))).toEqual(['0s', '0.14s', '0.28s'])
    expect(sheets[2].querySelectorAll('.ss-sheets-l')).toHaveLength(SHEET_LINES.length)
    expect(SHEET_LINES[0]).toMatchObject({ kind: 'title', width: '86%', delay: 0.3 })
    expect(SHEET_LINES[1]).toMatchObject({ kind: 'title2', width: '54%' })
    expect(rule(css, '.ss-sheets')).toMatch(/height: 376px/)
    expect(rule(css, '.ss-sheets')).toMatch(/margin-bottom: 24px/)
    expect(rule(css, '.ss-sheets-sheet')).toMatch(/border-radius: 8px/)
    expect(rule(css, '.ss-sheets-sheet')).toMatch(/padding: 16px 14px/)
    expect(rule(css, '.ss-sheets-s1')).toMatch(/-3\.2deg/)
    expect(rule(css, '.ss-sheets-s2')).toMatch(/2\.4deg/)
    expect(rule(css, '.ss-sheets-l[data-kind="badge"]')).toMatch(/width: 72px; height: 24px/)
  })

  it('ink: each stroke starts 0.2 s after the last, with a nib at its tip (not on the badge)', () => {
    const { container } = render(<PageLoader words={words} drawing="ink" />)
    const lines = container.querySelectorAll('.ss-ink-l')
    expect(lines).toHaveLength(INK_LINES.length)
    expect(container.querySelector('.ss-ink')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('.ss-ink-l > b')).toHaveLength(INK_LINES.filter((l) => l.kind !== 'badge').length)
    const delays = INK_LINES.map((l) => l.delay)
    // The golden loader's first three strokes are 0.25, 0.2 and 0.15 s apart; from the body text on, 0.2 s.
    for (let i = 4; i < delays.length; i++) expect(delays[i] - delays[i - 1]).toBeCloseTo(0.2)
    expect(rule(css, '.ss-ink-l > b')).toMatch(/width: 7px/)
  })

  it('letter: folded in three 124 px panels, a 46 px feather seal, 372 px tall', () => {
    const { container } = render(<PageLoader words={words} drawing="letter" />)
    expect(container.querySelectorAll('.ss-letter-panel')).toHaveLength(3)
    expect(container.querySelector('.ss-letter-seal svg')).not.toBeNull()
    expect(container.querySelector('.ss-letter')?.getAttribute('aria-hidden')).toBe('true')
    expect(rule(css, '.ss-letter')).toMatch(/height: 372px/)
    expect(rule(css, '.ss-letter-panel')).toMatch(/height: 124px/)
    expect(rule(css, '.ss-letter-seal')).toMatch(/width: 46px; height: 46px/)
  })

  it('letter: folded, it rests on its bottom edge, so the words sit 16 px under it at every width (SupersuitUp/components#4)', () => {
    // Folded, only the middle 124 px panel shows. Left in the middle of the 372 px box it left a 140 px gap above the
    // words, glaring in a wide column. The letter sits 119 px lower while its bottom fold is shut and rises as that fold
    // swings down past its hinge, so its lowest painted edge stays 16 px above the words (measured through the loop in
    // Chromium at 390 and 1440, every 20 ms: 13 to 16 px, one 20 ms frame at 25; it was 135 folded).
    expect(rule(css, '.ss-loader[data-motion="moving"] .ss-letter')).toMatch(/animation: ss-letter-settle 6\.4s linear/)
    const kf = css.match(/@keyframes ss-letter-settle \{([\s\S]*?)\}\s*\}/)?.[1] ?? ''
    const at = (stop: string) => kf.match(new RegExp(`(^|[ ,{\\n])${stop.replace('.', '\\.')}(,[^{]*)? \\{([^}]*)`))?.[3] ?? ''
    // Bottom fold shut (0%) up to its hinge (30%), and from back over its hinge (76.5625%) to the end: lower.
    for (const stop of ['0%', '30%', '76.5625%', '100%']) expect(at(stop), stop).toMatch(/translateY\(119px\)/)
    // Open (33.75% to 73.125%): where it always was.
    for (const stop of ['33.75%', '73.125%']) expect(at(stop), stop).toMatch(/translateY\(0(px)?\)/)
    // Still (reduced motion, away, offline) is the open letter, unmoved.
    expect(rule(css, '.ss-letter')).not.toMatch(/transform/)
  })
})

describe('artPainted', () => {
  it('a sized element with a colour paints; transparent or see-through does not', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 10, height: 10 } as DOMRect)
    const a = document.createElement('div'); a.style.backgroundColor = 'rgb(1, 2, 3)'; document.body.appendChild(a)
    expect(artPainted(a)).toBe(true)
    a.style.opacity = '0'
    expect(artPainted(a)).toBe(false)
    const b = document.createElement('div'); b.style.backgroundColor = 'transparent'; document.body.appendChild(b)
    expect(artPainted(b)).toBe(false)
    a.remove(); b.remove()
  })
})
