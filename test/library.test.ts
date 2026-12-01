// The shape of the library, checked so a component cannot land half-made. Every folder under src/ other
// than the root index is a component, and each one must have:
//   - specs/<name>/SPEC.md and an approved mockup image beside it,
//   - test/<name>/conformance.test.tsx, which renders every state the spec names,
//   - its own subpath in package.json `exports` (and its stylesheet's, when it has one),
//   - its name in the root `components` list.
// A folder named in the root `modules` list (shared behaviour, like the sound engine) is not a component: it
// needs only its own subpath export. A module may be a subpath of a folder (`check/depth`).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { components, modules } from '../src/index.js'

const ROOT = resolve(__dirname, '..')
const SRC = join(ROOT, 'src')
const dirs = readdirSync(SRC).filter((n) => statSync(join(SRC, n)).isDirectory()).sort()
const moduleDirs = (modules as readonly string[]).map((m) => m.split('/')[0])
const folders = dirs.filter((n) => !moduleDirs.includes(n))
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const code = (text: string) => text.replace(/^\s*\/\/.*$/gm, '')

test('the root lists exactly the component folders', () => {
  expect([...components].sort()).toEqual(folders)
})

test('every module is a folder and its own subpath export', () => {
  for (const name of modules) {
    expect(existsSync(join(SRC, name))).toBe(true)
    expect(pkg.exports[`./${name}`]).toEqual({ types: `./dist/${name}/index.d.ts`, import: `./dist/${name}/index.js` })
  }
})

test('the root imports no component, so one import stays one component', () => {
  expect(code(readFileSync(join(SRC, 'index.ts'), 'utf8'))).not.toMatch(/\bfrom\s+['"]|\bimport\s*\(|^\s*import\s+['"]/m)
})

describe.each(folders)('%s', (name) => {
  test('has a spec and an approved mockup', () => {
    const dir = join(ROOT, 'specs', name)
    expect(existsSync(join(dir, 'SPEC.md'))).toBe(true)
    expect(readdirSync(dir).some((f) => /\.(png|jpe?g|webp)$/.test(f))).toBe(true)
  })

  test('has a conformance test', () => {
    expect(existsSync(join(ROOT, 'test', name, 'conformance.test.tsx'))).toBe(true)
  })

  test('is its own subpath export', () => {
    expect(pkg.exports[`./${name}`]).toEqual({ types: `./dist/${name}/index.d.ts`, import: `./dist/${name}/index.js` })
    if (existsSync(join(SRC, name, 'styles.css'))) expect(pkg.exports[`./${name}/styles.css`]).toBe(`./dist/${name}/styles.css`)
  })
})
