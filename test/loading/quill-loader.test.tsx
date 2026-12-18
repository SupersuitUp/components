import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DEFAULT_QUILL_MOTION, QuillLoader, QuillLine, QUILL_LINES, QUILL_READING_LINES, QUILL_MOTIONS, QUILL_LINE_MS, QUILL_LOOP_MS, quillLine } from '../../src/loading/index.js'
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

it('Lift is the default, at both sizes, reading the computer, with charming lines on', () => {
  // The owner picked Lift as the default loader on 2026-12-14 (spec section 7).
  expect(DEFAULT_QUILL_MOTION).toBe('lift')
  const { container } = render(<><QuillLoader /><QuillLine /></>)
  expect(container.querySelectorAll('[data-quill="lift"]')).toHaveLength(2)
  expect(container.querySelectorAll('.ss-q-laptop')).toHaveLength(2)
  expect(screen.getAllByRole('status').map(el => el.textContent)).toEqual(['Reading your computer', 'Reading your computer'])
  const turns = Array.from({ length: 8 }, (_, i) => quillLine(i, 0, 'your computer', QUILL_READING_LINES).kind)
  expect(turns).toContain('charming')
})

const reading = ['skim', 'lift', 'leaf'] as const
for (const motion of reading) {
  it(motion + ' reads the kit laptop in both sizes', () => {
    expect(QUILL_MOTIONS).toContain(motion)
    const { container } = render(<><QuillLoader motion={motion} host="your Mac"/><QuillLine motion={motion}/></>)
    expect(screen.getAllByRole('status').map(el => el.textContent)).toEqual(['Reading your Mac', 'Reading your computer'])
    expect(container.querySelectorAll('.ss-q-laptop')).toHaveLength(2)
    for (const svg of container.querySelectorAll('svg')) {
      expect(svg.querySelectorAll('.ss-q-part')).toHaveLength(12)
      expect(svg.querySelector('rect[width="188"][height="117.5"][rx="9"]')).toBeTruthy()
      expect(svg.querySelector('rect[x="8"][y="8"][width="172"][height="101.5"][rx="4"]')).toBeTruthy()
      expect(svg.querySelector('ellipse[rx="180"][ry="90"]')).toBeTruthy()
      expect(svg.querySelector('path[d="M-18 121.5 H206 L194 138.3 H-6Z"]')).toBeTruthy()
      expect(svg.querySelectorAll('.ss-q-row')).toHaveLength(3)
      expect(svg.querySelectorAll('[id$="-devlight"] stop')).toHaveLength(5)
    }
  })

  it(motion + ' rests over the screen without changing lines', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    vi.useFakeTimers()
    const { container } = render(<QuillLoader motion={motion}/>)
    act(() => vi.advanceTimersByTime(QUILL_LINE_MS * 3))
    expect(container.firstChild).toHaveAttribute('data-motion', 'still')
    expect(container.querySelector('.ss-q-pen')).toBeTruthy()
    expect(container.querySelector('.ss-q-copy')?.textContent).toBe('Reading your computer')
  })
}

