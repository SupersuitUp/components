#!/usr/bin/env node
// build-registry: the @supersuit shadcn registry, built locally from this repo's records.
//
//   node scripts/build-registry.mjs [--root <dir>] [--out <dir>] [--check]     (npm run registry)
//
// Writes <out>/registry.json and <out>/public/r/<item>.json in shadcn's registry-item shape
// (https://ui.shadcn.com/schema/registry-item.json):
//   style               registry:style, the 22 owned parts of registry/style (scripts/own-parts.mjs)
//   depth               registry:item, the eleven depth utilities; the variables come from a theme item
//   theme-maison-dawn   registry:theme, the compiler's item for themes/maison-dawn.theme.json
//   theme-maison-night  registry:theme, the compiler's item for themes/maison-night.theme.json
//   theme-garden        registry:theme, the compiler's item for fixtures/garden/garden.theme.json
//   sounds              registry:lib, registry/sounds/install-sounds.ts over @supersuit/components/sound
// Any item that uses a depth class depends on the depth item.
// The registry is served at https://components.supersuit.co only after that host's first deploy.
//
// Every source is checked before anything is written: an item whose record or file is missing is refused,
// naming the item and the path, and nothing is written. --check writes nothing and exits 1 naming each
// output that is not what a build would write.
// Exit codes: 0 done, 1 refused or not current, 2 usage.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compileTheme, utilityCss, UTILITY_NAMES } from '../src/theme/index.ts'

export const NAME = 'supersuit'
export const HOMEPAGE = 'https://components.supersuit.co'
export const DEPTH_URL = `${HOMEPAGE}/r/depth.json`
const ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json'
const REGISTRY_SCHEMA = 'https://ui.shadcn.com/schema/registry.json'
const SOUNDS_FILE = 'registry/sounds/install-sounds.ts'
const THEMES = [
  ['theme-maison-dawn', 'themes/maison-dawn.theme.json'],
  ['theme-maison-night', 'themes/maison-night.theme.json'],
  ['theme-garden', 'fixtures/garden/garden.theme.json'],
]
// Imports that are not npm dependencies: React is the app's, "cn" and "@/..." are rewritten by the shadcn CLI.
const NOT_DEPENDENCIES = new Set(['react', 'react-dom', 'cn'])

class Refused extends Error {}
const refuse = (item, words) => { throw new Refused(`${item}: ${words}`) }

function readSource(root, item, path) {
  const abs = join(root, path)
  if (!existsSync(abs)) refuse(item, `${path} not found`)
  return readFileSync(abs, 'utf8')
}

/** The npm packages a file imports, by package name. */
function dependenciesOf(texts) {
  const names = new Set()
  for (const text of texts) {
    for (const [, spec] of text.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)) {
      if (spec.startsWith('.') || spec.startsWith('@/')) continue
      const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
      if (!NOT_DEPENDENCIES.has(name)) names.add(name)
    }
  }
  return [...names].sort()
}

const DEPTH_CLASS = new RegExp(`(^|[\\s"'\`:])(${UTILITY_NAMES.join('|')})(?=[\\s"'\`]|$)`, 'm')
const usesDepth = (texts) => texts.some((t) => DEPTH_CLASS.test(t))

function styleItem(root) {
  const source = JSON.parse(readSource(root, 'style', 'registry/style/SOURCE.json'))
  const files = []
  for (const p of source.parts ?? []) {
    if (p.missing) refuse('style', `${p.part} is missing from shadcn ${source.style} (${p.missing})`)
    for (const f of p.files) {
      const path = `registry/style/${f.file}`
      files.push({ path, type: 'registry:ui', content: readSource(root, 'style', path) })
    }
  }
  if (!files.length) refuse('style', 'registry/style/SOURCE.json lists no parts')
  const texts = files.map((f) => f.content)
  return {
    $schema: ITEM_SCHEMA,
    name: 'style',
    type: 'registry:style',
    title: 'Supersuit style',
    description: `shadcn's ${source.style} parts on Base UI, owned by Supersuit: phone-size targets, and every raised part on its depth level.`,
    dependencies: dependenciesOf(texts),
    registryDependencies: usesDepth(texts) ? [DEPTH_URL] : [],
    files,
  }
}

