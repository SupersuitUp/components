// The tracker (src/usage-analytics/tracker): a view per path, a leave with the time in sight (a hidden tab not
// counted), a pressed button and a sent form by name, and NEVER a field's value.
import { render, fireEvent } from '@testing-library/react'
import { startTracker, UsageTracker, type TrackerEnv } from '../../src/usage-analytics/tracker/index.js'
import type { UsageEventIn } from '../../src/usage-analytics/index.js'

function harness() {
  let clock = 1_000
  const sent: { events: UsageEventIn[]; leaving: boolean }[] = []
  const env: TrackerEnv = {
    window, document,
    now: () => clock,
    send: (_e, events, leaving) => sent.push({ events, leaving }),
    setInterval: () => 0,
    clearInterval: () => {},
  }
  return { env, sent, tick: (ms: number) => { clock += ms }, all: () => sent.flatMap((s) => s.events) }
}

beforeEach(() => { window.history.replaceState(null, '', '/'); document.body.innerHTML = '' })

test('records a view per path and the time each was in sight', () => {
  const h = harness()
  const t = startTracker(h.env, { endpoint: '/api/usage' })
  h.tick(3_000)
  window.history.pushState(null, '', '/cowitness?secret=1')
  h.tick(5_000)
  t.stop()
  expect(h.all().map((e) => [e.kind, e.path, e.ms ?? null])).toEqual([
    ['view', '/', null], ['leave', '/', 3_000], ['view', '/cowitness', null], ['leave', '/cowitness', 5_000],
  ])
})

test('a hidden tab does not count as time in sight, and hiding sends the batch as the page may be leaving', () => {
  const h = harness()
  const t = startTracker(h.env, { endpoint: '/api/usage' })
  h.tick(2_000)
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
  document.dispatchEvent(new Event('visibilitychange'))
  expect(h.sent.at(-1)?.leaving).toBe(true)
  h.tick(60_000)
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
  document.dispatchEvent(new Event('visibilitychange'))
  h.tick(1_000)
  t.stop()
  expect(h.all().find((e) => e.kind === 'leave')?.ms).toBe(3_000)
})

test('a pressed button and a sent form are named, never what was typed', () => {
  const h = harness()
  document.body.innerHTML = `
    <button aria-label="Witness">👁</button>
    <button data-usage="Open deal">Acme Corp private name</button>
    <div data-usage-ignore><button>Hidden</button></div>
    <form name="reply"><input name="body" value="my private words"><button type="submit">Send</button></form>
    <form><input type="search" value="who earns what"></form>
    <a href="/x">A link</a>`
  const t = startTracker(h.env, { endpoint: '/api/usage' })
  const [witness, deal, hidden] = document.querySelectorAll('button')
  fireEvent.click(witness); fireEvent.click(deal); fireEvent.click(hidden)
  const forms = document.querySelectorAll('form')
  forms[0].querySelector('button')!.click()
  fireEvent.submit(forms[1])
  fireEvent.click(document.querySelector('a')!)
  t.stop()
  const actions = h.all().filter((e) => e.kind === 'action').map((e) => e.action)
  expect(actions).toEqual(['button: Witness', 'button: Open deal', 'form: reply', 'search'])
  expect(JSON.stringify(h.sent)).not.toMatch(/private words|who earns what|Acme Corp/)
})

test('every event carries the device', () => {
  const h = harness()
  const t = startTracker(h.env, { endpoint: '/api/usage' })
  t.stop()
  expect(h.all().every((e) => e.device === 'desktop' || e.device === 'phone')).toBe(true)
})

test('the component posts to its endpoint and draws nothing visible', () => {
  const calls: unknown[] = []
  const orig = window.fetch
  window.fetch = ((...a: unknown[]) => { calls.push(a); return Promise.resolve(new Response(null, { status: 204 })) }) as typeof fetch
  const { container, unmount } = render(<UsageTracker endpoint="/api/usage" />)
  expect(container.querySelector('[data-usage-tracker]')).toHaveAttribute('hidden')
  unmount()
  window.fetch = orig
  expect(calls).toHaveLength(1)
  const [url, init] = calls[0] as [string, RequestInit]
  expect(url).toBe('/api/usage')
  expect(String(init.body)).toContain('"kind":"view"')
})
