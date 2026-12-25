// THE FACE, AS PROPOSED 2026-12-24 (specs/face/SPEC.md): one face (initials or a photo, any size, with a ring or a badge),
// a few faces overlapped, and the people at the top of a home. Plus the rules a person meets: a colour that is theirs,
// no two people of eight or fewer sharing one, a group read as one sentence, a face that opens something being a link
// named after the person, and "new" said in words as well as drawn.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { ReactNode } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FACE_TONES, Face, Faces, People, faceTone, faceTones, initialsOf } from '../../src/face/index.js'
import { contrast } from '../../src/theme/color.js'

const css = readFileSync(resolve(__dirname, '../../src/face/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

const mum = { id: 'mum', name: 'Mum' }, teo = { id: 'teo', name: 'Teo' }, june = { id: 'june', name: 'Aunt June' }, sol = { id: 'sol', name: 'Sol' }, ike = { id: 'ike', name: 'Ike' }
const family = [mum, teo, june, sol, ike]
// Made-up ids, the same on every run.
const ids = (n: number, seed: number) => Array.from({ length: n }, (_, i) => `person-${(seed * 7919 + i * 104729) % 100003}`)

describe('a colour that is theirs', () => {
  it('comes from the person\'s id alone: the same on every screen and every phone, one of eight', () => {
    expect(FACE_TONES).toBe(8)
    for (const p of family) {
      expect(faceTone(p.id)).toBe(faceTone(p.id))
      expect(Number.isInteger(faceTone(p.id))).toBe(true)
      expect(faceTone(p.id)).toBeGreaterThanOrEqual(0)
      expect(faceTone(p.id)).toBeLessThan(FACE_TONES)
    }
    // Pinned, so a change to the arithmetic that would recolour every person in every app is seen.
    expect(family.map((p) => faceTone(p.id))).toEqual([1, 0, 6, 0, 6])
  })

  it('no two people of eight or fewer share a colour', () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const n of [2, 3, 5, 8]) {
        const group = ids(n, seed)
        const tones = Object.values(faceTones(group))
        expect(tones).toHaveLength(n)
        expect(new Set(tones).size, `${n} people, seed ${seed}`).toBe(n)
        for (const t of tones) { expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThan(FACE_TONES) }
      }
    }
    expect(new Set(Object.values(faceTones(family.map((p) => p.id)))).size).toBe(5)
  })

  it('colours are given in the order handed in, which is the order people joined; a name written twice counts once', () => {
    expect(faceTones(['mum', 'teo', 'june', 'sol', 'ike'])).toEqual({ mum: 1, teo: 0, june: 6, sol: 2, ike: 7 })
    expect(faceTones(['mum', 'teo', 'mum', 'june', 'teo', 'sol', 'ike'])).toEqual(faceTones(['mum', 'teo', 'june', 'sol', 'ike']))
  })

  it('whoever joined first keeps their own colour; the one who joins later is the one who moves', () => {
    expect(faceTones(['teo', 'sol'])).toEqual({ teo: faceTone('teo'), sol: 1 })
    expect(faceTones(['sol', 'teo'])).toEqual({ sol: faceTone('sol'), teo: 1 })
    expect(faceTones(['mum', 'teo', 'june'])).toEqual({ mum: 1, teo: 0, june: 6 })
  })

  it('nobody\'s colour changes when someone joins, whatever the joiner\'s own colour', () => {
    const before = faceTones(['mum', 'teo', 'june', 'sol'])
    const after = faceTones(['mum', 'teo', 'june', 'sol', 'ike'])
    expect(faceTone('ike'), 'Ike\'s own colour is Aunt June\'s').toBe(faceTone('june'))
    for (const id of ['mum', 'teo', 'june', 'sol']) expect(after[id], id).toBe(before[id])
    for (let seed = 1; seed <= 200; seed++) {
      const group = ids(8, seed)
      for (let n = 1; n < 8; n++) {
        const was = faceTones(group.slice(0, n)), now = faceTones(group.slice(0, n + 1))
        for (const id of group.slice(0, n)) expect(now[id], `seed ${seed}, ${n} people`).toBe(was[id])
      }
    }
  })

  it('past eight people colours repeat, and nothing breaks', () => {
    const tones = faceTones(ids(12, 5))
    expect(Object.keys(tones)).toHaveLength(12)
    expect(new Set(Object.values(tones)).size).toBe(FACE_TONES)
  })

  it('the eight colours are fixed, not the app\'s theme, and white letters read on each at 4.5 to 1', () => {
    const tones = [...css.matchAll(/\.ss-face\[data-tone="(\d)"\] \{ --ss-tone: (#[0-9A-Fa-f]{6}); \}/g)]
    expect(tones.map((m) => Number(m[1]))).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    for (const [, n, hex] of tones) expect(contrast('#FFFFFF', hex), `tone ${n} ${hex}`).toBeGreaterThanOrEqual(4.5)
    expect(rule('.ss-face-clip')).toMatch(/color: #FFFFFF/)
  })
})

describe('initials', () => {
  it('two letters for two words or more, one for one word, and a mark for no name', () => {
    expect(initialsOf('Aunt June')).toBe('AJ')
    expect(initialsOf('Member B')).toBe('MB')
    expect(initialsOf('Bo')).toBe('B')
    expect(initialsOf('  teo  ')).toBe('T')
    expect(initialsOf('Mary Anne Oyelaran')).toBe('MO')
    expect(initialsOf('')).toBe('?')
  })
})

describe('one face', () => {
  it('beside a written name it is decoration; alone it is a picture with the name', () => {
    const { container, rerender } = render(<Face person={june} />)
    const face = container.querySelector('.ss-face') as HTMLElement
    expect(face.getAttribute('aria-hidden')).toBe('true')
    expect(face.textContent).toBe('AJ')
    expect(screen.queryByRole('img')).toBeNull()
    rerender(<Face person={june} label="Aunt June" />)
    expect(screen.getByRole('img', { name: 'Aunt June' })).toBe(face)
    expect(face.hasAttribute('aria-hidden')).toBe(false)
  })

  it('draws in the person\'s own colour, or the one it is handed', () => {
    const { container, rerender } = render(<Face person={mum} />)
    const face = container.querySelector('.ss-face') as HTMLElement
    expect(face.dataset.tone).toBe(String(faceTone('mum')))
    rerender(<Face person={mum} tone={5} />)
    expect(face.dataset.tone).toBe('5')
  })

  it('a photo takes the place of the initials; its name comes from the label, never twice', () => {
    const { container } = render(<Face person={{ ...teo, src: '/teo.jpg' }} label="Teo" />)
    const img = container.querySelector('.ss-face img') as HTMLImageElement
    expect(img.getAttribute('src')).toBe('/teo.jpg')
    expect(img.getAttribute('alt')).toBe('')
    expect(container.querySelector('.ss-face')?.textContent).toBe('')
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(rule('.ss-face-clip')).toMatch(/overflow: hidden; border-radius: 50%/)
  })

  it('initials the app already has are drawn as given, in place of the ones worked out from the name', () => {
    const { container, rerender } = render(<Face person={{ id: 'ana', name: 'Ana Maria Lopez', initials: 'AN' }} />)
    expect(container.querySelector('.ss-face-clip')?.textContent).toBe('AN')
    rerender(<Face person={{ id: 'ana', name: 'Ana Maria Lopez', initials: 'AN' }} short />)
    expect(container.querySelector('.ss-face-clip')?.textContent).toBe('A')
  })

  it('a photo that fails to load gives way to the initials', () => {
    const { container } = render(<Face person={{ ...teo, src: '/gone.jpg' }} />)
    fireEvent.error(container.querySelector('.ss-face img') as HTMLImageElement)
    expect(container.querySelector('.ss-face img')).toBeNull()
    expect(container.querySelector('.ss-face-clip')?.textContent).toBe('T')
  })

  it('size, one letter, a ring for something new, and a badge', () => {
    const { container } = render(<Face person={june} size={72} short fresh badge={<svg data-testid="b" />} />)
    const face = container.querySelector('.ss-face') as HTMLElement
    expect(face.style.getPropertyValue('--ss-face')).toBe('72px')
    expect(face.querySelector('.ss-face-clip')?.textContent).toBe('A')
    expect(face.dataset.fresh).toBe('')
    expect(within(face.querySelector('.ss-face-badge') as HTMLElement).getByTestId('b')).toBeTruthy()
    expect(rule('.ss-face[data-fresh]::before')).toMatch(/border: 2px solid var\(--accent-ink\b/)
    expect(css).toMatch(/\n\.ss-face \{[^}]*width: var\(--ss-face, 40px\)/)
  })
})

describe('a few faces, overlapped', () => {
  it('reads as one sentence, and each face inside is decoration', () => {
    const { container } = render(<Faces label="Seen by" people={[mum, teo, june]} />)
    const group = screen.getByRole('img', { name: 'Seen by Mum, Teo and Aunt June' })
    expect(group.classList.contains('ss-faces')).toBe(true)
    const faces = [...container.querySelectorAll('.ss-face')]
    expect(faces.map((f) => f.textContent)).toEqual(['M', 'T', 'A'])
    for (const f of faces) expect(f.getAttribute('aria-hidden')).toBe('true')
  })

  it('one person, two people, nobody', () => {
    const { rerender } = render(<Faces label="Seen by" people={[mum]} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Seen by Mum')
    rerender(<Faces label="Seen by" people={[mum, teo]} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Seen by Mum and Teo')
    rerender(<Faces label="Seen by" people={[]} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Seen by nobody yet')
  })

  it('more than the most it draws: the first few, then "+N", read as "and N more"', () => {
    const { container, rerender } = render(<Faces label="Seen by" people={family} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Seen by Mum, Teo, Aunt June and 2 more')
    expect([...container.querySelectorAll('.ss-face')].map((f) => f.textContent)).toEqual(['M', 'T', 'A', '+2'])
    expect((container.querySelector('.ss-face[data-rest]') as HTMLElement).getAttribute('aria-hidden')).toBe('true')
    rerender(<Faces label="Seen by" people={family} max={5} />)
    expect(container.querySelectorAll('.ss-face')).toHaveLength(5)
    expect(container.querySelector('.ss-face[data-rest]')).toBeNull()
    rerender(<Faces label="In it" people={family} max={2} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('In it Mum and 4 more')
  })

  it('its words can be replaced', () => {
    const words = { and: 'und', more: (n: number) => `${n} weitere`, nobody: 'noch niemand' }
    const { rerender } = render(<Faces label="Gesehen von" people={family} words={words} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Gesehen von Mum, Teo, Aunt June und 2 weitere')
    rerender(<Faces label="Gesehen von" people={[mum, teo]} words={words} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Gesehen von Mum und Teo')
    rerender(<Faces label="Gesehen von" people={[]} words={words} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Gesehen von noch niemand')
  })

  it('handed everyone in the app, a person has the colour they have at the top of the home', () => {
    const everyone = family.map((p) => p.id)
    const home = render(<People people={family} />)
    const homeTone = (name: string) => (within(home.container).getByText(name).closest('li')?.querySelector('.ss-face') as HTMLElement).dataset.tone
    const want = { Teo: homeTone('Teo'), 'Aunt June': homeTone('Aunt June') }
    home.unmount()
    const { container } = render(<Faces label="Seen by" people={[teo, june]} everyone={everyone} />)
    const [t, j] = [...container.querySelectorAll('.ss-face')] as HTMLElement[]
    expect(t.dataset.tone).toBe(want.Teo)
    expect(j.dataset.tone).toBe(want['Aunt June'])
  })
})

describe('the people, at the top of the home', () => {
  it('a named list; each face that opens something is a link named after the person', () => {
    const { container } = render(<People people={family.map((p) => ({ ...p, href: `/people/${p.id}` }))} />)
    const list = screen.getByRole('list', { name: 'People' })
    expect(list.tagName).toBe('UL')
    expect(within(list).getAllByRole('listitem')).toHaveLength(5)
    const link = within(list).getByRole('link', { name: 'Aunt June' })
    expect(link.getAttribute('href')).toBe('/people/june')
    expect(link.querySelector('.ss-people-name')?.textContent).toBe('Aunt June')
    expect(link.querySelector('.ss-people-name')?.getAttribute('aria-hidden')).toBe('true')
    expect(link.querySelector('.ss-face')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('a')).toHaveLength(5)
  })

  it('something new is a ring and is said in words too', () => {
    render(<People people={[{ ...mum, href: '/m', fresh: 2 }, { ...teo, href: '/t', fresh: 0 }]} />)
    const m = screen.getByRole('link', { name: 'Mum, 2 new' })
    expect((m.querySelector('.ss-face') as HTMLElement).dataset.fresh).toBe('')
    const t = screen.getByRole('link', { name: 'Teo' })
    expect((t.querySelector('.ss-face') as HTMLElement).dataset.fresh).toBeUndefined()
  })

  it('a face that opens nothing is only a picture, still named', () => {
    render(<People people={[{ ...sol, fresh: 1 }]} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('img', { name: 'Sol, 1 new' })).toBeTruthy()
  })

  it('no two of them share a colour', () => {
    const { container } = render(<People people={family} />)
    const tones = [...container.querySelectorAll('.ss-face')].map((f) => (f as HTMLElement).dataset.tone)
    expect(new Set(tones).size).toBe(5)
  })

  it('a home may put the freshest person first: handed everyone in the order they joined, nobody is recoloured', () => {
    const joined = family.map((p) => p.id)
    const tone = (c: HTMLElement, name: string) => (within(c).getByText(name).closest('li')?.querySelector('.ss-face') as HTMLElement).dataset.tone
    const a = render(<People people={family} everyone={joined} />)
    const was = Object.fromEntries(family.map((p) => [p.name, tone(a.container, p.name)]))
    a.unmount()
    const b = render(<People people={[sol, ike, teo, june, mum]} everyone={joined} />)
    for (const p of family) expect(tone(b.container, p.name), p.name).toBe(was[p.name])
    expect(was.Sol).toBe(String(faceTones(joined).sol))
  })

  it('the end item, such as an invite, is a link with its own words', () => {
    render(<People people={[mum]} end={{ label: 'Invite', href: '/invite', icon: <svg data-testid="plus" /> }} />)
    const invite = screen.getByRole('link', { name: 'Invite' })
    expect(invite.getAttribute('href')).toBe('/invite')
    expect(invite.querySelector('.ss-people-end')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('words can be replaced, and the app\'s own link is used', () => {
    const Link = ({ href, children, ...rest }: { href: string; children: ReactNode }) => <a data-app-link="" href={href} {...rest}>{children}</a>
    render(<People people={[{ ...mum, href: '/m', fresh: 2 }]} linkAs={Link} words={{ list: 'Familie', fresh: (n) => `${n} neu` }} />)
    expect(screen.getByRole('list', { name: 'Familie' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Mum, 2 neu' }).hasAttribute('data-app-link')).toBe(true)
  })

  it('each person is a target 76 px wide and taller than 44 px, with a focus ring; the row scrolls sideways', () => {
    expect(rule('.ss-people-one')).toMatch(/width: 76px/)
    expect(rule('.ss-people-one:focus-visible')).toMatch(/outline: 2px solid var\(--ring\b/)
    expect(rule('.ss-people')).toMatch(/overflow-x: auto/)
    expect(rule('.ss-people-name')).toMatch(/text-overflow: ellipsis/)
    const { container } = render(<People people={[mum]} />)
    expect((container.querySelector('.ss-face') as HTMLElement).style.getPropertyValue('--ss-face'), 'a 60 px face over a name is over 44 px').toBe('60px')
  })
})
