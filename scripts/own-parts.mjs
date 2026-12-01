#!/usr/bin/env node
// Our edits to shadcn's base-nova parts, the "you own the code" way. Run after scripts/fetch-parts.mjs.
//
//   node scripts/own-parts.mjs [--dir <folder>]     default folder: registry/style
//
// Ported from the approved component-vibe spike (own-the-components.py, -depth.py, -depth3.py, written
// against radix-nova) and re-anchored on the Base UI source. Each edit is [from, to]:
//   - from present: replaced (every occurrence),
//   - from gone and to present: already applied, skipped (so running twice changes nothing),
//   - both gone: refused, exit 1, naming the file and the anchor. shadcn changed under us; re-anchor by hand.
// The depth classes (elev-*, sheen-*, well, pressed) are the depth utilities; a part never sets depth itself.
// The spike's `container` prop on dialog and sheet was for its gallery only and is not ported.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const EDITS = {
  "button.tsx": [
    // The press: the depth press replaces shadcn's translate.
    ["active:not-aria-[haspopup]:translate-y-px", "active:pressed data-[pressed=true]:pressed"],
    // Variants on their depth levels.
    ['default: "bg-primary text-primary-foreground hover:bg-primary/80"',
     'default: "bg-primary sheen-primary elev-primary text-primary-foreground hover:brightness-105"'],
    // Outline: the spike dropped this line's dark: classes.
    ['"border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50"',
     '"border-transparent bg-[var(--raised)] sheen-quiet elev-btn hover:text-foreground aria-expanded:text-foreground"'],
    ['"bg-secondary text-secondary-foreground hover:',
     '"bg-secondary sheen-tint elev-btn text-secondary-foreground hover:'],
    // Destructive: the spike dropped dark:bg-destructive/20 and kept the other dark: classes.
    ['"bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30',
     '"bg-[color-mix(in_oklab,var(--destructive)_12%,var(--raised))] sheen-tint elev-btn text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:hover:bg-destructive/30'],
    // Phone-size targets: 44 default, 36 small, 48 large; small keeps the one corner (--radius).
    ['"h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2"',
     '"h-11 gap-2 px-4 text-[15px] has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3"'],
    ['sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem]',
     'sm: "h-9 gap-1.5 px-3 text-[13px]'],
    ['lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2"',
     'lg: "h-12 gap-2 px-5 text-base has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4"'],
    ['icon: "size-8"', 'icon: "size-11"'],
    ['"icon-lg": "size-9"', '"icon-lg": "size-12"'],
  ],
  "input.tsx": [
    ["h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1",
     "h-11 w-full min-w-0 rounded-lg border border-input bg-[var(--field)] well px-3.5 py-1"],
  ],
  "textarea.tsx": [
    ["rounded-lg border border-input bg-transparent px-2.5 py-2 ",
     "rounded-lg border border-input bg-[var(--field)] well px-3.5 py-2.5 "],
  ],
  "card.tsx": [
    ["overflow-hidden rounded-xl bg-card", "overflow-hidden rounded-lg bg-card"],
    ["text-card-foreground ring-1 ring-foreground/10", "text-card-foreground elev-1 sheen-surface"],
  ],
  "select.tsx": [
    ["text-popover-foreground shadow-md ring-1 ring-foreground/10", "text-popover-foreground elev-3 sheen-popover"],
  ],
  "dropdown-menu.tsx": [
    ["text-popover-foreground shadow-md ring-1 ring-foreground/10", "text-popover-foreground elev-3 sheen-popover"],
    ["text-popover-foreground shadow-lg ring-1 ring-foreground/10", "text-popover-foreground elev-3 sheen-popover"],
  ],
  "dialog.tsx": [
    ["rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10",
     "rounded-lg bg-popover p-5 text-sm text-popover-foreground elev-3 sheen-popover"],
  ],
  "sheet.tsx": [
    ["text-popover-foreground shadow-lg", "text-popover-foreground elev-3 sheen-popover"],
  ],
};

// shadcn's source draws icons through IconPlaceholder, which lives only inside shadcn's own website
// (`@/app/(create)/components/icon-placeholder`), so a part shipped with it compiles in nobody's app.
// Every placeholder becomes the lucide-react icon its `lucide` prop names; the other icon libraries'
// props are dropped and every other prop is kept. A file with no placeholder is returned unchanged.
const PLACEHOLDER_IMPORT = /^import \{ IconPlaceholder \} from "@\/app\/\(create\)\/components\/icon-placeholder"\n/m;
const LIBRARY_PROP = /\s+(lucide|tabler|hugeicons|phosphor|remixicon)="([^"]*)"/g;

export function swapIcons(file, text) {
  if (!text.includes("IconPlaceholder")) return text;
  const names = new Set();
  const swapped = text.replace(/<IconPlaceholder\b([\s\S]*?)\/>/g, (_, props) => {
    const lucide = /\slucide="([^"]+)"/.exec(props)?.[1];
    if (!lucide) throw new Error(`${file}: an IconPlaceholder names no lucide icon`);
    names.add(lucide);
    const rest = props.replace(LIBRARY_PROP, "");
    const kept = rest.trim();
    // No prop left, or one line of them: one line. Several lines: kept as they were laid out.
    return kept === "" ? `<${lucide} />` : kept.includes("\n") ? `<${lucide}${rest}/>` : `<${lucide} ${kept} />`;
  });
  if (!PLACEHOLDER_IMPORT.test(swapped)) throw new Error(`${file}: anchor not found: the IconPlaceholder import`);
  const out = swapped.replace(PLACEHOLDER_IMPORT, `import { ${[...names].sort().join(", ")} } from "lucide-react"\n`);
  if (out.includes("IconPlaceholder")) throw new Error(`${file}: an IconPlaceholder is left after the swap`);
  return out;
}

export function applyEdits(file, text, edits) {
  let s = text;
  for (const [from, to] of edits) {
    if (s.includes(from)) s = s.replaceAll(from, to);
    else if (!s.includes(to)) throw new Error(`${file}: anchor not found: ${from}`);
  }
  return s;
}

async function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf("--dir");
  const dir = i >= 0 ? resolve(args[i + 1]) : join(dirname(fileURLToPath(import.meta.url)), "..", "registry", "style");
  // Check every file before writing any, so a refusal leaves the folder as it was.
  const out = [];
  const files = (await readdir(dir)).filter((f) => f.endsWith(".tsx")).sort();
  for (const file of Object.keys(EDITS)) if (!files.includes(file)) throw new Error(`${file}: not found in ${dir}`);
  for (const file of files) {
    const path = join(dir, file);
    const before = await readFile(path, "utf8");
    out.push([path, before, applyEdits(file, swapIcons(file, before), EDITS[file] ?? [])]);
  }
  let changed = 0;
  for (const [path, before, after] of out) {
    if (after !== before) {
      await writeFile(path, after);
      changed++;
    }
  }
  console.log(`own-parts: ${changed} of ${out.length} files changed`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
