// THE CARD, AS PROPOSED 2026-12-24 (specs/card/SPEC.md): raised or a well, with a picture, a title, one quiet line and
// what can be done. Plus the rules a screen reader meets: the title is a real heading, and a card with a label is a
// named region.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Card } from '../../src/card/index.js'

const css = readFileSync(resolve(__dirname, '../../src/card/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

describe('anatomy', () => {
  it('title, one quiet line, then what can be done, in that order', () => {
    const { container } = render(<Card title="Ask Aunt June about 1974" line="She has not answered a question this week." actions={<button type="button">Ask her</button>} />)
    const card = container.querySelector('section.ss-card') as HTMLElement
    expect(card.dataset.look).toBe('raised')
    const main = card.querySelector('.ss-card-main') as HTMLElement
    expect([...main.children].map((c) => c.className)).toEqual(['ss-card-title', 'ss-card-line', 'ss-card-actions'])
    expect(within(card).getByRole('heading', { level: 2, name: 'Ask Aunt June about 1974' })).toBeTruthy()
    expect(card.querySelector('.ss-card-line')?.textContent).toBe('She has not answered a question this week.')
    expect(within(card).getByRole('button', { name: 'Ask her' })).toBeTruthy()
  })

  it('the title takes level 3 when the page asks', () => {
    render(<Card title="3 new moments" level={3} />)
    expect(screen.getByRole('heading', { level: 3, name: '3 new moments' })).toBeTruthy()
  })

  it('a picture sits at the left of the words; without one there is no empty space for it', () => {
    const { container, rerender } = render(<Card lead={<span data-testid="pic" />} title="3 new moments" />)
    const card = container.querySelector('.ss-card') as HTMLElement
    expect(card.dataset.lead).toBe('')
    expect(card.firstElementChild?.className).toBe('ss-card-lead')
    expect(within(card.firstElementChild as HTMLElement).getByTestId('pic')).toBeTruthy()
    expect(rule('.ss-card-lead')).toMatch(/flex: none/)
    rerender(<Card title="3 new moments" />)
    expect(card.dataset.lead).toBeUndefined()
    expect(card.querySelector('.ss-card-lead')).toBeNull()
  })

  it('children sit between the line and the actions; parts that are not given are not drawn', () => {
    const { container } = render(<Card><p data-testid="own">Anything</p></Card>)
    expect(container.querySelector('.ss-card-title')).toBeNull()
    expect(container.querySelector('.ss-card-line')).toBeNull()
    expect(container.querySelector('.ss-card-actions')).toBeNull()
    expect(screen.getByTestId('own').parentElement?.className).toBe('ss-card-main')
  })
})

describe('what a screen reader meets', () => {
  it('a card with a label is a region with that name; a card without one is not a landmark', () => {
    const { rerender } = render(<Card aria-label="New moments" title="3 new moments" />)
    expect(screen.getByRole('region', { name: 'New moments' })).toBeTruthy()
    rerender(<Card title="3 new moments" />)
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('the card itself is not a button or a link: what opens is the button inside it', () => {
    const { container } = render(<Card title="3 new moments" actions={<a href="/moments">See them</a>} />)
    const card = container.querySelector('.ss-card') as HTMLElement
    expect(card.tagName).toBe('SECTION')
    expect(card.hasAttribute('tabindex')).toBe(false)
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
})

describe('looks', () => {
  it('raised lifts off the page: the card role, the depth, and a hairline when no depth is set', () => {
    expect(rule('.ss-card')).toMatch(/background: var\(--card\b/)
    expect(rule('.ss-card')).toMatch(/background-image: var\(--sheen-surface, none\)/)
    expect(rule('.ss-card')).toMatch(/box-shadow: var\(--elev-1, 0 0 0 1px var\(--border\b/)
    expect(rule('.ss-card')).toMatch(/border-radius: 22px/)
    expect(rule('.ss-card')).toMatch(/padding: 18px/)
  })

  it('a well is pressed into the page, with no sheen', () => {
    const { container } = render(<Card look="well" title="You are all caught up" />)
    expect((container.querySelector('.ss-card') as HTMLElement).dataset.look).toBe('well')
    expect(rule('.ss-card[data-look="well"]')).toMatch(/box-shadow: var\(--well, inset 0 0 0 1px var\(--border\b/)
    expect(rule('.ss-card[data-look="well"]')).toMatch(/background-image: none/)
  })

  it('the title is 22 px in the display face, the line 15 px in the quiet colour, and long words wrap', () => {
    expect(rule('.ss-card-title')).toMatch(/font-family: var\(--font-display\b/)
    expect(rule('.ss-card-title')).toMatch(/font-size: 22px/)
    expect(rule('.ss-card-title')).toMatch(/overflow-wrap: anywhere/)
    expect(rule('.ss-card-line')).toMatch(/font-size: 15px/)
    expect(rule('.ss-card-line')).toMatch(/color: var\(--muted-foreground\b/)
    expect(rule('.ss-card-actions')).toMatch(/flex-wrap: wrap/)
  })
})

describe('a corner', () => {
  it('holds one quiet control at the top right, read after the words and before the buttons', () => {
    const { container } = render(<Card title="Bo asks for $1,200" line="Only you can approve it" corner={<button type="button" aria-label="Something is off">x</button>} actions={<button type="button">Decide</button>} />)
    const order = Array.from(container.querySelectorAll('h2, p, button')).map((e) => e.getAttribute('aria-label') ?? e.textContent)
    expect(order).toEqual(['Bo asks for $1,200', 'Only you can approve it', 'Something is off', 'Decide'])
    expect(container.querySelector('.ss-card')).toHaveAttribute('data-corner')
  })
  it('keeps 44 px of the title free for it, and stands the picture level with the title', () => {
    expect(rule('.ss-card')).toMatch(/position: relative/)
    expect(rule('.ss-card-corner')).toMatch(/position: absolute; top: 8px; right: 8px/)
    expect(rule('.ss-card[data-corner] .ss-card-title')).toMatch(/padding-right: 32px/)
    expect(rule('.ss-card[data-corner]')).toMatch(/align-items: flex-start/)
  })
  it('a card with none has no empty corner', () => {
    const { container } = render(<Card title="Two new moments" />)
    expect(container.querySelector('.ss-card-corner')).toBeNull()
    expect(container.querySelector('.ss-card')).not.toHaveAttribute('data-corner')
  })
})
