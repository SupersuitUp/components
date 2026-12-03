// PIECE 6, THE WORKING INDICATOR (spec approved 2026-12-03): a small live mark and the time a job has run, at the end
// of a Row. Starting (a ring), running (a dot with a growing ring), waiting on you (a ring with a dot), quiet (a still
// placeholder dot, after 10 minutes with no output), finished (a tick), stopped (an alert circle, destructive). The
// elapsed time updates every 30 s and is never announced; a change of state is announced once, through one polite
// live region per list.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ELAPSED_TICK_MS, QUIET_MS } from '../../src/loading/timing.js'
import { WorkingIndicator, WorkingLiveRegion } from '../../src/loading/working.js'

const css = readFileSync(resolve(__dirname, '../../src/loading/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
const reduce = (on: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: on && q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
const NOW = Date.UTC(2026, 11, 3, 17, 41)
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
const min = 60_000

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  const draw = (el: React.ReactElement) => render(<div className={theme}>{el}</div>).container.querySelector('.ss-working') as HTMLElement

  it('1. starting: a ring, "Starting on your Mac"', () => {
    const el = draw(<WorkingIndicator state="starting" host="your Mac" />)
    expect(el.dataset.state).toBe('starting')
    expect(el).toHaveTextContent('Starting on your Mac')
    expect(el.querySelector('.ss-working-mark')?.getAttribute('aria-hidden')).toBe('true')
    expect(draw(<WorkingIndicator state="starting" />)).toHaveTextContent(/^Starting$/)
  })

  it('2-4. running: "just started", "4 min", "1 h 12 min", with a growing ring', () => {
    reduce(false)
    expect(draw(<WorkingIndicator state="running" since={NOW - 20_000} />)).toHaveTextContent('Running · just started')
    expect(draw(<WorkingIndicator state="running" since={NOW - 4 * min} />)).toHaveTextContent('Running · 4 min')
    const el = draw(<WorkingIndicator state="running" since={NOW - 72 * min} />)
    expect(el).toHaveTextContent('Running · 1 h 12 min')
    expect(el.dataset.motion).toBe('moving')
    expect(rule('.ss-working[data-state="running"][data-motion="moving"] .ss-working-mark::after')).toMatch(/ss-load-ring 2s ease-out infinite/)
    expect(css).toMatch(/@keyframes ss-load-ring \{ 0% \{ transform: scale\(1\);[^}]*\} 100% \{ transform: scale\(2\.5\)/)
  })

  it('5. waiting on you: a ring with a 2 px dot, "Waiting on you · 12 min"', () => {
    const el = draw(<WorkingIndicator state="waiting" since={NOW - 12 * min} />)
    expect(el).toHaveTextContent('Waiting on you · 12 min')
    expect(rule('.ss-working[data-state="waiting"] .ss-working-mark::before')).toMatch(/inset: 3px/)
  })

  it('6. quiet: a still placeholder dot, "No word for 25 min"; a running job turns quiet after 10 minutes with no output', () => {
    expect(draw(<WorkingIndicator state="quiet" since={NOW - 25 * min} />)).toHaveTextContent('No word for 25 min')
    expect(rule('.ss-working[data-state="quiet"] .ss-working-mark')).toMatch(/var\(--placeholder/)
    const auto = draw(<WorkingIndicator state="running" since={NOW - 40 * min} lastOutput={NOW - QUIET_MS} />)
    expect(auto.dataset.state).toBe('quiet')
    expect(auto).toHaveTextContent('No word for 10 min')
    expect(draw(<WorkingIndicator state="running" since={NOW - 40 * min} lastOutput={NOW - QUIET_MS + 1000} />).dataset.state).toBe('running')
  })

  it('7-8. finished: a tick; stopped: an alert circle in destructive', () => {
    const done = draw(<WorkingIndicator state="finished" at="9:41" />)
    expect(done).toHaveTextContent('Finished 9:41')
    expect(done.querySelector('svg.ss-working-icon')).not.toBeNull()
    const stop = draw(<WorkingIndicator state="stopped" at="9:12" />)
    expect(stop).toHaveTextContent('Stopped 9:12')
    expect(rule('.ss-working[data-state="stopped"]')).toMatch(/var\(--destructive/)
    expect(rule('.ss-working-icon')).toMatch(/width: 14px; height: 14px/)
  })

  it('9. reduced motion: the dot, with no ring', () => {
    reduce(true)
    expect(draw(<WorkingIndicator state="running" since={NOW} />).dataset.motion).toBe('still')
  })
})

it('the elapsed time updates every 30 s, in whole minutes', () => {
  const { container } = render(<WorkingIndicator state="running" since={NOW - 50_000} />)
  expect(container).toHaveTextContent('Running · just started')
  act(() => { vi.advanceTimersByTime(ELAPSED_TICK_MS) })
  expect(container).toHaveTextContent('Running · 1 min')
})

it('sizes: an 8 px mark, a 6 px gap, 13 px on 18 px; it never shrinks in a row', () => {
  expect(rule('.ss-working-mark')).toMatch(/width: 8px; height: 8px/)
  expect(rule('.ss-working')).toMatch(/gap: 6px/)
  expect(rule('.ss-working')).toMatch(/font-size: 13px; line-height: 18px/)
  expect(rule('.ss-working')).toMatch(/flex: none/)
  expect(rule('.ss-working')).toMatch(/font-variant-numeric: tabular-nums/)
})

it('in a bar: the words go in its title, and below 360 px of room only the mark shows', () => {
  const { container } = render(<WorkingIndicator state="running" since={NOW - 4 * min} in="bar" />)
  const el = container.querySelector('.ss-working') as HTMLElement
  expect(el.getAttribute('title')).toBe('Running · 4 min')
  expect(css).toMatch(/@container \(max-width: 359\.98px\) \{ \.ss-working\[data-in="bar"\] \.ss-working-words \{ display: none; \} \}/)
})

it('one live region per list: a change of state is heard once; the ticking time never', () => {
  const jobs = (s: 'starting' | 'running' | 'finished') => [{ id: 'a', name: 'Weekly review', state: s }, { id: 'b', name: 'Inbox triage', state: 'running' as const }]
  const { container, rerender } = render(<WorkingLiveRegion items={jobs('starting')} />)
  const live = container.querySelector('[aria-live="polite"]') as HTMLElement
  expect(live.textContent).toBe('')
  rerender(<WorkingLiveRegion items={jobs('running')} />)
  expect(live).toHaveTextContent('Weekly review, running')
  rerender(<WorkingLiveRegion items={jobs('running')} />)
  expect(live).toHaveTextContent('Weekly review, running')
  rerender(<WorkingLiveRegion items={jobs('finished')} />)
  expect(live).toHaveTextContent('Weekly review, finished')
  expect(screen.queryAllByRole('alert')).toHaveLength(0)
})
