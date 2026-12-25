// THE NOTICE SETTINGS' APPROVED STATES (spec approved 2026-12-06 with the shared notification bell design), each in
// both Maison themes: This phone in each of its five states plus a refusal, What buzzes your phone with Buzz / Bell
// only / Off, and Quiet hours on and off. Plus the rules: the phone's prompt comes only from Turn on; each three-way
// switch is a radiogroup with one option in the tab order and arrow keys; quiet hours is a switch; the times are
// "HH:MM" fields named From and To; the words are the prototype's.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NoticeSettings, type NoticeKindSetting, type NoticeSettingsProps } from '../../src/notice-settings/index.js'

const css = readFileSync(resolve(__dirname, '../../src/notice-settings/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

const kinds: NoticeKindSetting[] = [
  { id: 'replies', name: 'Replies and messages to you', detail: 'When someone writes back to something of yours', value: 'buzz' },
  { id: 'moments', name: 'New moments', detail: 'When someone shares a moment', value: 'bell' },
  { id: 'inspo', name: 'Inspo', detail: 'Saves to the shared board', value: 'off' },
]
function props(over: Partial<NoticeSettingsProps> = {}): NoticeSettingsProps {
  return {
    appName: 'Day Ones',
    phone: { state: 'ask', onTurnOn: vi.fn(), onTest: vi.fn() },
    kinds, onKind: vi.fn(),
    quiet: { on: true, from: '22:00', to: '07:00', onToggle: vi.fn(), onChange: vi.fn() },
    ...over,
  }
}
const phoneSection = () => screen.getByRole('region', { name: 'This phone' })

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('three named sections, in order, and the note under the kinds', () => {
    const { container } = render(<div className={theme}><NoticeSettings {...props()} /></div>)
    expect([...container.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(['This phone', 'What buzzes your phone', 'Quiet hours'])
    expect(container.textContent).toContain('Everything still shows in the bell. "Off" hides it from the bell too.')
  })

  it('This phone, ask: "Buzzes are not on yet", Turn on asks the phone', () => {
    const p = props()
    render(<div className={theme}><NoticeSettings {...p} /></div>)
    const s = phoneSection()
    expect(s.textContent).toContain('Buzzes are not on yet')
    expect(s.textContent).toContain('Your phone will ask once.')
    fireEvent.click(within(s).getByRole('button', { name: 'Turn on' }))
    expect(p.phone.onTurnOn).toHaveBeenCalledOnce()
  })

  it('This phone, later: the same as ask', () => {
    render(<div className={theme}><NoticeSettings {...props({ phone: { state: 'later', onTurnOn: vi.fn(), onTest: vi.fn() } })} /></div>)
    expect(phoneSection().textContent).toContain('Buzzes are not on yet')
    expect(within(phoneSection()).getByRole('button', { name: 'Turn on' })).toBeTruthy()
  })

  it('This phone, on: Send a test', () => {
    const p = props({ phone: { state: 'on', onTurnOn: vi.fn(), onTest: vi.fn() } })
    render(<div className={theme}><NoticeSettings {...p} /></div>)
    const s = phoneSection()
    expect(s.textContent).toContain('Buzzes are on for this phone')
    expect(s.textContent).toContain('Checked just now with the server.')
    fireEvent.click(within(s).getByRole('button', { name: 'Send a test' }))
    expect(p.phone.onTest).toHaveBeenCalledOnce()
  })

  it('This phone, denied: the exact path, and no button', () => {
    render(<div className={theme}><NoticeSettings {...props({ phone: { state: 'denied', onTurnOn: vi.fn(), onTest: vi.fn() } })} /></div>)
    const s = phoneSection()
    expect(s.textContent).toContain('Turned off in your phone’s Settings')
    expect(s.textContent).toContain('Settings, Notifications, Day Ones.')
    expect(within(s).queryByRole('button')).toBeNull()
  })

  it('This phone, install: How opens the Home Screen steps', () => {
    const onShowHow = vi.fn()
    render(<div className={theme}><NoticeSettings {...props({ phone: { state: 'install', onTurnOn: vi.fn(), onTest: vi.fn(), onShowHow } })} /></div>)
    const s = phoneSection()
    expect(s.textContent).toContain('Not on your Home Screen yet')
    expect(s.textContent).toContain('Add the app to your Home Screen to get buzzes.')
    fireEvent.click(within(s).getByRole('button', { name: 'How' }))
    expect(onShowHow).toHaveBeenCalledOnce()
    const dialog = screen.getByRole('dialog', { name: 'Add Day Ones to your Home Screen' })
    expect(dialog.textContent).toContain('Tap the Share button at the bottom of Safari.')
  })

  it('a refused phone says why', () => {
    render(<div className={theme}><NoticeSettings {...props({ phone: { state: 'ask', onTurnOn: vi.fn(), onTest: vi.fn(), refused: 'This phone is already set up for another member' } })} /></div>)
    expect(phoneSection().textContent).toContain('This phone is already set up for another member')
  })

  it('What buzzes your phone: one radiogroup per kind, the value checked, a tap calls onKind', () => {
    const p = props()
    render(<div className={theme}><NoticeSettings {...p} /></div>)
    const groups = screen.getAllByRole('radiogroup')
    expect(groups).toHaveLength(3)
    const replies = screen.getByRole('radiogroup', { name: 'Replies and messages to you' })
    expect(within(replies).getAllByRole('radio').map((r) => r.textContent)).toEqual(['Buzz', 'Bell only', 'Off'])
    expect(within(replies).getByRole('radio', { name: 'Buzz' })).toHaveAttribute('aria-checked', 'true')
    expect(within(screen.getByRole('radiogroup', { name: 'New moments' })).getByRole('radio', { name: 'Bell only' })).toHaveAttribute('aria-checked', 'true')
    expect(within(screen.getByRole('radiogroup', { name: 'Inspo' })).getByRole('radio', { name: 'Off' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(within(replies).getByRole('radio', { name: 'Off' }))
    expect(p.onKind).toHaveBeenCalledWith('replies', 'off')
  })

  it('Quiet hours on: the switch is on and the two times show; off: the times hide', () => {
    const p = props()
    const { rerender } = render(<div className={theme}><NoticeSettings {...p} /></div>)
    const sw = screen.getByRole('switch', { name: 'Hold buzzes at night' })
    expect(sw).toHaveAttribute('aria-checked', 'true')
    expect((screen.getByLabelText('From') as HTMLInputElement).value).toBe('22:00')
    expect((screen.getByLabelText('To') as HTMLInputElement).value).toBe('07:00')
    expect(screen.getByText('Nothing buzzes then. It waits in the bell.')).toBeTruthy()
    fireEvent.click(sw)
    expect(p.quiet.onToggle).toHaveBeenCalledWith(false)
    rerender(<div className={theme}><NoticeSettings {...props({ quiet: { ...p.quiet, on: false } })} /></div>)
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false')
    expect(screen.queryByLabelText('From')).toBeNull()
  })
})

it('a changed time calls onChange(from, to)', () => {
  const p = props()
  render(<NoticeSettings {...p} />)
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '23:30' } })
  expect(p.quiet.onChange).toHaveBeenCalledWith('23:30', '07:00')
  fireEvent.change(screen.getByLabelText('To'), { target: { value: '06:15' } })
  expect(p.quiet.onChange).toHaveBeenCalledWith('22:00', '06:15')
})

it('0.7.10: a cleared time field changes nothing', () => {
  const p = props()
  render(<NoticeSettings {...p} />)
  fireEvent.change(screen.getByLabelText('From'), { target: { value: '' } })
  fireEvent.change(screen.getByLabelText('To'), { target: { value: '' } })
  expect(p.quiet.onChange).not.toHaveBeenCalled()
})

it('0.7.10: the install steps take the settings\' words', () => {
  render(<NoticeSettings {...props({ phone: { state: 'install', onTurnOn: vi.fn(), onTest: vi.fn() } })} installWords={{ stepsTitle: (app) => `${app} auf den Home-Bildschirm`, gotIt: 'OK' }} />)
  fireEvent.click(screen.getByRole('button', { name: 'How' }))
  const d = screen.getByRole('dialog', { name: 'Day Ones auf den Home-Bildschirm' })
  expect(within(d).getByRole('button', { name: 'OK' })).toBeTruthy()
})

it('a three-way switch has one option in the tab order, and the arrow keys move the choice', () => {
  function Live() {
    const [v, setV] = useState<NoticeKindSetting['value']>('bell')
    return <NoticeSettings {...props({ kinds: [{ ...kinds[1], value: v }], onKind: (_id, value) => setV(value) })} />
  }
  render(<Live />)
  const g = screen.getByRole('radiogroup', { name: 'New moments' })
  const radios = within(g).getAllByRole('radio')
  expect(radios.map((r) => r.getAttribute('tabindex'))).toEqual(['-1', '0', '-1'])
  fireEvent.keyDown(radios[1], { key: 'ArrowRight' })
  expect(within(g).getByRole('radio', { name: 'Off' })).toHaveAttribute('aria-checked', 'true')
  expect(document.activeElement).toBe(within(g).getByRole('radio', { name: 'Off' }))
  fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowRight' })
  expect(within(g).getByRole('radio', { name: 'Buzz' })).toHaveAttribute('aria-checked', 'true')
  fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowLeft' })
  expect(within(g).getByRole('radio', { name: 'Off' })).toHaveAttribute('aria-checked', 'true')
})

it('targets are at least 44 px; the switch is the accent when on', () => {
  expect(rule('.ss-nset-option')).toMatch(/min-height: 44px/)
  expect(rule('.ss-nset-switch')).toMatch(/width: 51px/)
  expect(rule('.ss-nset-switch[aria-checked="true"]')).toMatch(/background: var\(--switch-on, var\(--accent-ink/)
  expect(rule('.ss-nset-switch[aria-checked="true"]::after'), 'the dot shows on its track at night').toMatch(/background: var\(--switch-dot-on, #FFFFFF\)/)
  expect(rule('.ss-nset-btn')).toMatch(/min-height: 44px/)
})

it('from 1024 px each kind\'s switch sits at the right of its name', () => {
  const i = css.indexOf('@media (min-width: 1024px) {')
  expect(i).toBeGreaterThan(-1)
  expect(css.slice(i)).toMatch(/\.ss-nset-row\[data-kind\] \{[^}]*grid-template-columns: minmax\(0, 1fr\) auto/)
})

describe('Changed 2026-12-24 (proposed): sentence-case headings and raised cards', () => {
  it('a section heading is 15 px semibold in sentence case, not small capitals', () => {
    expect(rule('.ss-nset-head')).toMatch(/margin: 22px var\(--ss-gutter, 16px\) 10px; font-size: 15px; font-weight: 600/)
    expect(rule('.ss-nset-head')).not.toMatch(/text-transform|letter-spacing/)
    expect(rule('.ss-nset-head')).toMatch(/color: var\(--muted-foreground\b/)
  })
  it('a card takes the sheen and the first height; with no depth set it keeps its 1 px edge', () => {
    expect(rule('.ss-nset-card')).toMatch(/background-image: var\(--sheen-surface, none\); box-shadow: var\(--elev-1, 0 0 0 1px var\(--border, #D9CDBB\)\)/)
  })
  it('the selected option is a raised key with ink words, so a page of twelve kinds has no twelve filled blocks', () => {
    const chosen = rule('.ss-nset-option[aria-checked="true"]')
    expect(chosen).toMatch(/background: var\(--raised, var\(--card, #FAF7F2\)\)/)
    expect(chosen).toMatch(/color: var\(--foreground, #2A231B\); font-weight: 600/)
    expect(chosen).not.toMatch(/accent/)
    expect(rule('.ss-nset-option')).toMatch(/color: var\(--muted-foreground, #665B4D\)/)
  })
  it('the quiet hours switch is the switch row\'s: a clear off track and a white thumb', () => {
    expect(rule('.ss-nset-switch')).toMatch(/background: var\(--track-off, var\(--input, #C5B399\)\)/)
    expect(css).toMatch(/\.ss-nset-switch::after \{[^}]*background: #FFFFFF/)
  })
  it('the sections sit on the page\'s edge, whatever its width', () => {
    for (const r of ['.ss-nset-card', '.ss-nset-note', '.ss-nset-head']) expect(rule(r)).toMatch(/var\(--ss-gutter, 16px\)/)
  })
})

describe('Changed 2026-12-25: many kinds are grouped by tile', () => {
  const many: NoticeKindSetting[] = [
    { id: 'r', name: 'Replies to you', detail: 'When someone replies', value: 'buzz', group: 'Cowitness' },
    { id: 'm', name: 'New moments', detail: 'When someone shares', value: 'buzz', group: 'Cowitness' },
    { id: 'i', name: 'Saves', detail: 'Saves to the board', value: 'off', group: 'Inspo' },
    { id: 'p', name: 'New prayers', detail: 'When someone asks', value: 'bell', group: 'Pray' },
    { id: 'q', name: 'Prayed', detail: 'When someone prays', value: 'buzz', group: 'Pray' },
  ]
  it('each group is one row that says how it is set, and opens to its kinds', () => {
    const onKind = vi.fn()
    render(<NoticeSettings {...props({ kinds: many, onKind })} />)
    const section = screen.getByRole('region', { name: 'What buzzes your phone' })
    const group = (name: string) => within(section).getByRole('button', { name: new RegExp(`^${name}`) })
    expect(group('Cowitness').textContent).toBe('CowitnessAll buzz')
    expect(group('Pray').textContent).toBe('Pray1 buzz, 1 bell only')
    expect(within(section).queryAllByRole('radiogroup').map((g) => g.getAttribute('aria-label')), 'one kind alone needs no door').toEqual(['Saves'])
    fireEvent.click(group('Cowitness'))
    expect(group('Cowitness')).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(within(within(section).getByRole('radiogroup', { name: 'New moments' })).getByRole('radio', { name: 'Bell only' }))
    expect(onKind).toHaveBeenCalledWith('m', 'bell')
  })
  it('a kind alone in its tile says which tile it is', () => {
    render(<NoticeSettings {...props({ kinds: many })} />)
    expect(screen.getByRole('radiogroup', { name: 'Saves' }).closest('.ss-nset-row')!.textContent).toContain('Inspo')
  })
  it('no groups given: every kind is on the page, as before', () => {
    const { container } = render(<NoticeSettings {...props()} />)
    expect(container.querySelectorAll('[role="radiogroup"]')).toHaveLength(3)
    expect(container.querySelector('.ss-nset-group')).toBeNull()
  })
})