function depthItem() {
  return {
    $schema: ITEM_SCHEMA,
    name: 'depth',
    type: 'registry:item',
    title: 'Depth',
    description: `The ${UTILITY_NAMES.length} depth utilities (${UTILITY_NAMES.join(', ')}). They read variables a theme item sets.`,
    css: utilityCss(),
  }
}

function themeItem(root, name, path) {
  let record
  try {
    record = JSON.parse(readSource(root, name, path))
  } catch (e) {
    if (e instanceof Refused) throw e
    refuse(name, `${path} is not JSON (${e.message})`)
  }
  let item
  try {
    item = compileTheme(record).registryItem
  } catch (e) {
    refuse(name, `${path} ${e.message}`)
  }
  if (item.name !== name) refuse(name, `${path} compiles to "${item.name}", not "${name}"`)
  return item
}

function soundsItem(root) {
  const content = readSource(root, 'sounds', SOUNDS_FILE)
  return {
    $schema: ITEM_SCHEMA,
    name: 'sounds',
    type: 'registry:lib',
    title: 'Sounds',
    description: 'Installs the Supersuit interface sounds and haptics from @supersuit/components/sound.',
    dependencies: ['@supersuit/components@^0.2.0'],
    registryDependencies: usesDepth([content]) ? [DEPTH_URL] : [],
    files: [{ path: SOUNDS_FILE, type: 'registry:lib', content }],
  }
}

/** Every output, path relative to <out> and its text. Throws Refused before anything is written. */
export function buildRegistry(root) {
  const items = [styleItem(root), depthItem(), ...THEMES.map(([n, p]) => themeItem(root, n, p)), soundsItem(root)]
  const registry = {
    $schema: REGISTRY_SCHEMA,
    name: NAME,
    homepage: HOMEPAGE,
    items: items.map(({ $schema, files, ...rest }) => ({
      ...rest,
      ...(files ? { files: files.map(({ content, ...f }) => f) } : {}),
    })),
  }
  const json = (v) => JSON.stringify(v, null, 2) + '\n'
  return [['registry.json', json(registry)], ...items.map((i) => [`public/r/${i.name}.json`, json(i)])]
}

function main() {
  const args = process.argv.slice(2)
  const here = dirname(fileURLToPath(import.meta.url))
  const o = { root: resolve(here, '..'), out: undefined, check: false }
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--root' || a === '--out') {
      const v = args[++i]
      if (!v) { console.error(`build-registry: ${a} needs a value`); process.exit(2) }
      o[a.slice(2)] = resolve(v)
    } else if (a === '--check') o.check = true
    else if (a === '--help' || a === '-h') {
      console.log('build-registry [--root <dir>] [--out <dir>] [--check]\nWrites registry.json and public/r/*.json. Exit 0 done, 1 refused or not current, 2 usage.')
      return
    } else { console.error(`build-registry: unknown argument "${a}"`); process.exit(2) }
  }
  const out = o.out ?? o.root
  let outputs
  try {
    outputs = buildRegistry(o.root)
  } catch (e) {
    if (!(e instanceof Refused)) throw e
    console.error(`build-registry refused ${e.message}`)
    process.exit(1)
  }
  if (o.check) {
    const stale = []
    for (const [path, text] of outputs) {
      const abs = join(out, path)
      const same = existsSync(abs) && readFileSync(abs, 'utf8') === text
      console.log(`${same ? 'current  ' : 'different'} ${relative(process.cwd(), abs) || abs}`)
      if (!same) stale.push(path)
    }
    if (stale.length) { console.error(`not current: ${stale.join(', ')} (run npm run registry)`); process.exit(1) }
    return
  }
  for (const [path, text] of outputs) {
    mkdirSync(dirname(join(out, path)), { recursive: true })
    writeFileSync(join(out, path), text)
  }
  console.log(`registry: wrote registry.json and ${outputs.length - 1} items to ${relative(process.cwd(), join(out, 'public', 'r')) || '.'}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
