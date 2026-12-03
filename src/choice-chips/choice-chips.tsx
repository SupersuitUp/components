'use client'
// PICK ONE OR PICK SEVERAL, AS PILLS (spec approved 2026-12-02). Pick several is a row of toggle chips, each a
// <button aria-pressed> with a tick when chosen, so the state never rests on colour. Pick one is a segmented track
// with radio semantics: one option in the tab order, arrow keys that move the choice and skip disabled options. A
// track that does not fit its container draws as wrapping chips and keeps the radio semantics; that switch is
// measured, never set by a breakpoint. Changes are immediate: onChange on every tap, no Apply button.
import { useCallback, useId, useLayoutEffect, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export interface ChoiceOption {
  value: string
  label: ReactNode
  /** Shown in place, never chosen. Say why in the help line. */
  disabled?: boolean
}
export interface ChoiceChipsWords {
  /** The marker after the label of an optional question. */
  optional: string
}
export const defaultChoiceChipsWords: ChoiceChipsWords = { optional: '(optional)' }

interface Common {
  label: ReactNode
  options: ChoiceOption[]
  /** Under the chips. Also the description of every disabled chip. */
  help?: ReactNode
  /** Adds "(optional)" after the label. In pick one, also lets a second tap clear the choice. */
  optional?: boolean
  words?: Partial<ChoiceChipsWords>
  className?: string
}
export interface SeveralProps extends Common {
  mode: 'several'
  value: string[]
  onChange: (value: string[]) => void
}
export interface OneProps extends Common {
  mode: 'one'
  value: string | null
  onChange: (value: string | null) => void
  /** A required question: a second tap never clears it. */
  required?: boolean
  /** `auto` (default) measures: a track that does not fit draws as wrapping chips. `track` and `wrap` force one form. */
  layout?: 'auto' | 'track' | 'wrap'
}
export type ChoiceChipsProps = SeveralProps | OneProps

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect
const idOf = (raw: string) => raw.replace(/[^a-zA-Z0-9_-]/g, '')

export const Tick = () => (
  <svg className="ss-chip-tick" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7" /></svg>
)

/** The track's form: measured against the container, so the same set sits on one line where it fits. */
function useForm(layout: 'auto' | 'track' | 'wrap', key: string) {
  const host = useRef<HTMLDivElement>(null)
  const natural = useRef(0)
  const [measured, setMeasured] = useState<'track' | 'wrap'>('track')
  const measure = useCallback(() => {
    const h = host.current
    if (!h) return
    const track = h.querySelector<HTMLElement>('.ss-seg-track')
    if (track) {
      natural.current = track.scrollWidth
      if (track.scrollWidth > h.clientWidth) setMeasured('wrap')
    } else if (natural.current && h.clientWidth >= natural.current) setMeasured('track')
  }, [])
  // A new set of options has a new natural width: draw it as a track again and measure that.
  useIso(() => { natural.current = 0; setMeasured('track') }, [key])
  useIso(() => { if (layout === 'auto') measure() })
  useEffect(() => {
    if (layout !== 'auto' || typeof ResizeObserver === 'undefined' || !host.current) return
    const ro = new ResizeObserver(() => measure())
    ro.observe(host.current)
    return () => ro.disconnect()
  }, [layout, measure])
  return { host, form: layout === 'auto' ? measured : layout }
}

export function ChoiceChips(p: ChoiceChipsProps) {
  const w = { ...defaultChoiceChipsWords, ...p.words }
  const id = idOf(useId())
  const labelId = `ss-chips-label-${id}`
  const helpId = `ss-chips-help-${id}`
  const optionsKey = p.options.map((o) => o.value).join('\u0000')
  const { host, form } = useForm(p.mode === 'one' ? (p.layout ?? 'auto') : 'wrap', optionsKey)
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const label = <div id={labelId} className="ss-chips-label">{p.label}{p.optional && <> <small>{w.optional}</small></>}</div>
  const help = p.help != null ? <p id={helpId} className="ss-chips-help">{p.help}</p> : null
  const describedBy = p.help != null ? helpId : undefined

  let body: ReactNode
  if (p.mode === 'several') {
    const chosen = new Set(p.value)
    body = (
      <div role="group" aria-labelledby={labelId} aria-describedby={describedBy} className="ss-chips-set">
        {p.options.map((o) => {
          const on = chosen.has(o.value)
          return (
            <button key={o.value} type="button" className="ss-chip" aria-pressed={on} aria-disabled={o.disabled ? true : undefined}
              aria-describedby={o.disabled ? describedBy : undefined}
              onClick={() => {
                if (o.disabled) return
                p.onChange(on ? p.value.filter((v) => v !== o.value) : [...p.value, o.value])
              }}>
              {on && <Tick />}<span>{o.label}</span>
            </button>
          )
        })}
      </div>
    )
  } else {
    const one = p
    const enabled = one.options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0)
    const chosenAt = one.options.findIndex((o) => o.value === one.value && !o.disabled)
    const stop = chosenAt >= 0 ? chosenAt : (enabled[0] ?? -1)
    const pick = (i: number) => {
      const o = one.options[i]
      if (!o || o.disabled) return
      if (o.value === one.value) { if (one.optional && !one.required) one.onChange(null); return }
      one.onChange(o.value)
    }
    const key = (e: KeyboardEvent, i: number) => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        if (one.options[i]?.value !== one.value) pick(i)
        return
      }
      if (!step || !enabled.length) return
      e.preventDefault()
      const at = enabled.indexOf(i)
      const next = enabled[((at < 0 ? 0 : at + step) + enabled.length) % enabled.length]
      one.onChange(one.options[next].value)
      refs.current[next]?.focus()
    }
    const wrap = form === 'wrap'
    body = (
      <div role="radiogroup" aria-labelledby={labelId} aria-describedby={describedBy} aria-required={one.required ? true : undefined}
        className={wrap ? 'ss-chips-set' : 'ss-seg-track'}>
        {one.options.map((o, i) => {
          const on = i === chosenAt
          return (
            <button key={o.value} ref={(el) => { refs.current[i] = el }} type="button" role="radio" aria-checked={on}
              aria-disabled={o.disabled ? true : undefined} tabIndex={i === stop ? 0 : -1}
              className={wrap ? 'ss-chip' : 'ss-seg-option'} onClick={() => pick(i)} onKeyDown={(e) => key(e, i)}>
              {wrap && on && <Tick />}<span>{o.label}</span>
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div ref={host} className={['ss-chips', p.className].filter(Boolean).join(' ')} data-mode={p.mode} data-form={p.mode === 'one' ? form : 'wrap'}>
      {label}{body}{help}
    </div>
  )
}
