# App shell: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-02, with every recommendation in the open questions taken

The page frame every app sits in. On a phone it is one column. From 1024 px it is a side menu that holds the app's tiles, and a wide main area. A screen can show a list beside its open item.

- **Mockup:** [approved-2026-12-02.png](approved-2026-12-02.png), from [its HTML source](approved-2026-12-02.html). It shows every state below at phone width (390 px) and desktop width (1440 px, shown at 50%), in Maison Dawn and Maison Night.
- **Plan:** the component library adoption and desktop superarchitecture, approved 2026-12-02 (component 1 of 7).
- **Engineering promise:** `eng:every-screen`. Every screen looks right from a phone to a wide desktop, checked at 390 px and 1440 px.
- **No code before approval.** When approved, the date goes into this line and the mockup's file name.

## Purpose

Each template sets its own frame today: a 30rem column, centred, with safe-area padding. On a 1440 px window that is a strip with two thirds of the window empty. The app shell is one frame for every app. It keeps the phone as it is and gives the desktop a side menu, a wide main area and list-beside-detail screens.

## Anatomy

1. **Frame.** Fills the window. Paints the theme's `background`.
2. **Phone column** (below 1024 px). At most 30rem (480 px) wide, centred. Top padding `env(safe-area-inset-top)`, bottom padding `env(safe-area-inset-bottom)`. The screen's [page header](../page-header/SPEC.md) sits at its top. No bottom tab bar.
3. **Side menu** (from 1024 px). 240 px wide, full height, on `card`, with a 1 px `border` line on its right. Top to bottom:
   - The app's mark and name.
   - One [row](../row/SPEC.md) per home tile, in the home's order: icon, name, count. The current tile is selected.
   - An optional separator, then app-wide entries (Search).
   - The signed-in person, at the foot.
4. **Main area** (from 1024 px). Everything right of the side menu. It holds one of two layouts:
   - **Single:** one page, at most 52rem (832 px) wide, centred in the main area.
   - **List and detail:** a list pane 360 px wide with a 1 px `border` line on its right, and a detail pane that fills the rest. The detail pane's text is at most 44rem (704 px) wide, aligned left.
5. **Overlay.** A sheet on a phone. A centred dialog on a desktop. Both over a `scrim`.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Phone, home | The phone column with the home tiles, each with its count. |
| 2 | Phone, inner screen | The phone column with the page header and the screen. A list item opens its own page. |
| 3 | Phone, a sheet | A sheet rises from the bottom, over the scrim. |
| 4 | Desktop, single main area | Side menu, with the current tile selected. One wide page in the main area. The home shows its sections as columns. |
| 5 | Desktop, list and detail, nothing open | The list pane, and an empty detail pane that says "Nothing open" and "Pick a {thing} on the left to see it here." |
| 6 | Desktop, list and detail, an item open | The open item's row is selected. The detail pane shows the item under its own header. |
| 7 | Desktop, a sheet becomes a dialog | The same content as state 3, 560 px wide, centred, with a close button. |
| 8 | Side menu with counts | A long tile name, and the app's own name (2026-12-25), wraps onto a second line, never cut off. Filled count: something waits on this person. Outlined count: a plain total. Hover, selected and focus shown. |

## Sizes and breakpoints

| Width | Layout |
| --- | --- |
| Below 1024 px | Phone column, 30rem max, centred. Sheets rise from the bottom. A list item opens its own page. |
| 1024 px and up | Side menu 240 px + main area. Sheets become centred dialogs. Screens that declare list and detail show both. |

| Part | Size |
| --- | --- |
| Side menu | 240 px wide; padding 20 px 12 px |
| Side menu row | at least 44 px tall; icon 20 px; text 15 px; radius 10 px |
| Selected bar | 3 px wide, `accent-ink`, at the side menu's left edge |
| Count | 22 px tall, at least 22 px wide, 12 px semibold, tabular figures |
| Single page | at most 52rem (832 px) |
| List pane | 360 px |
| Detail text | at most 44rem (704 px); padding 24 px 36 px |
| Dialog | 560 px wide, radius 18 px |
| Sheet | radius 24 px at the top; grab handle 38 × 5 px |

