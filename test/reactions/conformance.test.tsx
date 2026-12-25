// REACTIONS, AS PROPOSED 2026-12-24 (specs/reactions/SPEC.md): at rest, one small smiley and only what people gave; the
// picks wait in a tray that opens over the page. Plus the rules a screen reader and a finger meet: who gave each one is
// said, a tap takes yours back, Escape and a tap outside close the tray, and every target is 44 px.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Reactions, type ReactionsProps } from '../../src/reactions/index.js'

const css = readFileSync(resolve(__dirname, '../../src/reactions/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

const names = { ana: 'Ana', ben: 'Ben', cy: 'Cy' }
const quick = ['❤️', '😂', '🥹', '😮', '🔥', '🙏']
const one = (typed: string) => (typed.trim() === '🎉' ? '🎉' : null)
const draw = (p: Partial<ReactionsProps> = {}) => {
  const onToggle = vi.fn()
  const out = render(<Reactions me="ana" names={names} marks={[]} quick={quick} onToggle={onToggle} {...p} />)
  return { ...out, onToggle }
}
const open = () => fireEvent.click(screen.getByRole('button', { name: 'React' }))

describe('at rest', () => {
  it('with nothing given: one button and no emoji', () => {
    const { container } = draw()
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'React' })).toHaveAttribute('aria-expanded', 'false')
    for (const e of quick) expect(container.textContent).not.toContain(e)
  })
  it('the word React shows only until somebody has reacted, and never when quiet', () => {
    const { container, rerender } = draw()
    expect(container.querySelector('.ss-react-word')?.textContent).toBe('React')
    rerender(<Reactions me="ana" names={names} marks={[{ by: 'ben', emoji: '❤️' }]} quick={quick} onToggle={() => {}} />)
    expect(container.querySelector('.ss-react-word')).toBeNull()
    rerender(<Reactions me="ana" names={names} marks={[]} quick={quick} onToggle={() => {}} quiet />)
    expect(container.querySelector('.ss-react-word')).toBeNull()
    expect(screen.getByRole('button', { name: 'React' })).toBeTruthy()
  })
  it('shows only what was given, in the order it first came, each said with who gave it', () => {
    draw({ marks: [{ by: 'ben', emoji: '🔥' }, { by: 'ana', emoji: '❤️' }, { by: 'cy', emoji: '🔥' }, { by: 'cy', emoji: '🎉' }] })
    const row = screen.getByRole('group', { name: 'Reactions' })
    expect(within(row).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['🔥 from Ben and Cy', '❤️ from you', '🎉 from Cy', 'React'])
    expect(within(row).getByRole('button', { name: '❤️ from you' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(row).getByRole('button', { name: '🔥 from Ben and Cy' })).toHaveAttribute('aria-pressed', 'false')
  })
  it('a count shows from two; one person needs no number', () => {
    const { container } = draw({ marks: [{ by: 'ben', emoji: '🔥' }, { by: 'cy', emoji: '🔥' }, { by: 'ben', emoji: '❤️' }] })
    expect(Array.from(container.querySelectorAll('.ss-react-chip')).map((c) => c.textContent)).toEqual(['🔥2', '❤️'])
  })
  it('the same person twice is one person', () => {
    draw({ marks: [{ by: 'ben', emoji: '🔥' }, { by: 'ben', emoji: '🔥' }] })
    expect(screen.getByRole('button', { name: '🔥 from Ben' }).textContent).toBe('🔥')
  })
})

describe('who gave it, without a list (changed 2026-12-25)', () => {
  const face = (id: string) => <i data-face={id} />
  it('a chip carries the faces of the others who gave it; yours is the tint, so no face says it again', () => {
    const { container } = draw({ face, marks: [{ by: 'ana', emoji: '❤️' }, { by: 'ben', emoji: '❤️' }, { by: 'ana', emoji: '🔥' }] })
    const chips = [...container.querySelectorAll('.ss-react-chip')]
    expect(chips.map((c) => [...c.querySelectorAll('[data-face]')].map((f) => f.getAttribute('data-face')))).toEqual([['ben'], []])
    expect(chips.map((c) => c.querySelector('.ss-react-n'))).toEqual([null, null])
    expect(chips.map((c) => c.getAttribute('aria-label'))).toEqual(['❤️ from you and Ben', '🔥 from you'])
    expect(chips[0].querySelector('.ss-react-faces')!.getAttribute('aria-hidden')).toBe('true')
  })
  it('three faces at most, then how many more', () => {
    const many = Object.fromEntries('abcdef'.split('').map((x) => [x, x.toUpperCase()]))
    const { container } = draw({ face, names: many, marks: 'abcdef'.split('').map((by) => ({ by, emoji: '🔥' })) })
    expect(container.querySelectorAll('[data-face]')).toHaveLength(3)
    expect(container.querySelector('.ss-react-n')!.textContent).toBe('+3')
  })
})

describe('the smiley alone, for the end of a line that is already there (changed 2026-12-25)', () => {
  it('draws no chip and takes no room of its own; its tray opens inwards from the right', () => {
    const { container, onToggle } = draw({ addOnly: true, marks: [{ by: 'ben', emoji: '🔥' }] })
    expect(container.querySelector('.ss-react-chip')).toBeNull()
    expect(container.querySelector('.ss-react')!.hasAttribute('data-add')).toBe(true)
    expect(container.querySelector('.ss-react-word')).toBeNull()
    expect(rule('.ss-react[data-add]')).toMatch(/min-height: 0/)
    expect(rule('.ss-react[data-add] .ss-react-add')).toMatch(/margin: -6px -10px -6px 0/)
    expect(rule('.ss-react[data-add] .ss-react-tray')).toMatch(/left: auto; right: 0/)
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Add 🔥' }))
    expect(onToggle).toHaveBeenCalledWith('🔥', true)
  })
})

describe('giving one and taking it back', () => {
  it('a tap on a given one adds yours, and a tap on yours takes it back', () => {
    const { onToggle } = draw({ marks: [{ by: 'ben', emoji: '🔥' }, { by: 'ana', emoji: '❤️' }] })
    fireEvent.click(screen.getByRole('button', { name: '🔥 from Ben' }))
    fireEvent.click(screen.getByRole('button', { name: '❤️ from you' }))
    expect(onToggle.mock.calls).toEqual([['🔥', true], ['❤️', false]])
  })
  it('the smiley opens the picks, focus goes to the first, and a pick closes them', () => {
    const { onToggle } = draw()
    open()
    const tray = screen.getByRole('group', { name: 'Choose a reaction' })
    expect(within(tray).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(quick.map((e) => `Add ${e}`))
    expect(document.activeElement).toBe(within(tray).getByRole('button', { name: 'Add ❤️' }))
    fireEvent.click(within(tray).getByRole('button', { name: 'Add 😂' }))
    expect(onToggle).toHaveBeenCalledWith('😂', true)
    expect(screen.queryByRole('group', { name: 'Choose a reaction' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'React' }))
  })
  it('one you gave is pressed in the tray, and takes back', () => {
    const { onToggle } = draw({ marks: [{ by: 'ana', emoji: '🔥' }] })
    open()
    const mine = screen.getByRole('button', { name: 'Remove 🔥' })
    expect(mine).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(mine)
    expect(onToggle).toHaveBeenCalledWith('🔥', false)
  })
  it('Escape closes and gives focus back; a tap outside closes', () => {
    draw(); open()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Add ❤️' }), { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'Choose a reaction' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'React' }))
    open()
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('group', { name: 'Choose a reaction' })).toBeNull()
  })
  it('the arrow keys move along the picks', () => {
    draw(); open()
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add 😂' }))
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add 🙏' }))
  })
  it('busy takes no tap', () => {
    draw({ busy: true, marks: [{ by: 'ben', emoji: '🔥' }] })
    for (const b of screen.getAllByRole('button')) expect(b).toBeDisabled()
  })
})

describe('where the tray opens', () => {
  // jsdom lays nothing out, so each element here says where it is.
  const at = (r: Partial<DOMRect>) => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}), ...r }) as DOMRect
  const place = (tray: Partial<DOMRect>, pane?: Partial<DOMRect>) => {
    const real = Element.prototype.getBoundingClientRect
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.classList.contains('ss-react-tray')) return at(tray)
      if (this.id === 'pane' && pane) return at(pane)
      return real.call(this)
    })
    render(<div id="pane" style={pane ? { overflowY: 'auto' } : {}}><Reactions me="ana" names={names} marks={[]} quick={quick} onToggle={() => {}} /></div>)
    open()
    spy.mockRestore()
    return screen.getByRole('group', { name: 'Choose a reaction' })
  }
  it('on its own row, over the chips and the smiley alone: no words above or below it are covered', () => {
    const css = readFileSync(resolve(__dirname, '../../src/reactions/styles.css'), 'utf8')
    const tray = /\.ss-react-tray \{([^}]*)\}/.exec(css)![1]
    // The row is 32 px and the tray 52: ten past it on each side, which is the space the row has around it.
    expect(tray).toMatch(/bottom: -10px/); expect(tray).not.toMatch(/top:/)
    expect(css).not.toMatch(/data-above/)
  })
  it('the second tap of a double tap on the smiley, which lands on the tray, gives nothing', () => {
    const onToggle = vi.fn()
    render(<Reactions me="ana" names={names} marks={[]} quick={quick} onToggle={onToggle} />)
    open()
    const first = screen.getByRole('group', { name: 'Choose a reaction' }).querySelector('button')!
    fireEvent.click(first, { detail: 2 }); expect(onToggle).not.toHaveBeenCalled()
    fireEvent.click(first, { detail: 1 }); expect(onToggle).toHaveBeenCalledTimes(1)
  })
  it('pulled back from the right edge of the pane it is in', () => {
    expect(place({ top: 300, bottom: 352, left: 300, right: 616 }, { top: 0, bottom: 700, left: 0, right: 600 }).style.marginLeft).toBe('-28px')
  })
})

