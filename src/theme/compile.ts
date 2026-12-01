// compileTheme: a brand-theme/v1 record to CSS variables, the depth utilities, a shadcn registry:theme item
// and the sound recipe. The depth recipe is round 3 of the vibe check, approved by Gary on 2026-12-01
// (pass component-vibe-check-mx412zaf-s6o2ik), ported value for value from its themes.css; only the
// record's values change. `flat` is round 1: the same theme with every depth setting at zero.
import { resolveColor, rgbChannels, toCss } from './color.ts'
import { COLOR_ROLES, resolveTheme, validateTheme, type BrandTheme } from './record.ts'

export type SoundRecipe = BrandTheme['sounds']
export type CompileOptions = {
  /** Round 1: every shadow a 1px hairline ring in the shade colour; no lights, sheens, ledge or press move. */
  flat?: boolean
  /** The selector the variables sit under. Default `.theme-<id>, [data-theme="<id>"]`. */
  scope?: string
  /** `depth`: only the depth variables (and `--raised`), no colour roles, no utilities. */
  only?: 'depth'
  /** Extra variables written inside the scope, such as `{ primary: 'var(--color-primary)' }`. */
  map?: Record<string, string>
}
export type Compiled = { css: string; registryItem: Record<string, unknown>; sounds: SoundRecipe }

const RING = '0 0 0 1px rgb(var(--shade-rgb) / calc(0.10 * var(--shade)))'

/** The derived depth values, exactly as round 3 wrote them. */
function derived(ground: 'light' | 'dark'): Array<[string, string]> {
  return [
    ['edge', '0 0 0 1px rgb(var(--shade-rgb) / calc(0.09 * var(--shade)))'],
    ['top', 'inset 0 1px 0 var(--lift)'],
    ['elev-1', 'var(--top), var(--edge), 0 2px 4px rgb(var(--shade-rgb) / calc(0.10 * var(--shade))), 0 14px 34px -10px rgb(var(--shade-rgb) / calc(0.34 * var(--shade)))'],
    ['elev-3', `var(--top), ${RING}, 0 8px 16px -6px rgb(var(--shade-rgb) / calc(0.20 * var(--shade))), 0 30px 64px -12px rgb(var(--shade-rgb) / calc(0.42 * var(--shade)))`],
    ['btn-primary', 'inset 0 1px 0 var(--btn-lift), inset 0 -2px 0 rgb(0 0 0 / 0.16), 0 2px 0 var(--primary-edge), 0 7px 16px -3px rgb(var(--primary-glow-rgb) / 0.38)'],
    ['btn-quiet', `var(--top), ${RING}, 0 2px 0 var(--quiet-edge), 0 6px 14px -4px rgb(var(--shade-rgb) / calc(0.24 * var(--shade)))`],
    ['press', `inset 0 2px 5px rgb(0 0 0 / 0.26), ${RING}`],
    ['press-move', '2px'],
    ['well', 'inset 0 2px 4px rgb(var(--shade-rgb) / calc(0.15 * var(--shade))), inset 0 1px 0 rgb(var(--shade-rgb) / calc(0.06 * var(--shade)))'],
    ['sheen-surface', 'linear-gradient(180deg, color-mix(in oklab, var(--card), var(--sheen-color) var(--sheen)), var(--card) 75%)'],
    ['sheen-popover', 'linear-gradient(180deg, color-mix(in oklab, var(--popover), var(--sheen-color) var(--sheen)), var(--popover) 60%)'],
    ['sheen-primary', 'linear-gradient(180deg, color-mix(in oklab, var(--primary), #FFFFFF 18%), var(--primary) 55%, color-mix(in oklab, var(--primary), black 8%))'],
    ['sheen-quiet', 'linear-gradient(180deg, color-mix(in oklab, var(--raised), var(--sheen-color) var(--sheen)), var(--raised) 50%, color-mix(in oklab, var(--raised), rgb(var(--shade-rgb)) 4%))'],
    ['sheen-tint', `linear-gradient(180deg, rgb(255 255 255 / ${ground === 'dark' ? '0.07' : '0.28'}), rgb(255 255 255 / 0) 70%)`],
  ]
}

/** Round 1: the same names, every depth setting at zero. */
function derivedFlat(): Array<[string, string]> {
  return [
    ['edge', '0 0 0 1px rgb(var(--shade-rgb) / calc(0.09 * var(--shade)))'],
    ['top', '0 0 #0000'],
    ['elev-1', 'var(--edge)'],
    ['elev-3', RING],
    ['btn-primary', RING],
    ['btn-quiet', RING],
    ['press', RING],
    ['press-move', '0px'],
    ['well', RING],
    ['sheen-surface', 'none'],
    ['sheen-popover', 'none'],
    ['sheen-primary', 'none'],
    ['sheen-quiet', 'none'],
    ['sheen-tint', 'none'],
  ]
}

