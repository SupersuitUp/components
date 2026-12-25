'use client'
// REACTIONS (specs/reactions/SPEC.md, proposed 2026-12-24). Asked for on 2026-12-24: "the emoji reaction component can be ... much
// more cleaner and less obtrusive". So at rest a thing shows only what people gave it and one small smiley. The picks
// wait in a tray that opens on the row itself: opening it moves nothing and covers no words, and a pick closes it.
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export interface ReactionMark { by: string; emoji: string }
export interface ReactionsWords {
  react: string
  given: string
  choose: string
  add: (emoji: string) => string
  remove: (emoji: string) => string
  /** The name of a given reaction. `who` holds "you" first, then names in the order they reacted. */
  from: (emoji: string, who: string[]) => string
  you: string
  any: string
  anyField: string
  anyHint: string
}
const list = (who: string[]) => (who.length < 2 ? who.join('') : `${who.slice(0, -1).join(', ')} and ${who[who.length - 1]}`)
export const defaultReactionsWords: ReactionsWords = {
  react: 'React', given: 'Reactions', choose: 'Choose a reaction', add: (e) => `Add ${e}`, remove: (e) => `Remove ${e}`,
  from: (e, who) => `${e} from ${list(who)}`, you: 'you', any: 'Add any emoji', anyField: 'Pick any emoji', anyHint: 'Any emoji',
}

export interface ReactionsProps {
  /** Who is reading. */
  me: string
  /** Each person's name by id. */
  names: Record<string, string>
  /** Everything given so far. */
  marks: readonly ReactionMark[]
  /** The one-tap picks, in order. */
  quick: readonly string[]
  /** `value` true gives it, false takes it back. */
  onToggle: (emoji: string, value: boolean) => void
  /** Reads what was typed and returns the one emoji in it, or null. Given, the tray ends in a + for any emoji. */
  readEmoji?: (typed: string) => string | null
  busy?: boolean
  /** Under a message, where many repeat: the smiley alone, never the word. */
  quiet?: boolean
  /** The smiley alone and no chips, for the end of a line that is already there (a message's name and time). It takes no
   *  height of its own; draw what was given with `givenOnly` under the words. Added 2026-12-25. */
  addOnly?: boolean
  /** Draws a person's face by id, about 20 px. Given, each chip carries the faces of the others who gave it, three at
   *  most, so no list of names is needed beside it. Yours is the chip's tint. Added 2026-12-25. */
  face?: (id: string) => ReactNode
  /** Only what was given, with no way to open the picks here. Draws nothing when nothing was given. */
  givenOnly?: boolean
  /** The picks stay on the page. For a screen that is there to react, never under a thing being read. */
  picksShown?: boolean
  words?: Partial<ReactionsWords>
  className?: string
}

const Smiley = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.6 10.4A8.8 8.8 0 1 1 13.6 3.4" /><path d="M8.4 14.2a4.4 4.4 0 0 0 7.2 0" /><path d="M9 9.6v.3M15 9.6v.3" strokeWidth="2.2" /><path d="M19 2.6v5M16.5 5.1h5" />
  </svg>
)
const Plus = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13" /></svg>
)

/** The most faces one chip carries; the rest are a number. */
const FACES = 3

/** The right edge the tray may reach: the window's, or that of a pane around it that would cut it off. */
function rightEdge(el: HTMLElement) {
  let right = document.documentElement.clientWidth || window.innerWidth
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(n)
    if ([overflowX, overflowY].some((o) => o && o !== 'visible')) right = Math.min(right, n.getBoundingClientRect().right)
  }
  return right - 12
}

