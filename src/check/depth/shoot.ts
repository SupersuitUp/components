// shootParts: draw a theme's parts page in a browser page and read back the picture and the rects.
// Takes any page with Playwright's setContent / evaluate / screenshot, so it needs no Playwright import.
import { partsPage } from './parts-page.ts'
import type { Rect } from './measure.ts'

/** Where depth is measured: a phone, 390 px wide, device scale 3, touch on (Chromium and WebKit). */
export const DEPTH_DEVICE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } as const

export type PageLike = {
  setContent(html: string, o?: { waitUntil?: 'load' | 'domcontentloaded' | 'networkidle' }): Promise<unknown>
  evaluate<R>(fn: () => R | Promise<R>): Promise<R>
  screenshot(o: { fullPage?: boolean; type?: 'png'; animations?: 'disabled'; clip?: Rect }): Promise<Uint8Array>
}

/** The rects of every `[data-part]` (pressed twins as `<part>@pressed`) and `[data-ground]`, in CSS px. */
export async function readRects(page: PageLike): Promise<{ rects: Record<string, Rect[]>; scale: number }> {
  return page.evaluate(() => {
    const rects: Record<string, Array<{ x: number; y: number; width: number; height: number }>> = {}
    const add = (key: string, el: Element) => {
      const r = el.getBoundingClientRect()
      ;(rects[key] ??= []).push({ x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height })
    }
    document.querySelectorAll('[data-part]').forEach((el) => {
      const name = el.getAttribute('data-part')!
      add(el.hasAttribute('data-pressed') ? `${name}@pressed` : name, el)
    })
    const g = document.querySelector('[data-ground]')
    if (g) add('ground', g)
    return { rects, scale: window.devicePixelRatio }
  })
}

export async function shootParts(page: PageLike, themeCss: string, o: { theme: string; ground: 'light' | 'dark'; parts?: readonly string[] }) {
  await page.setContent(partsPage(themeCss, o), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const { rects, scale } = await readRects(page)
  const png = await page.screenshot({ fullPage: true, type: 'png', animations: 'disabled' })
  return { png, rects, scale }
}
