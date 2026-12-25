#!/usr/bin/env node
// What a Next.js app's screen sends on its first load: JavaScript and CSS, plain and gzipped, from the build's own manifests.
//
//   node scripts/home-size.mjs <app folder, already built> [<route folder, such as "app">]
//
// The home is the default. Run it on a build of the old code and on one of the new, and compare.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'
import { gzipSync } from 'node:zlib'

const [app, route = ''] = process.argv.slice(2)
if (!app || app === '--help') { console.log('usage: home-size.mjs <built app folder> [<route folder>]'); process.exit(app ? 0 : 2) }
const next = join(app, '.next')
const context = { globalThis: {} }
vm.runInNewContext(readFileSync(join(next, 'server/app', route, 'page_client-reference-manifest.js'), 'utf8'), context)
const manifest = Object.values(context.globalThis.__RSC_MANIFEST)[0]
const js = new Set(JSON.parse(readFileSync(join(next, 'build-manifest.json'), 'utf8')).rootMainFiles ?? [])
for (const files of Object.values(manifest.entryJSFiles ?? {})) files.forEach((f) => js.add(f))
const css = new Set(Object.values(manifest.entryCSSFiles ?? {}).flat().map((f) => f.path ?? f))
const size = (files) => {
  let raw = 0, gzip = 0
  for (const f of files) { const p = join(next, f); if (!existsSync(p)) continue; const b = readFileSync(p); raw += b.length; gzip += gzipSync(b).length }
  return { files: files.size, kB: Math.round(raw / 1024), gzipKB: Math.round(gzip / 1024) }
}
console.log(JSON.stringify({ route: `/${route}`, js: size(js), css: size(css) }))
