// THE BELL'S APPROVED STATES (spec approved 2026-12-06 with the shared notification bell design), each in both Maison
// themes: nothing unread, unread, 99+, a link, a button, inside the page header. Plus the rules: the count is the
// library's one count rule (countText from the app shell's tiles, never a copy), 0 draws nothing, the name is
// "Notifications, {n} unread", the drawn count is hidden from a screen reader, the target is 44 px, and the count is
// the theme's accent, never red.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Bell } from '../../src/bell/index.js'
import { PageHeader } from '../../src/page-header/index.js'

const css = readFileSync(resolve(__dirname, '../../src/bell/styles.css'), 'utf8')
const source = readFileSync(resolve(__dirname, '../../src/bell/bell.tsx'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. nothing unread: the bell alone, named "Notifications", no count', () => {
    const { container } = render(<div className={theme}><Bell count={0} href="/notifications" /></div>)
    expect(screen.getByRole('link')).toHaveAccessibleName('Notifications')
    expect(container.querySelector('.ss-bell-count')).toBeNull()
  })

  it('2. unread: the count, and the name says it once', () => {
    const { container } = render(<div className={theme}><Bell count={4} href="/notifications" /></div>)
    expect(screen.getByRole('link')).toHaveAccessibleName('Notifications, 4 unread')
    const c = container.querySelector('.ss-bell-count') as HTMLElement
    expect(c.textContent).toBe('4')
    expect(c.getAttribute('aria-hidden')).toBe('true')
  })

  it('3. many unread: "99+" drawn, the real number read', () => {
    const { container } = render(<div className={theme}><Bell count={140} href="/notifications" /></div>)
    expect(container.querySelector('.ss-bell-count')?.textContent).toBe('99+')
    expect(screen.getByRole('link')).toHaveAccessibleName('Notifications, 140 unread')
  })

  it('4. a link with href, drawn with linkAs', () => {
    const Link = ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a data-app-link="" href={href} {...rest}>{children}</a>
    const { container } = render(<div className={theme}><Bell count={1} href="/notifications" linkAs={Link} /></div>)
    const a = screen.getByRole('link')
    expect(a.getAttribute('href')).toBe('/notifications')
    expect(container.querySelector('[data-app-link]')).toBe(a)
  })

  it('5. a button with onOpen and no href', () => {
    const onOpen = vi.fn()
    render(<div className={theme}><Bell count={2} onOpen={onOpen} /></div>)
    fireEvent.click(screen.getByRole('button', { name: 'Notifications, 2 unread' }))
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('7. in the page header: first among the buttons', () => {
    const { container } = render(<div className={theme}><PageHeader title="Day Ones" bell={<Bell count={3} href="/n" />} /></div>)
    const first = container.querySelector('.ss-ph-end')?.firstElementChild as HTMLElement
    expect(first.classList.contains('ss-bell')).toBe(true)
  })
})

it('label replaces "Notifications"', () => {
  render(<Bell count={2} href="/n" label="News" />)
  expect(screen.getByRole('link')).toHaveAccessibleName('News, 2 unread')
})

it('words can be replaced', () => {
  render(<Bell count={2} href="/n" words={{ name: 'Mitteilungen', unread: (name, n) => `${name}, ${n} ungelesen` }} />)
  expect(screen.getByRole('link')).toHaveAccessibleName('Mitteilungen, 2 ungelesen')
})

it('the count rule is the app shell\'s, imported, never copied', () => {
  expect(source).toMatch(/from '\.\.\/app-shell\/tiles\.js'/)
  expect(source).toMatch(/countText/)
  expect(source).not.toMatch(/99/)
})

it('a 44 px round target; the count is the accent, never red', () => {
  expect(rule('.ss-bell')).toMatch(/width: 44px/)
  expect(rule('.ss-bell')).toMatch(/height: 44px/)
  expect(rule('.ss-bell')).toMatch(/border-radius: 50%/)
  expect(rule('.ss-bell-count')).toMatch(/background: var\(--accent-ink/)
  // 0.7.10: anchored by its left edge right of the glyph's middle, so a wide count grows away from the glyph.
  expect(rule('.ss-bell-count')).toMatch(/left: 27px/)
  expect(rule('.ss-bell-count')).not.toMatch(/right: 3px/)
  expect(css).not.toMatch(/--destructive/)
  expect(rule('.ss-bell-count')).not.toMatch(/\bred\b/)
})
