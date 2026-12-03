'use client'
// What the app shell tells the parts inside it: that there is a shell, the app's name, and whether the window is
// at least 1024 px wide (the one breakpoint, measured on the window, never on the device). The page header reads it
// to drop Back on a desktop, where the side menu shows where you are. The app shell provides it; this file lives
// with the page header so the header needs nothing from the shell's own code.
import { createContext, useContext, useSyncExternalStore } from 'react'

export const DESKTOP_QUERY = '(min-width: 1024px)'

export interface ShellState {
  /** True inside an AppShell. Outside it, the page header keeps the phone form at every width. */
  inShell: boolean
  /** The window is at least 1024 px wide. */
  desktop: boolean
  appName?: string
}

export const ShellContext = createContext<ShellState>({ inShell: false, desktop: false })
export const useShell = () => useContext(ShellContext)

const query = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(DESKTOP_QUERY) : null)
function subscribe(change: () => void) {
  const q = query()
  if (!q) return () => {}
  q.addEventListener('change', change)
  return () => q.removeEventListener('change', change)
}

/** Whether the window is at least 1024 px wide. False on the server and where matchMedia is missing. */
export function useDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => query()?.matches ?? false, () => false)
}
