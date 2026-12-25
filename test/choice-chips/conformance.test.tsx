// CHOICE CHIPS' APPROVED STATES (spec approved 2026-12-02, every open-question recommendation taken), each rendered in
// both Maison themes. Pick several: a role="group" of aria-pressed buttons with a tick on each chosen chip, a
// disabled chip that stays focusable and is described by the help line. Pick one: a role="radiogroup" with one
// option in the tab order, arrow keys that move the choice and skip disabled options, a second tap that clears an
// optional question and never a required one, and a track that draws as wrapping chips when it does not fit,
// keeping the radio semantics. Every chip is at least 44 px tall.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChipLinks, ChoiceChips, type ChoiceOption } from '../../src/choice-chips/index.js'

const css = readFileSync(resolve(__dirname, '../../src/choice-chips/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

const categories: ChoiceOption[] = [
  { value: 'meals', label: 'Meals' }, { value: 'travel', label: 'Travel' }, { value: 'software', label: 'Software' },
  { value: 'gifts', label: 'Gifts', disabled: true },
]
const paidWith: ChoiceOption[] = [
  { value: 'me', label: 'I paid' }, { value: 'company', label: 'The company paid' }, { value: 'split', label: 'Split', disabled: true },
]

function Several({ initial = [] as string[], onChange = (_: string[]) => {} }) {
  const [v, setV] = useState(initial)
  return <ChoiceChips mode="several" label="Category" optional help="Gifts need a receipt first." options={categories} value={v} onChange={(n) => { setV(n); onChange(n) }} />
}
function One({ initial = null as string | null, required = false, onChange = (_: string | null) => {}, layout }: { initial?: string | null; required?: boolean; onChange?: (v: string | null) => void; layout?: 'auto' | 'track' | 'wrap' }) {
  const [v, setV] = useState<string | null>(initial)
  return <ChoiceChips mode="one" label="Paid with" required={required} optional={!required} options={paidWith} value={v} layout={layout}
    help={v === 'company' ? 'The company paid, so nothing is paid back to you.' : undefined}
    onChange={(n) => { setV(n); onChange(n) }} />
}

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. several, none chosen: a group named by its label, every chip an unpressed button', () => {
    render(<div className={theme}><Several /></div>)
    const group = screen.getByRole('group', { name: 'Category (optional)' })
    const chips = within(group).getAllByRole('button')
    expect(chips).toHaveLength(4)
    for (const c of chips.slice(0, 3)) expect(c.getAttribute('aria-pressed')).toBe('false')
    expect(group.querySelectorAll('.ss-chip-tick')).toHaveLength(0)
  })

  it('2 and 3. several, one then several chosen: filled, with a tick, aria-pressed; a tap toggles only that chip', () => {
    const onChange = vi.fn()
    render(<div className={theme}><Several onChange={onChange} /></div>)
    fireEvent.click(screen.getByRole('button', { name: 'Meals' }))
    expect(onChange).toHaveBeenLastCalledWith(['meals'])
    const meals = screen.getByRole('button', { name: 'Meals' })
    expect(meals.getAttribute('aria-pressed')).toBe('true')
    expect(meals.querySelector('.ss-chip-tick')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Travel' }))
    expect(onChange).toHaveBeenLastCalledWith(['meals', 'travel'])
    expect(screen.getByRole('button', { name: 'Meals' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Meals' }))
    expect(onChange).toHaveBeenLastCalledWith(['travel'])
  })

  it('4. several, a disabled option: aria-disabled, still focusable, described by the help line, never chosen', () => {
    const onChange = vi.fn()
    render(<div className={theme}><Several onChange={onChange} /></div>)
    const gifts = screen.getByRole('button', { name: 'Gifts' })
    expect(gifts.getAttribute('aria-disabled')).toBe('true')
    expect(gifts.tabIndex).toBe(0)
    expect(gifts).toHaveAccessibleDescription('Gifts need a receipt first.')
    fireEvent.click(gifts)
    expect(onChange).not.toHaveBeenCalled()
    expect(gifts.getAttribute('aria-pressed')).toBe('false')
  })

  it('5. focus: a 2 px ring, 2 px outside the chip', () => {
    expect(rule('.ss-chip:focus-visible')).toMatch(/outline: 2px solid var\(--ring\b/)
    expect(rule('.ss-chip:focus-visible')).toMatch(/outline-offset: 2px/)
  })

  it('6. overflow on a phone: the chips wrap, 8 px apart', () => {
    render(<div className={theme}><Several /></div>)
    expect(rule('.ss-chips-set')).toMatch(/flex-wrap: wrap/)
    expect(rule('.ss-chips-set')).toMatch(/gap: 8px/)
  })

  it('7. one, none chosen (optional): a radiogroup, nothing checked, the first enabled option is the tab stop', () => {
    render(<div className={theme}><One /></div>)
    const group = screen.getByRole('radiogroup', { name: 'Paid with (optional)' })
    const radios = within(group).getAllByRole('radio')
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'false', 'false'])
    expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1])
  })

  it('8. one, one chosen: that option checked and the only tab stop; the help line can change with the choice', () => {
    const onChange = vi.fn()
    render(<div className={theme}><One onChange={onChange} /></div>)
    fireEvent.click(screen.getByRole('radio', { name: 'The company paid' }))
    expect(onChange).toHaveBeenLastCalledWith('company')
    const radios = screen.getAllByRole('radio')
    expect(radios.map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false'])
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, 0, -1])
    expect(screen.getByText('The company paid, so nothing is paid back to you.')).toBeInTheDocument()
  })

  it('a second tap clears an optional question, never a required one', () => {
    const optional = vi.fn()
    const { unmount } = render(<div className={theme}><One initial="me" onChange={optional} /></div>)
    fireEvent.click(screen.getByRole('radio', { name: 'I paid' }))
    expect(optional).toHaveBeenLastCalledWith(null)
    unmount()
    const required = vi.fn()
    render(<div className={theme}><One initial="me" required onChange={required} /></div>)
    fireEvent.click(screen.getByRole('radio', { name: 'I paid' }))
    expect(required).not.toHaveBeenCalled()
    expect(screen.getByRole('radio', { name: 'I paid' }).getAttribute('aria-checked')).toBe('true')
  })

  it('9. one, a disabled option and focus: arrow keys move the choice and skip the disabled option', () => {
    const onChange = vi.fn()
    render(<div className={theme}><One initial="company" onChange={onChange} /></div>)
    const split = screen.getByRole('radio', { name: 'Split' })
    expect(split.getAttribute('aria-disabled')).toBe('true')
    expect(split.tabIndex).toBe(-1)
    const company = screen.getByRole('radio', { name: 'The company paid' })
    company.focus()
    fireEvent.keyDown(company, { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('me') // skips Split, wraps to the first
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'I paid' }))
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('company')
    fireEvent.click(split)
    expect(onChange).toHaveBeenCalledTimes(2)
    expect(rule('.ss-seg-option:focus-visible')).toMatch(/outline: 2px solid var\(--ring\b/)
  })

  it('10. one, too wide for a track: it draws as wrapping chips and keeps radio semantics and the arrows', () => {
    const onChange = vi.fn()
    const { container } = render(<div className={theme}><One initial="me" layout="wrap" onChange={onChange} /></div>)
    const group = screen.getByRole('radiogroup', { name: 'Paid with (optional)' })
    expect((container.querySelector('.ss-chips') as HTMLElement).dataset.form).toBe('wrap')
    expect(group.querySelector('.ss-seg-track')).toBeNull()
    expect(within(group).getAllByRole('radio')).toHaveLength(3)
    fireEvent.keyDown(screen.getByRole('radio', { name: 'I paid' }), { key: 'ArrowDown' })
    expect(onChange).toHaveBeenLastCalledWith('company')
  })

  it('10, measured: the track switches to chips when it is wider than its container, and back when it fits', () => {
    const ro: { cb?: () => void } = {}
    vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { ro.cb = cb } observe() {} disconnect() {} })
    const widths = { host: 390, track: 520 }
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return this.classList.contains('ss-chips') ? widths.host : 0 })
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) { return this.classList.contains('ss-seg-track') ? widths.track : 0 })
    try {
      const { container } = render(<div className={theme}><One initial="me" /></div>)
      const host = container.querySelector('.ss-chips') as HTMLElement
      expect(host.dataset.form).toBe('wrap')
      widths.host = 1200
      act(() => ro.cb?.())
      expect(host.dataset.form).toBe('track')
      expect(host.querySelector('.ss-seg-track')).not.toBeNull()
    } finally { client.mockRestore(); scroll.mockRestore(); vi.unstubAllGlobals() }
  })

  it('11. desktop, one line: with room each group sits on one line; a track never wraps or scrolls inside itself', () => {
    expect(rule('.ss-seg-track')).toMatch(/flex-wrap: nowrap/)
    expect(rule('.ss-seg-track')).toMatch(/overflow: hidden/)
    expect(rule('.ss-seg-track')).toMatch(/display: inline-flex/)
  })
})

