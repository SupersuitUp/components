import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { QuillLoader, QuillLine, QUILL_LINES, QUILL_LINE_MS, QUILL_LOOP_MS, quillLine } from '../../src/loading/index.js'
import { quillMark as mark } from '../../src/loading/quill-mark.js'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

for (const motion of ['write', 'fill', 'float'] as const) {
  it.each(['page', 'inline'] as const)(motion + ' at %s', size => {
    const { container } = render(<QuillLoader motion={motion} size={size} />)
    const loader = container.querySelector(`[data-quill="${motion}"][data-size="${size}"]`)!
    expect(loader.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(loader.querySelectorAll('.ss-q-part')).toHaveLength(12)
    expect(loader.querySelectorAll('.ss-q-streak')).toHaveLength(motion === 'fill' ? 6 : 0)
    expect(loader.querySelector({ write: '.ss-q-ink', fill: '.ss-q-shine', float: '.ss-q-drop' }[motion])).toBeTruthy()
  })
}

it('the visible words rotate but the first spoken words stay in the same polite region', () => {
  vi.useFakeTimers()
  const { container } = render(<QuillLine host="your PC" />)
  expect(container.firstChild).toHaveAttribute('data-size', 'inline')
  const status = screen.getByRole('status')
  expect(status).toHaveAttribute('aria-live', 'polite')
  expect(status.textContent).toBe('Reading your choices')
  const copy = container.querySelector('.ss-q-copy')!
  expect(copy).toHaveAttribute('aria-hidden', 'true')
  expect(copy.querySelectorAll('.ss-q-dots i')).toHaveLength(3)
  act(() => vi.advanceTimersByTime(QUILL_LINE_MS))
  expect(copy.lastElementChild?.textContent).toBe('Asking your PC')
  expect(screen.getByRole('status')).toBe(status)
  expect(status.textContent).toBe('Reading your choices')
})

it('plain words, three helpful to one charming, deterministic even across cycles', () => {
  expect(QUILL_LINES.length).toBeGreaterThanOrEqual(20)
  expect(QUILL_LINES.length).toBeLessThanOrEqual(30)
  for (const line of QUILL_LINES) expect(line.text).not.toMatch(/[.…!–—]/)
  const picks = (seed: number) => Array.from({ length: 200 }, (_, i) => quillLine(i, seed))
  const a = picks(37)
  expect(a).toEqual(picks(37))
  expect(a).not.toEqual(picks(38))
  expect(a.filter(l => l.kind === 'charming')).toHaveLength(50)
  expect(a.some((l,i) => l.kind === 'charming' && a[i+1]?.kind === 'charming')).toBe(false)
  expect(quillLine(0, 0, 'your Mac', [{ kind: 'helpful', text: 'Checking {host}' }]).text).toBe('Checking your Mac')
  expect(quillLine(1).text).toBe('Asking the server')
})

it('reduced motion holds the finished mark and a single line', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.useFakeTimers()
  const { container } = render(<QuillLoader motion="fill" />)
  expect(container.firstChild).toHaveAttribute('data-motion', 'still')
  const copy = container.querySelector('.ss-q-copy')!
  act(() => vi.advanceTimersByTime(QUILL_LINE_MS * 7))
  expect(copy.textContent).toBe('Reading your choices')
  expect(copy.parentElement).toHaveAttribute('data-shown', 'true')
})

it('pins words, delegates changed waits and replaces the loader on arrival', () => {
  vi.useFakeTimers()
  const retry = vi.fn()
  const { container, rerender } = render(<QuillLoader words="Reading the choice…" />)
  act(() => vi.advanceTimersByTime(QUILL_LINE_MS * 2))
  expect(container.querySelector('.ss-q-copy')?.textContent).toBe('Reading the choice')
  for (const wait of ['slow','busy','late','away','offline'] as const) {
    rerender(<QuillLoader wait={wait} host="your Mac" device="This phone" onRetry={retry} />)
    expect(container.firstChild).toHaveAttribute('data-motion', ['offline','away'].includes(wait) ? 'still' : 'moving')
    expect(container.querySelector('.ss-q-copy')).toBeNull()
    if (wait === 'away') fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    if (wait === 'offline') expect(screen.getByRole('status')).toHaveTextContent('This phone is offline')
  }
  expect(retry).toHaveBeenCalledOnce()
  rerender(<QuillLoader loaded>Ready</QuillLoader>)
  expect(container.firstChild).toHaveClass('ss-load-arrive')
  expect(container.textContent).toBe('Ready')
})

it('each mark references only its own definitions', () => {
  const { container } = render(<><QuillLoader motion="fill"/><QuillLine motion="float"/></>)
  const ids = [...container.querySelectorAll('[id]')].map(el => el.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const svg of container.querySelectorAll('svg')) {
    const local = Array.from(svg.querySelectorAll('[id]'), el => el.id)
    expect(local.length).toBeGreaterThanOrEqual(13)
    for (const [, id] of svg.innerHTML.matchAll(/url\(#([^)]+)\)/g)) expect(local).toContain(id)
  }
})

it('the stylesheet follows the loop and line clocks', () => {
  const css = readFileSync(resolve(__dirname, '../../src/loading/quill-loader.css'), 'utf8')
  for (const ms of Object.values(QUILL_LOOP_MS)) expect(css).toContain(`--q-loop: ${ms}ms`)
  expect(css).toContain(`--q-line: ${QUILL_LINE_MS}ms`)
  expect(css).toContain('@media (prefers-reduced-motion: reduce)')
  for (const [, selector] of css.matchAll(/([^{}]+)\{[^{}]*\banimation: ss-q-/g)) expect(selector).toContain('data-motion="moving"')
})

const file = join(homedir(), 'Documents/github-repos/wilsongary-repos/continental-works-universe/generators/pluma-quill-mark/out/pluma-mark-light.svg')
it.skipIf(!existsSync(file))('the extracted paths, cut mask and gradients match the approved SVG', () => {
  const source = readFileSync(file, 'utf8')
  const hash = (svg: string) => createHash('sha256').update(svg.match(/<path [^>]*\/>/g)!.join('')).digest('hex')
  expect(hash([mark.mask, ...mark.left, ...mark.right, mark.shaft, mark.nib].join(''))).toBe(hash(source))
  expect(source).toContain(mark.gradients.join('') + mark.mask)
})
