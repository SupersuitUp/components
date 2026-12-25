# Disclosure: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

A heading that opens what is under it. It may hold anything: a paragraph, a chart, a search box over rows.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=disclosure`). Four columns, each 390 px wide: the terracotta sample app by day and by night, then the lagoon sample app by day and by night.
- **Code:** `src/disclosure`. **Test:** `test/disclosure/conformance.test.tsx`.

## Purpose

The [row](../row/SPEC.md)'s fold opens a list of rows and nothing else. Apps also fold other things: "Earlier", "How this works", "More settings". This is the one part for those.

## Anatomy

1. **Heading**, holding one button as wide as the part.
2. **Label**, 16 px semibold.
3. **Count** (optional), quiet, after the label.
4. **Arrow** at the right. Down when closed, up when open.
5. **Body**, under the heading, while open.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Closed | The heading line. The body is not on the page. |
| 2 | Open | The arrow turns over. The body shows. |
| 3 | Closed, kept mounted | The body stays on the page, hidden. For content that must keep what was typed in it. |
| 4 | Plain (default) | No ground. It sits on the page or inside another part. |
| 5 | Card | A raised `card` ground with 20 px corners. |
| 6 | Focus | A 2 px `ring` outline on the heading line. |

## Sizes

| Part | Size |
| --- | --- |
| Heading line, plain | at least 48 px tall; padding 10 px 0 |
| Heading line, card | at least 56 px tall; padding 12 px 16 px |
| Label | 16 px semibold |
| Count | medium weight, `muted-foreground`, tabular figures |
| Arrow | 20 px, `muted-foreground`; it turns in 180 ms, or at once with reduced motion |
| Body | padding 4 px 0 12 px plain; 0 16 px 16 px in a card |

## Rules a screen reader and a finger meet

- The whole heading line is the target.
- The button sits inside a real heading: `h2` by default, `h3` or `h4` when the page asks.
- The button carries `aria-expanded`. It carries `aria-controls` only while the body is on the page.
- The body is a region named by the button.
- A closed body is not read and takes no focus. Unless kept mounted, it is not loaded either.
- The count is read with the label ("Earlier 14").
- The arrow is hidden from a screen reader.

## Props

| Prop | What it does |
| --- | --- |
| `label` | The heading's words. |
| `count` | How many are inside. |
| `open`, `onToggle` | Given both, the app keeps the state. A tap asks; nothing changes until the app says so. |
| `startOpen` | When the part keeps its own state, where it starts. Default closed. |
| `keepMounted` | Keep the body on the page while closed. |
| `look` | `plain` (default) or `card`. |
| `level` | The heading level: 2 (default), 3 or 4. |
| `children`, `className` | The body, and the app's own class. |

## Theme roles used

`foreground`, `muted-foreground`, `card`, `border`, `ring`. Depth: `elev-1`, `sheen-surface`.

## What it does not do

- It does not slide open. The body appears at once.
- It does not close its neighbours. Each one is on its own.
- It does not replace the row's fold, which stays the part for a list of rows.