it('every chip and segment is at least 44 px tall, chosen is primary, and the label and help sit where the spec puts them', () => {
  expect(rule('.ss-chip')).toMatch(/min-height: 44px/)
  expect(rule('.ss-seg-option')).toMatch(/min-height: 44px/)
  expect(rule('.ss-chip[aria-pressed="true"], .ss-chip[aria-checked="true"], .ss-chip[aria-current]')).toMatch(/var\(--primary\b/)
  expect(rule('.ss-seg-option[aria-checked="true"]')).toMatch(/var\(--primary\b/)
  expect(rule('.ss-chip[aria-disabled="true"]')).toMatch(/var\(--muted\b/)
  expect(rule('.ss-seg-track')).toMatch(/padding: 2px/)
  expect(rule('.ss-chips-label')).toMatch(/margin: 0 0 8px/)
  expect(rule('.ss-chips-help')).toMatch(/margin: 6px 0 0/)
  for (const role of ['--card', '--input', '--primary', '--primary-foreground', '--muted', '--border', '--placeholder', '--foreground', '--muted-foreground', '--ring']) {
    expect(css, role).toContain(`var(${role}`)
  }
})

it('the optional marker can be replaced', () => {
  render(<ChoiceChips mode="several" label="Tags" optional options={categories} value={[]} onChange={() => {}} words={{ optional: '(facultatif)' }} />)
  expect(screen.getByRole('group', { name: 'Tags (facultatif)' })).toBeInTheDocument()
})

describe('Changed 2026-12-24 (proposed): depth, with the old look as the fallback', () => {
  it('a chip is a raised key; with no depth set it keeps the card ground and its inset edge', () => {
    expect(rule('.ss-chip')).toMatch(/background: var\(--raised, var\(--card, #FAF7F2\)\); background-image: var\(--sheen-quiet, none\)/)
    expect(rule('.ss-chip')).toMatch(/box-shadow: var\(--btn-quiet, inset 0 0 0 1px var\(--input, #C5B399\)\)/)
    expect(rule('.ss-chip')).toMatch(/min-height: 44px/)
  })
  it('a pressed chip sinks, a chosen chip stays pressed, and a disabled chip takes no sheen', () => {
    expect(rule('.ss-chip:active:not([aria-disabled="true"])')).toMatch(/translateY\(var\(--press-move, 0\)\)/)
    expect(rule('.ss-chip:active:not([aria-disabled="true"])')).toMatch(/box-shadow: var\(--press, inset 0 0 0 1px var\(--input, #C5B399\)\)/)
    expect(rule('.ss-chip[aria-pressed="true"], .ss-chip[aria-checked="true"], .ss-chip[aria-current]')).toMatch(/background-image: var\(--sheen-primary, none\)/)
    expect(rule('.ss-chip[aria-pressed="true"], .ss-chip[aria-checked="true"], .ss-chip[aria-current]')).toMatch(/box-shadow: var\(--press, none\)/)
    expect(rule('.ss-chip[aria-disabled="true"]')).toMatch(/background-image: none/)
  })
  it('the track is a well, with its inset edge when no depth is set; the chosen segment takes the sheen', () => {
    expect(rule('.ss-seg-track')).toMatch(/box-shadow: var\(--well, inset 0 0 0 1px var\(--border, #D9CDBB\)\)/)
    expect(rule('.ss-seg-option[aria-checked="true"]')).toMatch(/background-image: var\(--sheen-primary, none\)/)
    expect(rule('.ss-seg-option[aria-checked="true"]')).toMatch(/box-shadow: inset 0 1px 0 rgb\(255 255 255 \/ 0\.2\), 0 1px 3px rgb\(0 0 0 \/ 0\.28\)/)
  })
})

describe('ChipLinks (proposed 2026-12-24): a filter whose choice is in the address', () => {
  const links = [{ href: '/projects', label: 'Everyone', current: true }, { href: '/projects?who=ada', label: 'Waiting on Ada', count: 2 }, { href: '/projects?who=bo', label: 'Waiting on Bo', count: 1, needsYou: true }]
  it('is a named nav of links, the open one said, the count read with its label', () => {
    render(<ChipLinks label="Whose" links={links} />)
    const nav = screen.getByRole('navigation', { name: 'Whose' })
    expect(within(nav).getAllByRole('link').map((a) => a.textContent)).toEqual(['Everyone', 'Waiting on Ada 2', 'Waiting on Bo 1'])
    expect(within(nav).getByRole('link', { name: 'Everyone' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Waiting on Ada 2' })).not.toHaveAttribute('aria-current')
    expect(within(nav).getByText('1')).toHaveAttribute('data-needs-you')
  })
  it('renders with the app\'s own link', () => {
    const Own = (p: any) => <a data-own="" {...p} />
    render(<ChipLinks label="Whose" links={links} linkAs={Own} />)
    expect(screen.getByRole('link', { name: 'Everyone' })).toHaveAttribute('data-own')
  })
  it('looks like a chip, and the open one like a chosen chip', () => {
    render(<ChipLinks label="Whose" links={links} />)
    expect(screen.getByRole('link', { name: 'Everyone' }).className).toBe('ss-chip')
    expect(css).toMatch(/\.ss-chip\[aria-checked="true"\], \.ss-chip\[aria-current\] \{ background: var\(--primary/)
  })
  it('scroll keeps one line that runs to both edges of the page, with room for the focus ring and the shadow', () => {
    const { container } = render(<ChipLinks label="Whose" links={links} scroll />)
    expect(container.querySelector('.ss-chip-links')).toHaveAttribute('data-scroll')
    expect(rule('.ss-chip-links[data-scroll]')).toMatch(/margin-inline: calc\(-1 \* var\(--ss-gutter, 16px\)\); padding: 4px 36px 10px var\(--ss-gutter, 16px\); overflow-x: auto/)
    expect(rule('.ss-chip-links[data-scroll]'), 'a cut chip fades into the edge').toMatch(/mask-image: linear-gradient\(90deg, transparent, #000 var\(--ss-gutter, 16px\), #000 calc\(100% - 36px\), transparent\)/)
  })
})
