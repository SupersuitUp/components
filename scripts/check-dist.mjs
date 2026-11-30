#!/usr/bin/env node
// Properties of the BUILT package that no unit test can see, because the tests run the sources:
//   1. every file that starts with 'use client' in src/ still starts with it in dist/ (Next.js needs it);
//   2. every target named in package.json `exports` exists in dist/ (each component's index, types and styles);
//   3. no built file imports a path that only exists in this repo (a .ts or .tsx specifier);
//   4. the root entry imports no component, so an app that imports one component gets only that one.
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

const targets = (v) => (typeof v === 'string' ? [v] : Object.values(v).flatMap(targets))
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
for (const [sub, v] of Object.entries(pkg.exports)) {
  for (const t of targets(v)) if (t.startsWith('./dist/') && !existsSync(join(ROOT, t))) bad.push(`exports["${sub}"] points at ${t}, which the build did not write`)
}

for (const file of walk(DIST).filter((p) => p.endsWith('.js'))) {
  if (/from ['"][^'"]+\.tsx?['"]/.test(readFileSync(file, 'utf8'))) bad.push(`dist/${relative(DIST, file)} imports a .ts path`)
}
if (/\bfrom\s+['"]|\bimport\s*\(|^\s*import\s+['"]/m.test(readFileSync(join(DIST, 'index.js'), 'utf8').replace(/^\s*\/\/.*$/gm, ''))) bad.push('dist/index.js imports something; the root must import no component')

if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
console.log('dist ok')
