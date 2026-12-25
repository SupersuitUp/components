// THE BUTTON, AS PROPOSED 2026-12-24 (specs/button/SPEC.md): five looks, three sizes, wide, an icon, a count, busy and
// not yet. Plus the rules a screen reader and a finger meet: the words are the name, an icon is decoration, a count is
// read with the words, no button is shorter than 44 px, a busy button cannot be pressed twice, and a button that goes
// somewhere is a link.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState, type ReactNode } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Button, ButtonRow } from '../../src/button/index.js'

const css = readFileSync(resolve(__dirname, '../../src/button/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

describe('what is read aloud', () => {
  it('the words are the name, and it is a button that does not send a form', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Share</Button>)
    const b = screen.getByRole('button', { name: 'Share' })
    expect(b.getAttribute('type')).toBe('button')
    fireEvent.click(b)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('an icon is decoration: hidden from a screen reader, so the name stays the words', () => {
    const { container } = render(<Button icon={<svg data-testid="ico" />}>Choose photos</Button>)
    expect(screen.getByRole('button')).toHaveAccessibleName('Choose photos')
    expect(container.querySelector('.ss-btn-icon')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('a count is drawn after the words and read after them, with a comma between; none is drawn for 0', () => {
    const { container, rerender } = render(<Button look="accent" count={3}>See what is new</Button>)
    const drawn = container.querySelector('.ss-btn-count') as HTMLElement
    expect(drawn.textContent).toBe('3')
    expect(drawn.getAttribute('aria-hidden'), 'the drawn number is not read a second time').toBe('true')
    expect(screen.getByRole('button')).toHaveAccessibleName('See what is new, 3')
    expect(rule('.ss-btn-said')).toMatch(/position: absolute; width: 1px; height: 1px/)
    rerender(<Button look="accent" count={3}>Room 2</Button>)
    expect(screen.getByRole('button'), 'never "Room 23"').toHaveAccessibleName('Room 2, 3')
    rerender(<Button look="accent" count={3}>See what is new</Button>)
    rerender(<Button look="accent" count={0}>See what is new</Button>)
    expect(container.querySelector('.ss-btn-count')).toBeNull()
    expect(screen.getByRole('button')).toHaveAccessibleName('See what is new')
  })
})

describe('looks and sizes', () => {
  it('second is the default; each look says so, and reads the theme role it is named for', () => {
    const { container } = render(<><Button>A</Button><Button look="main">B</Button><Button look="accent">C</Button><Button look="quiet">D</Button><Button look="danger">E</Button></>)
    expect([...container.querySelectorAll('.ss-btn')].map((b) => (b as HTMLElement).dataset.look)).toEqual(['second', 'main', 'accent', 'quiet', 'danger'])
    expect(rule('.ss-btn[data-look="main"]')).toMatch(/background: var\(--primary\b/)
    expect(rule('.ss-btn[data-look="main"]')).toMatch(/color: var\(--primary-foreground\b/)
    expect(rule('.ss-btn[data-look="accent"]')).toMatch(/background: var\(--accent-fill\b/)
    expect(rule('.ss-btn[data-look="accent"]')).toMatch(/color: var\(--accent-foreground\b/)
    expect(rule('.ss-btn[data-look="quiet"]')).toMatch(/background: transparent/)
    expect(rule('.ss-btn[data-look="danger"]')).toMatch(/color: var\(--destructive\b/)
  })

  it('no size is shorter than 44 px: small 44, medium 48, large 56', () => {
    const { container } = render(<><Button size="small">Edit</Button><Button>Save</Button><Button size="large">Continue</Button></>)
    expect([...container.querySelectorAll('.ss-btn')].map((b) => (b as HTMLElement).dataset.size)).toEqual(['small', 'medium', 'large'])
    expect(rule('.ss-btn[data-size="small"]')).toMatch(/min-height: 44px/)
    expect(rule('.ss-btn')).toMatch(/min-height: 48px/)
    expect(rule('.ss-btn[data-size="large"]')).toMatch(/min-height: 56px/)
    const heights = [...css.matchAll(/min-height: (\d+)px/g)].map((m) => Number(m[1]))
    expect(heights.length).toBeGreaterThan(0)
    for (const h of heights) expect(h).toBeGreaterThanOrEqual(44)
  })

  it('wide fills its container', () => {
    const { container } = render(<Button wide>Continue</Button>)
    expect((container.querySelector('.ss-btn') as HTMLElement).dataset.wide).toBe('')
    expect(rule('.ss-btn[data-wide]')).toMatch(/width: 100%/)
  })

  it('with no depth set it is drawn flat, with a hairline; with depth it reads the approved recipe', () => {
    expect(rule('.ss-btn')).toMatch(/box-shadow: var\(--btn-quiet, 0 0 0 1px var\(--border\b/)
    expect(rule('.ss-btn')).toMatch(/background-image: var\(--sheen-quiet, none\)/)
    expect(rule('.ss-btn[data-look="main"]')).toMatch(/box-shadow: var\(--btn-primary, none\)/)
    expect(rule('.ss-btn[data-look="accent"]')).toMatch(/box-shadow: var\(--btn-accent, none\)/)
    expect(rule('.ss-btn:active:not(:disabled, [data-busy])')).toMatch(/translateY\(var\(--press-move, 0\)\)/)
  })

  it('focus shows a 2 px ring; reduced motion stops the sink', () => {
    expect(rule('.ss-btn:focus-visible')).toMatch(/outline: 2px solid var\(--ring\b/)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.ss-btn:active:not\(:disabled, \[data-busy\]\) \{ transform: none; \}/)
  })
})

describe('busy and not yet', () => {
  it('busy: it says so, keeps its place in the tab order, and cannot be pressed twice', () => {
    const send = vi.fn()
    function Send() {
      const [busy, setBusy] = useState(false)
      return <Button look="main" busy={busy} busyWords="Sending" onClick={() => { send(); setBusy(true) }}>Send</Button>
    }
    const { container } = render(<Send />)
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    const b = screen.getByRole('button', { name: 'Sending' })
    expect(b.getAttribute('aria-busy')).toBe('true')
    expect(b.getAttribute('aria-disabled')).toBe('true')
    expect(b.hasAttribute('disabled')).toBe(false)
    expect(container.querySelector('.ss-btn-spin')?.getAttribute('aria-hidden')).toBe('true')
    fireEvent.click(b)
    fireEvent.click(b)
    expect(send).toHaveBeenCalledOnce()
  })

  it('busy with no busy words keeps its own words; a busy submit button does not send the form again', () => {
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(<form onSubmit={onSubmit}><Button type="submit" busy>Save</Button></form>)
    const b = screen.getByRole('button', { name: 'Save' })
    fireEvent.click(b)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('a busy link cannot be pressed twice either', () => {
    const onClick = vi.fn()
    render(<Button href="/next" busy onClick={onClick}>Continue</Button>)
    const a = screen.getByRole('link', { name: 'Continue' })
    expect(a.getAttribute('aria-busy')).toBe('true')
    expect(a.getAttribute('aria-disabled')).toBe('true')
    const went = fireEvent.click(a)
    expect(went, 'the click is stopped, so the browser does not follow the link').toBe(false)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('not yet: disabled does nothing, and draws no depth', () => {
    const onClick = vi.fn()
    render(<Button disabled onClick={onClick}>Send</Button>)
    const b = screen.getByRole('button', { name: 'Send' }) as HTMLButtonElement
    expect(b.disabled).toBe(true)
    fireEvent.click(b)
    expect(onClick).not.toHaveBeenCalled()
    expect(rule('.ss-btn:disabled')).toMatch(/background-image: none/)
    expect(rule('.ss-btn:disabled')).toMatch(/color: var\(--muted-foreground\b/)
  })
})

describe('a link when it goes somewhere', () => {
  it('href makes a link with the same look; linkAs draws it with the app\'s own link', () => {
    const Link = ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a data-app-link="" href={href} {...rest}>{children}</a>
    const { rerender } = render(<Button look="main" href="/moments">See them</Button>)
    const a = screen.getByRole('link', { name: 'See them' })
    expect(a.getAttribute('href')).toBe('/moments')
    expect(a.classList.contains('ss-btn')).toBe(true)
    expect(a.dataset.look).toBe('main')
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<Button href="/moments" linkAs={Link}>See them</Button>)
    expect(screen.getByRole('link', { name: 'See them' }).hasAttribute('data-app-link')).toBe(true)
  })

  it('a disabled button with an href is a disabled button, not a link', () => {
    render(<Button href="/moments" disabled>See them</Button>)
    expect(screen.queryByRole('link')).toBeNull()
    expect((screen.getByRole('button', { name: 'See them' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

it('a button row holds two or three buttons on one line, sharing its width', () => {
  const { container } = render(<ButtonRow><Button look="main">Camera</Button><Button>Photos</Button><Button>Voice</Button></ButtonRow>)
  const row = container.querySelector('.ss-btn-row') as HTMLElement
  expect(row.querySelectorAll('.ss-btn')).toHaveLength(3)
  expect(rule('.ss-btn-row')).toMatch(/display: flex/)
  expect(rule('.ss-btn-row > .ss-btn')).toMatch(/flex: 1 1 auto; min-width: min-content/)
})
