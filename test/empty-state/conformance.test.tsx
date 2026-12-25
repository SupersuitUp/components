// THE EMPTY STATE AND STATUS LINE'S APPROVED STATES (spec approved 2026-12-02, every open-question recommendation
// taken), each in both Maison themes. One part, `empty-state`, holds both pieces.
// Empty state: compact (one left-aligned line), full (optional icon, a title that is a <p>, an optional line, at most
// one button), no results (never an icon), long words, and the desktop pane size.
// Status line: idle keeps its 44 px, working shows a spinner and one word, done shows a tick and hides after 4 s,
// failed shows the alert icon, the words in `destructive` with role="alert", and a real 44 px Try again button; no
// connection is its own failure; a long line wraps with Try again kept at the right. The live region is always there.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DONE_MS, EmptyState, StatusLine, defaultStatusWords } from '../../src/empty-state/index.js'

const css = readFileSync(resolve(__dirname, '../../src/empty-state/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
afterEach(() => { vi.useRealTimers() })

const ico = <svg data-testid="ico" />

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. empty, compact: one left-aligned line, no icon, no button', () => {
    const { container } = render(<div className={theme}><EmptyState size="compact" /></div>)
    const el = container.querySelector('.ss-empty') as HTMLElement
    expect(el.dataset.size).toBe('compact')
    expect(el).toHaveTextContent('Nothing yet.')
    expect(el.querySelector('svg, button, a')).toBeNull()
    expect(rule('.ss-empty[data-size="compact"]')).toMatch(/text-align: left/)
    expect(rule('.ss-empty[data-size="compact"]')).toMatch(/font-size: 15px/)
  })

  it('2. empty, full: an icon (hidden from screen readers), the title as a <p>, and a line', () => {
    const { container } = render(<div className={theme}><EmptyState title="No meetings yet" line="A recording lands here once your machine archives it." icon={ico} /></div>)
    const el = container.querySelector('.ss-empty') as HTMLElement
    expect(el.dataset.size).toBe('full')
    const title = screen.getByText('No meetings yet')
    expect(title.tagName).toBe('P')
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getByText('A recording lands here once your machine archives it.')).toBeInTheDocument()
    expect((el.querySelector('.ss-empty-icon') as HTMLElement).getAttribute('aria-hidden')).toBe('true')
    expect(rule('.ss-empty[data-size="full"]')).toMatch(/text-align: center/)
    expect(rule('.ss-empty-icon')).toMatch(/width: 56px/)
    expect(rule('.ss-empty-title')).toMatch(/font-size: 24px/)
  })

  it('3. empty, full with one action: one filled button, at least 44 px', () => {
    const onClick = vi.fn()
    render(<div className={theme}><EmptyState title="Nothing written yet" line="Write what you are grateful for." icon={ico} action={{ label: 'Write a reflection', onClick }} /></div>)
    const btn = screen.getByRole('button', { name: 'Write a reflection' })
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(rule('.ss-empty-action')).toMatch(/min-height: 44px/)
    // An action may be a link.
    render(<EmptyState title="No deals yet" action={{ label: 'Add a deal', href: '/deals/new' }} />)
    expect(screen.getByRole('link', { name: 'Add a deal' }).getAttribute('href')).toBe('/deals/new')
  })

  it('4. empty, no results: "Nothing matches that yet", never an icon', () => {
    const { container } = render(<div className={theme}><EmptyState kind="no-results" line="Try fewer words." icon={ico} /></div>)
    expect(screen.getByText('Nothing matches that yet')).toBeInTheDocument()
    expect(screen.getByText('Try fewer words.')).toBeInTheDocument()
    expect(container.querySelector('.ss-empty-icon')).toBeNull()
    expect(screen.queryByTestId('ico')).toBeNull()
  })

  it('5. empty, long words: the title and line wrap, still centred', () => {
    render(<div className={theme}><EmptyState title="Nothing has been shared with the whole family this month yet" line="When someone shares a photo or a note, it shows up here for everyone to see." /></div>)
    expect(rule('.ss-empty-line')).toMatch(/max-width: 20rem/)
    expect(rule('.ss-empty-title')).not.toMatch(/nowrap|ellipsis/)
  })

  it('6. empty, desktop pane: the pane size, centred both ways', () => {
    const { container } = render(<div className={theme}><EmptyState size="pane" title="Nothing open" line="Pick a meeting on the left to see it here." icon={ico} /></div>)
    const el = container.querySelector('.ss-empty') as HTMLElement
    expect(el.dataset.size).toBe('pane')
    expect(screen.getByText('Nothing open').tagName).toBe('P')
    expect(rule('.ss-empty[data-size="pane"]')).toMatch(/justify-content: center/)
    expect(rule('.ss-empty[data-size="pane"] .ss-empty-icon')).toMatch(/width: 64px/)
    expect(rule('.ss-empty[data-size="pane"] .ss-empty-title')).toMatch(/font-size: 26px/)
  })

  it('7. status, idle: nothing shows, the line keeps its 44 px, the live region is in the page', () => {
    const { container } = render(<div className={theme}><StatusLine state="idle" /></div>)
    const line = container.querySelector('.ss-status') as HTMLElement
    expect(line.getAttribute('aria-live')).toBe('polite')
    expect(line.textContent).toBe('')
    expect(rule('.ss-status')).toMatch(/min-height: 44px/)
  })

  it('8. status, working: a spinner and one word, no ellipsis', () => {
    const { container } = render(<div className={theme}><StatusLine state="working" /></div>)
    const line = container.querySelector('.ss-status') as HTMLElement
    expect(line.dataset.state).toBe('working')
    expect(line).toHaveTextContent(/^Saving$/)
    expect(line.querySelector('.ss-status-spin')).not.toBeNull()
    expect(defaultStatusWords.working).not.toMatch(/…|\.\.\./)
    expect(rule('.ss-status-spin')).toMatch(/width: 16px/)
  })

  it('9. status, done: a tick and "Saved."; it goes after 4 seconds, and says so', () => {
    vi.useFakeTimers()
    const onHidden = vi.fn()
    const { container } = render(<div className={theme}><StatusLine state="done" onHidden={onHidden} /></div>)
    const line = container.querySelector('.ss-status') as HTMLElement
    expect(line).toHaveTextContent('Saved.')
    expect(line.querySelector('.ss-status-icon')).not.toBeNull()
    expect(DONE_MS).toBe(4000)
    act(() => { vi.advanceTimersByTime(3999) })
    expect(line).toHaveTextContent('Saved.')
    act(() => { vi.advanceTimersByTime(1) })
    expect(line.textContent).toBe('')
    expect(onHidden).toHaveBeenCalledTimes(1)
    // Still in the page, still 44 px: nothing moves when it goes.
    expect(container.querySelector('.ss-status')).toBe(line)
  })

  it('10. status, failed: the alert icon, "That did not save." in destructive with role="alert", and a real Try again', () => {
    const onRetry = vi.fn()
    const { container } = render(<div className={theme}><button type="button">Save</button><StatusLine state="failed" onRetry={onRetry} /></div>)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('That did not save.')
    const line = container.querySelector('.ss-status') as HTMLElement
    expect(line.dataset.state).toBe('failed')
    expect(line.querySelector('.ss-status-icon')).not.toBeNull()
    const save = screen.getByRole('button', { name: 'Save' })
    save.focus()
    const retry = screen.getByRole('button', { name: 'Try again' })
    // Focus stays where it was; the alert is heard without moving it.
    expect(document.activeElement).toBe(save)
    fireEvent.click(retry)
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(rule('.ss-status[data-state="failed"]')).toMatch(/color: var\(--destructive/)
    expect(rule('.ss-status-retry')).toMatch(/min-height: 44px/)
    expect(rule('.ss-status-retry')).toMatch(/border-radius: 999px/)
    // A failure stays: it does not hide after 4 s.
    vi.useFakeTimers()
    act(() => { vi.advanceTimersByTime(10_000) })
    expect(screen.getByRole('alert')).toHaveTextContent('That did not save.')
  })

  it('11. status, failed with no connection: its own words, Try again, and the focus ring', () => {
    render(<div className={theme}><StatusLine state="failed" offline onRetry={() => {}} /></div>)
    expect(screen.getByRole('alert')).toHaveTextContent('No connection. Your words are still here.')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(rule('.ss-status-retry:focus-visible')).toMatch(/outline: 2px solid var\(--ring/)
    expect(rule('.ss-status-retry:focus-visible')).toMatch(/outline-offset: 2px/)
  })

  it('12. status, long line: the words wrap; Try again stays at the right, the same size', () => {
    render(<div className={theme}><StatusLine state="failed" text="That did not send. The photo is still here, and so is the caption you wrote for it." onRetry={() => {}} /></div>)
    expect(screen.getByRole('alert')).toHaveTextContent(/caption you wrote/)
    expect(rule('.ss-status-text')).toMatch(/flex: 1/)
    expect(rule('.ss-status-text')).not.toMatch(/nowrap|ellipsis/)
    expect(rule('.ss-status-retry')).toMatch(/flex: none/)
  })
})