export function Reactions(p: ReactionsProps) {
  const w = { ...defaultReactionsWords, ...p.words }
  const [open, setOpen] = useState(false)
  const [typing, setTyping] = useState(false)
  const [typed, setTyped] = useState('')
  const host = useRef<HTMLDivElement>(null)
  const tray = useRef<HTMLDivElement>(null)
  const smiley = useRef<HTMLButtonElement>(null)

  const peopleOf = (emoji: string) => [...new Set(p.marks.filter((m) => m.emoji === emoji).map((m) => m.by))]
  const given = [...new Set(p.marks.map((m) => m.emoji))]
  // With the picks on the page, one only you gave is already marked there.
  const chips = p.addOnly ? [] : p.picksShown ? given.filter((e) => !p.quick.includes(e) || peopleOf(e).some((x) => x !== p.me)) : given
  const close = (refocus: boolean) => { setOpen(false); setTyping(false); setTyped(''); if (refocus) smiley.current?.focus() }

  // On the row itself, so what is being reacted to and what comes next both stay in view; pulled back from the right edge.
  useLayoutEffect(() => {
    const t = tray.current
    if (!open || !t) return
    const over = t.getBoundingClientRect().right - rightEdge(t)
    if (over > 0) t.style.marginLeft = `${-over}px`
    t.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
  }, [open])
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!host.current?.contains(e.target as Node)) close(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  if (p.givenOnly && !given.length) return null

  const pick = (emoji: string, value: boolean) => { if (!p.picksShown) close(true); p.onToggle(emoji, value) }
  const read = (text: string) => {
    const emoji = p.readEmoji?.(text)
    if (!emoji) { setTyped(text); return }
    const had = peopleOf(emoji).includes(p.me)
    if (p.picksShown) { setTyping(false); setTyped('') } else close(true)
    if (!had) p.onToggle(emoji, true)
  }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); if (p.picksShown) { setTyping(false); setTyped('') } else close(true); return }
    if (typing || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
    e.preventDefault()
    const all = [...(tray.current?.querySelectorAll<HTMLElement>('button') ?? [])]
    const i = all.indexOf(document.activeElement as HTMLElement)
    all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length]?.focus()
  }

  // The tray opens under the finger, so the second tap of a double tap lands on a pick: it gives nothing (`detail`).
  const picks = (open || p.picksShown) && !p.givenOnly && (
    <div ref={tray} role="group" aria-label={w.choose} className="ss-react-tray" data-inline={p.picksShown ? '' : undefined} onKeyDown={keys}>
      {typing ? (
        <input autoFocus type="text" className="ss-react-field" value={typed} disabled={p.busy} aria-label={w.anyField} placeholder={w.anyHint}
          enterKeyHint="done" autoComplete="off" autoCorrect="off" spellCheck={false} onChange={(e) => read(e.target.value)} />
      ) : <>
        {p.quick.map((emoji) => {
          const mine = peopleOf(emoji).includes(p.me)
          return <button key={emoji} type="button" className="ss-react-pick" disabled={p.busy} aria-pressed={mine} aria-label={mine ? w.remove(emoji) : w.add(emoji)} onClick={(e) => { if (e.detail < 2) pick(emoji, !mine) }}>{emoji}</button>
        })}
        {p.readEmoji && <button type="button" className="ss-react-pick" data-any="" disabled={p.busy} aria-label={w.any} onClick={() => setTyping(true)}><Plus /></button>}
      </>}
    </div>
  )

  return (
    <div ref={host} {...(p.addOnly ? {} : { role: 'group', 'aria-label': w.given })} data-add={p.addOnly ? '' : undefined} className={['ss-react', p.className].filter(Boolean).join(' ')}>
      {chips.map((emoji) => {
        const people = peopleOf(emoji)
        const mine = people.includes(p.me)
        const others = people.filter((x) => x !== p.me)
        const who = [...(mine ? [w.you] : []), ...others.map((x) => p.names[x] ?? x)]
        const faces = p.face ? others.slice(0, FACES) : []
        const count = p.face ? (others.length > FACES ? `+${others.length - FACES}` : '') : people.length > 1 ? String(people.length) : ''
        return (
          <button key={emoji} type="button" className="ss-react-chip" disabled={p.busy} aria-pressed={mine} aria-label={w.from(emoji, who)} title={list(who)} onClick={() => p.onToggle(emoji, !mine)}>
            <span aria-hidden="true">{emoji}</span>
            {faces.length > 0 && <span className="ss-react-faces" aria-hidden="true">{faces.map((x) => <span key={x}>{p.face!(x)}</span>)}</span>}
            {count && <span className="ss-react-n" aria-hidden="true">{count}</span>}
          </button>
        )
      })}
      {!p.givenOnly && !p.picksShown && (
        <button ref={smiley} type="button" className="ss-react-add" disabled={p.busy} aria-label={w.react} aria-haspopup="true" aria-expanded={open} onClick={() => (open ? close(false) : setOpen(true))}>
          <Smiley />{!given.length && !p.quiet && !p.addOnly && <span className="ss-react-word" aria-hidden="true">{w.react}</span>}
        </button>
      )}
      {picks}
    </div>
  )
}
