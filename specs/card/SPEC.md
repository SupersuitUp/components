# Card: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

A raised card for one thing that stands apart and waits for an answer: what it is, one line about it, and what can be done.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=card`). Four columns, each 390 px wide: the terracotta sample app by day and by night, then the lagoon sample app by day and by night.
- **Code:** `src/card`. **Test:** `test/card/conformance.test.tsx`.

## Purpose

A home needs one bold place for what is new ("3 new moments, from Mum and Teo"). Lists are [rows](../row/SPEC.md) and a page is the page itself. A card is only for a thing that stands apart, so a screen has one or a few.

## Anatomy

1. **Lead** (optional): a picture at the left, such as a stack of [prints](../prints/SPEC.md) or a [face](../face/SPEC.md).
2. **Title** (optional): a real heading, in the display face.
3. **Line** (optional): one quiet line under the title.
4. **Children** (optional): anything the app puts under the line.
5. **Actions** (optional): [buttons](../button/SPEC.md) under the words. They wrap when they do not fit.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Raised (default) | The `card` ground, lifted off the page. |
| 2 | Well | Pressed into the page, with no sheen. For something at rest ("You are all caught up"). |
| 3 | With a lead | The picture at the left, the words beside it, centred on it. |
| 4 | No lead | The words use the full width. |

With no depth set in the theme, both looks draw flat with a hairline. `appTheme` with `depth: 0` draws the same: no sheen, no shadow, one hairline.

## Sizes

| Part | Size |
| --- | --- |
| Card | padding 18 px; 22 px corners; it fills its container |
| Lead | its own size; 18 px from the words; it never shrinks |
| Title | 22 px on 1.2, the display face; long words wrap |
| Line | 15 px on 1.45, `muted-foreground`, 5 px under the title |
| Actions | 14 px under the words; 10 px between buttons |

## Rules a screen reader and a finger meet

- The card is a `<section>`. Given `aria-label` it is a named region. Without one it is not a landmark.
- The title is an `h2`, or an `h3` when the page asks with `level`.
- The card is not a button or a link. What opens is the button inside it, so there is one target and it has a name.

## Props

| Prop | What it does |
| --- | --- |
| `lead` | The picture at the left. |
| `title`, `level` | The heading and its level, 2 (default) or 3. |
| `line` | One quiet line. |
| `children` | Anything else, between the line and the actions. |
| `actions` | The buttons. |
| `corner` | One quiet control at the top right, such as a menu or "something is off". An icon button with a name, 44 px. The picture then stands level with the title, not centred. It takes no row, so a list of cards stays short on a phone. |
| `look` | `raised` (default) or `well`. |
| `aria-label`, `className` | The region's name, and the app's own class. |

## Theme roles used

`card`, `foreground`, `muted-foreground`, `muted`, `background`, `border`. Depth: `elev-1`, `well`, `sheen-surface`.

## What it does not do

- It is not a list. Several things of one kind are rows.
- It is not one big tap target.
- It does not close, fold or dismiss. A [disclosure](../disclosure/SPEC.md) folds.
