// THE DISCLOSURE, AS PROPOSED 2026-12-24 (specs/disclosure/SPEC.md): closed, open, with a count, plain or a card, kept by
// itself or by the app. Plus the rules a screen reader and a finger meet: a button inside a heading, aria-expanded,
// aria-controls only while the content is on the page, a named region, and a target at least 48 px tall.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Disclosure } from '../../src/disclosure/index.js'

const css = readFileSync(resolve(__dirname, '../../src/disclosure/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

describe('closed and open', () => {
  it('closed: a button inside a heading says it is closed, and what it hides is not on the page', () => {
    const { container } = render(<Disclosure label="How this works"><p>Anyone here can add a photo.</p></Disclosure>)
    const heading = screen.getByRole('heading', { level: 2 })
    const button = within(heading).getByRole('button', { name: 'How this works' })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(button.hasAttribute('aria-controls'), 'it points at nothing while nothing is there').toBe(false)
    expect(screen.queryByText('Anyone here can add a photo.')).toBeNull()
    expect(screen.queryByRole('region')).toBeNull()
    expect((container.querySelector('.ss-disc') as HTMLElement).dataset.open).toBeUndefined()
  })

  it('a tap opens it: aria-expanded, aria-controls at the content, and the content is a region named by the button', () => {
    const { container } = render(<Disclosure label="How this works"><p>Anyone here can add a photo.</p></Disclosure>)
    const button = screen.getByRole('button', { name: 'How this works' })
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    const region = screen.getByRole('region', { name: 'How this works' })
    expect(button.getAttribute('aria-controls')).toBe(region.id)
    expect(region.getAttribute('aria-labelledby')).toBe(button.id)
    expect(within(region).getByText('Anyone here can add a photo.')).toBeTruthy()
    expect((container.querySelector('.ss-disc') as HTMLElement).dataset.open).toBe('')
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('Anyone here can add a photo.')).toBeNull()
  })

  it('startOpen opens it from the start', () => {
    render(<Disclosure label="How this works" startOpen>Words</Disclosure>)
    expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('region')).toBeTruthy()
  })

  it('keepMounted keeps the content on the page while closed, hidden, and still pointed at', () => {
    render(<Disclosure label="Earlier" keepMounted><input aria-label="Search earlier" /></Disclosure>)
    const button = screen.getByRole('button', { name: 'Earlier' })
    const body = document.getElementById(button.getAttribute('aria-controls') as string) as HTMLElement
    expect(body.hidden).toBe(true)
    expect(screen.queryByRole('textbox'), 'hidden content is not read').toBeNull()
    fireEvent.click(button)
    expect(body.hidden).toBe(false)
    expect(screen.getByRole('textbox', { name: 'Search earlier' })).toBeTruthy()
  })

  it('two on one page never share an id', () => {
    render(<><Disclosure label="One" startOpen>1</Disclosure><Disclosure label="Two" startOpen>2</Disclosure></>)
    const [a, b] = screen.getAllByRole('region')
    expect(a.id).not.toBe(b.id)
    expect(screen.getByRole('region', { name: 'One' })).toBe(a)
    expect(screen.getByRole('region', { name: 'Two' })).toBe(b)
  })
})

describe('who keeps it open', () => {
  it('given open and onToggle, the app keeps it: a tap asks, and nothing changes until the app says so', () => {
    const onToggle = vi.fn()
    const { rerender } = render(<Disclosure label="Earlier" open={false} onToggle={onToggle}>Words</Disclosure>)
    const button = screen.getByRole('button')
    fireEvent.click(button)
    expect(onToggle).toHaveBeenCalledWith(true)
    expect(button.getAttribute('aria-expanded')).toBe('false')
    rerender(<Disclosure label="Earlier" open onToggle={onToggle}>Words</Disclosure>)
    expect(button.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(button)
    expect(onToggle).toHaveBeenLastCalledWith(false)
  })

  it('kept by itself, it still tells the app', () => {
    const onToggle = vi.fn()
    function Kept() { const [n, setN] = useState(0); return <><Disclosure label="Earlier" onToggle={(o) => { onToggle(o); setN(n + 1) }}>Words</Disclosure><output>{n}</output></> }
    render(<Kept />)
    fireEvent.click(screen.getByRole('button'))
    expect(onToggle).toHaveBeenCalledWith(true)
    expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('true')
  })
})

describe('count, level and looks', () => {
  it('a count is drawn quietly after the label and read with it', () => {
    const { container } = render(<Disclosure label="Earlier" count={14}>Words</Disclosure>)
    const button = screen.getByRole('button', { name: /^Earlier\s*14$/ })
    expect(button.textContent, 'a space sits between the label and the count').toBe('Earlier 14')
    expect(container.querySelector('.ss-disc-count')?.textContent?.trim()).toBe('14')
    expect(rule('.ss-disc-count')).toMatch(/color: var\(--muted-foreground\b/)
  })

  it('the heading takes the level the page asks for', () => {
    render(<><Disclosure label="A" level={3}>1</Disclosure><Disclosure label="B" level={4}>2</Disclosure></>)
    expect(within(screen.getByRole('heading', { level: 3 })).getByRole('button', { name: 'A' })).toBeTruthy()
    expect(within(screen.getByRole('heading', { level: 4 })).getByRole('button', { name: 'B' })).toBeTruthy()
  })

  it('the arrow is decoration, and turns over when open', () => {
    const { container } = render(<Disclosure label="A">1</Disclosure>)
    expect(container.querySelector('.ss-disc-arrow')?.getAttribute('aria-hidden')).toBe('true')
    expect(rule('.ss-disc[data-open] .ss-disc-arrow')).toMatch(/rotate\(180deg\)/)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.ss-disc-arrow \{ transition: none; \} \}/)
  })

  it('the whole heading line is the target: full width, 48 px tall, 56 px in a card', () => {
    expect(rule('.ss-disc-button')).toMatch(/width: 100%; min-height: 48px/)
    expect(rule('.ss-disc[data-look="card"] .ss-disc-button')).toMatch(/min-height: 56px/)
    expect(rule('.ss-disc-button:focus-visible')).toMatch(/outline: 2px solid var\(--ring\b/)
  })

  it('plain is the default; a card is raised, with a hairline when no depth is set', () => {
    const { container } = render(<><Disclosure label="A">1</Disclosure><Disclosure label="B" look="card">2</Disclosure></>)
    expect([...container.querySelectorAll('.ss-disc')].map((d) => (d as HTMLElement).dataset.look)).toEqual(['plain', 'card'])
    expect(rule('.ss-disc[data-look="card"]')).toMatch(/background: var\(--card\b/)
    expect(rule('.ss-disc[data-look="card"]')).toMatch(/box-shadow: var\(--elev-1, 0 0 0 1px var\(--border\b/)
  })
})