/** The utilities, copied from round 3. They feed Tailwind's shadow slot so focus rings still compose. */
const UTILITIES: Array<[string, Array<[string, string]>]> = [
  ['elev-1', [['--tw-shadow', 'var(--elev-1)'], ['box-shadow', 'var(--tw-inset-shadow, 0 0 #0000), var(--tw-inset-ring-shadow, 0 0 #0000), var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)']]],
  ['elev-3', [['--tw-shadow', 'var(--elev-3)'], ['box-shadow', 'var(--tw-inset-shadow, 0 0 #0000), var(--tw-inset-ring-shadow, 0 0 #0000), var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)']]],
  ['elev-primary', [['--tw-shadow', 'var(--btn-primary)'], ['box-shadow', 'var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)']]],
  ['elev-btn', [['--tw-shadow', 'var(--btn-quiet)'], ['box-shadow', 'var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)']]],
  ['well', [['--tw-shadow', 'var(--well)'], ['box-shadow', 'var(--tw-inset-shadow, 0 0 #0000), var(--tw-inset-ring-shadow, 0 0 #0000), var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)']]],
  ['pressed', [['--tw-shadow', 'var(--press)'], ['box-shadow', 'var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow)'], ['transform', 'translateY(var(--press-move))'], ['filter', 'brightness(0.95)']]],
  ['sheen-surface', [['background-image', 'var(--sheen-surface)']]],
  ['sheen-popover', [['background-image', 'var(--sheen-popover)']]],
  ['sheen-primary', [['background-image', 'var(--sheen-primary)']]],
  ['sheen-quiet', [['background-image', 'var(--sheen-quiet)']]],
  ['sheen-tint', [['background-image', 'var(--sheen-tint)']]],
]
export const UTILITY_NAMES = UTILITIES.map(([n]) => n)

/** The utilities in a shadcn registry item's `css` shape: { '@utility elev-1': { '--tw-shadow': ... } }. */
export function utilityCss(): Record<string, Record<string, string>> {
  return Object.fromEntries(UTILITIES.map(([n, decls]) => [`@utility ${n}`, Object.fromEntries(decls)]))
}

/** The utilities as plain CSS rules (class selectors), for a page with no Tailwind build. */
export function utilityRules(prefix = '.'): string {
  return UTILITIES.map(([n, decls]) => `${prefix}${n} { ${decls.map(([p, v]) => `${p}: ${v};`).join(' ')} }`).join('\n')
}

function liftCss(v: number | string, tokens: Record<string, string>): string {
  return typeof v === 'number' ? `rgb(255 255 255 / ${v})` : toCss(resolveColor(v, tokens))
}

/** The depth inputs: the record's five settings as variables. */
function depthInputs(r: BrandTheme, flat: boolean): Array<[string, string]> {
  const d = r.depth
  const t = r.tokens
  return [
    ['shade-rgb', rgbChannels(resolveColor(d.shade.color, t))],
    ['shade', String(d.shade.strength)],
    ['lift', flat ? 'transparent' : liftCss(d.lift.surface, t)],
    ['btn-lift', flat ? 'transparent' : liftCss(d.lift.button, t)],
    ['sheen-color', toCss(resolveColor(d.sheen.color, t))],
    ['sheen', flat ? '0%' : `${d.sheen.amount}%`],
    ['primary-glow-rgb', rgbChannels(resolveColor(d.glow, t))],
    ['primary-edge', `color-mix(in oklab, var(--primary), black ${d.edge.primary}%)`],
    ['quiet-edge', toCss(resolveColor(d.edge.quiet, t))],
  ]
}

export function compileTheme(r: BrandTheme, o: CompileOptions = {}): Compiled {
  const problems = validateTheme(r)
  if (problems.length) throw new Error(`brand-theme refused:\n${problems.map((p) => `  ${p.field}: ${p.words}`).join('\n')}`)
  const flat = !!o.flat
  const scope = o.scope ?? `.theme-${r.id}, [data-theme="${r.id}"]`
  const colors = resolveTheme(r, { flat })

  const roles: Array<[string, string]> = o.only === 'depth'
    ? [['raised', toCss(colors.raised)]]
    : COLOR_ROLES.map((role) => [role, toCss(colors[role])] as [string, string])
  const base: Array<[string, string]> = o.only === 'depth' ? [] : [
    ['radius', r.radius],
    ['font-display', r.type.display],
    ['font-text', r.type.text],
    ['display-weight', String(r.type.displayWeight)],
    ['display-tracking', r.type.displayTracking],
  ]
  const mapped: Array<[string, string]> = Object.entries(o.map ?? {})
  const depth = [...depthInputs(r, flat), ...(flat ? derivedFlat() : derived(r.ground))]

  const block = (title: string, vars: Array<[string, string]>) =>
    vars.length ? `  /* ${title} */\n${vars.map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n` : ''
  const head = `/* ${r.name} (${r.id}), brand-theme/v1, compiled by supersuit-theme${flat ? ' flat (round 1)' : ''}${o.only ? ' --only depth' : ''}. Do not edit: change the record and rebuild. */\n`
  let css = head + `${scope} {\n`
    + block('roles', roles)
    + block('type and corner', base)
    + block('mapped', mapped)
    + block(flat ? 'depth, flat' : 'depth', depth)
    + (o.only === 'depth' ? '' : `  color-scheme: ${r.ground};\n`)
    + '}\n'
  if (o.only !== 'depth') {
    css += '\n' + UTILITIES.map(([n, decls]) => `@utility ${n} { ${decls.map(([p, v]) => `${p}: ${v};`).join(' ')} }`).join('\n') + '\n'
  }

  const vars = Object.fromEntries([...roles, ['radius', r.radius], ...mapped, ...depth])
  const registryItem = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: `theme-${r.id}`,
    type: 'registry:theme',
    title: r.name,
    description: r.essence,
    cssVars: {
      theme: {
        'font-display': r.type.display,
        'font-text': r.type.text,
        'display-weight': String(r.type.displayWeight),
        'display-tracking': r.type.displayTracking,
      },
      [r.ground]: vars,
    },
    css: utilityCss(),
  }
  return { css, registryItem, sounds: { ...r.sounds } }
}
