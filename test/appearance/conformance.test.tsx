// APPEARANCE, AS PROPOSED 2026-12-24 (specs/appearance/SPEC.md): System, Light or Dark. The rules a person meets: three
// named choices read as one question, System the default, the choice remembered on this device, the phone followed only
// on System, another tab's choice followed, and a device that refuses storage still working for this visit.
//
// The part keeps its state in its module, as one page does. Each test loads a fresh copy, as a fresh page would.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APPEARANCE_KEY, APPEARANCE_SCRIPT } from '../../src/appearance/script.js'

const css = readFileSync(resolve(__dirname, '../../src/appearance/styles.css'), 'utf8')
const html = document.documentElement
const load = async () => { vi.resetModules(); return import('../../src/appearance/index.js') }

// This device's storage, which a test can make refuse. One store stands in for `localStorage` however it is reached.
let kept = new Map<string, string>()
let refuses = false
const no = () => { if (refuses) throw new Error('storage refused') }
const store = {
  getItem: (k: string) => { no(); return kept.has(k) ? (kept.get(k) as string) : null },
  setItem: (k: string, v: string) => { no(); kept.set(k, String(v)) },
  removeItem: (k: string) => { no(); kept.delete(k) },
}
const localStorage = store
// The phone's own light or dark mode, which a test can flip.
let phoneDark = false
const phoneListeners = new Set<() => void>()
const phone = (dark: boolean) => { phoneDark = dark; for (const l of [...phoneListeners]) l() }
// Another tab wrote to the same storage.
const otherTab = (value: string | null) => {
  if (value === null) localStorage.removeItem(APPEARANCE_KEY); else localStorage.setItem(APPEARANCE_KEY, value)
  window.dispatchEvent(new StorageEvent('storage', { key: APPEARANCE_KEY, newValue: value }))
}
const chosen = () => screen.getAllByRole('radio').find((r) => r.getAttribute('aria-checked') === 'true')?.textContent

beforeEach(() => {
  phoneDark = false
  phoneListeners.clear()
  kept = new Map(); refuses = false
  vi.stubGlobal('localStorage', store)
  Object.defineProperty(window, 'localStorage', { configurable: true, value: store })
  delete html.dataset.appearance
  html.removeAttribute('style')
  document.head.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove())
  window.matchMedia = ((q: string) => ({
    get matches() { return q.includes('prefers-color-scheme: dark') ? phoneDark : false },
    media: q,
    addEventListener: (_: string, l: () => void) => { phoneListeners.add(l) },
    removeEventListener: (_: string, l: () => void) => { phoneListeners.delete(l) },
  })) as unknown as typeof window.matchMedia
})
afterEach(() => { vi.unstubAllGlobals() })

describe('the setting', () => {
  it('one question, "Appearance", with three named choices and a line that says what System does', async () => {
    const { AppearanceChoice } = await load()
    render(<AppearanceChoice />)
    const group = screen.getByRole('radiogroup', { name: 'Appearance' })
    expect(group).toHaveAccessibleDescription('System follows this device’s light or dark mode.')
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['System', 'Light', 'Dark'])
    expect(screen.getByRole('radio', { name: 'System' })).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Light' })).toBeTruthy()
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeTruthy()
  })

  it('System is the default, and the small pictures are decoration', async () => {
    const { AppearanceChoice } = await load()
    const { container } = render(<AppearanceChoice />)
    expect(chosen()).toBe('System')
    const swatches = [...container.querySelectorAll('.ss-look-swatch')] as HTMLElement[]
    expect(swatches.map((s) => s.dataset.look)).toEqual(['system', 'light', 'dark'])
    for (const s of swatches) expect(s.getAttribute('aria-hidden')).toBe('true')
  })

  it('a second tap on the chosen one never clears it: there is always an answer', async () => {
    const { AppearanceChoice } = await load()
    render(<AppearanceChoice />)
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(chosen()).toBe('Dark')
    expect(screen.getByRole('radiogroup').getAttribute('aria-required')).toBe('true')
  })

  it('words can be replaced', async () => {
    const { AppearanceChoice } = await load()
    render(<AppearanceChoice words={{ label: 'Aussehen', system: 'Automatisch', dark: 'Dunkel' }} />)
    expect(screen.getByRole('radiogroup', { name: 'Aussehen' })).toBeTruthy()
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['Automatisch', 'Light', 'Dunkel'])
  })

  it('the chosen one is ringed and ticked, not filled, so both sample pictures stay true', () => {
    expect(css).toMatch(/\.ss-looks \.ss-chip\[aria-checked="true"\] \{[^}]*box-shadow: 0 0 0 2px var\(--accent-ink\b/)
    expect(css).toMatch(/\.ss-look-swatch\[data-look="light"\]::after \{ display: none; \}/)
  })
})

describe('the choice is remembered on this device', () => {
  it('choosing Dark marks the page and keeps the choice; a new visit starts with it', async () => {
    const first = await load()
    const view = render(<first.AppearanceChoice />)
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(html.dataset.appearance).toBe('dark')
    expect(localStorage.getItem(APPEARANCE_KEY)).toBe('dark')
    expect(chosen()).toBe('Dark')
    view.unmount()

    const next = await load()
    render(<><next.AppearanceSync /><next.AppearanceChoice /></>)
    expect(chosen()).toBe('Dark')
    expect(html.dataset.appearance).toBe('dark')
  })

  it('choosing Light keeps a dark phone light; choosing System again forgets the choice', async () => {
    phoneDark = true
    const { AppearanceChoice, AppearanceSync } = await load()
    render(<><AppearanceSync /><AppearanceChoice /></>)
    expect(html.dataset.appearance).toBe('dark')
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }))
    expect(html.dataset.appearance).toBe('light')
    expect(localStorage.getItem(APPEARANCE_KEY)).toBe('light')
    fireEvent.click(screen.getByRole('radio', { name: 'System' }))
    expect(localStorage.getItem(APPEARANCE_KEY)).toBeNull()
    expect(html.dataset.appearance).toBe('dark')
    expect(chosen()).toBe('System')
  })

  it('anything else found in storage is read as System', async () => {
    localStorage.setItem(APPEARANCE_KEY, 'sepia')
    const { AppearanceChoice } = await load()
    render(<AppearanceChoice />)
    expect(chosen()).toBe('System')
  })
})

