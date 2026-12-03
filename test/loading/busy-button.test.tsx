// PIECE 3, THE BUSY BUTTON (spec approved 2026-12-03): a button that shows it is working, keeps its width, and takes
// one tap. Its label and working word sit in one grid cell, the hidden one `visibility: hidden`, so it is always as
// wide as the wider. A second tap does nothing from the first (0 ms). The working word shows at once and holds at
// least 400 ms. It is aria-disabled, never disabled, so it keeps focus. On done or failed it goes straight back to its
// label: the status line under it (empty-state, unchanged) says what happened.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StatusLine } from '../../src/empty-state/index.js'
import { BUSY_MIN_MS } from '../../src/loading/timing.js'
import { BusyButton } from '../../src/loading/busy-button.js'

const css = readFileSync(resolve(__dirname, '../../src/loading/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
afterEach(() => { vi.useRealTimers() })

/** A send the test settles by hand. */
function deferred() {
  let resolve!: () => void, reject!: (e: unknown) => void
  const promise = new Promise<void>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. idle: the label, a real button at least 44 px tall; the working word is in the same cell, hidden', () => {
    const { container } = render(<div className={theme}><BusyButton label="Send" working="Sending" onClick={() => {}} /><StatusLine state="idle" /></div>)
    const btn = screen.getByRole('button', { name: 'Send' })
    expect(btn.tagName).toBe('BUTTON')
    expect(btn.getAttribute('aria-busy')).toBe('false')
    expect(btn.hasAttribute('aria-disabled')).toBe(false)
    expect(container.querySelector('.ss-busy-work')).toHaveTextContent('Sending')
    expect(rule('.ss-busy')).toMatch(/min-height: 44px/)
    expect(rule('.ss-busy')).toMatch(/display: inline-grid/)
    expect(rule('.ss-busy > span')).toMatch(/grid-area: 1 \/ 1/)
    expect(rule('.ss-busy-work')).toMatch(/visibility: hidden/)
    expect(rule('.ss-busy')).toMatch(/font-size: 15px; font-weight: 600/)
    expect(rule('.ss-busy')).toMatch(/padding: 0 16px/)
  })

  it('2. working: "Sending", aria-busy and aria-disabled (not disabled), and a second tap does nothing', async () => {
    const send = deferred()
    const onClick = vi.fn(() => send.promise)
    render(<div className={theme}><BusyButton label="Send" working="Sending" onClick={onClick} /></div>)
    const btn = screen.getByRole('button')
    btn.focus()
    fireEvent.click(btn)
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(btn).toHaveAccessibleName('Sending')
    expect(btn.getAttribute('aria-busy')).toBe('true')
    expect(btn.getAttribute('aria-disabled')).toBe('true')
    expect(btn.hasAttribute('disabled')).toBe(false)
    expect(document.activeElement).toBe(btn)
    // Enter and Space reach the button as a click; they do nothing while it works.
    fireEvent.keyDown(btn, { key: 'Enter' }); fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(rule('.ss-busy[aria-busy="true"] .ss-busy-work')).toMatch(/opacity: 0\.82/)
    expect(rule('.ss-busy[aria-busy="true"]')).toMatch(/cursor: progress/)
    await act(async () => { send.resolve(); await send.promise })
  })

  it('3. done: back to "Send" at once after a slow send; the status line says "Sent."', async () => {
    vi.useFakeTimers()
    const send = deferred()
    const { rerender } = render(<div className={theme}><BusyButton label="Send" working="Sending" onClick={() => send.promise} /><StatusLine state="working" text="Sending" /></div>)
    fireEvent.click(screen.getByRole('button'))
    act(() => { vi.advanceTimersByTime(1000) })
    await act(async () => { send.resolve(); await send.promise })
    rerender(<div className={theme}><BusyButton label="Send" working="Sending" onClick={() => send.promise} /><StatusLine state="done" text="Sent." /></div>)
    expect(screen.getByRole('button', { name: 'Send' }).getAttribute('aria-busy')).toBe('false')
    expect(screen.getByText('Sent.')).toBeInTheDocument()
  })

  it('the working word holds at least 400 ms, so a fast save reads as a word', async () => {
    vi.useFakeTimers()
    render(<div className={theme}><BusyButton label="Save" working="Saving" onClick={() => Promise.resolve()} /></div>)
    await act(async () => { fireEvent.click(screen.getByRole('button')) })
    expect(screen.getByRole('button')).toHaveAccessibleName('Saving')
    act(() => { vi.advanceTimersByTime(BUSY_MIN_MS - 1) })
    expect(screen.getByRole('button')).toHaveAccessibleName('Saving')
    act(() => { vi.advanceTimersByTime(1) })
    expect(screen.getByRole('button')).toHaveAccessibleName('Save')
  })

  it('4-5. failed (and failed with no connection): back to "Send", ready for another tap', async () => {
    vi.useFakeTimers()
    const send = deferred()
    const onClick = vi.fn(() => send.promise)
    render(<div className={theme}><BusyButton label="Send" working="Sending" onClick={onClick} /></div>)
    fireEvent.click(screen.getByRole('button'))
    act(() => { vi.advanceTimersByTime(600) })
    await act(async () => { send.reject(new Error('no')); await send.promise.catch(() => {}) })
    const btn = screen.getByRole('button', { name: 'Send' })
    expect(btn.getAttribute('aria-busy')).toBe('false')
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(2)
  })

  it('6. long label: both stay in one cell, so the button keeps the long label\'s width', () => {
    const { container } = render(<div className={theme}><BusyButton label="Approve and send" working="Sending" busy /></div>)
    const spans = container.querySelectorAll('.ss-busy > span')
    expect(spans).toHaveLength(2)
    expect(spans[0]).toHaveTextContent('Approve and send')
    expect(spans[0].getAttribute('aria-hidden')).toBe('true')
    expect(rule('.ss-busy[aria-busy="true"] .ss-busy-label')).toMatch(/visibility: hidden/)
  })
})

