'use client'
// THE SHELL'S OVERLAY: a sheet that rises from the bottom on a phone, and the same content as a centred 560 px dialog
// from 1024 px. Same content, same order. Escape and a tap on the scrim close it, as a swipe down on the sheet's
// grab handle does. While open it traps focus; when it closes, focus goes back to whatever opened it.
import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { useDesktop, useShell } from '../page-header/shell-context.js'

export interface ShellSheetProps {
  open: boolean
  onClose: () => void
  /** The overlay's name, drawn at its top. */
  title: string
  children: ReactNode
  /** The close button's name. Default "Close". */
  closeLabel?: string
  className?: string
}

/** A drag down the grab handle past this many pixels closes the sheet. */
export const SWIPE_CLOSE = 80
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function ShellSheet(p: ShellSheetProps) {
  const shell = useShell()
  const windowDesktop = useDesktop()
  const desktop = shell.inShell ? shell.desktop : windowDesktop
  const titleId = `ss-sheet-title-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const panel = useRef<HTMLDivElement>(null)
  const drag = useRef<number | null>(null)

  useEffect(() => {
    if (!p.open) return
    const opener = document.activeElement as HTMLElement | null
    const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE)
    ;(first ?? panel.current)?.focus()
    return () => { if (opener && document.contains(opener)) opener.focus() }
  }, [p.open])

  if (!p.open) return null

  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); p.onClose(); return }
    if (e.key !== 'Tab') return
    const all = [...(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    if (!all.length) { e.preventDefault(); return }
    const first = all[0], last = all[all.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  const down = (e: PointerEvent) => { drag.current = e.clientY }
  const up = (e: PointerEvent) => { if (drag.current != null && e.clientY - drag.current > SWIPE_CLOSE) p.onClose(); drag.current = null }

  const form = desktop ? 'dialog' : 'sheet'
  return (
    <div className="ss-sheet-layer" data-form={form}>
      <div className="ss-sheet-scrim" onClick={p.onClose} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        className={['ss-sheet', p.className].filter(Boolean).join(' ')} data-form={form} onKeyDown={key}>
        {form === 'sheet' && <div className="ss-sheet-grab" aria-hidden="true" onPointerDown={down} onPointerUp={up} />}
        <div className="ss-sheet-head">
          <b id={titleId} className="ss-sheet-title">{p.title}</b>
          {form === 'dialog' && (
            <button type="button" className="ss-sheet-close" aria-label={p.closeLabel ?? 'Close'} onClick={p.onClose}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          )}
        </div>
        <div className="ss-sheet-body">{p.children}</div>
        {/* A phone's sheet closes by a swipe or a tap outside, which a screen reader or a switch cannot do: it finds this. */}
        {form === 'sheet' && <button type="button" className="ss-sheet-close-said" onClick={p.onClose}>{p.closeLabel ?? 'Close'}</button>}
      </div>
    </div>
  )
}
