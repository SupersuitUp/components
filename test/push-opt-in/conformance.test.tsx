// THE PUSH OPT-IN'S APPROVED STATES (spec approved 2026-12-06 with the shared notification bell design), each in both
// Maison themes: install (with its steps in the library's ShellSheet), ask, denied, and nothing for on and later.
// Plus the rules: the prototype's exact words with the app's name; Turn on and Not now call the app; the card is a
// section named by its title; the steps sheet closes with Got it and gives focus back.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PushOptIn, type PushOptInProps } from '../../src/push-opt-in/index.js'

const css = readFileSync(resolve(__dirname, '../../src/push-opt-in/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
const props = (state: PushOptInProps['state']): PushOptInProps => ({ state, appName: 'Day Ones', onTurnOn: vi.fn(), onNotNow: vi.fn(), onShowHow: vi.fn() })

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('install: the card, and Show me how opens the steps in a sheet', () => {
    const p = props('install')
    render(<div className={theme}><PushOptIn {...p} /></div>)
    const card = screen.getByRole('region', { name: 'Get a buzz when someone replies to you' })
    expect(card.textContent).toContain('Phones only allow it for apps on the Home Screen. Add Day Ones there once, then open it from the icon.')
    const how = within(card).getByRole('button', { name: 'Show me how' })
    how.focus()
    fireEvent.click(how)
    expect(p.onShowHow).toHaveBeenCalledOnce()
    const sheet = screen.getByRole('dialog', { name: 'Add Day Ones to your Home Screen' })
    expect(sheet.classList.contains('ss-sheet')).toBe(true)
    expect([...sheet.querySelectorAll('ol li')].map((li) => li.textContent)).toEqual([
      'Tap the Share button at the bottom of Safari.',
      'Tap Add to Home Screen.',
      'Open Day Ones from the new icon, then tap Turn on here.',
    ])
    expect(sheet.querySelector('ol li b')?.textContent).toBe('Add to Home Screen')
    fireEvent.click(within(sheet).getByRole('button', { name: 'Got it' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(how)
  })

  it('ask: Turn on and Not now', () => {
    const p = props('ask')
    render(<div className={theme}><PushOptIn {...p} /></div>)
    const card = screen.getByRole('region', { name: 'Want a buzz when someone replies to you?' })
    expect(card.textContent).toContain('Only things addressed to you buzz. Everything else waits here quietly. You can change it any time.')
    fireEvent.click(within(card).getByRole('button', { name: 'Turn on' }))
    expect(p.onTurnOn).toHaveBeenCalledOnce()
    fireEvent.click(within(card).getByRole('button', { name: 'Not now' }))
    expect(p.onNotNow).toHaveBeenCalledOnce()
  })

  it('denied: the exact Settings path with the app\'s name, and no button', () => {
    render(<div className={theme}><PushOptIn {...props('denied')} /></div>)
    const card = screen.getByRole('region', { name: 'Buzzes are off for Day Ones' })
    expect(card.textContent).toContain('Your phone has them turned off. Open Settings, then Notifications, then Day Ones, and turn on Allow Notifications.')
    expect(within(card).queryByRole('button')).toBeNull()
  })

  it.each(['on', 'later'] as const)('%s: nothing is drawn', (state) => {
    const { container } = render(<div className={theme}><PushOptIn {...props(state)} /></div>)
    expect((container.firstChild as HTMLElement).childElementCount).toBe(0)
  })
})

it('nothing pops up on its own: the steps open only from Show me how', () => {
  render(<PushOptIn {...props('install')} />)
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('the card and its buttons follow the spec', () => {
  expect(rule('.ss-optin')).toMatch(/border-radius: 16px/)
  // The card ground since 2026-12-24 (spec, "Changed 2026-12-24"); the spec of 2026-12-06 said the muted ground.
  expect(rule('.ss-optin')).toMatch(/background: var\(--card\b/)
  expect(rule('.ss-optin-btn')).toMatch(/min-height: 44px/)
  expect(rule('.ss-optin-btn')).toMatch(/var\(--primary/)
})

describe('Changed 2026-12-24 (proposed): a raised card and a raised button', () => {
  it('the card takes the sheen and the first height; with no depth set it keeps its inset edge', () => {
    expect(rule('.ss-optin')).toMatch(/background: var\(--card, #FAF7F2\); background-image: var\(--sheen-surface, none\)/)
    expect(rule('.ss-optin')).toMatch(/box-shadow: var\(--elev-1, inset 0 0 0 1px var\(--border, #D9CDBB\)\)/)
  })
  it('the button has 14 px corners and the main button\'s depth; pressed it sinks; the quiet one takes no shadow', () => {
    expect(rule('.ss-optin-btn')).toMatch(/border-radius: 14px/)
    expect(rule('.ss-optin-btn')).toMatch(/background-image: var\(--sheen-primary, none\); box-shadow: var\(--btn-primary, none\)/)
    expect(rule('.ss-optin-btn:active')).toMatch(/translateY\(var\(--press-move, 0\)\); box-shadow: var\(--press, none\)/)
    expect(rule('.ss-optin-btn[data-quiet]')).toMatch(/box-shadow: none/)
  })
})

it('Changed 2026-12-24 (proposed): with reduced motion a pressed button does not move', () => {
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.ss-optin-btn:active \{ transform: none; \}/)
})
