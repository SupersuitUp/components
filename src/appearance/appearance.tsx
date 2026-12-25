'use client'
// LIGHT OR DARK. System (the default) follows the phone; Light and Dark stay put. The choice is this device's, kept in its
// own storage, never the account's: a phone in bed and a laptop at a desk are used differently. The same three words, the
// same default and the same `data-appearance` on <html> as Supertools (2026-12-22), so a person learns it once.
//
// The colours are appTheme's (theme/app.ts): with no script at all the page still follows the phone. The script below only
// adds a person's own choice, before the first paint, so a page never flashes the other look.
import { useEffect, useSyncExternalStore } from 'react'
import { ChoiceChips } from '../choice-chips/index.js'
import { APPEARANCE_KEY, type Appearance } from './script.js'

let choice: Appearance = 'system'
let ready = false
const listeners = new Set<() => void>()
const query = () => (typeof window === 'undefined' ? undefined : window.matchMedia?.('(prefers-color-scheme: dark)'))
const stored = (): Appearance => {
  try { const v = window.localStorage.getItem(APPEARANCE_KEY); return v === 'light' || v === 'dark' ? v : 'system' } catch { return choice }
}

function paint() {
  const dark = choice === 'dark' || (choice === 'system' && !!query()?.matches)
  document.documentElement.dataset.appearance = dark ? 'dark' : 'light'
  // The browser's own bar takes the page's colour, read from the page itself so no colour is written twice.
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--background').trim()
  if (bg) for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) m.content = bg
  for (const l of listeners) l()
}

/** Follow the phone and other tabs from now on. Mount <AppearanceSync/> once in the app's layout; it calls this. */
export function followAppearance(): () => void {
  const media = query()
  const onMedia = () => { if (choice === 'system') paint() }
  const onStorage = (e: StorageEvent) => { if (e.key === null || e.key === APPEARANCE_KEY) { choice = stored(); paint() } }
  choice = stored(); ready = true; paint()
  media?.addEventListener('change', onMedia)
  window.addEventListener('storage', onStorage)
  return () => { media?.removeEventListener('change', onMedia); window.removeEventListener('storage', onStorage) }
}

export function setAppearance(next: Appearance): void {
  try { if (next === 'system') window.localStorage.removeItem(APPEARANCE_KEY); else window.localStorage.setItem(APPEARANCE_KEY, next) } catch { /* Kept for this visit. */ }
  choice = next; ready = true
  paint()
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l) } },
    () => { if (!ready) { choice = stored(); ready = true } return choice },
    () => 'system',
  )
}

/** Draws nothing. Once, in the app's layout. */
export function AppearanceSync() {
  useEffect(() => followAppearance(), [])
  return null
}

export interface AppearanceWords { label: string; help: string; system: string; light: string; dark: string }
export const defaultAppearanceWords: AppearanceWords = {
  label: 'Appearance', help: 'System follows this device’s light or dark mode.', system: 'System', light: 'Light', dark: 'Dark',
}

/** The setting itself, for an app's Settings page. */
export function AppearanceChoice({ words, className }: { words?: Partial<AppearanceWords>; className?: string }) {
  const w = { ...defaultAppearanceWords, ...words }
  const value = useAppearance()
  const option = (v: Appearance) => ({ value: v, label: <span className="ss-look"><span aria-hidden="true" className="ss-look-swatch" data-look={v} />{w[v]}</span> })
  return (
    <ChoiceChips className={['ss-looks', className].filter(Boolean).join(' ')} label={w.label} help={w.help} mode="one" required layout="wrap"
      value={value} options={[option('system'), option('light'), option('dark')]}
      onChange={(next) => { if (next === 'system' || next === 'light' || next === 'dark') setAppearance(next) }} />
  )
}
