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

    test('the strip sits as far in from the box\'s right edge as from its left (the r2 review: 16 px left, 8 px right)', async ({ page }) => {
      await open(page, width)
      const m = await page.evaluate(() => {
        const box = document.querySelector('.vf-box')!.getBoundingClientRect(), take = document.querySelector('.vf-take')!.getBoundingClientRect()
        return { left: take.left - box.left, right: box.right - take.right }
      })
      expect(Math.abs(m.left - m.right)).toBeLessThanOrEqual(0.5)
    })

    test('Send ends where the strip ends, and sits as far up from the box\'s bottom as the strip sits down from its top (the r3 review: Send overhung the strip by 8 px)', async ({ page }) => {
      await open(page, width)
      const m = await page.evaluate(() => {
        const box = document.querySelector('.vf-box')!.getBoundingClientRect(), take = document.querySelector('.vf-take')!.getBoundingClientRect()
        const send = document.querySelector('.vf-send')!.getBoundingClientRect()
        return { takeRight: take.right, sendRight: send.right, top: take.top - box.top, bottom: box.bottom - send.bottom }
      })
      expect(Math.abs(m.sendRight - m.takeRight)).toBeLessThanOrEqual(0.5)
      expect(Math.abs(m.bottom - m.top)).toBeLessThanOrEqual(0.5)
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
      // The row between the play button and the length is filled to within one bar and its gap (6 px), the room left
      // over split evenly on both sides, so play-to-bars and bars-to-length read the same (the r2 review: 10 px vs 16).
      expect(w.waveRight - w.last).toBeLessThan(6)
      expect(Math.abs((w.first - w.waveLeft) - (w.waveRight - w.last))).toBeLessThanOrEqual(1)
      // The length sits right after the bars, and the bars take the room, not a gap before remove.
      expect(w.durLeft - w.waveRight).toBeLessThanOrEqual(12)
      expect(w.removeLeft - w.durRight).toBeLessThanOrEqual(12)
      expect(w.count).toBe(Math.floor((w.waveRight - w.waveLeft + 3) / 6))
    })

    test('the words keep the full width of the strip, never squeezed beside the mic and Send', async ({ page }) => {
      await open(page, width)
      const r = await page.evaluate(() => {
        const ta = document.querySelector('.vf-input')!.getBoundingClientRect()
        const take = document.querySelector('.vf-take')!.getBoundingClientRect()
        const send = document.querySelector('.vf-send')!.getBoundingClientRect()
        return { words: ta.width, take: take.width, wordsBottom: ta.bottom, sendTop: send.top }
      })
      expect(r.take - r.words).toBeLessThanOrEqual(1)
      expect(r.sendTop).toBeGreaterThanOrEqual(r.wordsBottom - 1)
    })

    test('the mic and Send sit level, on the right, on the check\'s row where it fits, else right under it', async ({ page }) => {
      await open(page, width)
      const r = await page.evaluate(() => {
        const box = document.querySelector('.vf-box')!
        const pad = parseFloat(getComputedStyle(box).paddingRight)
        const b = box.getBoundingClientRect(), send = document.querySelector('.vf-send')!.getBoundingClientRect()
        const mic = document.querySelector('.vf-mic')!.getBoundingClientRect(), check = document.querySelector('.vf-attach')!.getBoundingClientRect()
        const inner = b.width - parseFloat(getComputedStyle(box).paddingLeft) - pad
        return { inner, right: b.right - pad - send.right, level: Math.abs(mic.top - send.top), sameRow: Math.abs((check.top + check.bottom) / 2 - (send.top + send.bottom) / 2) <= 2, under: send.top - check.bottom }
      })
      expect(Math.abs(r.right)).toBeLessThanOrEqual(1)
      expect(r.level).toBeLessThanOrEqual(1)
      if (r.inner >= 290) expect(r.sameRow).toBe(true)
      else expect(r.under).toBeGreaterThanOrEqual(0), expect(r.under).toBeLessThanOrEqual(8)
    })
  })
}

