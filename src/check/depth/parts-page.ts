// partsPage: one self-contained page that draws each raised part on its theme's ground, so a theme's
// depth can be measured with no Tailwind build. It inlines the compiled theme CSS and the depth utilities
// as plain classes (the same variables the @utility rules apply), and draws each part with the classes the
// vibe check's round 3 gave it (own-the-components-depth*.py):
//   primary      bg-primary sheen-primary elev-primary
//   secondary    bg-secondary sheen-tint elev-btn
//   outline      bg-raised sheen-quiet elev-btn
//   destructive  bg mix(destructive 12%, raised) sheen-tint elev-btn
//   mic          bg-raised sheen-quiet elev-btn
//   card         bg-card elev-1 sheen-surface
//   field        bg-field well, a 1px input border
//   menu         bg-popover elev-3 sheen-popover
// Each button and the mic has a pressed twin beside it, top-aligned: [data-part="<name>"][data-pressed="true"].
// `[data-ground]` is a patch of bare page.
import { utilityRules } from '../../theme/compile.ts'

export const PAGE_PARTS = ['primary', 'secondary', 'outline', 'destructive', 'mic', 'field', 'card', 'menu'] as const
const PRESSABLE = new Set(['primary', 'secondary', 'outline', 'destructive', 'mic'])

const MIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'

function part(name: string, pressed: boolean): string {
  const attrs = `data-part="${name}"${pressed ? ' data-pressed="true"' : ''}`
  const press = pressed ? ' pressed' : ''
  switch (name) {
    case 'primary': return `<button ${attrs} class="btn p-primary sheen-primary elev-primary${press}">Main action</button>`
    case 'secondary': return `<button ${attrs} class="btn p-secondary sheen-tint elev-btn${press}">Second</button>`
    case 'outline': return `<button ${attrs} class="btn p-outline sheen-quiet elev-btn${press}">Outline</button>`
    case 'destructive': return `<button ${attrs} class="btn p-destructive sheen-tint elev-btn${press}">Delete</button>`
    case 'mic': return `<button ${attrs} class="btn p-mic sheen-quiet elev-btn${press}" aria-label="Record">${MIC}</button>`
    case 'card': return `<div ${attrs} class="p-card elev-1 sheen-surface"><span class="chip">Awaiting you</span></div>`
    case 'field': return `<div ${attrs} class="p-field well" role="textbox" aria-label="Message"></div>`
    case 'menu': return `<div ${attrs} class="p-menu elev-3 sheen-popover"><div class="item">Rename</div></div>`
    default: throw new Error(`unknown part ${name}`)
  }
}

export function partsPage(themeCss: string, o: { theme: string; ground: 'light' | 'dark'; parts?: readonly string[] }): string {
  const parts = o.parts ?? PAGE_PARTS
  const rows = parts.map((p) => `<div class="row row-${p}">${part(p, false)}${PRESSABLE.has(p) ? part(p, true) : ''}</div>`).join('\n')
  return `<!doctype html>
<html class="theme-${o.theme}" data-theme="${o.theme}" lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Depth parts: ${o.theme}</title>
<style>
${themeCss}
${utilityRules('.')}
html, body { margin: 0; background: var(--background); color: var(--foreground); }
body { padding: 0 24px 200px; font: 500 16px/1.2 var(--font-text); -webkit-font-smoothing: antialiased; }
[data-ground] { height: 48px; margin: 0 -24px 24px; }
.row { display: flex; align-items: flex-start; gap: 40px; margin-bottom: 96px; }
.btn { height: 44px; padding: 0 20px; border: 0; border-radius: var(--radius); font: inherit; display: inline-flex; align-items: center; justify-content: center; }
.p-primary { background-color: var(--primary); color: var(--primary-foreground); }
.p-secondary { background-color: var(--secondary); color: var(--secondary-foreground); }
.p-outline { background-color: var(--raised); color: var(--foreground); }
.p-destructive { background-color: color-mix(in oklab, var(--destructive) 12%, var(--raised)); color: var(--destructive); }
.p-mic { width: 44px; padding: 0; background-color: var(--raised); color: var(--foreground); }
.p-card { box-sizing: border-box; width: 100%; height: 120px; padding: 14px 16px; border-radius: var(--radius); background-color: var(--card); color: var(--card-foreground); }
.chip { font-size: 13px; }
.p-field { box-sizing: border-box; width: 100%; height: 48px; border: 1px solid var(--input); border-radius: var(--radius); background-color: var(--field); }
.p-menu { box-sizing: border-box; width: 220px; height: 140px; padding: 10px 14px; border-radius: var(--radius); background-color: var(--popover); color: var(--popover-foreground); }
.row-card { margin-bottom: 120px; }
</style>
</head>
<body>
<div data-ground></div>
${rows}
</body>
</html>
`
}
