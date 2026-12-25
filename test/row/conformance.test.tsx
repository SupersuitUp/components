// THE ROW'S APPROVED STATES (spec approved 2026-12-02, every open-question recommendation taken), each rendered in
// both Maison themes: default, pressed, selected, unread, long title, focus, the four ends, and the fold open and
// closed. Plus the rules a screen reader and a finger meet: a <ul> of <li>s, one link or button per row, its name
// read title then second line then end, "Unread" first, "{n} waiting" for a count, aria-current on the selected
// row, a pressed state a drag past 10 px drops, and a fold that is a button with aria-expanded and aria-controls.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Fold, Row, RowList } from '../../src/row/index.js'
import { Face, faceTone } from '../../src/face/index.js'

const css = readFileSync(resolve(__dirname, '../../src/row/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

describe.each(['theme-maison-dawn', 'theme-maison-night'])('%s', (theme) => {
  it('1. default: lead, title, second line, end, inside a <ul> of <li>s, one link per row', () => {
    const { container } = render(<div className={theme}><RowList>
      <Row href="/meetings/1" title="Weekly sync" second="Ada and Bo, 45 minutes" lead={{ initials: 'AB' }} end={{ time: 'Tue' }} />
    </RowList></div>)
    const list = container.querySelector('ul.ss-rows') as HTMLElement
    expect(list).not.toBeNull()
    const li = list.querySelector('li') as HTMLElement
    expect(li.classList.contains('ss-row')).toBe(true)
    const link = within(li).getByRole('link')
    expect(link.getAttribute('href')).toBe('/meetings/1')
    expect(link).toHaveAccessibleName('Weekly sync, Ada and Bo, 45 minutes, Tue')
    expect(li.querySelector('.ss-row-lead[data-lead="avatar"]')?.textContent).toBe('AB')
    expect(li.querySelector('.ss-row-title')?.textContent).toBe('Weekly sync')
    expect(li.querySelector('.ss-row-second')?.textContent).toBe('Ada and Bo, 45 minutes')
    expect(li.querySelector('.ss-row-time')?.textContent).toBe('Tue')
    expect(li.dataset.lead).toBe('')
  })

  it('a row that opens nothing is a button', () => {
    const onClick = vi.fn()
    render(<div className={theme}><RowList><Row title="Mark all read" onClick={onClick} /></RowList></div>)
    fireEvent.click(screen.getByRole('button', { name: 'Mark all read' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('2. pressed: the muted fill while the pointer is down; a drag past 10 px is a scroll and drops it', () => {
    const { container } = render(<div className={theme}><RowList><Row href="/a" title="Rent" /></RowList></div>)
    const li = container.querySelector('li') as HTMLElement
    const link = screen.getByRole('link')
    fireEvent.pointerDown(link, { clientX: 10, clientY: 10 })
    expect(li.dataset.pressed).toBe('')
    fireEvent.pointerUp(link)
    expect(li.dataset.pressed).toBeUndefined()
    fireEvent.pointerDown(link, { clientX: 10, clientY: 10 })
    fireEvent.pointerMove(link, { clientX: 10, clientY: 16 })
    expect(li.dataset.pressed).toBe('')
    fireEvent.pointerMove(link, { clientX: 10, clientY: 22 })
    expect(li.dataset.pressed).toBeUndefined()
    expect(rule('.ss-row[data-pressed]')).toMatch(/var\(--muted\b/)
  })

  it('3. selected: aria-current="page", the secondary fill and a 3 px accent-ink bar', () => {
    const { container } = render(<div className={theme}><RowList>
      <Row href="/m/1" title="Weekly sync" selected />
      <Row href="/m/2" title="Hiring" />
    </RowList></div>)
    const [one, two] = screen.getAllByRole('link')
    expect(one.getAttribute('aria-current')).toBe('page')
    expect(two.hasAttribute('aria-current')).toBe(false)
    expect((container.querySelector('li') as HTMLElement).dataset.selected).toBe('')
    expect(rule('.ss-row[data-selected]')).toMatch(/var\(--secondary\b/)
    expect(rule('.ss-row[data-selected]::after')).toMatch(/width: 3px/)
    expect(rule('.ss-row[data-selected]::after')).toMatch(/var\(--accent-ink\b/)
  })

  it('4. unread: the dot, a semibold title, and "Unread" before the name; selected and unread together', () => {
    const { container } = render(<div className={theme}><RowList>
      <Row href="/m/1" title="Weekly sync" second="Ada and Bo" end={{ count: 3 }} unread selected />
    </RowList></div>)
    const li = container.querySelector('li') as HTMLElement
    expect(li.querySelector('.ss-row-dot')).not.toBeNull()
    expect(li.dataset.unread).toBe('')
    expect(li.dataset.selected).toBe('')
    expect(screen.getByRole('link')).toHaveAccessibleName('Unread, Weekly sync, Ada and Bo, 3 waiting')
    expect(rule('.ss-row[data-unread] .ss-row-title')).toMatch(/font-weight: 600/)
    expect(rule('.ss-row-dot')).toMatch(/width: 8px; height: 8px/)
  })

  it('5. long title: title and second line end with an ellipsis, the end never shrinks; two lines on a phone, one in a desktop list', () => {
    render(<div className={theme}><RowList>
      <Row href="/x" title={'A very long title '.repeat(8)} second={'and a long second line '.repeat(6)} end={{ time: 'Nov 28' }} />
    </RowList></div>)
    expect(rule('.ss-row-title')).toMatch(/-webkit-line-clamp: 2/)
    expect(rule('.ss-row-second')).toMatch(/text-overflow: ellipsis/)
    expect(rule('.ss-row-end')).toMatch(/flex: none/)
    expect(css).toMatch(/@media \(min-width: 1024px\) \{\s*\.ss-row-title \{[^}]*-webkit-line-clamp: 1/)
    expect(rule('.ss-rows[data-look="pane"] .ss-row-title')).toMatch(/-webkit-line-clamp: 1/)
  })

  it('6. focus: a 2 px ring outline inside the row', () => {
    expect(rule('.ss-row-target:focus-visible')).toMatch(/outline: 2px solid var\(--ring\b/)
    expect(rule('.ss-row-target:focus-visible')).toMatch(/outline-offset: -2px/)
  })

  it('7. ends: count, chevron, time or none; a row with no lead', () => {
    const { container } = render(<div className={theme}><RowList>
      <Row href="/1" title="Count" end={{ count: 4 }} />
      <Row href="/2" title="Chevron" end={{ chevron: true }} />
      <Row href="/3" title="Time" end={{ time: '9:41' }} />
      <Row href="/4" title="None" />
      <Row href="/5" title="Icon" lead={{ icon: <svg data-testid="ico" /> }} />
    </RowList></div>)
    const rows = [...container.querySelectorAll('li')] as HTMLElement[]
    expect(rows[0].querySelector('.ss-row-count')?.textContent).toBe('4')
    expect(rows[1].querySelector('.ss-row-chevron')).not.toBeNull()
    expect(rows[2].querySelector('.ss-row-time')?.textContent).toBe('9:41')
    expect(rows[3].querySelector('.ss-row-end')).toBeNull()
    expect(rows[3].querySelector('.ss-row-lead')).toBeNull()
    expect(rows[3].dataset.lead).toBeUndefined()
    expect(rows[4].querySelector('.ss-row-lead[data-lead="icon"]')).not.toBeNull()
    expect(within(rows[0]).getByRole('link')).toHaveAccessibleName('Count, 4 waiting')
    expect(rule('.ss-row-count')).toMatch(/height: 22px/)
    // The divider starts at the text: 16 px with no lead, 68 px after a lead.
    expect(rule('.ss-row + .ss-row::before')).toMatch(/left: 16px/)
    expect(rule('.ss-row[data-lead] + .ss-row[data-lead]::before')).toMatch(/left: 68px/)
  })

  it('an action is its own button beside the link, never inside it', () => {
    const { container } = render(<div className={theme}><RowList>
      <Row href="/1" title="Review the draft" action={<button type="button">Approve</button>} />
    </RowList></div>)
    const link = screen.getByRole('link')
    const action = screen.getByRole('button', { name: 'Approve' })
    expect(link.contains(action)).toBe(false)
    expect(action.closest('li')).toBe(container.querySelector('li'))
  })

  it('8 and 9. the fold: "{Label} · {n}", a button with aria-expanded and aria-controls; down when open, right when closed', () => {
    function Folded() {
      const [open, setOpen] = useState(true)
      return <div className={theme}><Fold label="Done" count={2} open={open} onToggle={setOpen}>
        <Row href="/1" title="Rent" /><Row href="/2" title="Taxes" />
      </Fold></div>
    }
    const { container } = render(<Folded />)
    const button = screen.getByRole('button', { name: 'Done · 2' })
    const list = container.querySelector(`#${button.getAttribute('aria-controls')}`) as HTMLElement
    expect(list.tagName).toBe('UL')
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(within(list).getAllByRole('link')).toHaveLength(2)
    expect((container.querySelector('.ss-fold') as HTMLElement).dataset.open).toBe('')
    fireEvent.click(button)
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(list.hidden).toBe(true)
    expect((container.querySelector('.ss-fold') as HTMLElement).dataset.open).toBeUndefined()
    expect(rule('.ss-fold:not([data-open]) .ss-fold-arrow')).toMatch(/rotate\(-90deg\)/)
    expect(rule('.ss-fold-button')).toMatch(/min-height: 48px/)
  })
})

it('the stylesheet reads the theme roles the spec names, and a row is at least 60 px tall', () => {
  expect(rule('.ss-row-target')).toMatch(/min-height: 60px/)
  for (const role of ['--card', '--foreground', '--muted-foreground', '--border', '--muted', '--secondary', '--accent-ink', '--primary', '--placeholder', '--ring']) {
    expect(css, role).toContain(`var(${role}`)
  }
  expect(rule('.ss-rows[data-look="card"]')).toMatch(/border-radius: 18px/)
})

it('words can be replaced', () => {
  render(<RowList><Row href="/1" title="Rent" unread end={{ count: 2 }} words={{ unread: 'Neu', waiting: (n) => `${n} offen` }} /></RowList>)
  expect(screen.getByRole('link')).toHaveAccessibleName('Neu, Rent, 2 offen')
})

describe('Changed 2026-12-06 (for the notice list)', () => {
  it('titleContent draws markup while title stays the name and the tooltip', () => {
    const { container } = render(<RowList><Row href="/n/1" title="Ana and 2 others replied to your moment"
      titleContent={<><b>Ana</b> and <b>2 others</b> replied to your moment</>} /></RowList>)
    const t = container.querySelector('.ss-row-title') as HTMLElement
    expect(t.querySelectorAll('b')).toHaveLength(2)
    expect(t.textContent).toBe('Ana and 2 others replied to your moment')
    expect(t.getAttribute('title')).toBe('Ana and 2 others replied to your moment')
    expect(screen.getByRole('link')).toHaveAccessibleName('Ana and 2 others replied to your moment')
  })

  it('note is a small third line, read after the second line', () => {
    const { container } = render(<RowList><Row href="/n/1" title="Cal shared a simulation" second="Open to read it" note="For you" end={{ time: '1h' }} /></RowList>)
    expect(container.querySelector('.ss-row-note')?.textContent).toBe('For you')
    expect(screen.getByRole('link')).toHaveAccessibleName('Cal shared a simulation, Open to read it, For you, 1h')
    expect(rule('.ss-row-note')).toMatch(/font-size: 13px/)
  })

  it('an avatar lead may carry a 20 px badge at its bottom right', () => {
    const { container } = render(<RowList><Row href="/n/1" title="Dee joined" lead={{ initials: 'DE', badge: <svg data-testid="tile" /> }} /></RowList>)
    const badge = container.querySelector('.ss-row-lead-badge') as HTMLElement
    expect(badge).not.toBeNull()
    expect(within(badge).getByTestId('tile')).toBeTruthy()
    expect(rule('.ss-row-lead-badge')).toMatch(/width: 20px/)
    expect(rule('.ss-row-lead-badge')).toMatch(/var\(--card/)
  })
})

describe('0.7.10: the lead clips again (0.7.9 regression)', () => {
  const clipper = (img: Element) => { let e = img.parentElement; while (e && !e.classList.contains('ss-row-lead-clip')) e = e.parentElement; return e }
  it('a photo lead\'s image sits inside a round overflow-hidden clip, and the badge sits outside it', () => {
    const { container } = render(<RowList><Row href="/1" title="Tile" lead={{ src: '/p.jpg', badge: <svg data-testid="b" /> }} /></RowList>)
    const img = container.querySelector('.ss-row-lead img') as HTMLElement
    const clip = clipper(img) as HTMLElement
    expect(clip).not.toBeNull()
    expect(rule('.ss-row-lead-clip')).toMatch(/overflow: hidden/)
    expect(rule('.ss-row-lead-clip')).toMatch(/border-radius: inherit/)
    const badge = container.querySelector('.ss-row-lead-badge') as HTMLElement
    expect(clip.contains(badge)).toBe(false)
    expect(badge.parentElement?.classList.contains('ss-row-lead')).toBe(true)
  })
  it('initials sit in the clip too; with a badge they shrink and the badge sits further out', () => {
    const { container } = render(<RowList><Row href="/1" title="Dee" lead={{ initials: 'DE', badge: <svg /> }} /></RowList>)
    expect(container.querySelector('.ss-row-lead-clip')?.textContent).toBe('DE')
    expect((container.querySelector('.ss-row-lead') as HTMLElement).dataset.badge).toBe('')
    expect(rule('.ss-row-lead[data-badge] .ss-row-lead-clip')).toMatch(/font-size: 13px/)
    expect(rule('.ss-row-lead-badge')).toMatch(/right: -7px/)
  })
})

describe('Changed 2026-12-24 (proposed): depth, with the old look as the fallback', () => {
  it('a card list takes the sheen and the first height; with no depth set it keeps its 1 px edge', () => {
    expect(rule('.ss-rows[data-look="card"]')).toMatch(/background-image: var\(--sheen-surface, none\)/)
    expect(rule('.ss-rows[data-look="card"]')).toMatch(/box-shadow: var\(--elev-1, 0 0 0 1px var\(--border, #D9CDBB\)\)/)
  })
  it('the icon lead\'s ground reads icon-ground, and muted when a theme has none', () => {
    expect(rule('.ss-row-lead[data-lead="icon"]')).toMatch(/background: var\(--icon-ground, var\(--muted, #EFE4D6\)\)/)
  })
})

describe('Changed 2026-12-24 (proposed): a face as the lead', () => {
  it('a face lead draws what the app hands in, at 40 px, with no ground of its own', () => {
    const { container } = render(<RowList><Row href="/p/teo" title="Teo" second="Wrote about the lake house" lead={{ face: <Face person={{ id: 'teo', name: 'Teo' }} tone={2} size={40} /> }} /></RowList>)
    const li = container.querySelector('li') as HTMLElement
    const lead = li.querySelector('.ss-row-lead') as HTMLElement
    expect(lead.dataset.lead).toBe('face')
    expect(li.dataset.lead, 'the divider starts after the lead, as for any lead').toBe('')
    const face = lead.querySelector('.ss-face') as HTMLElement
    expect(face.dataset.tone).toBe('2')
    expect(face.style.getPropertyValue('--ss-face')).toBe('40px')
    expect(css).toMatch(/\n\.ss-row-lead \{[^}]*width: 40px; height: 40px/)
    expect(css, 'only the avatar, photo and icon leads paint a ground').not.toMatch(/\.ss-row-lead\[data-lead="face"\][^{]*\{[^}]*background/)
    expect(css).not.toMatch(/\n\.ss-row-lead \{[^}]*background/)
  })
  it('the face is decoration: the row\'s name is still its words, read once', () => {
    render(<RowList><Row href="/p/teo" title="Teo" second="Wrote about the lake house" lead={{ face: <Face person={{ id: 'teo', name: 'Teo' }} label="Teo" /> }} /></RowList>)
    expect(screen.getByRole('link')).toHaveAccessibleName('Teo, Wrote about the lake house')
    expect(screen.queryByRole('img')).toBeNull()
  })
  it('a face lead may carry the small badge at its bottom right, outside the face', () => {
    const { container } = render(<RowList><Row href="/n/1" title="Teo replied" lead={{ face: <Face person={{ id: 'teo', name: 'Teo' }} />, badge: <svg data-testid="tile" /> }} /></RowList>)
    const lead = container.querySelector('.ss-row-lead') as HTMLElement
    const badge = lead.querySelector('.ss-row-lead-badge') as HTMLElement
    expect(within(badge).getByTestId('tile')).toBeTruthy()
    expect(badge.parentElement).toBe(lead)
    expect(lead.querySelector('.ss-face')?.contains(badge)).toBe(false)
    expect(lead.dataset.badge).toBe('')
    expect((lead.querySelector('.ss-face') as HTMLElement).dataset.tone).toBe(String(faceTone('teo')))
  })
})