it('the words follow the spec: "did not", no ellipsis, a done line ends with a full stop', () => {
  for (const w of Object.values(defaultStatusWords)) {
    expect(w).not.toMatch(/n't|…|!/)
  }
  expect(defaultStatusWords.done).toMatch(/\.$/)
  expect(defaultStatusWords.failed).toBe('That did not save.')
})

it('a new done restarts the 4 s, and a done that turns into working is not hidden by the old timer', () => {
  vi.useFakeTimers()
  const { container, rerender } = render(<StatusLine state="done" text="Saved." />)
  act(() => { vi.advanceTimersByTime(3000) })
  rerender(<StatusLine state="working" />)
  act(() => { vi.advanceTimersByTime(2000) })
  expect(container.querySelector('.ss-status')).toHaveTextContent('Saving')
  rerender(<StatusLine state="done" text="Sent." />)
  act(() => { vi.advanceTimersByTime(3999) })
  expect(container.querySelector('.ss-status')).toHaveTextContent('Sent.')
})

it('every colour is a theme role, and the spinner stops for reduced motion', () => {
  for (const role of ['--card', '--muted', '--accent-ink', '--foreground', '--muted-foreground', '--destructive', '--border', '--input', '--primary', '--primary-foreground', '--ring']) {
    expect(css, role).toContain(`var(${role}`)
  }
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
})

describe('Changed 2026-12-24 (proposed): depth, with the old look as the fallback', () => {
  it('the icon\'s ground reads icon-ground, and muted when a theme has none', () => {
    expect(rule('.ss-empty-icon')).toMatch(/background: var\(--icon-ground, var\(--muted, #EFE4D6\)\)/)
  })
  it('the action takes the main button\'s depth and sinks when pressed; with no depth set it is flat and does not move', () => {
    expect(rule('.ss-empty-action')).toMatch(/background-image: var\(--sheen-primary, none\); box-shadow: var\(--btn-primary, none\)/)
    expect(rule('.ss-empty-action')).toMatch(/min-height: 44px/)
    expect(rule('.ss-empty-action:active')).toMatch(/translateY\(var\(--press-move, 0\)\); box-shadow: var\(--press, none\)/)
  })
})

it('Changed 2026-12-24 (proposed): with reduced motion the pressed action does not move', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.ss-empty-action:active \{ transform: none; \}/)
})