it('the visible words rotate but the first spoken words stay in the same polite region', () => {
  vi.useFakeTimers()
  const { container } = render(<QuillLine motion="write" host="your PC" />)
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
  for (const line of [...QUILL_LINES, ...QUILL_READING_LINES]) expect(line.text).not.toMatch(/[.…!–—]/)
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
  const { container } = render(<><QuillLoader motion="fill"/><QuillLine motion="float"/>{reading.map(m => <QuillLoader key={m} motion={m}/>)}</>)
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
  for (const [motion, ms] of Object.entries(QUILL_LOOP_MS)) {
    const selector = motion === 'write' ? '.ss-quill' : `.ss-quill[data-quill="${motion}"]`
    expect(css.split(selector + ' {')[1].split('}')[0]).toContain(`--q-loop: ${ms}ms`)
  }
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

it.each(reading)('%s keeps the full mark inside the stage through every turn', motion => {
  const css = readFileSync(resolve(__dirname, '../../src/loading/quill-loader.css'), 'utf8')
  const frames = css.split('@keyframes ss-q-' + motion + ' {')[1].split('\n}')[0]
  const poses = Array.from(frames.matchAll(/translate\((\d+)px,(\d+)px\) rotate\((-?\d+)deg\) scale\(([.\d]+)\)/g),
    match => match.slice(1).map(Number))
  expect(poses.length).toBe(frames.match(/transform:/g)?.length)
  expect(frames).toContain('0%, 100%')
  // Vertices and cubic control points bound every path. The kit rotates 34°
  // around its local origin, then the loader places the nib at (1.5,68).
  const paths = [...mark.left, ...mark.right, mark.shaft, mark.nib].join('')
  const points = Array.from(paths.matchAll(/(-?[\d.]+),(-?[\d.]+)/g),
    m => [Number(m[1]) - 1.5, Number(m[2]) - 68])
  expect(points.length).toBeGreaterThan(400)
  let margin = Infinity
  for (let i = 0; i < poses.length; i++) {
    const next = poses[(i + 1) % poses.length]
    // Sample transform progress independently of the non-overshooting easing.
    for (let t = 0; t <= 100; t++) {
      const [x,y,rotation,scale] = poses[i].map((v,k) => v + (next[k] - v) * t / 100)
      const angle = (34 + rotation) * Math.PI / 180
      const c = scale * Math.cos(angle), s = scale * Math.sin(angle)
      for (const [u,v] of points) {
        const px = x + c*u - s*v, py = y + s*u + c*v
        margin = Math.min(margin, px, 650 - px, py, 700 - py)
      }
    }
  }
  expect(margin).toBeGreaterThan(5)
})

it('keeps a three-to-one mix through repeated computer reads', () => {
  const cycle = Array.from({length: 16}, (_,i) => quillLine(i, 0, 'your Mac', QUILL_READING_LINES))
  expect(cycle.slice(0,8)).toEqual(cycle.slice(8))
  expect(cycle.filter(l => l.kind === 'charming').map(l => l.text)).toEqual([
    'Turning the pages of your week', 'Reading the fine print',
    'Turning the pages of your week', 'Reading the fine print',
  ])
  expect(cycle.every((l,i) => (l.kind === 'charming') === (i % 4 === 3))).toBe(true)
})

// Supertools vendors these files into every operator's copy, whose private-words check refuses a company or repo
// name outside tailor/ (supertools-template, 2026-12-14): the generated mark named the universe's repo in its header.
it('the vendored quill files name no company or repo', () => {
  for (const f of ['quill-mark.ts', 'quill-laptop.ts', 'quill-lines.ts', 'quill-loader.tsx', 'quill-loader.css'])
    expect(readFileSync(join(__dirname, '../../src/loading', f), 'utf8')).not.toMatch(/continental|wilsongary/i)
})

// Supertools at 390 px (2026-12-18): the hidden status line kept its one-line width and made the page 542 px wide, and a
// long line dropped its three dots onto a row of their own.
it('the hidden status line never widens the page', () => {
  const css = readFileSync(join(__dirname, '../../src/loading/quill-loader.css'), 'utf8')
  expect(css.match(/\.ss-q-status\s*\{([^}]*)\}/)![1]).toMatch(/overflow:\s*hidden/)
})
it('the dots stay with the last word of their line', () => {
  const { container } = render(<QuillLoader words="Fetching your sent messages from your Mac" />)
  const end = container.querySelector('.ss-q-end')!
  expect(end.textContent).toBe('Mac')
  expect(end.querySelector('.ss-q-dots')).toBeTruthy()
  expect(container.querySelector('.ss-q-copy')!.textContent).toBe('Fetching your sent messages from your Mac')
  const css = readFileSync(join(__dirname, '../../src/loading/quill-loader.css'), 'utf8')
  expect(css).toMatch(/\.ss-q-end\s*\{[^}]*white-space:\s*nowrap/)
})

it('the laptop keeps a real laptop\'s shape: 16 wide for 10 tall', () => {
  const { container } = render(<QuillLoader motion="leaf" />)
  const lid = container.querySelector('.ss-q-laptop > rect')!
  expect(Number(lid.getAttribute('width')) / Number(lid.getAttribute('height'))).toBeCloseTo(1.6, 1)
})
