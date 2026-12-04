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

// 5. every subpath the package promises is exported and built, with its types;
// 6. every package a subpath reaches (following its relative imports) is a dependency or a peer of this
//    one, so an app that imports a subpath never meets an import it was not told to install. pngjs is an
//    optional peer, reached only by ./check/depth/playwright; ./check/depth itself needs no decoder and
//    no browser.
const SUBPATHS = ['.', './voice-field', './sound', './theme', './check/depth', './check/depth/playwright', './usage-analytics', './usage-analytics/tracker', './usage-analytics/report', './usage-analytics/check']
for (const sub of SUBPATHS) {
  const v = pkg.exports[sub]
  if (!v || typeof v !== 'object' || !v.import || !v.types) bad.push(`exports["${sub}"] is missing, or has no import and types`)
}
const declared = new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.peerDependencies ?? {})])
const optional = new Set(Object.entries(pkg.peerDependenciesMeta ?? {}).filter(([, m]) => m.optional).map(([n]) => n))
const specifiers = (text) => [...text.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|^\s*import\s+)['"]([^'"]+)['"]/gm)].map((m) => m[1])
const packageOf = (s) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0])
function reach(entry) {
  const seen = new Set()
  const packages = new Set()
  const stack = [entry]
  while (stack.length) {
    const file = stack.pop()
    if (seen.has(file) || !existsSync(file)) continue
    seen.add(file)
    for (const s of specifiers(readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, ''))) {
      if (s.startsWith('.')) stack.push(join(file, '..', s))
      else if (!s.startsWith('node:')) packages.add(packageOf(s))
    }
  }
  return packages
}
for (const sub of SUBPATHS) {
  const entry = pkg.exports[sub]?.import
  if (!entry || !existsSync(join(ROOT, entry))) continue
  for (const p of reach(join(ROOT, entry))) {
    if (!declared.has(p)) bad.push(`exports["${sub}"] reaches "${p}", which is not a dependency or peer`)
    else if (optional.has(p) && sub !== './check/depth/playwright') bad.push(`exports["${sub}"] reaches the optional peer "${p}"`)
  }
}

// 7. every built stylesheet declares the layer order, then holds all its rules inside @layer components (2026-12-03),
// so an app's utility classes beat the library.
for (const file of walk(DIST).filter((p) => p.endsWith('.css'))) {
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').trim()
  if (!css.startsWith('@layer theme, base, components, utilities;') || !/^@layer theme, base, components, utilities;\s*@layer components \{[\s\S]*\}$/.test(css)) {
    bad.push(`dist/${relative(DIST, file)} is not wholly inside @layer components after the layer order`)
  }
}

if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
console.log('dist ok')
