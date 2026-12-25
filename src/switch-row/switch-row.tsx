'use client'
// ONE SETTING THAT IS ON OR OFF, with a sentence that says what it does now. The whole row is the switch, so it is easy to
// hit; the thumb moves, so on and off never rest on colour alone; and a save that fails says so in place.
import { useId, type ReactNode } from 'react'

export interface SwitchRowProps {
  label: string
  /** What it does now. It may change with the state. */
  help?: ReactNode
  checked: boolean
  onChange: (on: boolean) => void
  disabled?: boolean
  /** Why it cannot change, in place of the help while disabled. */
  reason?: string
  /** Saving holds the row; failed is said in the danger colour. */
  status?: { state: 'saving' | 'failed'; words: string }
  className?: string
}

export function SwitchRow({ label, help, checked, onChange, disabled, reason, status, className }: SwitchRowProps) {
  const id = `ss-switch-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const saving = status?.state === 'saving'
  const line = disabled && reason ? reason : help
  return (
    <div className={['ss-switch-row', className].filter(Boolean).join(' ')} data-on={checked ? '' : undefined}>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-l`} aria-describedby={line ? `${id}-h` : undefined}
        aria-busy={saving || undefined} disabled={disabled} className="ss-switch-target" onClick={() => { if (!saving) onChange(!checked) }}>
        <span className="ss-switch-text">
          <span id={`${id}-l`} className="ss-switch-label">{label}</span>
          {line && <span id={`${id}-h`} className="ss-switch-help">{line}</span>}
        </span>
        <span className="ss-switch" aria-hidden="true"><span className="ss-switch-thumb" /></span>
      </button>
      <p role="status" className="ss-switch-status" data-state={status?.state}>{status?.words}</p>
    </div>
  )
}

/** Switch rows in one raised card. */
export function SwitchList({ children, label, className }: { children: ReactNode; label?: string; className?: string }) {
  return <div role="group" aria-label={label} className={['ss-switches', className].filter(Boolean).join(' ')}>{children}</div>
}
