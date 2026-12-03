#!/usr/bin/env node
// Build every stylesheet under src/ to the same place under dist/ (or under the folder given as the first argument),
// so each component's `@supersuit/components/<name>/styles.css` export has a file behind it. tsc copies no CSS.
//
// Each built file is wrapped in the cascade layer `components` (2026-12-03), after a statement of Tailwind v4's layer
// order. So a utility class an app passes in `className` (Tailwind's `utilities` layer, later) beats the library, an
// app's own unlayered CSS beats it too, and the library still beats the browser's defaults, as any author style does.
// The order statement comes first in every file because the first stylesheet to name a layer fixes its place: without
// it, a library file loaded before the app's `@import "tailwindcss"` would put `components` below `base`, and
// Tailwind's preflight would undo the library's buttons. Sources stay plain CSS; only the build names the layer.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(ROOT, 'src')
const DIST = process.argv[2] ? resolve(process.argv[2]) : join(ROOT, 'dist')
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p] })

export const LAYER_ORDER = '@layer theme, base, components, utilities;'
export const LAYER = 'components'

/** One source stylesheet as it ships: the layer order, then the whole source inside `@layer components`. */
export function layered(css) {
  return [
    '/* @supersuit/components: in the cascade layer "components", so an app\'s utility classes and its own CSS win. */',
    LAYER_ORDER,
    `@layer ${LAYER} {`,
    css.trimEnd(),
    '}',
    '',
  ].join('\n')
}

for (const css of walk(SRC).filter((p) => p.endsWith('.css'))) {
  const out = join(DIST, relative(SRC, css))
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, layered(readFileSync(css, 'utf8')))
}