describe('following the phone', () => {
  it('on System the page follows the phone, as it changes', async () => {
    const { AppearanceSync } = await load()
    render(<AppearanceSync />)
    expect(html.dataset.appearance).toBe('light')
    act(() => phone(true))
    expect(html.dataset.appearance).toBe('dark')
    act(() => phone(false))
    expect(html.dataset.appearance).toBe('light')
  })

  it('on Light or Dark the phone is not followed', async () => {
    const { AppearanceSync, AppearanceChoice } = await load()
    render(<><AppearanceSync /><AppearanceChoice /></>)
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }))
    act(() => phone(true))
    expect(html.dataset.appearance).toBe('light')
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    act(() => phone(false))
    expect(html.dataset.appearance).toBe('dark')
    expect(chosen()).toBe('Dark')
  })

  it('it stops following when the app takes it off the page', async () => {
    const { AppearanceSync } = await load()
    const view = render(<AppearanceSync />)
    view.unmount()
    expect(phoneListeners.size).toBe(0)
    phone(true)
    expect(html.dataset.appearance).toBe('light')
  })

  it('AppearanceSync draws nothing', async () => {
    const { AppearanceSync } = await load()
    const { container } = render(<AppearanceSync />)
    expect(container.innerHTML).toBe('')
  })
})

describe('another tab', () => {
  it('a choice made in another tab is followed here, and shown in the setting', async () => {
    const { AppearanceSync, AppearanceChoice } = await load()
    render(<><AppearanceSync /><AppearanceChoice /></>)
    expect(chosen()).toBe('System')
    act(() => otherTab('dark'))
    expect(html.dataset.appearance).toBe('dark')
    expect(chosen()).toBe('Dark')
    act(() => otherTab(null))
    expect(html.dataset.appearance).toBe('light')
    expect(chosen()).toBe('System')
  })

  it('another key changing in storage changes nothing', async () => {
    const { AppearanceSync, AppearanceChoice } = await load()
    render(<><AppearanceSync /><AppearanceChoice /></>)
    fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'something.else', newValue: 'light' })) })
    expect(html.dataset.appearance).toBe('dark')
    expect(chosen()).toBe('Dark')
  })
})

describe('a device that refuses storage', () => {
  const refuse = () => { refuses = true }

  it('nothing crashes: it starts on System and follows the phone', async () => {
    refuse()
    phoneDark = true
    const { AppearanceSync, AppearanceChoice } = await load()
    expect(() => render(<><AppearanceSync /><AppearanceChoice /></>)).not.toThrow()
    expect(chosen()).toBe('System')
    expect(html.dataset.appearance).toBe('dark')
  })

  it('a choice still works, and is kept for this visit', async () => {
    refuse()
    const { AppearanceSync, AppearanceChoice } = await load()
    render(<><AppearanceSync /><AppearanceChoice /></>)
    expect(() => fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))).not.toThrow()
    expect(html.dataset.appearance).toBe('dark')
    expect(chosen()).toBe('Dark')
    act(() => phone(false))
    expect(html.dataset.appearance).toBe('dark')
    expect(() => fireEvent.click(screen.getByRole('radio', { name: 'System' }))).not.toThrow()
    expect(chosen()).toBe('System')
  })
})

describe('the browser\'s own bar', () => {
  it('takes the page\'s colour, read from the page itself', async () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'; meta.content = '#000000'
    document.head.append(meta)
    html.style.setProperty('--background', '#141B19')
    const { setAppearance } = await load()
    setAppearance('dark')
    expect(meta.content).toBe('#141B19')
  })
})

describe('the script for <head>, which runs before the first paint', () => {
  const run = () => new Function(APPEARANCE_SCRIPT)()

  it('is a fixed string that reads the one storage key', () => {
    expect(APPEARANCE_KEY).toBe('app.appearance')
    expect(APPEARANCE_SCRIPT).toContain(`'${APPEARANCE_KEY}'`)
    expect(APPEARANCE_SCRIPT).not.toMatch(/<\/?script/i)
  })

  it('a stored choice wins over the phone', () => {
    phoneDark = true
    localStorage.setItem(APPEARANCE_KEY, 'light')
    run()
    expect(html.dataset.appearance).toBe('light')
    phoneDark = false
    localStorage.setItem(APPEARANCE_KEY, 'dark')
    run()
    expect(html.dataset.appearance).toBe('dark')
  })

  it('with no choice it follows the phone', () => {
    run()
    expect(html.dataset.appearance).toBe('light')
    phoneDark = true
    run()
    expect(html.dataset.appearance).toBe('dark')
  })

  it('a device that refuses storage does not stop the page: it follows the phone', () => {
    refuses = true
    phoneDark = true
    expect(run).not.toThrow()
    expect(html.dataset.appearance).toBe('dark')
  })

  it('marks the page the same way the part does, so the two never disagree', async () => {
    phoneDark = true
    run()
    const fromScript = html.dataset.appearance
    delete html.dataset.appearance
    const { AppearanceSync } = await load()
    render(<AppearanceSync />)
    expect(html.dataset.appearance).toBe(fromScript)
  })
})
