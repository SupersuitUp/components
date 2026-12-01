// The before and after crop check. For a theme it draws the button row and a card twice, flat (round 1:
// the record with every depth setting at zero) on the left and as compiled on the right, at the page's
// device scale (3 on the depth device), writes `depth-compare-<theme>.png`, and measures how much the two
// differ: the mean OKLab distance (x100) between the halves, in the 12 px band around each part.
// This is the picture Gary approved on 2026-12-01, made by code instead of by hand (the vibe check's
// tools/compare.py read round 1's bounds by hand).
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { toOklab } from '../../theme/color.ts'
import { compileTheme } from '../../theme/compile.ts'
import type { BrandTheme } from '../../theme/record.ts'
import { utilityRules } from '../../theme/compile.ts'
import type { Img, Rect } from './measure.ts'
import { decodePng, encodePng } from './png.ts'
import { readRects, type PageLike } from './shoot.ts'

export const CROP_BAND = 12
const GUTTER = 16

/** One half: a label, the button row and an Awaiting you card, drawn with the theme's depth classes. */
export function comparePage(themeCss: string, o: { theme: string; label: string }): string {
  return `<!doctype html>
<html class="theme-${o.theme}" data-theme="${o.theme}" lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
${themeCss}
${utilityRules('.')}
html, body { margin: 0; background: var(--background); color: var(--foreground); }
body { padding: 20px 24px 48px; font: 400 16px/1.35 var(--font-text); -webkit-font-smoothing: antialiased; }
.label { font: 600 13px/1 system-ui, sans-serif; letter-spacing: 0.02em; color: var(--muted-foreground); margin-bottom: 20px; }
.row { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 40px; }
.btn { height: 44px; padding: 0 20px; border: 0; border-radius: var(--radius); font: 500 16px/1 var(--font-text); display: inline-flex; align-items: center; justify-content: center; }
.p-primary { background-color: var(--primary); color: var(--primary-foreground); }
.p-secondary { background-color: var(--secondary); color: var(--secondary-foreground); }
.p-outline { background-color: var(--raised); color: var(--foreground); }
.card { border-radius: var(--radius); background-color: var(--card); color: var(--card-foreground); overflow: hidden; }
.card .body { padding: 16px 18px 18px; }
.chip { display: inline-block; padding: 4px 10px; border-radius: 999px; background: var(--secondary); color: var(--secondary-foreground); font-size: 13px; }
.when { margin-left: 8px; font-size: 13px; color: var(--muted-foreground); }
.title { margin: 10px 0 6px; font-family: var(--font-display); font-weight: var(--display-weight); letter-spacing: var(--display-tracking); font-size: 24px; line-height: 1.15; }
.text { margin: 0; color: var(--muted-foreground); font-size: 15px; }
.foot { display: flex; gap: 12px; padding: 16px 18px; border-top: 1px solid var(--border); }
.foot .btn { flex: 1; }
</style></head>
<body>
<div class="label">${o.label}</div>
<div class="row">
  <button data-crop="primary" class="btn p-primary sheen-primary elev-primary">Main action</button>
  <button data-crop="secondary" class="btn p-secondary sheen-tint elev-btn">Second</button>
  <button data-crop="outline" class="btn p-outline sheen-quiet elev-btn">Outline</button>
</div>
<div data-crop="card" class="card elev-1 sheen-surface">
  <div class="body">
    <span class="chip">Awaiting you</span><span class="when">2 hours</span>
    <p class="title">Send the pilot recap to the Harbor team</p>
    <p class="text">Pluma drafted it from Tuesday's call. Four lines, the price, and the start date.</p>
  </div>
  <div class="foot">
    <button class="btn p-primary sheen-primary elev-primary">Pluma sends it</button>
    <button class="btn p-outline sheen-quiet elev-btn">Gary edits it</button>
  </div>
</div>
</body></html>
`
}

