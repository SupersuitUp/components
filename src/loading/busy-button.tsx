'use client'
// PIECE 3, THE BUSY BUTTON (spec approved 2026-12-03): the button half of the approved status line pair. It shows it is
// working, keeps its width, and takes one tap. The idle label and the working word sit in one grid cell (styles.css),
// the hidden one `visibility: hidden`, so the button is always as wide as the wider of the two: nothing measures and
// nothing jumps. A second tap does nothing from the first one (0 ms), before anything is awaited. It is aria-disabled,
// never `disabled`, so it keeps focus and stays in the tab order. The working word shows at once and holds at least
// 400 ms. It never shows the result: on done or failed it goes back to its label, and the status line under it
// (`@supersuit/components/empty-state`, unchanged) says what happened, with the one Try again.
// Changed 2026-12-03: `look="app"` wears the app's own button shape (its `className`); the library keeps the behaviour.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type MouseEvent } from 'react'
import { BUSY_MIN_MS } from './timing.js'

export interface BusyButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'children'> {
  /** The idle label: "Send", "Approve and send". */
  label: string
  /** The working word: "Sending", "Saving", "Approving". No ellipsis (a trailing one is dropped). */
  working: string
  /** Hold it working from outside (the app's own request state). */
  busy?: boolean
  /** The action. When it returns a promise, the button works until the promise settles. */
  onClick?: () => unknown
  /** `primary` (default, filled) or `quiet`. */
  kind?: 'primary' | 'quiet'
  /** Fill the width, as in a phone sheet's footer. */
  full?: boolean
  /**
   * `library` (default): the library's own button. `app`: the app's own button shape, from its `className`. The
   * library's size, corner, fill and type rules step aside (`kind` is ignored); the behaviour stays the library's: one
   * tap, the width kept, the working word, aria-busy. Changed 2026-12-03.
   */
  look?: 'library' | 'app'
}

const noEllipsis = (s: string) => s.replace(/\s*(…|\.\.\.)$/, '')

export function BusyButton({ label, working, busy, onClick, kind = 'primary', full, look = 'library', className, type = 'button', ...rest }: BusyButtonProps) {
  const [pending, setPending] = useState(false)
  const [holding, setHolding] = useState(false)
  const lock = useRef(false)
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const on = !!busy || pending || holding
  lock.current = on || lock.current

  // Every time work starts, the working word holds at least BUSY_MIN_MS.
  const startHold = () => {
    clearTimeout(hold.current)
    setHolding(true)
    hold.current = setTimeout(() => setHolding(false), BUSY_MIN_MS)
  }
  const wasBusy = useRef(!!busy)
  useEffect(() => { if (busy && !wasBusy.current) startHold(); wasBusy.current = !!busy }, [busy])
  useEffect(() => () => clearTimeout(hold.current), [])
  useEffect(() => { if (!on) lock.current = false }, [on])

  // While it works (the hold included), the tap is cancelled too, so a `type="submit"` button does not submit its form
  // a second time (SupersuitUp/components#2).
  const click = (e: MouseEvent<HTMLButtonElement>) => {
    if (lock.current) { e.preventDefault(); return }
    lock.current = true
    startHold()
    let out: unknown
    try { out = onClick?.() } catch (e) { lock.current = false; throw e }
    if (out && typeof (out as Promise<unknown>).then === 'function') {
      setPending(true)
      ;(out as Promise<unknown>).then(() => setPending(false), () => setPending(false))
    }
  }

  return (
    <button {...rest} type={type} className={['ss-busy', className].filter(Boolean).join(' ')} data-kind={look === 'app' ? undefined : kind}
      data-look={look === 'app' ? 'app' : undefined} data-full={full ? '' : undefined}
      aria-busy={on ? 'true' : 'false'} aria-disabled={on ? 'true' : undefined} onClick={click}>
      <span className="ss-busy-label" aria-hidden={on ? 'true' : undefined}>{label}</span>
      <span className="ss-busy-work" aria-hidden={on ? undefined : 'true'}>{noEllipsis(working)}</span>
    </button>
  )
}
