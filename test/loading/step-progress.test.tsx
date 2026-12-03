// PIECE 4, STEP PROGRESS (spec approved 2026-12-03): how far a job with steps has got, "4 of 12" with a thin bar, and
// its own form when the count is unknown. The bar is a progressbar; the line is told to a screen reader at most once
// each 10 s, and always at the end. A finished job stays (a job is not a toast); some failed shows in `destructive`
// with "Try the 1 again".
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ANNOUNCE_MS } from '../../src/loading/timing.js'
import { StepProgress } from '../../src/loading/step-progress.js'

const css = readFileSync(resolve(__dirname, '../../src/loading/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
const reduce = (on: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: on && q.includes('reduce'), addEventListener() {}, removeEventListener() {} }))
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]') as HTMLElement

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. known count: "4 of 12", what it is doing, the bar a third full', () => {
    const { container } = render(<div className={theme}><StepProgress done={4} total={12} doing="Reading transcripts" /></div>)
    expect(container.querySelector('.ss-steps-count')).toHaveTextContent('4 of 12')
    expect(container.querySelector('.ss-steps-doing')).toHaveTextContent('Reading transcripts')
    const bar = screen.getByRole('progressbar')
    expect(bar.getAttribute('aria-valuemin')).toBe('0')
    expect(bar.getAttribute('aria-valuemax')).toBe('12')
    expect(bar.getAttribute('aria-valuenow')).toBe('4')
    expect(bar.getAttribute('aria-valuetext')).toBe('4 of 12, reading transcripts')
    expect((bar.querySelector('i') as HTMLElement).style.getPropertyValue('--p')).toBe(`${(4 / 12) * 100}%`)
    expect(rule('.ss-steps-bar')).toMatch(/height: 4px; border-radius: 2px/)
    expect(rule('.ss-steps-bar > i')).toMatch(/background: var\(--accent-ink/)
    expect(rule('.ss-steps-count')).toMatch(/font-variant-numeric: tabular-nums/)
    expect(rule('.ss-steps-doing')).toMatch(/text-overflow: ellipsis/)
    expect(rule('.ss-steps')).toMatch(/max-width: 32rem/)
  })

  it('2. nearly done: "11 of 12"', () => {
    const { container } = render(<div className={theme}><StepProgress done={11} total={12} /></div>)
    expect(container.querySelector('.ss-steps-count')).toHaveTextContent('11 of 12')
  })

  it('3. done: a tick, "12 of 12. Done.", the bar full; it stays', () => {
    vi.useFakeTimers()
    const { container } = render(<div className={theme}><StepProgress done={12} total={12} ended /></div>)
    expect(container.querySelector('.ss-steps-line')).toHaveTextContent('12 of 12. Done.')
    expect(container.querySelector('.ss-steps-icon')).not.toBeNull()
    expect((screen.getByRole('progressbar').querySelector('i') as HTMLElement).style.getPropertyValue('--p')).toBe('100%')
    act(() => { vi.advanceTimersByTime(60_000) })
    expect(container.querySelector('.ss-steps-line')).toHaveTextContent('12 of 12. Done.')
  })

  it('4. some failed: in destructive with the alert icon, and "Try the 1 again"', () => {
    const onRetry = vi.fn()
    const { container } = render(<div className={theme}><StepProgress done={11} total={12} failed={1} ended onRetryFailed={onRetry} /></div>)
    expect((container.querySelector('.ss-steps') as HTMLElement).dataset.state).toBe('failed')
    expect(container.querySelector('.ss-steps-line')).toHaveTextContent('11 of 12 done. 1 did not finish.')
    fireEvent.click(screen.getByRole('button', { name: 'Try the 1 again' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(rule('.ss-steps[data-state="failed"] .ss-steps-line')).toMatch(/var\(--destructive/)
    expect(rule('.ss-load-retry')).toMatch(/min-height: 44px/)
  })

  it('5. unknown count, none yet: "Working" and a sliding 30% segment', () => {
    reduce(false)
    const { container } = render(<div className={theme}><StepProgress done={0} /></div>)
    expect(container.querySelector('.ss-steps-line')).toHaveTextContent(/^Working$/)
    const bar = screen.getByRole('progressbar')
    expect(bar.hasAttribute('aria-valuenow')).toBe(false)
    expect(bar.hasAttribute('aria-valuemax')).toBe(false)
    expect(bar.hasAttribute('data-unknown')).toBe(true)
    expect(bar.dataset.motion).toBe('moving')
    expect(rule('.ss-steps-bar[data-unknown] > i')).toMatch(/width: 30%/)
  })

  it('6. unknown count, some done: "Working. 4 done so far."', () => {
    const { container } = render(<div className={theme}><StepProgress done={4} /></div>)
    expect(container.querySelector('.ss-steps-line')).toHaveTextContent('Working. 4 done so far.')
  })

  it('7. reduced motion: the fill jumps, the unknown segment is still at the left', () => {
    reduce(true)
    render(<div className={theme}><StepProgress done={4} /></div>)
    expect(screen.getByRole('progressbar').dataset.motion).toBe('still')
    expect(rule('.ss-steps-bar[data-motion="still"] > i')).toMatch(/transition: none/)
  })
})

it('a screen reader hears it at most once each 10 s, and always at the end', () => {
  vi.useFakeTimers()
  const { container, rerender } = render(<StepProgress done={1} total={200} />)
  expect(live(container)).toHaveTextContent('1 of 200')
  for (let n = 2; n < 50; n++) { rerender(<StepProgress done={n} total={200} />); act(() => { vi.advanceTimersByTime(100) }) }
  // 4.8 s in: still the first value.
  expect(live(container)).toHaveTextContent('1 of 200')
  act(() => { vi.advanceTimersByTime(ANNOUNCE_MS) })
  expect(live(container)).toHaveTextContent('49 of 200')
  rerender(<StepProgress done={200} total={200} ended />)
  expect(live(container)).toHaveTextContent('200 of 200. Done.')
  // The visible line is not a second live region.
  expect(container.querySelectorAll('[aria-live]')).toHaveLength(1)
})
