# Page header: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-02, with every recommendation in the open questions taken

The top of every screen below the home: Back, the screen's name, and the three-dots More menu with Suggest a change. On a phone it is the back row, with a Back that floats in when you scroll up. On a desktop, inside the [app shell](../app-shell/SPEC.md), it is a title row.

- **Mockup:** [approved-2026-12-02.png](approved-2026-12-02.png), from [its HTML source](approved-2026-12-02.html). It shows every state below at phone width (390 px) and desktop width (1440 px, shown at 50%), in Maison Dawn and Maison Night.
- **Plan:** the component library adoption and desktop superarchitecture, approved 2026-12-02 (component 2 of 7).
- **Engineering promise:** `eng:every-screen`.
- **No code before approval.**

## Purpose

An app on a phone's home screen has no browser Back button. So every screen below the home draws its own Back, to a fixed parent, never `history.back()`. Six apps draw this row by hand today, each with its own floating copy. The page header is one part for all of them. On a desktop the side menu already shows where you are, so the header becomes a title row.

## Anatomy

**Phone (below 1024 px, and any screen outside the app shell):**

1. **Back row**, 44 px tall.
   - Left: **Back**, a link to the screen's fixed parent. A `‹` chevron and the parent's name ("Home", "Expenses"). Default label "Back".
   - Right: the screen's own buttons (optional), then **More** (three dots). Signed out, there is no More.
2. **Title**, under the row, in the display face.
3. **Floating Back.** A pill copy of Back, fixed at the top left, below the safe area. It shows only while it is needed (see Behaviour).

**Desktop (from 1024 px, inside the app shell):**

1. **Title row**, 72 px tall, with a 1 px `border` line under it.
   - Left: the screen's name in the display face. It truncates with an ellipsis.
   - Right: the screen's own action (optional, a filled pill), then More.
   - No Back. The side menu shows where you are.
