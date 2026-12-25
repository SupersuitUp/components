#!/usr/bin/env node
// Try unreleased packages inside an app, before they are on npm.
//
//   node scripts/try-in-app.mjs <app folder> <built package folder> [<built package folder> ...]
//
// Each package folder must hold a built `dist` (or `lib`) and its package.json. The copy goes over the app's installed one,
// so every other package it needs must already be installed there. Folders are replaced, never written into, so the package
// manager's shared store is untouched, and no lock file changes: `pnpm install --force` puts the released copies back.
// Restart the app's dev server afterwards.
import { cpSync, existsSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'

const [appArg, ...packages] = process.argv.slice(2)
if (!appArg || !packages.length || appArg === '--help') {
  console.log('usage: try-in-app.mjs <app folder> <built package folder> [...]')
  process.exit(appArg === '--help' ? 0 : 2)
}
const app = realpathSync(resolve(appArg))
let missing = 0
for (const given of packages) {
  const from = resolve(given)
  const { name, version } = JSON.parse(readFileSync(join(from, 'package.json'), 'utf8'))
  const built = ['dist', 'lib'].filter((d) => existsSync(join(from, d)))
  if (!built.length) { console.error(`${name}: not built, so nothing was copied`); missing++; continue }
  const store = join(app, 'node_modules/.pnpm')
  const prefix = `${name.replace('/', '+')}@`
  const copies = existsSync(store) ? readdirSync(store).filter((d) => d.startsWith(prefix)).map((d) => join(store, d, 'node_modules', name)) : []
  const direct = join(app, 'node_modules', name)
  if (!copies.length && existsSync(direct)) copies.push(realpathSync(direct))
  const own = copies.filter((d) => existsSync(d) && realpathSync(d).startsWith(app + sep))
  if (!own.length) { console.error(`${name}: this app has no copy of its own installed`); missing++; continue }
  for (const to of own) for (const part of [...built, 'package.json']) {
    rmSync(join(to, part), { recursive: true, force: true })
    cpSync(join(from, part), join(to, part), { recursive: true })
  }
  console.log(`${name} ${version}: ${own.length} ${own.length === 1 ? 'copy' : 'copies'}`)
}
process.exit(missing ? 1 : 0)
