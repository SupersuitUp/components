// The tracker's working part, with the browser passed in, so a test drives it with a fake window and clock.
//
// It records: a view each time the path changes (the first page included); a leave when a page goes, with the time it
// was in sight (a hidden tab's time is not counted); an action for a pressed button and a sent form, by the control's
// short name. A link is not an action: where it leads is the next view. It NEVER reads a field's value: a form is named
// by its own label, and a form with a search field is recorded as `search`, without the words.
import { cleanAction, cleanPath, deviceOf, MAX_BATCH, type UsageDevice, type UsageEventIn } from '../events.js'

export interface TrackerEnv {
  window: Window
  document: Document
  now(): number
  /** Send a batch. `leaving` is true when the page is going away (sendBeacon is the only send that survives it). */
  send(endpoint: string, events: UsageEventIn[], leaving: boolean): void
  setInterval(fn: () => void, ms: number): unknown
  clearInterval(id: unknown): void
}

export interface TrackerOptions {
  endpoint: string
  /** How often a queued batch goes out while the page is open. Default 5000 ms. */
  flushMs?: number
  /** How often the path is looked at, for a router that changes it without telling (Default 1000 ms; the history
   *  calls and popstate are heard at once). */
  pollMs?: number
}

const LOCATION_EVENT = 'supersuit:locationchange'
const PATCHED = '__supersuitHistoryPatched'

/** Make history.pushState and replaceState announce themselves, once per window. */
function patchHistory(w: Window) {
  const h = w.history as History & { [PATCHED]?: boolean }
  if (!h || h[PATCHED]) return
  for (const m of ['pushState', 'replaceState'] as const) {
    const orig = h[m].bind(h)
    h[m] = ((...args: Parameters<History['pushState']>) => {
      const r = orig(...args)
      w.dispatchEvent(new Event(LOCATION_EVENT))
      return r
    }) as History['pushState']
  }
  h[PATCHED] = true
}

const CONTROL = 'button, [role="button"], input[type="submit"], input[type="button"], input[type="image"]'

/** A control's short name, never its value: data-usage, then aria-label, title, name, then its own words. */
export function controlName(el: Element): string | null {
  const attr = (n: string) => el.getAttribute(n)?.trim() || null
  const own = attr('data-usage') ?? attr('aria-label') ?? attr('title') ?? attr('name')
  if (own) return cleanAction(own)
  if (el instanceof HTMLInputElement) return cleanAction(el.type === 'submit' ? 'submit' : el.type)
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
  return cleanAction(text || el.tagName.toLowerCase())
}

/** A form's short name: data-usage, aria-label, name, id; `search` for a form with a search field. Never its fields. */
export function formName(form: HTMLFormElement): string {
  const attr = (n: string) => form.getAttribute(n)?.trim() || null
  const own = attr('data-usage') ?? attr('aria-label') ?? attr('name') ?? attr('id')
  if (own) return cleanAction(own) ?? 'form'
  if (form.getAttribute('role') === 'search' || form.querySelector('input[type="search"], [role="searchbox"]')) return 'search'
  return 'form'
}

export function startTracker(env: TrackerEnv, o: TrackerOptions): { stop(): void; navigate(path: string): void; flush(leaving?: boolean): void } {
  const { window: w, document: d } = env
  const coarseNarrow = typeof w.matchMedia === 'function' && w.matchMedia('(pointer: coarse) and (max-width: 820px)').matches
  const device: UsageDevice = deviceOf(w.navigator?.userAgent ?? '', coarseNarrow)
  let queue: UsageEventIn[] = []
  let path: string | null = null
  let shownMs = 0
  let shownSince: number | null = null

  const push = (e: UsageEventIn) => {
    queue.push(e)
    if (queue.length >= MAX_BATCH) flush(false)
  }
  const visible = () => d.visibilityState !== 'hidden'
  const pause = () => { if (shownSince !== null) { shownMs += env.now() - shownSince; shownSince = null } }
  const resume = () => { if (shownSince === null && visible()) shownSince = env.now() }

  function leave() {
    if (path === null) return
    pause()
    push({ kind: 'leave', path, ms: Math.round(shownMs), device, t: env.now() })
    shownMs = 0
  }
  function navigate(next: string) {
    const p = cleanPath(next)
    if (!p || p === path) return
    leave()
    path = p
    push({ kind: 'view', path: p, device, t: env.now() })
    resume()
  }
  function flush(leaving = false) {
    if (!queue.length) return
    const batch = queue
    queue = []
    env.send(o.endpoint, batch, leaving)
  }
  const current = () => navigate(w.location.pathname)

  const onClick = (ev: Event) => {
    const t = ev.target as Element | null
    const el = t && typeof t.closest === 'function' ? t.closest(CONTROL) : null
    if (!el || el.closest('[data-usage-ignore]') || (el as HTMLButtonElement).disabled) return
    // A submit button's press is counted as its form being sent (below), never twice.
    const isSubmit = (el instanceof HTMLButtonElement && el.type === 'submit' && el.form) || (el instanceof HTMLInputElement && el.type === 'submit' && el.form)
    if (isSubmit) return
    const name = controlName(el)
    if (name && path) push({ kind: 'action', path, action: `button: ${name}`, device, t: env.now() })
  }
  const onSubmit = (ev: Event) => {
    const f = ev.target
    if (!(f instanceof HTMLFormElement) || f.closest('[data-usage-ignore]') || !path) return
    const name = formName(f)
    push({ kind: 'action', path, action: name === 'search' ? 'search' : `form: ${name}`, device, t: env.now() })
  }
  const onVisibility = () => {
    if (visible()) resume()
    else { pause(); flush(true) }
  }
  const onHide = () => { leave(); path = null; flush(true) }
  const onShow = () => current()

  patchHistory(w)
  w.addEventListener(LOCATION_EVENT, current)
  w.addEventListener('popstate', current)
  w.addEventListener('pagehide', onHide)
  w.addEventListener('pageshow', onShow)
  d.addEventListener('visibilitychange', onVisibility)
  d.addEventListener('click', onClick, true)
  d.addEventListener('submit', onSubmit, true)
  const flushTimer = env.setInterval(() => flush(false), o.flushMs ?? 5000)
  const pollTimer = env.setInterval(current, o.pollMs ?? 1000)
  current()

  return {
    navigate,
    flush,
    stop() {
      leave()
      path = null
      flush(true)
      w.removeEventListener(LOCATION_EVENT, current)
      w.removeEventListener('popstate', current)
      w.removeEventListener('pagehide', onHide)
      w.removeEventListener('pageshow', onShow)
      d.removeEventListener('visibilitychange', onVisibility)
      d.removeEventListener('click', onClick, true)
      d.removeEventListener('submit', onSubmit, true)
      env.clearInterval(flushTimer)
      env.clearInterval(pollTimer)
    },
  }
}

/** The browser's own send: sendBeacon when leaving (or when fetch is missing), else a keepalive POST. Errors are dropped:
 *  counting use must never break the app. */
export function browserSend(w: Window): TrackerEnv['send'] {
  return (endpoint, events, leaving) => {
    const body = JSON.stringify({ events })
    try {
      if ((leaving || typeof w.fetch !== 'function') && typeof w.navigator?.sendBeacon === 'function') {
        if (w.navigator.sendBeacon(endpoint, new Blob([body], { type: 'application/json' }))) return
      }
      if (typeof w.fetch === 'function') {
        void w.fetch(endpoint, { method: 'POST', body, keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'application/json' } }).catch(() => {})
      }
    } catch { /* never break the app */ }
  }
}
