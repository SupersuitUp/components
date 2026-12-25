// THE SWITCH ROW, AS PROPOSED 2026-12-24 (specs/switch-row/SPEC.md): off, on, saving, a failed save, and cannot change.
// Plus the rules a screen reader and a finger meet: the whole row is one switch named by its label and described by its
// sentence, its state is said and shown by a thumb that moves, a failed save is said in place, and the row is 60 px tall.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SwitchList, SwitchRow } from '../../src/switch-row/index.js'

const css = readFileSync(resolve(__dirname, '../../src/switch-row/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

describe('on and off', () => {
  it('the whole row is one switch, named by its label and described by its sentence', () => {
    const { container } = render(<SwitchRow label="Quiet at night" help="From 10 pm to 7 am" checked={false} onChange={() => {}} />)
    const sw = screen.getByRole('switch', { name: 'Quiet at night' })
    expect(sw).toHaveAccessibleDescription('From 10 pm to 7 am')
    expect(sw.getAttribute('aria-checked')).toBe('false')
    expect(sw.tagName).toBe('BUTTON')
    expect(sw.classList.contains('ss-switch-target')).toBe(true)
    expect(container.querySelectorAll('button')).toHaveLength(1)
    expect(container.querySelector('.ss-switch')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('a tap asks for the other state; the app keeps the state, and the sentence may change with it', () => {
    const asked = vi.fn()
    function Buzz() {
      const [on, setOn] = useState(true)
      return <SwitchRow label="Someone shares a moment" help={on ? 'Your phone buzzes' : 'Off'} checked={on} onChange={(v) => { asked(v); setOn(v) }} />
    }
    const { container } = render(<Buzz />)
    const sw = screen.getByRole('switch', { name: 'Someone shares a moment' })
    expect(sw.getAttribute('aria-checked')).toBe('true')
    expect((container.querySelector('.ss-switch-row') as HTMLElement).dataset.on).toBe('')
    fireEvent.click(sw)
    expect(asked).toHaveBeenLastCalledWith(false)
    expect(sw.getAttribute('aria-checked')).toBe('false')
    expect(sw).toHaveAccessibleDescription('Off')
    expect((container.querySelector('.ss-switch-row') as HTMLElement).dataset.on).toBeUndefined()
    fireEvent.click(sw)
    expect(asked).toHaveBeenLastCalledWith(true)
  })

  it('on and off never rest on colour alone: the thumb moves', () => {
    expect(rule('.ss-switch-row[data-on] .ss-switch-thumb')).toMatch(/transform: translateX\(20px\)/)
    expect(css, 'the off track has its own role, and the old one when a theme has none').toMatch(/\n\.ss-switch \{[^}]*background: var\(--track-off, var\(--input, #C5B399\)\)/)
    expect(rule('.ss-switch-row[data-on] .ss-switch')).toMatch(/background: var\(--switch-on, var\(--accent-fill\b/)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.ss-switch, \.ss-switch-thumb \{ transition: none; \} \}/)
  })

  it('a row with no sentence has no description', () => {
    render(<SwitchRow label="Large text" checked={false} onChange={() => {}} />)
    expect(screen.getByRole('switch').hasAttribute('aria-describedby')).toBe(false)
  })
})

describe('saving and a failed save', () => {
  it('saving holds the row: it says so, and a second tap asks for nothing', () => {
    const onChange = vi.fn()
    render(<SwitchRow label="Weekly letter" help="Every Sunday" checked onChange={onChange} status={{ state: 'saving', words: 'Saving' }} />)
    const sw = screen.getByRole('switch')
    expect(sw.getAttribute('aria-busy')).toBe('true')
    expect(screen.getByRole('status').textContent).toBe('Saving')
    fireEvent.click(sw)
    fireEvent.click(sw)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('a failed save is said in place, in the danger colour, and a tap tries again', () => {
    const onChange = vi.fn()
    const { container } = render(<SwitchRow label="Weekly letter" help="Every Sunday" checked onChange={onChange} status={{ state: 'failed', words: 'That did not save. Tap to try again.' }} />)
    const status = screen.getByRole('status')
    expect(status.textContent).toBe('That did not save. Tap to try again.')
    expect(status.dataset.state).toBe('failed')
    expect(container.querySelector('.ss-switch-row')?.contains(status)).toBe(true)
    expect(rule('.ss-switch-status[data-state="failed"]')).toMatch(/color: var\(--destructive\b/)
    const sw = screen.getByRole('switch')
    expect(sw.hasAttribute('aria-busy')).toBe(false)
    fireEvent.click(sw)
    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('the status line is on the page before anything is said, so a screen reader hears it arrive', () => {
    const { rerender } = render(<SwitchRow label="Weekly letter" checked onChange={() => {}} />)
    const status = screen.getByRole('status')
    expect(status.textContent).toBe('')
    rerender(<SwitchRow label="Weekly letter" checked onChange={() => {}} status={{ state: 'failed', words: 'That did not save.' }} />)
    expect(screen.getByRole('status')).toBe(status)
    expect(status.textContent).toBe('That did not save.')
  })
})

describe('cannot change', () => {
  it('disabled: it does nothing, and the reason takes the place of the sentence', () => {
    const onChange = vi.fn()
    render(<SwitchRow label="Large text" help="Bigger words everywhere" checked={false} disabled reason="Your phone sets this" onChange={onChange} />)
    const sw = screen.getByRole('switch', { name: 'Large text' }) as HTMLButtonElement
    expect(sw.disabled).toBe(true)
    expect(sw).toHaveAccessibleDescription('Your phone sets this')
    expect(screen.queryByText('Bigger words everywhere')).toBeNull()
    fireEvent.click(sw)
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('sizes and the list', () => {
  it('the row is one target at least 60 px tall, with a 52 by 32 px switch', () => {
    expect(rule('.ss-switch-target')).toMatch(/width: 100%; min-height: 60px/)
    expect(css).toMatch(/\n\.ss-switch \{[^}]*width: 52px; height: 32px/)
    expect(rule('.ss-switch-target:focus-visible')).toMatch(/outline: 2px solid var\(--ring\b/)
    expect(rule('.ss-switch-label')).toMatch(/font-size: 17px/)
    expect(rule('.ss-switch-help')).toMatch(/font-size: 14px/)
  })

  it('the dot takes the theme\'s own colour while the switch is on, so it is never white on a pale track at night', () => {
    expect(rule('.ss-switch-row[data-on] .ss-switch-thumb')).toMatch(/background: var\(--switch-dot-on, #FFFFFF\)/)
    expect(rule('.ss-switch-row[data-on] .ss-switch')).toMatch(/background: var\(--switch-on, var\(--accent-fill/)
  })

  it('a switch list is one named group in a raised card, with a line between rows', () => {
    const { container } = render(<SwitchList label="Alerts">
      <SwitchRow label="Someone shares a moment" checked onChange={() => {}} />
      <SwitchRow label="Quiet at night" checked={false} onChange={() => {}} />
    </SwitchList>)
    const group = screen.getByRole('group', { name: 'Alerts' })
    expect(within(group).getAllByRole('switch')).toHaveLength(2)
    expect(container.querySelector('.ss-switches')).toBe(group)
    expect(rule('.ss-switches')).toMatch(/box-shadow: var\(--elev-1, 0 0 0 1px var\(--border\b/)
    expect(rule('.ss-switches > .ss-switch-row + .ss-switch-row::before')).toMatch(/height: 1px; background: var\(--border\b/)
  })
})
