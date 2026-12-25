'use client'
// THE BUTTON. One raised key that sinks when pressed. A screen has one `main` (or one `accent`, when the action is about
// another person); everything else steps back to `second` or `quiet`. It is a link when it goes somewhere and a button
// when it does something, and it is never shorter than 44 px, whatever its size says about its words.
import type { ButtonHTMLAttributes, ElementType, MouseEvent, ReactNode } from 'react'

export type ButtonLook = 'main' | 'accent' | 'second' | 'quiet' | 'danger'
export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode
  look?: ButtonLook
  size?: 'small' | 'medium' | 'large'
  /** The full width of its container. */
  wide?: boolean
  /** Before the words. Decoration: the words carry the meaning. */
  icon?: ReactNode
  /** How many wait behind it: drawn as a small count after the words, and read after them ("See what is new, 3"). */
  count?: number
  /** Doing it now: the button keeps its width, says so, and cannot be pressed twice. */
  busy?: boolean
  /** What it says while busy. Default: its own words. */
  busyWords?: string
  /** A link when given. */
  href?: string
  linkAs?: ElementType
}

export function Button({ look = 'second', size = 'medium', wide, icon, count, busy, busyWords, href, linkAs, className, children, disabled, onClick, type, ...rest }: ButtonProps) {
  const inner = <>
    {busy ? <span className="ss-btn-spin" aria-hidden="true" /> : icon != null && <span className="ss-btn-icon" aria-hidden="true">{icon}</span>}
    <span className="ss-btn-words">{busy && busyWords ? busyWords : children}</span>
    {typeof count === 'number' && count > 0 && <><span className="ss-btn-count" aria-hidden="true">{count}</span><span className="ss-btn-said">{`, ${count}`}</span></>}
  </>
  const shared = { className: ['ss-btn', className].filter(Boolean).join(' '), 'data-look': look, 'data-size': size, 'data-wide': wide ? '' : undefined, 'data-busy': busy ? '' : undefined }
  if (href != null && !disabled) {
    const Link = linkAs ?? 'a'
    // A busy link is held like a busy button: the press is dropped, so it goes nowhere twice.
    const go = (e: MouseEvent<HTMLButtonElement>) => { if (busy) { e.preventDefault(); return } onClick?.(e) }
    return <Link href={href} aria-disabled={busy || undefined} aria-busy={busy || undefined} onClick={go as never} {...(rest as object)} {...shared}>{inner}</Link>
  }
  const press = (e: MouseEvent<HTMLButtonElement>) => { if (busy) { e.preventDefault(); return } onClick?.(e) }
  return <button type={type ?? 'button'} disabled={disabled} aria-disabled={busy || undefined} aria-busy={busy || undefined} onClick={press} {...rest} {...shared}>{inner}</button>
}

/** Two or three buttons on one line, sharing its width: the ways to do one thing. */
export function ButtonRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={['ss-btn-row', className].filter(Boolean).join(' ')}>{children}</div>
}