The breakpoint is measured on the window, not on the device. A desktop window narrowed below 1024 px gets the phone column.

## Behaviour

- **A screen declares its layout:** `single` (the default) or `list-detail`. A list-detail screen gives the shell its list and its detail as two parts.
- **List and detail share one address.** On a desktop, `/meetings` shows the list and an empty pane. `/meetings/<id>` shows the list with that item open. On a phone, `/meetings/<id>` shows the item alone. A link opens the same item on both.
- **Opening an item on a desktop does not move focus to the list's top.** Focus goes to the detail pane's heading. The list keeps its scroll position.
- **The side menu is the home.** On a desktop, the home's tiles are always in reach, so the home screen shows its sections (Waiting on you, Signals, News) as columns. A tile that is off for this app is not in the side menu. The More folder's tiles show at the end, under the separator, only while something in them waits (open question 3).
- **Counts never preview content.** A count is a number, never a word from inside the tile.
- **Sheets become dialogs from 1024 px.** Same content, same order. Escape and a click on the scrim close it, as the sheet's swipe down does.
- **Scrolling.** On a desktop, the side menu, the list pane and the detail pane each scroll on their own. On a phone, the page scrolls.

### Keyboard, focus and screen readers

- The side menu is a `<nav>` named "{App name}". Each entry is a link. The current one has `aria-current="page"`.
- A skip link, "Skip to content", is the first focusable item. It moves focus to the main area.
- The main area is `<main>`. The list pane is a `<section>` named after the screen ("Meetings"). The detail pane is a `<section>` named after the open item.
- Tab order: skip link, side menu, list pane, detail pane.
- A dialog traps focus while open, returns focus to the control that opened it, and closes on Escape.
- Focus shows a 2 px `ring` outline on every focusable part.

## Words

| When | Words |
| --- | --- |
| The skip link | Skip to content |
| The side menu's name | {App name} |
| Empty detail pane, title | Nothing open |
| Empty detail pane, line | Pick a {thing} on the left to see it here. ("an" before a vowel sound: an FYI.) |
| A dialog's close button | Close |
| A count's screen-reader text | {n} waiting |

## Maison tokens used

| Role | Use | Dawn | Night |
| --- | --- | --- | --- |
| `background` | frame, main area, phone column | `#F3E5D5` | `#17171A` |
| `card` | side menu, tiles | `#FAF7F2` | mist 8% into night (raised) |
| `popover` | sheet, dialog | `#FAF7F2` | mist 11% into night (raised) |
| `foreground` | text | ink `#2A231B` | marble `#F4F1EC` |
| `muted-foreground` | empty-state line, quiet text | `#665B4D` | mist 62% into night |
| `border` | side menu line, list pane line | `#D9CDBB` | mist 12% into night |
| `secondary` | selected side menu row | sand `#EADCC9` | mist 20% into night (raised) |
| `muted` | hovered row, empty-state icon | oat `#EFE4D6` | mist 11% into night |
| `accent-ink` | selected bar, menu icons | slate `#2B3B50` | bronze `#A8834F` |
| `primary` / `primary-foreground` | filled count, app mark | navy / paper | bronze / night |
| `scrim` | behind a sheet or dialog | ink / 34% | abyss / 62% |
| `ring` | focus | slate | bronze |
| Display face | app name, page titles, empty-state title | Instrument Serif | DM Serif Display |

## What it replaces