async function shootHalf(page: PageLike, css: string, theme: string, label: string): Promise<{ img: Img; rects: Record<string, Rect>; scale: number }> {
  await page.setContent(comparePage(css, { theme, label }), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const rects = await page.evaluate(() => {
    const out: Record<string, { x: number; y: number; width: number; height: number }> = {}
    document.querySelectorAll('[data-crop]').forEach((el) => {
      const r = el.getBoundingClientRect()
      out[el.getAttribute('data-crop')!] = { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height }
    })
    return out
  })
  const { scale } = await readRects(page)
  const img = decodePng(await page.screenshot({ fullPage: true, type: 'png', animations: 'disabled' }))
  return { img, rects, scale }
}

/** Mean OKLab distance (x100) between two pictures over the 12 px band around each rect (CSS px). */
export function bandDiff(a: Img, b: Img, rects: Rect[], scale: number, band = CROP_BAND): number {
  let sum = 0, n = 0
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor((r.x - band) * scale)), x1 = Math.min(a.width, b.width, Math.ceil((r.x + r.width + band) * scale))
    const y0 = Math.max(0, Math.floor((r.y - band) * scale)), y1 = Math.min(a.height, b.height, Math.ceil((r.y + r.height + band) * scale))
    const ix0 = (r.x + band) * scale, ix1 = (r.x + r.width - band) * scale, iy0 = (r.y + band) * scale, iy1 = (r.y + r.height - band) * scale
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        if (x >= ix0 && x < ix1 && y >= iy0 && y < iy1) continue // inside the face, away from its edge
        const i = (y * a.width + x) * 4, j = (y * b.width + x) * 4
        const p = toOklab({ r: a.data[i], g: a.data[i + 1], b: a.data[i + 2] })
        const q = toOklab({ r: b.data[j], g: b.data[j + 1], b: b.data[j + 2] })
        sum += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
        n++
      }
  }
  return n ? Math.round((sum / n) * 100 * 100) / 100 : 0
}

/** Two pictures side by side with a white gutter. */
export function sideBySide(a: Img, b: Img, gutter: number): Img {
  const width = a.width + gutter + b.width, height = Math.max(a.height, b.height)
  const data = new Uint8ClampedArray(width * height * 4).fill(255)
  for (const [img, ox] of [[a, 0], [b, a.width + gutter]] as Array<[Img, number]>)
    for (let y = 0; y < img.height; y++) data.set(img.data.subarray(y * img.width * 4, (y + 1) * img.width * 4), (y * width + ox) * 4)
  return { width, height, data }
}

/**
 * Draw `record` flat beside itself compiled, write `<outDir>/depth-compare-<id>.png`, and return the
 * difference. `right: 'flat'` draws flat on both sides (the check's own failing fixture) and writes
 * `depth-compare-<id>-flat-flat.png`.
 */
export async function depthCompare(page: PageLike, record: BrandTheme, outDir: string, o: { right?: 'compiled' | 'flat' } = {}): Promise<{ file: string; diff: number }> {
  const right = o.right ?? 'compiled'
  const left = await shootHalf(page, compileTheme(record, { flat: true }).css, record.id, 'Round 1 (flat)')
  const rightHalf = await shootHalf(page, compileTheme(record, { flat: right === 'flat' }).css, record.id, right === 'flat' ? 'Round 1 (flat)' : 'As compiled (depth)')
  const diff = bandDiff(left.img, rightHalf.img, Object.values(left.rects), left.scale)
  mkdirSync(outDir, { recursive: true })
  const file = join(outDir, `depth-compare-${record.id}${right === 'flat' ? '-flat-flat' : ''}.png`)
  // The picture ends 48 px under the lowest part (the page is at least a phone screen tall).
  const bottom = Math.max(...Object.values(left.rects).map((r) => r.y + r.height)) + 48
  const cut = (img: Img): Img => {
    const height = Math.min(img.height, Math.ceil(bottom * left.scale))
    return { width: img.width, height, data: img.data.subarray(0, img.width * height * 4) }
  }
  writeFileSync(file, encodePng(sideBySide(cut(left.img), cut(rightHalf.img), GUTTER * left.scale)))
  return { file, diff }
}
