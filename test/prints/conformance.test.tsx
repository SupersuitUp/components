// THE PRINTS, AS PROPOSED 2026-12-24 (specs/prints/SPEC.md): one, two or three photo prints in a stack, a paper slip for
// words or a voice note, and the face of who shared on the corner. Plus the rules a person meets: it is a picture, not a
// control; it is hidden from a screen reader unless it is given a name; and it moves only in answer to a touch.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PRINTS_SHOWN, Prints, type Print } from '../../src/prints/index.js'
import { faceTone } from '../../src/face/index.js'

const css = readFileSync(resolve(__dirname, '../../src/prints/styles.css'), 'utf8')
const rule = (sel: string) => { const i = css.indexOf(`${sel} {`); expect(i, `${sel} is in styles.css`).toBeGreaterThan(-1); return css.slice(i, css.indexOf('}', i)) }

const mum = { id: 'mum', name: 'Mum' }, teo = { id: 'teo', name: 'Teo' }, june = { id: 'june', name: 'Aunt June' }
const photo = (id: string, by = mum): Print => ({ id, src: `/p/${id}.jpg`, by })

describe('the stack', () => {
  it('draws at most three, newest on top, and says how many it drew', () => {
    expect(PRINTS_SHOWN).toBe(3)
    const { container } = render(<Prints prints={[photo('a'), photo('b', teo), photo('c'), photo('d'), photo('e')]} />)
    const stack = container.querySelector('.ss-prints') as HTMLElement
    expect(stack.dataset.n).toBe('3')
    const prints = [...stack.querySelectorAll('.ss-print')] as HTMLElement[]
    expect(prints.map((p) => p.dataset.at)).toEqual(['0', '1', '2'])
    expect(prints.map((p) => p.querySelector('img')?.getAttribute('src'))).toEqual(['/p/a.jpg', '/p/b.jpg', '/p/c.jpg'])
    expect(rule('.ss-print[data-at="0"]')).toMatch(/z-index: 3/)
    expect(rule('.ss-print[data-at="2"]')).toMatch(/z-index: 1/)
  })

  it('one print and two prints are drawn as they are; none draws nothing at all', () => {
    const { container, rerender } = render(<Prints prints={[photo('a')]} />)
    expect(container.querySelectorAll('.ss-print')).toHaveLength(1)
    rerender(<Prints prints={[photo('a'), photo('b')]} />)
    expect(container.querySelectorAll('.ss-print')).toHaveLength(2)
    rerender(<Prints prints={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('the face of who shared the top print sits on its corner, in their colour, and only there', () => {
    const { container } = render(<Prints prints={[photo('a', june), photo('b', teo)]} />)
    const faces = [...container.querySelectorAll('.ss-face')] as HTMLElement[]
    expect(faces).toHaveLength(1)
    expect(faces[0].closest('.ss-print')?.getAttribute('data-at')).toBe('0')
    expect(faces[0].textContent).toBe('AJ')
    expect(faces[0].dataset.tone).toBe(String(faceTone('june')))
    expect(faces[0].classList.contains('ss-print-by')).toBe(true)
  })

  it('a print may be handed the colour its person has elsewhere', () => {
    const { container } = render(<Prints prints={[{ ...photo('a', teo), tone: 2 }]} />)
    expect((container.querySelector('.ss-face') as HTMLElement).dataset.tone).toBe('2')
  })

  it('size sets one print\'s width, and the face is about a third of it', () => {
    const { container } = render(<Prints prints={[photo('a')]} size={200} />)
    expect((container.querySelector('.ss-prints') as HTMLElement).style.getPropertyValue('--ss-print')).toBe('200px')
    expect((container.querySelector('.ss-face') as HTMLElement).style.getPropertyValue('--ss-face')).toBe('62px')
    expect(rule('.ss-print')).toMatch(/width: var\(--ss-print, 116px\); height: var\(--ss-print, 116px\)/)
  })
})

describe('a paper slip', () => {
  it('a print with no picture is a slip with its words on it', () => {
    const { container } = render(<Prints prints={[{ id: 'w', words: 'We got the last table by the window', by: june }]} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('.ss-print-words')?.textContent).toBe('We got the last table by the window')
    expect(rule('.ss-print-words')).toMatch(/-webkit-line-clamp: 5/)
  })

  it('with no words either, it says it is a voice note', () => {
    const { container } = render(<Prints prints={[{ id: 'v', src: null, by: teo }]} />)
    expect(container.querySelector('.ss-print-words')?.textContent).toBe('A voice note')
  })

  it('those words can be replaced', () => {
    const { container } = render(<Prints prints={[{ id: 'v', by: teo }]} words={{ voiceNote: 'Eine Sprachnachricht' }} />)
    expect(container.querySelector('.ss-print-words')?.textContent).toBe('Eine Sprachnachricht')
  })

  it('a mark, such as a play sign, is drawn over the picture', () => {
    const { container } = render(<Prints prints={[{ ...photo('a'), mark: <svg data-testid="play" /> }]} />)
    expect(container.querySelector('.ss-print-face .ss-print-mark svg')).not.toBeNull()
  })
})

describe('what a screen reader and a finger meet', () => {
  it('it is hidden where the card around it already says what it is; with a label it is one picture with that name', () => {
    const { container, rerender } = render(<Prints prints={[photo('a'), photo('b')]} />)
    const stack = container.querySelector('.ss-prints') as HTMLElement
    expect(stack.getAttribute('aria-hidden')).toBe('true')
    expect(screen.queryByRole('img')).toBeNull()
    rerender(<Prints prints={[photo('a'), photo('b')]} label="2 new moments from Mum" />)
    expect(screen.getByRole('img', { name: '2 new moments from Mum' })).toBe(stack)
    expect(stack.hasAttribute('aria-hidden')).toBe(false)
    for (const img of container.querySelectorAll('img')) expect(img.getAttribute('alt')).toBe('')
    expect(container.querySelector('.ss-face')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('it is a picture, not a control: nothing in it takes a tap or the keyboard', () => {
    const { container } = render(<Prints prints={[photo('a'), photo('b')]} />)
    expect(container.querySelector('a, button, [tabindex], [role="button"], [role="link"]')).toBeNull()
  })

  it('the stack fans open only in answer to a touch on what holds it, and never loops', () => {
    expect(css).toContain(':where(a, button, .ss-card):active .ss-print[data-at="1"]')
    expect(css).toMatch(/@media \(hover: hover\) \{\s*:where\(a, button, \.ss-card\):hover \.ss-print\[data-at="1"\]/)
    expect(css).not.toMatch(/animation|@keyframes/)
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.ss-print \{ transition: none; \} \}/)
  })

  it('the ground behind a picture is the print\'s own paper, a shade darker, so a turned edge never shows a dark line at night', () => {
    expect(rule('.ss-print-face')).toMatch(/background: color-mix\(in srgb, var\(--print, #FFFFFF\) 90%, #000\)/)
    expect(rule('.ss-print-face')).not.toContain('--skeleton')
  })

  it('the paper reads the theme\'s print role, white when none is set', () => {
    expect(rule('.ss-print')).toMatch(/background: var\(--print, #FFFFFF\)/)
    expect(rule('.ss-print-by')).toMatch(/var\(--print, #FFFFFF\)/)
  })
})
