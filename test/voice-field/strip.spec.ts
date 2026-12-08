// The kept take inside the box, measured in a real browser at a narrow phone, a phone and a laptop
// (the 0.7.20 review: the strip sat left of the words, the play button touched the strip's edge, the waveform
// was short at 320 px and sparse at 1440 px, and the box grew a row at 320 px).
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { createServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'

const root = join(dirname(fileURLToPath(import.meta.url)), 'strip')
let server: ViteDevServer
let base = ''
test.beforeAll(async () => {
  server = await createServer({ root, configFile: false, plugins: [react()], logLevel: 'error', cacheDir: join(root, '..', '..', '..', '.tmp', `vite-strip-${process.pid}`), server: { port: 0, host: '127.0.0.1', fs: { allow: [join(root, '..', '..', '..')] } } })
  await server.listen()
  const a = server.httpServer!.address() as { port: number }
  base = `http://127.0.0.1:${a.port}/`
})
test.afterAll(async () => { await server?.close() })

const WIDTHS = [320, 390, 1440]

async function open(page: import('@playwright/test').Page, width: number) {
  await page.setViewportSize({ width, height: 800 })
  await page.goto(base)
  await page.locator('.vf-take').waitFor()
  await page.waitForFunction(() => new Set([...document.querySelectorAll('.vf-wave > span')].map((s) => (s as HTMLElement).style.height)).size > 3)
}

for (const width of WIDTHS) {
  test.describe(`${width} px`, () => {
    test('the strip and the check start where the words start', async ({ page }) => {
      await open(page, width)
      const m = await page.evaluate(() => {
        const ta = document.querySelector('.vf-input') as HTMLElement
        const text = ta.getBoundingClientRect().left + parseFloat(getComputedStyle(ta).paddingLeft)
        return { text, take: document.querySelector('.vf-take')!.getBoundingClientRect().left, chip: document.querySelector('.vf-attach-chip')!.getBoundingClientRect().left }
      })
      expect(Math.abs(m.take - m.text)).toBeLessThanOrEqual(0.5)
      expect(Math.abs(m.chip - m.text)).toBeLessThanOrEqual(0.5)
    })

    test('the play button sits the same padding in from the strip on the left, top and bottom, at least 8 px', async ({ page }) => {
      await open(page, width)
      const p = await page.evaluate(() => {
        const s = document.querySelector('.vf-take')!.getBoundingClientRect()
        const b = document.querySelector('.vf-play')!.getBoundingClientRect()
        return { left: b.left - s.left, top: b.top - s.top, bottom: s.bottom - b.bottom }
      })
      expect(p.left).toBeGreaterThanOrEqual(8)
      expect(Math.abs(p.top - p.left)).toBeLessThanOrEqual(0.5)
      expect(Math.abs(p.bottom - p.left)).toBeLessThanOrEqual(0.5)
    })

    test('the waveform fills its row: bars run from the play button to the length, none stretched', async ({ page }) => {
      await open(page, width)
      const w = await page.evaluate(() => {
        const wave = document.querySelector('.vf-wave')!.getBoundingClientRect()
        const bars = [...document.querySelectorAll('.vf-wave > span')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.getBoundingClientRect())
        const play = document.querySelector('.vf-play')!.getBoundingClientRect()
        const dur = document.querySelector('.vf-dur')!.getBoundingClientRect()
        const remove = document.querySelector('.vf-remove')!.getBoundingClientRect()
        return { first: bars[0].left, last: bars[bars.length - 1].right, widths: [...new Set(bars.map((b) => Math.round(b.width * 10) / 10))], count: bars.length,
          playRight: play.right, durLeft: dur.left, durRight: dur.right, removeLeft: remove.left, waveLeft: wave.left, waveRight: wave.right }
      })
      expect(w.widths).toEqual([3])
      // The row between the play button and the length is filled to within one bar and its gap (6 px).
      expect(w.waveRight - w.last).toBeLessThan(6)
      expect(w.first - w.waveLeft).toBeLessThan(0.5)
      // The length sits right after the bars, and the bars take the room, not a gap before remove.
      expect(w.durLeft - w.waveRight).toBeLessThanOrEqual(12)
      expect(w.removeLeft - w.durRight).toBeLessThanOrEqual(12)
      expect(w.count).toBe(Math.floor((w.waveRight - w.waveLeft + 3) / 6))
    })

    test('the mic and Send never sit on a row of their own, so a narrow box grows no extra row', async ({ page }) => {
      await open(page, width)
      const r = await page.evaluate(() => {
        const band = (s: string) => { const b = document.querySelector(s)!.getBoundingClientRect(); return [b.top, b.bottom] }
        const overlaps = (a: number[], b: number[]) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 8
        const send = band('.vf-send'), mic = band('.vf-mic')
        const others = ['.vf-take', '.vf-input', '.vf-attach'].map(band)
        return { send: others.some((o) => overlaps(o, send)), mic: others.some((o) => overlaps(o, mic)), level: Math.abs((send[0] + send[1]) / 2 - (mic[0] + mic[1]) / 2) }
      })
      expect(r.send).toBe(true)
      expect(r.mic).toBe(true)
      expect(r.level).toBeLessThanOrEqual(1)
    })
  })
}

test('the waveform keeps its peaks when the row is resampled: the tallest bar reaches the top at every width', async ({ page }) => {
  for (const width of WIDTHS) {
    await open(page, width)
    const tallest = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.vf-wave > span')].map((s) => parseFloat((s as HTMLElement).style.height))))
    expect(tallest, `${width} px`).toBe(100)
  }
})
