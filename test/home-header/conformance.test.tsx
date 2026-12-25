// THE HOME HEADER, AS PROPOSED 2026-12-24 (specs/home-header/SPEC.md): the app's name in three sizes, one quiet line, the
// round buttons and the bell at the right, and the people under it. Plus the rules a screen reader and a finger meet:
// the name is the page's one h1, each round button is named, 44 px across, and a link when it goes somewhere.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { ReactNode } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HomeHeader, nameSize } from '../../src/home-header/index.js'

const css = readFileSync(resolve(__dirname, '../../src/home-header/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }
const icon = <svg data-testid="ico" />

describe('the name and the line', () => {
  it('the name is the one h1, inside a <header>, with one quiet line under it', () => {
    const { container } = render(<HomeHeader name="The Marlow family" line="Thursday, December 24" />)
    const header = container.querySelector('header.ss-home') as HTMLElement
    expect(within(header).getAllByRole('heading')).toHaveLength(1)
    expect(within(header).getByRole('heading', { level: 1, name: 'The Marlow family' })).toBeTruthy()
    expect(header.querySelector('.ss-home-line')?.textContent).toBe('Thursday, December 24')
    expect(rule('.ss-home-line')).toMatch(/color: var\(--muted-foreground\b/)
  })

  it('no line is drawn when none is given', () => {
    const { container } = render(<HomeHeader name="Us" />)
    expect(container.querySelector('.ss-home-line')).toBeNull()
  })

  it('a long name steps down a size so it is read whole: 36, 30, then 25 px', () => {
    expect(nameSize('Us')).toBe('large')
    expect(nameSize('Day Ones')).toBe('large')
    expect(nameSize('The Marlow family')).toBe('medium')
    expect(nameSize('Grandparents')).toBe('medium')
    expect(nameSize('Bartholomew and Seraphina Oyelaran')).toBe('small')
    expect(nameSize('Oyelaran-Featherstone')).toBe('small')
    const { container } = render(<><HomeHeader name="Us" /><HomeHeader name="The Marlow family" /><HomeHeader name="Bartholomew and Seraphina Oyelaran" /></>)
    expect([...container.querySelectorAll('.ss-home-name')].map((h) => (h as HTMLElement).dataset.size)).toEqual(['large', 'medium', 'small'])
    expect(rule('.ss-home-name')).toMatch(/font-size: 36px/)
    expect(rule('.ss-home-name[data-size="medium"]')).toMatch(/font-size: 30px/)
    expect(rule('.ss-home-name[data-size="small"]')).toMatch(/font-size: 25px/)
    expect(rule('.ss-home-name')).toMatch(/overflow-wrap: break-word/)
    // Balanced lines split "A Made-up Family" at its hyphen, so the name wraps the plain way.
    expect(rule('.ss-home-name')).not.toMatch(/text-wrap/)
  })

  it('the name takes the room, and the buttons never shrink', () => {
    expect(rule('.ss-home-text')).toMatch(/flex: 1; min-width: 0/)
    expect(rule('.ss-home-end')).toMatch(/flex: none/)
  })
})

describe('the round buttons', () => {
  it('the app\'s own menu is drawn last, after the bell and every button, so "More" is always in the corner', () => {
    const { container } = render(<HomeHeader name="Us" bell={<button>Bell</button>} more={<button>More</button>} actions={[{ label: 'Settings', icon, href: '/settings' }]} />)
    expect([...container.querySelectorAll('.ss-home-end > *')].map((e) => e.getAttribute('aria-label') ?? e.textContent)).toEqual(['Bell', 'Settings', 'More'])
  })
  it('an action with an href is a link named by its label; one without is a button', () => {
    const onClick = vi.fn()
    render(<HomeHeader name="Us" actions={[{ label: 'Search', icon, href: '/search' }, { label: 'Settings', icon, onClick }]} />)
    const search = screen.getByRole('link', { name: 'Search' })
    expect(search.getAttribute('href')).toBe('/search')
    expect(search.classList.contains('ss-home-action')).toBe(true)
    const settings = screen.getByRole('button', { name: 'Settings' })
    expect(settings.getAttribute('type')).toBe('button')
    fireEvent.click(settings)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('each is 44 px across, round, with a focus ring', () => {
    expect(rule('.ss-home-action')).toMatch(/width: 44px; height: 44px/)
    expect(rule('.ss-home-action')).toMatch(/border-radius: 50%/)
    expect(rule('.ss-home-action:focus-visible')).toMatch(/outline: 2px solid var\(--ring\b/)
  })

  it('links are drawn with the app\'s own link', () => {
    const Link = ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a data-app-link="" href={href} {...rest}>{children}</a>
    render(<HomeHeader name="Us" linkAs={Link} actions={[{ label: 'Search', icon, href: '/search' }]} />)
    expect(screen.getByRole('link', { name: 'Search' }).hasAttribute('data-app-link')).toBe(true)
  })

  it('a link that leaves the app is a plain link that opens in a new tab, as in the page header', () => {
    const Link = ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a data-app-link="" href={href} {...rest}>{children}</a>
    render(<HomeHeader name="Us" linkAs={Link} actions={[{ label: 'Help', icon, href: 'https://example.com/help', external: true }]} />)
    const help = screen.getByRole('link', { name: 'Help' })
    expect(help.hasAttribute('data-app-link')).toBe(false)
    expect(help.getAttribute('target')).toBe('_blank')
    expect(help.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('the bell stands first among them, as in the page header, so it is in one place in the row on every screen', () => {
    render(<HomeHeader name="Us" bell={<button type="button" aria-label="Notifications, 2 unread">B</button>} actions={[{ label: 'Search', icon, href: '/search' }]} />)
    const bell = screen.getByRole('button', { name: 'Notifications, 2 unread' })
    expect(bell.parentElement!.firstElementChild).toBe(bell)
    expect(bell.compareDocumentPosition(screen.getByRole('link', { name: 'Search' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe('under the name, and the edge', () => {
  it('children, such as the people, sit under the name inside the header', () => {
    const { container } = render(<HomeHeader name="Us"><ul className="ss-people" aria-label="People"><li>Mum</li></ul></HomeHeader>)
    const header = container.querySelector('.ss-home') as HTMLElement
    expect(header.lastElementChild).toBe(screen.getByRole('list', { name: 'People' }))
    expect(rule('.ss-home > .ss-people')).toMatch(/margin: 16px -12px 0/)
  })

  it('the name hangs from the page\'s one gutter: 16 px alone, the shell\'s own inside the app shell', () => {
    expect(rule('.ss-home')).toMatch(/padding: 14px var\(--ss-gutter, 16px\) 0/)
    expect(css).toMatch(/@media \(min-width: 1024px\) \{ \.ss-shell \.ss-home \{ padding-top: 32px; \} \.ss-shell \.ss-home-name \{ font-size: 44px; \}/)
  })

  it('a button the side menu already holds leaves the header on a desktop, inside the app shell only (2026-12-25)', () => {
    const { container } = render(<HomeHeader name="Us" actions={[{ label: 'Settings', icon, href: '/settings', inMenu: true }, { label: 'Help', icon, href: '/help' }]} />)
    expect([...container.querySelectorAll('.ss-home-action')].map((a) => a.hasAttribute('data-in-menu'))).toEqual([true, false])
    expect(css).toMatch(/@media \(min-width: 1024px\) \{.*\.ss-shell \.ss-home-action\[data-in-menu\] \{ display: none; \} \}/)
  })
})