| App | File | What goes |
| --- | --- | --- |
| Cofounders template | `src/app/layout.tsx` | the `max-w-[30rem]` column and safe-area padding |
| Cofounders template | `src/app/components/launcher.tsx` | the tile grid stays on the phone; on a desktop the side menu takes its place |
| Cofounders template | `src/app/components/sheet.tsx` | the bottom sheet, on a desktop (becomes the shell's dialog) |
| Continent template | `src/app/layout.tsx`, `src/app/components/home-screen-sheet.tsx` | the column cap |
| Us template | `src/app/layout.tsx`, `src/app/signed-in.tsx`, `src/app/components/bottom-sheet.tsx` | the column cap (on purpose since 2026-09-18) and the sheet |
| Family template (and the Sheng family app) | `src/app/layout.tsx`, `src/app/components/home-screen-sheet.tsx` | the column cap |
| First Years template | `src/app/layout.tsx`, `src/app/components/home-screen-sheet.tsx` | the column cap |
| Liberty app | `src/components/Capture.tsx`, `src/components/Rhythm.tsx`, `src/components/SignIn.tsx` | the 448 px strip |
| Supertools (reference, moves last) | `helm2/src/home-layout.ts` | `SCREEN_WIDTH` and `HOME_WIDTH` widths, which this shell generalises |

The two-width screen check (390 px and 1440 px) in `helm2/bars/desktop-screens.spec.ts` is the model for the check every template runs.

## Open questions for the maintainer

1. **A middle step?** Supertools widens a screen to 44rem from 768 px. This spec keeps the phone column until 1024 px. Recommended: keep 1024 px as the one breakpoint, and let a screen grow to 44rem from 768 px only inside the phone column.
2. **Can the side menu collapse?** Recommended: not in version 1. It is always 240 px from 1024 px.
3. **Where do the More folder's tiles go on a desktop?** Recommended: under the separator, shown only while something in them waits, as on the phone.
4. **Home on a desktop:** columns of Waiting on you, Signals and News (as drawn), or the tile grid in the main area? Recommended: columns, since the side menu already holds the tiles.
5. **Who draws the side menu's entries:** the shell from the app's tile list, or the app as children? Recommended: the shell, from the same tile list the launcher reads, so the two never disagree.

## Changed 2026-12-03

Additive, found moving the Us and First Years templates onto the library. The approved parts above stand.

- **`ShellTile.menuIcon`.** A tile may give the side menu its own icon, for when the grid's picture (a painted drawing) would turn to a smudge at 20 px. The side menu draws `menuIcon` when it is given, else `icon`. The tile grid keeps `icon`.
- **A More-folder tile marked new shows in the side menu**, under the separator, as one that waits does (read "{Name}, new"). Same shared rule as the [tile grid](../tile-grid/SPEC.md).

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **`wide`.** On a desktop a page of pictures or a board may grow to 78rem in place of 52rem. A page of prose keeps 52rem.
- **`ShellBody`.** What sits under a page's header: the page's gutter at the sides, 20 px between things (24 px from 1024 px, with 24 px above), and 32 px below. A title and the cards under it then share one edge.
- **`--ss-gutter`.** The shell sets the page's side gutter once: 16 px, and 32 px from 1024 px. The [page header](../page-header/SPEC.md)'s title and the [home header](../home-header/SPEC.md) read it. Outside the shell they keep 16 px.
- **One left edge on a desktop** (2026-12-25). A page of prose sat in the middle of the window and a wide page did not, so
  the title and the bell moved sideways from screen to screen. Every page now starts at the same left edge, and a page's
  header is as wide on a page of prose as on a wide one: the bell and More stay in one corner of the window.
- **The detail pane is its own edge** (2026-12-25). Inside it the gutter is nothing, so what is written for a page starts
  under the pane's title and not 32 px in.
- **An empty page is empty in the middle** (2026-12-25). On a desktop, a page with nothing under its header but one empty
  state shows it in the middle of the window, not in the middle of the 52rem column. A part from another package that draws
  its own empty state says so with `data-empty-page`, and the page grows the same way.
- **Depth.** The bottom sheet and the desktop dialog take `--elev-3`. **The depth shows only when the theme sets it.** `appTheme` sets it, and so does any theme that sets the depth variables. With none set, each rule below falls back to the look it had before.
- **The desktop dialog's corners are 22 px, were 18 px.** This shows with or without depth.
- **`person.face`** draws the signed-in person at the foot of the side menu as the app draws them elsewhere, a [face](../face/SPEC.md)
  at 30 px. Without it, the plain circle with their initials stays.
- Test: `test/app-shell/conformance.test.tsx`, "Changed 2026-12-24".
- **A Close on the phone's sheet**, last in it and not drawn until it has the keyboard's focus. A swipe down, a tap outside and Escape are out of reach for a screen reader or a switch, and the sheet had no other way out. The dialog on a desktop is unchanged.
