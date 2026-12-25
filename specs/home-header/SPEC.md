# Home header: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

The top of an app's home: its name set large, one quiet line, and the round buttons at the right. The people go under it.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=home-header`). Four columns, each 390 px wide: the terracotta sample app by day and by night, then the lagoon sample app by day and by night.
- **Code:** `src/home-header`. **Test:** `test/home-header/conformance.test.tsx`.

## Purpose

The [page header](../page-header/SPEC.md) is for a screen below the home: it has Back. The home has no Back, and its title is the app's own name. Each app drew that by hand, and long names wrapped against the buttons.

## Anatomy

1. **Name**, the page's one `h1`, in the display face, at the left edge everything else hangs from.
2. **Line** (optional): one quiet line under the name, such as the day.
3. **End**, at the right: the bell, then round icon buttons (search, settings).
4. **Children** (optional), under the name: the [people](../face/SPEC.md).

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Short name | 36 px ("Us", "Day Ones"). |
| 2 | Medium name | 30 px: over 16 letters, or a word over 11 ("The Marlow family"). |
| 3 | Long name | 25 px: over 30 letters, or a word over 14. It may take two lines. |
| 4 | Button, pointed at or pressed | The `muted` fill. |
| 5 | Button, focus | A 2 px `ring` outline inside the button. |
| 6 | Inside the app shell, from 1024 px | 32 px above; the name at 44 px, or 34 px when long. |

## Sizes

| Part | Size |
| --- | --- |
| Header | padding 14 px above; the page's gutter at the sides (16 px, or the app shell's own) |
| Name | 36, 30 or 25 px on 1.08; long words break |
| Line | 15 px on 1.4, `muted-foreground`, 5 px under the name |
| Round button | 44 px by 44 px; icon 23 px |
| People | 16 px under the name; they run 12 px past the gutter on each side |

The name takes the room it needs. The buttons never shrink.

## Rules a screen reader and a finger meet

- The header is a `<header>`, and the name is the only heading in it.
- Each round button is named by its label, which is also its tooltip.
- A button with an `href` is a link, drawn with `linkAs`. One that leaves the app (`external`) is a plain link in a new tab. One with no `href` is a button.
- Each target is 44 px across.

## Props

| Prop | What it does |
| --- | --- |
| `name` | The app's name. |
| `line` | One quiet line. |
| `actions` | The round buttons: `label`, `icon`, and `href` (with `external`) or `onClick`. The same shape the page header takes. |
| `bell` | The library's [bell](../bell/SPEC.md). It is drawn first among the header's buttons, as in the [page header](../page-header/SPEC.md), so the row reads the same on every screen. |
| `more` | The app's own menu. It is drawn last of all the buttons, in the corner, on every home. |
| `linkAs` | The app's own link component. |
| `children`, `className` | What goes under the name, and the app's own class. |

`nameSize(name)` says which size a name takes: `large`, `medium` or `small`.

## Theme roles used

`foreground`, `muted-foreground`, `muted`, `ring`.

## What it does not do

- No Back and no More menu. Those are the page header's.
- It does not stick to the top while the page scrolls.
- It does not measure the name. It steps down by counting letters, so a very wide face may still wrap.
- **`inMenu` on an action** (2026-12-25): the side menu holds the same button, so on a desktop inside the app shell it leaves the header. On a phone it stays.
