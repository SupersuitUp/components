#!/usr/bin/env node
// Copy every stylesheet under src/ to the same place under dist/, so each component's
// `@supersuit/components/<name>/styles.css` export has a file behind it. tsc copies no CSS.
import { copyFileSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(ROOT, 'src')
const DIST = join(ROOT, 'dist')
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p] })

for (const css of walk(SRC).filter((p) => p.endsWith('.css'))) {
  const out = join(DIST, relative(SRC, css))
  mkdirSync(dirname(out), { recursive: true })
  copyFileSync(css, out)
}
