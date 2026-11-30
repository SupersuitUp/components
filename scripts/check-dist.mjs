#!/usr/bin/env node
// Properties of the BUILT package that no unit test can see, because the tests run the sources:
//   1. every file that starts with 'use client' in src/ still starts with it in dist/ (Next.js needs it);
//   2. the styles the README tells people to import are in dist/;
//   3. no built file imports a path that only exists in this repo (a .ts or .tsx specifier).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC = join(ROOT, 'src')
const DIST = join(ROOT, 'dist')
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p] })
const clientFirst = (text) => /^['"]use client['"]/.test(text.trimStart())
const bad = []

for (const src of walk(SRC).filter((p) => /\.tsx?$/.test(p) && !/\.test\.tsx?$/.test(p))) {
  if (!clientFirst(readFileSync(src, 'utf8'))) continue
  const out = join(DIST, relative(SRC, src)).replace(/\.tsx?$/, '.js')
  if (!existsSync(out) || !clientFirst(readFileSync(out, 'utf8'))) bad.push(`${relative(ROOT, out)} lost its 'use client'`)
}
if (!existsSync(join(DIST, 'styles.css'))) bad.push('dist/styles.css is missing')
for (const file of walk(DIST).filter((p) => p.endsWith('.js'))) {
  if (/from ['"][^'"]+\.tsx?['"]/.test(readFileSync(file, 'utf8'))) bad.push(`dist/${relative(DIST, file)} imports a .ts path`)
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
console.log('dist ok')