test('a 326 px box (294 px inside, the family moment reply at 390 px) keeps the check, the mic and Send on one row', async ({ page }) => {
  await open(page, 358)
  const r = await page.evaluate(() => {
    const send = document.querySelector('.vf-send')!.getBoundingClientRect(), check = document.querySelector('.vf-attach')!.getBoundingClientRect()
    return Math.abs((check.top + check.bottom) / 2 - (send.top + send.bottom) / 2)
  })
  expect(r).toBeLessThanOrEqual(2)
})

test('the strip stands out from a cream field the apps use: at least 15 levels darker on each colour channel', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(base + '?cream')
  await page.locator('.vf-take').waitFor()
  const d = await page.evaluate(() => {
    // Painted through a canvas, so rgb() and the color(srgb ...) a color-mix computes to read in the same 0-255 units.
    const ctx = document.createElement('canvas').getContext('2d')!
    const rgb = (el: Element) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = getComputedStyle(el).backgroundColor; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)] }
    const f = rgb(document.querySelector('.vf-box')!), t = rgb(document.querySelector('.vf-take')!)
    return Math.min(...f.map((c, i) => c - t[i]))
  })
  expect(d).toBeGreaterThanOrEqual(15)
})

test('the words start 16 px under the strip, as in the mockup (ruling after r6: they sat 11.5 px under it)', async ({ page }) => {
  for (const width of WIDTHS) {
    await open(page, width)
    const gap = await page.evaluate(() => {
      const ta = document.querySelector('.vf-input') as HTMLElement, cs = getComputedStyle(ta)
      // The ink starts below the line's top by the half-leading and the room above a capital (about 0.14 em).
      const lead = (parseFloat(cs.lineHeight) - parseFloat(cs.fontSize)) / 2 + 0.14 * parseFloat(cs.fontSize)
      return ta.getBoundingClientRect().top + parseFloat(cs.paddingTop) + lead - document.querySelector('.vf-take')!.getBoundingClientRect().bottom
    })
    expect(Math.abs(gap - 16), `${width} px: ${gap}`).toBeLessThanOrEqual(1)
  }
})

test('a quiet stretch draws a short bar, never a dot: no bar under 0.3 of the tallest (the mockups\' shortest, the r5 review)', async ({ page }) => {
  for (const width of WIDTHS) {
    await open(page, width)
    const h = await page.evaluate(() => [...document.querySelectorAll('.vf-wave > span')].map((s) => s.getBoundingClientRect().height))
    expect(Math.min(...h) / Math.max(...h), `${width} px`).toBeGreaterThanOrEqual(0.3)
  }
})

test('the remove cross mirrors play: its drawn mark sits 8 px in from the strip\'s right end, its 44 px target may overhang (ruling after r6)', async ({ page }) => {
  for (const width of WIDTHS) {
    await open(page, width)
    const m = await page.evaluate(() => {
      const s = document.querySelector('.vf-take')!.getBoundingClientRect(), play = document.querySelector('.vf-play')!.getBoundingClientRect()
      // The drawn cross runs from 6 to 18 of the icon's 24 units, with a round cap of 1 unit past each end.
      const x = document.querySelector('.vf-remove svg')!.getBoundingClientRect(), target = document.querySelector('.vf-remove')!.getBoundingClientRect()
      return { left: play.left - s.left, right: s.right - (x.left + x.width * 19 / 24), target: target.width }
    })
    // A circle's ink reads about 1 px in from its box at the edge, so the cross's mark ends 0.75 px further in than
    // play's box starts, which measured equal to the eye in the confirming check (7.8 against 9.0 failed it).
    expect(Math.abs(m.right - (m.left + 0.75)), `${width} px: ${m.right} against ${m.left}`).toBeLessThanOrEqual(0.5)
    expect(m.target).toBeGreaterThanOrEqual(44)
  }
})

test('the waveform keeps its peaks when the row is resampled: the tallest bar reaches the top at every width', async ({ page }) => {
  for (const width of WIDTHS) {
    await open(page, width)
    const tallest = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.vf-wave > span')].map((s) => parseFloat((s as HTMLElement).style.height))))
    expect(tallest, `${width} px`).toBe(100)
  }
})