describe('any other emoji', () => {
  it('is offered only when the app says how to read one', () => {
    draw(); open()
    expect(screen.queryByRole('button', { name: 'Add any emoji' })).toBeNull()
  })
  it('opens a field, ignores what is not one emoji, and gives the one that is', () => {
    const { onToggle } = draw({ readEmoji: one }); open()
    fireEvent.click(screen.getByRole('button', { name: 'Add any emoji' }))
    const field = screen.getByRole('textbox', { name: 'Pick any emoji' })
    fireEvent.change(field, { target: { value: 'hi' } })
    expect(onToggle).not.toHaveBeenCalled()
    fireEvent.change(field, { target: { value: '🎉' } })
    expect(onToggle).toHaveBeenCalledWith('🎉', true)
    expect(screen.queryByRole('textbox')).toBeNull()
  })
  it('one you already gave is not given twice, nor taken back by typing it', () => {
    const { onToggle } = draw({ readEmoji: one, marks: [{ by: 'ana', emoji: '🎉' }] }); open()
    fireEvent.click(screen.getByRole('button', { name: 'Add any emoji' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Pick any emoji' }), { target: { value: '🎉' } })
    expect(onToggle).not.toHaveBeenCalled()
  })
})

describe('other shapes', () => {
  it('picksShown keeps the picks on the page, for a screen that is there to react', () => {
    const { container } = draw({ picksShown: true, marks: [{ by: 'ben', emoji: '🎉' }] })
    expect(screen.getByRole('group', { name: 'Choose a reaction' })).toBeTruthy()
    expect(container.querySelector('.ss-react-tray')).toHaveAttribute('data-inline')
    expect(screen.queryByRole('button', { name: 'React' })).toBeNull()
    expect(screen.getByRole('button', { name: '🎉 from Ben' })).toBeTruthy()
  })
  it('with the picks shown, one that only you gave is marked in the tray and not said twice', () => {
    draw({ picksShown: true, marks: [{ by: 'ana', emoji: '❤️' }, { by: 'ana', emoji: '🔥' }, { by: 'ben', emoji: '🔥' }, { by: 'ana', emoji: '🎉' }] })
    expect(screen.queryByRole('button', { name: '❤️ from you' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Remove ❤️' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '🔥 from you and Ben' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '🎉 from you' })).toBeTruthy()
  })
  it('given only: what was given, with no smiley, and nothing at all when nothing was', () => {
    const { container, rerender } = draw({ givenOnly: true, marks: [{ by: 'ben', emoji: '🔥' }] })
    expect(screen.getAllByRole('button')).toHaveLength(1)
    rerender(<Reactions me="ana" names={names} marks={[]} quick={quick} onToggle={() => {}} givenOnly />)
    expect(container.firstChild).toBeNull()
  })
  it('takes the app\'s own words', () => {
    draw({ words: { react: 'Reagir', from: (e, who) => `${e} de ${who.join(', ')}` }, marks: [{ by: 'ben', emoji: '🔥' }] })
    expect(screen.getByRole('button', { name: 'Reagir' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '🔥 de Ben' })).toBeTruthy()
  })
})

describe('looks', () => {
  it('a given one is 32 px tall with a 44 px target, and has no outline', () => {
    expect(rule('.ss-react .ss-react-chip')).toMatch(/height: 32px/)
    expect(rule('.ss-react .ss-react-chip')).not.toMatch(/border: 1px|box-shadow: inset/)
    expect(css).toMatch(/\.ss-react \.ss-react-chip::after, \.ss-react \.ss-react-add::after \{ content: ""; position: absolute; inset: -6px 0; \}/)
    expect(rule('.ss-react .ss-react-chip')).toMatch(/min-width: 44px/)
  })
  it('the smiley is quiet: no ground, no outline, the quiet colour, 44 px wide', () => {
    expect(rule('.ss-react .ss-react-add')).toMatch(/background: none/)
    expect(rule('.ss-react .ss-react-add')).toMatch(/color: var\(--muted-foreground\b/)
    expect(rule('.ss-react .ss-react-add')).toMatch(/min-width: 44px/)
  })
  it('the tray floats over the page, so opening it moves nothing, and is never wider than the window', () => {
    expect(rule('.ss-react-tray')).toMatch(/position: absolute/)
    expect(rule('.ss-react-tray')).toMatch(/max-width: calc\(100vw - 24px\)/)
    expect(rule('.ss-react-tray')).toMatch(/box-shadow: var\(--elev-3\b/)
    expect(rule('.ss-react .ss-react-pick'), 'a pick is round: as wide as it is tall').toMatch(/width: 44px; min-width: 38px; height: 44px/)
  })
  it('yours is tinted with the accent, and motion stops when the person asks', () => {
    expect(rule('.ss-react .ss-react-chip[aria-pressed="true"]')).toMatch(/var\(--accent-ink/)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
  })
})