2. **Detail pane header.** In a list-and-detail screen, the list pane keeps the screen's name, and the detail pane gets its own title row with the **item's title** and its own More.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Phone, default | Back row (Back to the parent, the screen's buttons, More), the title under it. |
| 2 | Phone, floating Back | The page scrolled past the row, then up a little. The pill Back floats at the top left. |
| 3 | Phone, More open | The menu opens under the three dots: Suggest a change, My suggestions. |
| 4 | Desktop, title row | The screen's name, its action, More. No Back. |
| 5 | Desktop, detail pane | The list pane's header names the screen. The detail pane's header names the open item. Each has its own More. |
| 6 | Desktop, deeper screen (proposal) | A screen deeper than its tile with no list beside it (one expense opened from a link). A small "‹ Expenses" crumb before the title. See open question 1. |

## Sizes and breakpoints

| Part | Phone | Desktop |
| --- | --- | --- |
| Row height | 44 px | 72 px |
| Back | at least 44 × 44 px; text 16 px; chevron 22 px | hidden (or the 15 px crumb, state 6) |
| Title | 34 px display face, under the row, 16 px side margin | 32 px display face, in the row; 28 px in a detail pane |
| More | 44 px circle | 44 px circle |
| Screen action | a 44 px icon button | a 44 px filled pill with an icon and a word |
| Floating Back | 44 px tall pill; 12 px from the left; 8 px under the safe area | not used |
| Menu | at least 220 px wide; items 44 px tall; radius 14 px | same |

Breakpoint: 1024 px, read from the app shell. Outside the app shell (a page with no side menu), the phone form is used at every width.

## Behaviour

- **Back goes to a fixed parent.** Never `history.back()`. A screen opened from a notification or a link has no history.
- **Floating Back.** Uses `backReveal` from `@supersuit/home-screen-app`. It shows once the screen has scrolled past the row and then scrolls up a little. Scrolling down, or reaching the top, hides it. It listens to the page and to any scroller at least 60% of the window tall. A small scroller (a chip row, a text box) is ignored. It is drawn only while shown, so a screen at rest has exactly one Back.
- **More is the last item on the right**, after the screen's own buttons. It holds Suggest a change and My suggestions. An app may add items above them.
- **Signed out, there is no More.** The row is Back alone.
- **On a desktop, the header never shows Back** when the side menu shows the current tile.
- **A long title truncates** on one line with an ellipsis. The full title is the `title` attribute and the accessible name.

### Keyboard, focus and screen readers

- The header is a `<header>`. The title is the screen's `<h1>`. In a detail pane, the item title is an `<h2>`, and the list pane's name is the `<h1>`.
- Back is a link named "Back to {parent}".
- The floating Back is the same link. It is `aria-hidden` while hidden and is not in the tab order then.
- More is a button named "More", with `aria-haspopup="menu"` and `aria-expanded`. The menu is a `menu` of `menuitem`s. Arrow keys move, Enter picks, Escape closes and returns focus to More.
- Focus shows a 2 px `ring` outline.

## Words

| When | Words |
| --- | --- |
| Back, no parent name given | Back |
| Back's accessible name | Back to {parent} |
| The three dots' name | More |
| Menu item | Suggest a change |
| Menu item | My suggestions |

## Maison tokens used

| Role | Use | Dawn | Night |
| --- | --- | --- | --- |
| `foreground` | Back, title, More | ink `#2A231B` | marble `#F4F1EC` |
| `muted-foreground` | desktop crumb | `#665B4D` | mist 62% into night |
| `background` | floating Back fill | `#F3E5D5` | `#17171A` |
| `border` | floating Back edge, desktop line under the row | `#D9CDBB` | mist 12% into night |
| `popover` | the More menu | `#FAF7F2` | mist 11% into night (raised) |
| `muted` | More while open, the menu's hovered item | oat `#EFE4D6` | mist 11% into night |
| `primary` / `primary-foreground` | desktop screen action | navy / paper | bronze / night |
| `ring` | focus | slate `#2B3B50` | bronze `#A8834F` |
| Display face | titles | Instrument Serif | DM Serif Display |

## What it replaces

| App | File |
| --- | --- |
| Cofounders template | `src/app/components/back.tsx` (Back, `useBackReveal`), `src/app/components/suggest-menu.tsx` (the More menu), `src/app/components/home-header.tsx` |
| Continent template | `src/app/components/back.tsx`, `src/app/components/suggest-menu.tsx` |
| Us template | `src/app/components/back.tsx`, `src/app/components/back-row.tsx`, `src/app/components/back-reveal.ts`, `src/app/components/suggest-menu.tsx` |
| Family template (and the Sheng family app) | `src/app/components/back.tsx`, `src/app/components/suggest-menu.tsx` |
| First Years template | `src/app/components/back.tsx`, `src/app/components/suggest-menu.tsx` |

The floating rule stays in `@supersuit/home-screen-app` (`backReveal`, `backRevealAt`). The Us template's own `back-reveal.ts` copy goes.

## Open questions for the maintainer

1. **A deeper screen on a desktop** (one expense opened from a link, with no list beside it): show the small "‹ Expenses" crumb (state 6), or nothing? Recommended: the crumb, because the side menu shows the tile but not the way back to its list.
2. **Title placement on a phone:** under the back row (as today, drawn), or inside the row? Recommended: under the row, as today.
3. **The More menu's items:** fixed (Suggest a change, My suggestions) with app items above them, or fully set by the app? Recommended: fixed at the bottom, app items above.
4. **The desktop screen action:** a filled pill with a word (drawn), or the phone's icon button? Recommended: the pill. A desktop has room for the word.

## Changed 2026-12-03

Additive, found moving the Continent and First Years templates onto the library. The approved parts above stand.

- **A screen action may be a link.** An action with `href` is a link drawn with the app's `linkAs` (Next.js `Link`), named by its label, with the same look as the button: a 44 px icon on a phone, a filled pill with its word on a desktop. One without `href` is a button. `external: true` makes it a plain `<a>` that opens in a new tab with `rel="noopener noreferrer"` (a spreadsheet on another site, say). Links with `href` were already drawn in 0.4.0, but they were not in this spec or its test.
- **A quiet title.** `quietTitle` keeps the title as the screen's `h1` for a screen reader and does not draw it under the back row on a phone (a photo, or a welcome screen whose picture says it). The desktop title row keeps it, because the row needs its name. It replaces the First Years template's own quiet-title class.

## Changed 2026-12-04

Approved by Gary Sheng, 2026-12-04 ("Pluma releases the library fix"), after he saw the floating Back sit on top of the People page's rows on his phone. The approved parts above stand, except where this section says otherwise.

- **The floating Back sits on a bar.** The pill alone floated over the content with nothing behind it, so it covered headings and rows once the screen was scrolled. It now sits on a full-width bar pinned to the top of the screen: the page background (`background` role) at 84%, blurred, under the safe area, with a 1 px `border` line under it. The screen passes under the bar. Back on the bar looks like Back in the row: no fill and no shadow. Sizes: Back 44 px tall, 4 px above and below it, 4 px from the left (or the left safe area).
- Test: `test/page-header/conformance.test.tsx`, "the floating Back never covers the screen". Demo: `demo/page-header/scrolled.html`.

## Changed 2026-12-06

Additive, approved by Gary Sheng on 2026-12-06 with the shared notification bell design ("The bell goes into the shared page header, so it shows on every screen"). The approved parts above stand.

- **A bell slot.** `bell` takes the library's [bell](../bell/SPEC.md) and draws it first among the screen's buttons, before the actions and More. It stays a round 44 px button on a phone and on a desktop: the desktop pill is for a screen's own action with a word, and the bell has a count in place of a word.
- Test: `test/page-header/conformance.test.tsx`, "the bell slot".

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **One gutter.** The phone title's side margin and the desktop row's left padding read `--ss-gutter`, which the [app shell](../app-shell/SPEC.md) sets. The fallbacks are the old sizes: 16 px and 32 px.
- **The phone title has 14 px under it, was 12 px.** This shows with or without depth.
- **Depth.** The More menu takes `--elev-3`. The desktop action button takes `--sheen-primary` and `--btn-primary`. **The depth shows only when the theme sets it.** `appTheme` sets it, and so does any theme that sets the depth variables. With none set, each rule below falls back to the look it had before.
- **At most one filled button in a desktop title row.** With two or more actions, only the one marked `main` is filled; with none
  marked, all are raised quiet keys. A single action is filled, as before. On a phone nothing changes.
- Test: `test/page-header/conformance.test.tsx`, "Changed 2026-12-24".

## Changed 2026-12-25

Status of this section: proposed 2026-12-25, waiting for the maintainer's yes. The text above stands.

- **The first paint on a desktop is the title row.** The server cannot measure the window, so inside the app shell it sends
  the phone's markup at every width. A slow load on a desktop showed the phone's Back row for a moment and then jumped.
  From 1024 px the stylesheet now draws that markup as the title row, in the same place and at the same size, until the
  page is live. Outside the app shell nothing changes.
- Test: `test/page-header/conformance.test.tsx`, "the first paint on a desktop is already the title row". Demo:
  `demo/page-header/first-paint.html`, each state as first painted and as settled, one above the other.
- **One bell and one More for two panes.** On a desktop a list and its detail stand side by side, and both headers drew the
  bell and More. With an item open its header has them, at the right; with none open the list's stand in that same corner,
  so they never move. The list pane keeps its own buttons. On a phone nothing changes.
- Test: `test/page-header/conformance.test.tsx`, "one bell and one More on a desktop's two panes".
- **A single action may be quiet.** `main: false` on it gives the raised quiet key, or a plain icon in a list pane. Left out, a
  single action is filled, as before.
- **A long title gives way to the buttons.** On a desktop the buttons never shrink, and a button stands 10 px clear of the
  bell's count.