it('controlled: `busy` holds it working until the app says done', () => {
  const onClick = vi.fn()
  const { rerender } = render(<BusyButton label="Save" working="Saving" busy onClick={onClick} />)
  fireEvent.click(screen.getByRole('button'))
  expect(onClick).not.toHaveBeenCalled()
  rerender(<BusyButton label="Save" working="Saving" busy={false} onClick={onClick} />)
  fireEvent.click(screen.getByRole('button'))
  expect(onClick).toHaveBeenCalledTimes(1)
})

it('the quiet kind, a full-width footer button, and the focus ring', () => {
  const { container } = render(<BusyButton label="Save" working="Saving" kind="quiet" full />)
  const btn = container.querySelector('.ss-busy') as HTMLElement
  expect(btn.dataset.kind).toBe('quiet')
  expect(btn.hasAttribute('data-full')).toBe(true)
  expect(rule('.ss-busy:focus-visible')).toMatch(/outline: 2px solid var\(--ring/)
})

it('no ellipsis on a working word: a trailing one is dropped', () => {
  const { container } = render(<BusyButton label="Send" working="Sending…" />)
  expect(container.querySelector('.ss-busy-work')?.textContent).toBe('Sending')
  const b = render(<BusyButton label="Save" working="Saving..." />)
  expect(b.container.querySelector('.ss-busy-work')?.textContent).toBe('Saving')
})

// Changed 2026-12-03: `look="app"` wears the app's own button shape. The app's className sets the size, the corners,
// the fill and the type; the library's look rules revert out of the way (`revert-layer`, so even a property the app does
// not set falls to the app's base, never to 44 px and 14 px). The library keeps the behaviour: one tap, the width kept,
// the working word, aria-busy, and the status line pairing.
describe('look="app": the app\'s own button shape', () => {
  const pill = 'min-h-12 rounded-full px-5 text-[16px]'
  const LOOK_PROPS = ['min-height', 'padding', 'border', 'border-radius', 'font-family', 'font-size', 'font-weight', 'line-height', 'background', 'color', 'box-shadow']

  it('the app\'s class is on the button and the library\'s kind is not', () => {
    render(<BusyButton look="app" className={pill} label="Save" working="Saving" kind="quiet" />)
    const btn = screen.getByRole('button', { name: 'Save' })
    expect(btn.className).toBe(`ss-busy ${pill}`)
    expect(btn.dataset.look).toBe('app')
    expect(btn.hasAttribute('data-kind')).toBe(false)
  })

  it('the library\'s size, corner, fill and type rules do not apply', () => {
    const r = rule('.ss-busy[data-look="app"]')
    for (const p of LOOK_PROPS) expect(r, p).toMatch(new RegExp(`(^|[\\s;{])${p}: revert-layer`))
  })

  it('without look, nothing changes: the library\'s own button', () => {
    render(<BusyButton label="Save" working="Saving" />)
    const btn = screen.getByRole('button', { name: 'Save' })
    expect(btn.hasAttribute('data-look')).toBe(false)
    expect(btn.dataset.kind).toBe('primary')
  })

  it('the width is kept: both words in one cell, and the cell rules still apply', () => {
    const { container } = render(<BusyButton look="app" className={pill} label="Save for us to confirm" working="Saving" busy />)
    const spans = container.querySelectorAll('.ss-busy > span')
    expect(spans).toHaveLength(2)
    expect(spans[0].getAttribute('aria-hidden')).toBe('true')
    const r = rule('.ss-busy[data-look="app"]')
    expect(r).not.toMatch(/display|grid|visibility|width/)
  })

  it('one tap, the working word, aria-busy, and the status line under it', async () => {
    const send = deferred()
    const onClick = vi.fn(() => send.promise)
    render(<div><BusyButton look="app" className={pill} label="Send verse" working="Sending" onClick={onClick} /><StatusLine state="working" text="Sending" /></div>)
    const btn = screen.getByRole('button', { name: 'Send verse' })
    fireEvent.click(btn); fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(btn).toHaveAccessibleName('Sending')
    expect(btn.getAttribute('aria-busy')).toBe('true')
    expect(btn.getAttribute('aria-disabled')).toBe('true')
    await act(async () => { send.resolve(); await send.promise })
  })
})

// SupersuitUp/components#2: "takes one tap" holds inside a form too. While it works (the 400 ms hold included), a
// tap on a submit BusyButton is cancelled, so the browser does not submit the form a second time.
describe.each(['library', 'app'] as const)('type="submit", look="%s": one tap, one submit', (look) => {
  const form = (onClick: () => unknown, onSubmit: () => void) => (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
      <BusyButton type="submit" look={look} label="Save" working="Saving" onClick={onClick} />
    </form>
  )

  it('while the work is pending, more taps do not submit the form', async () => {
    const send = deferred()
    const onSubmit = vi.fn()
    render(form(() => send.promise, onSubmit))
    const btn = screen.getByRole('button')
    fireEvent.click(btn)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    fireEvent.click(btn); fireEvent.click(btn)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    await act(async () => { send.resolve(); await send.promise })
  })

  it('during the 400 ms hold after a quick action, more taps do not submit the form', () => {
    vi.useFakeTimers()
    const onSubmit = vi.fn()
    render(form(() => {}, onSubmit))
    const btn = screen.getByRole('button')
    fireEvent.click(btn)
    act(() => { vi.advanceTimersByTime(BUSY_MIN_MS - 1) })
    fireEvent.click(btn); fireEvent.click(btn)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    act(() => { vi.advanceTimersByTime(1) })
    fireEvent.click(btn)
    expect(onSubmit).toHaveBeenCalledTimes(2)
  })

  it('held busy from outside, a tap does not submit the form', () => {
    const onSubmit = vi.fn()
    render(<form onSubmit={(e) => { e.preventDefault(); onSubmit() }}><BusyButton type="submit" look={look} busy label="Save" working="Saving" /></form>)
    fireEvent.click(screen.getByRole('button'))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
