# Tile grid: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-02, with every recommendation in the open questions taken

The home screen of an app: a grid of tiles. Each tile has an icon, a name and at most one count. A **filled** count means something waits on this person. An **outlined** count is a plain total. From 1024 px the grid is not drawn: the [app shell](../app-shell/SPEC.md)'s side menu holds the same tiles, with the same counts.

- **Mockup:** [approved-2026-12-02.png](approved-2026-12-02.png), from [its HTML source](approved-2026-12-02.html). It shows every state below at phone width (390 px) and desktop width (1440 px, shown at 50%), in Maison Dawn and Maison Night.
- **Plan:** the component library adoption and desktop superarchitecture, approved 2026-12-02 (component 5 of 7).
- **Engineering promise:** `eng:every-screen`.
- **No code before approval.** When approved, the date goes into this line and the mockup's file name.

## Purpose

Five apps draw their home by hand, and no two agree. Columns run from one to three. Corners are 16, 22 or 28 px. Only one app tells "waiting on you" from a plain total, and only on the desktop. Screen readers hear "3Expenses" in one app and "Expenses, 2 waiting" in another. The tile grid is one home for every app. It reads the same tile list as the app shell's side menu, so the phone and the desktop never disagree about a count.

## Anatomy

1. **Grid.** 3 columns. 16 px across and 20 px down between tiles. At most 26rem (416 px) wide, centred, with 20 px at each side.
2. **Tile.** One link that holds:
   - **Square.** Square, 22 px corners, on `card`, with a 1 px `border` line inside its edge. The icon sits in its middle.
   - **Icon.** 34 px, a 1.5 px line, in `primary`. Or a picture that fills the square, cut to its corners (open question 4).
   - **Name.** Under the square, 8 px down. 17 px in the display face, centred. Up to two lines, then an ellipsis.
   - **Count** (optional). At the square's top right, 7 px over its edge. A 2 px ring of `background` around it, so it reads as on top.
     - **Filled:** `primary` fill, `primary-foreground` number. Something waits on this person.
     - **Outlined:** `card` fill, a 1 px `border` edge, `muted-foreground` number. A plain total.
     - **Dot** (open question 2): a 12 px `accent-ink` dot. Something is new and a number would mean nothing.
3. **The More folder.** A tile whose square shows up to four small icons, 2 by 2. Its name is "More". It never shows a count.
4. **Loading.** The same grid, with `skeleton` squares and a short `skeleton` bar for each name.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Default | Square, icon, name. No count. |
| 2 | Filled count | Something waits on this person: "2" on Expenses. The same filled count as the side menu. |
| 3 | Outlined count | A plain total: "4" on Agenda (four things to bring up). The same outlined count as the side menu. |
| 4 | Over 99 | The count reads "99+". The tile does not grow. |
| 5 | Something new | A 12 px dot instead of a number. See open question 2. |
| 6 | Long name | The name wraps to two lines, then ends with an ellipsis. |
| 7 | Pressed | While a finger is down, the square shrinks to 97% over 150 ms and takes the `muted` fill. With reduced motion it only takes the fill. |
| 8 | Focus | A 2 px `ring` outline, 2 px outside the square. |
| 9 | The More folder | Up to four small icons. A tile with something waiting moves out of the folder onto the home, so the folder needs no count. |
| 10 | Loading | Six `skeleton` squares in the same grid, so nothing jumps when the tiles arrive. |
| 11 | No tiles | Every tile is off for this person. The [empty state](../empty-state/SPEC.md) says "Nothing here yet". |
| 12 | Large | 2 columns, 46 px icons, 20 px names, 28 px corners. See open question 1. |

From 1024 px none of these are drawn. The side menu shows the same tiles in the same order, with the same counts (mockup, "In a screen").

## Sizes and breakpoints

| Part | Size |
| --- | --- |
| Grid | 3 columns; gap 20 px down, 16 px across; at most 26rem (416 px); 20 px side padding, 16 px on top |
| Tile on a 390 px phone | about 106 px square; about 106 × 134 px with its name |
| Square | 1:1; radius 22 px; 1 px `border` inside |
| Icon | 34 px; 1.5 px line |
| Name | 17 px display face, line height 1.15; at most 2 lines; 8 px under the square |
| Count | 24 px tall, at least 24 px wide, 7 px side padding, 12 px semibold, tabular figures; 7 px over the top right corner; 2 px `background` ring |
| Dot | 12 px; 3 px over the top right corner; 2 px `background` ring |
| More folder | 2 × 2 small squares, 8% gap, 14% padding; each 8 px radius with a 16 px icon |
| Large | 2 columns; 20 px gap; 24 px side padding; radius 28 px; icon 46 px; name 20 px |

The whole tile is one tap target. On the smallest phone (320 px) a tile is still about 81 × 109 px, well over 44 px. The count is part of the link, never a button of its own.

**Breakpoint.** The tile grid is a phone part. It draws below 1024 px, inside the app shell's phone column. From 1024 px (measured on the window) the grid is not drawn and the side menu takes its place. Outside the app shell, the grid draws at every width, still at most 26rem wide.

## Behaviour

- **One tile list, two drawings.** The grid takes the app shell's tile list (`ShellTile`: `id`, `name`, `href`, `icon`, `count`, `waiting`, `folder`, `off`). The same list draws the side menu. A count is filled when `waiting` is true and outlined when it is not, in both places.
- **A count is a number, never a word.** It never previews what is inside the tile. A count of 0 draws nothing.
- **Over 99 reads "99+".** The screen reader still hears the real number.
- **A tile that is off** is not drawn, on the phone or the desktop.
- **The More folder.** A tile marked `folder: 'more'` sits in the folder. While it has something waiting, it moves out onto the home, at the end of the grid, before the folder. So the folder never shows a count. The folder is drawn only when it holds at least one tile. A tap opens a sheet with the folder's tiles in the same grid.
- **Moving tiles.** The grid does not move tiles itself. A press held for 500 ms, or a right-click, calls the app's `onHold(tile)` (open question 3). A drift of more than 10 px cancels the hold, so a scroll never opens it.
- **Loading** shows six skeleton tiles until the tile list arrives. Counts that are late draw nothing until they arrive; the tiles do not wait for them.

### Keyboard, focus and screen readers

- The grid is a `<nav>` named "{App name}". Its tiles are a `<ul>`. Each tile is an `<li>` holding one link.
- The link's name is the tile's name, then its count: "Expenses, 2 waiting" (filled) or "Agenda, 4" (outlined). These are the side menu's words. The count's own text is hidden from screen readers so it is not read twice.
- The dot adds ", new" to the name.
- The More folder is a `<button>` with `aria-haspopup="dialog"` and `aria-expanded`. Its name is "More, {n} tiles".
- Tab moves through the tiles in the grid's order: left to right, then down.
- Focus shows a 2 px `ring` outline around the square.

## Words

| When | Words |
| --- | --- |
| The grid's name, for a screen reader | {App name} |
| A filled count, for a screen reader | {Name}, {n} waiting |
| An outlined count, for a screen reader | {Name}, {n} |
| Over 99, on the tile | 99+ |
| A dot, for a screen reader | {Name}, new |
| The More folder's name | More |
| The More folder, for a screen reader | More, {n} tiles ("1 tile" for one) |
| No tiles (from the empty state) | Nothing here yet. No tiles are on for you. Ask the person who set up this app. |

## Maison tokens used

| Role | Use | Dawn | Night |
| --- | --- | --- | --- |
| `background` | the page, the ring around a count | `#F3E5D5` | `#17171A` |
| `card` | the square, an outlined count's fill | `#FAF7F2` | mist 8% into night (raised) |
| `border` | the square's edge, an outlined count's edge | `#D9CDBB` | mist 12% into night |
| `foreground` | the name | ink `#2A231B` | marble `#F4F1EC` |
| `primary` | the icon | navy `#22324A` | bronze `#A8834F` |
| `primary` / `primary-foreground` | a filled count | navy / paper | bronze / night |
| `muted-foreground` | an outlined count's number | `#665B4D` | mist 62% into night |
| `muted` | pressed square | oat `#EFE4D6` | mist 11% into night |
| `accent-ink` | the dot | slate `#2B3B50` | bronze `#A8834F` |
| `skeleton` | loading squares and bars | dune `#E6D6C2` | mist 13% into night |
| `ring` | focus | slate | bronze |
| Display face | the name | Instrument Serif | DM Serif Display |

## Where it appears today

| App | File | How it is drawn |
| --- | --- | --- |
| Cofounders template | `src/app/components/launcher.tsx` (`Launcher`, `TileLink`, `Square`, `Count`), `src/app/components/tile-icons.tsx`, `src/shell/launcher/pins.ts` | 3 columns, 16 / 20 px gaps, 26rem. Square on `CARD` with a hairline, 22 px corners, a 44 px line icon. 15 px serif name. One filled count (24 px, `ACCENT`), no outlined style, no cap. "New" shows as the number 1. To Bring Up shows "4 to bring up" as text, above the name. More folder with a "More, {n} tiles" name. Hold 500 ms or right-click to move a tile; saved per person. Pressed dims every link to 55%. Loading: 6 skeleton squares with 16 px gaps both ways. Hidden from 1024 px (`lg:hidden`), where the side menu takes over. |
| Us template | `src/app/components/launcher.tsx` (`Launcher`, `TileLink`, `Badge`, `CountBadge`), `more-folder.tsx`, `tile-frame.ts` | The same grid classes as Cofounders. A painted picture fills the square, which has a shadow ring and a lift. 15 px serif name, weight 500. A subtitle under every name ("12 moments", "3 waiting"). A filled count in pure white on `ACCENT` with " waiting" for screen readers, or a 14 px dot for "new" ("New"). No outlined count. More folder with "{n} apps" under it and no name for screen readers; the couple's file decides what sits in it. Pressed shrinks to 97% over 150 ms, off with reduced motion. No loading state. |
| First Years template | `src/app/components/launcher.tsx` (`Launcher`, `Tile`), `src/lib/fy/shortcuts.ts` | 2 columns, 20 px gaps. A square on the hairline colour, 28 px corners, the family's own picture or nothing. 18 px name in the body face. No counts, no More folder. Pressed shrinks to 97% with no duration and no reduced-motion guard. Its loading skeleton is a 3-column photo grid, not the tile grid. |
| Family template (and the Sheng family app) | `src/app/components/launcher.tsx`, `src/app/components/tiles.ts`, `home-header.tsx` | One column of wide cards, at least 144 px tall, 28 px corners, an 80 px picture, a 30 px name and an 18 px line, "so a grandparent never has to aim". No counts on the cards: the header says "{n} things waiting for you". |
| Continent template | `src/app/page.tsx` (inline in `Home`), `src/lib/continent/schema.ts` | 2 columns, 12 px gap. Cards at least 96 px tall, 16 px corners, the name in the display face at the bottom left, no icon. No counts, no More folder. The only one with an empty line: "Nothing here for you yet." |
| `@supersuit/components` app shell (shipped) | `src/app-shell/app-shell.tsx`, `src/app-shell/styles.css` | The side menu from 1024 px. The model for the counts: `.ss-shell-count` is 22 px, outlined for a total, filled `primary` when `waiting`. Names "Expenses, 2 waiting" and "Agenda, 4". More-folder tiles show only while they wait. |

Liberty has no home grid (it has two views and no launcher), so it is not in this list.

### What differs, and what this spec settles

| Difference | Settled by this spec |
| --- | --- |
| Columns: 3, 2 or 1 | 3 (open question 1 for a large form) |
| Gaps: 16 / 20, 20 or 12 px | 16 across, 20 down |
| Corners: 22, 28 or 16 px | 22 px |
| Surface: card and hairline, shadow ring, or hairline fill | `card` with a 1 px `border` line, as the approved app-shell mockup draws it |
| Name: 15 px serif, 18 px body face, 18 px display, 30 px | 17 px display face, as the approved app-shell mockup draws it |
| Filled and outlined counts: only the desktop side menu has both | Both, on the phone too, matching the side menu |
| A plain total as text ("4 to bring up", "12 moments") | An outlined count. Words under a name are dropped (open question 5) |
| Count text: theme colour or pure white | `primary-foreground` |
| Screen-reader name: "3Expenses", "3 waiting Cowitness 5 snaps", "Expenses, 2 waiting" | "Expenses, 2 waiting", the side menu's words |
| Over 99: no cap | 99+ |
| Pressed: dim to 55%, or shrink to 97% or 98% | Shrink to 97% with the `muted` fill, 150 ms, off with reduced motion |
| More folder name: "More, 2 tiles" or "More 2 apps" | "More, {n} tiles" |
| Loading skeleton that does not match the grid | The same grid, with skeleton squares |
| Tile list: a schema array, a faces record, inline calls | The app shell's `ShellTile` list |

## Open questions for the maintainer, decided 2026-12-02

Gary approved this spec on his phone on 2026-12-02 with no notes, taking the recommendation in every question below.

1. **One grid, or a large form too?** First Years uses 2 columns and Family one column of big cards, both so older relatives can tap easily. Recommended: the grid has two sizes, `regular` (3 columns, drawn as state 1) and `large` (2 columns, state 12). Family's one-column cards carry a line of text each, so they are a list, not a grid: they move to the [row](../row/SPEC.md) at its move, not to this part.
   - **Decided 2026-12-02:** two sizes, `regular` (3 columns) and `large` (2 columns, 46 px icons, 20 px names, 28 px corners). Family's one-column big cards become [rows](../row/SPEC.md), not tiles.
2. **"Something new" with no number:** Us shows a dot, Cofounders shows the number 1. Recommended: the dot (state 5), because a "1" says one thing waits on you, which is not true for a new photo. The dot is `accent-ink`, so it never looks like a filled count.
   - **Decided 2026-12-02:** the dot. "New" with no number is a small 12 px `accent-ink` dot, read as "{Name}, new".
3. **Who moves tiles?** Only Cofounders lets a person move a tile (hold, then a sheet with Move up, Move down, Move to More, Pin to the home). Recommended: the grid gives the hold (`onHold(tile)`) and the app draws its own sheet, because where a person's order is saved is the app's business. No drag in version 1.
   - **Decided 2026-12-02:** the grid gives the hold (`onHold(tile)`: 500 ms or a right-click, cancelled by a drift past 10 px) and the app draws its own sheet. No drag in version 1.
4. **A picture instead of an icon?** Us and First Years fill the square with a painted picture. Recommended: yes. A tile takes `icon` (drawn 34 px in the middle) or `picture` (fills the square, cut to its corners). The side menu still shows the 20 px icon, so a picture tile also gives an icon.
   - **Decided 2026-12-02:** yes. A tile takes `icon` or `picture`; a picture fills the square, cut to its corners. A picture tile still gives an icon for the side menu.
5. **Words under a name?** Us puts a line under every name ("12 moments", "Mandarin · Amharic"). Cofounders puts "4 to bring up" above its name. Recommended: no words under a name. A number becomes an outlined count. Words would preview what is inside the tile, which the app shell already rules out for counts.
   - **Decided 2026-12-02:** no words under a name. A number becomes an outlined count.
6. **Who decides what sits in the More folder?** Cofounders lets each person choose; Us fixes it in the couple's file. Recommended: the grid does not care. It reads `folder: 'more'` from the tile list, and the app decides where that comes from.
   - **Decided 2026-12-02:** the grid does not care. It reads `folder: 'more'` from the tile list.

## Changed 2026-12-03

Additive, found moving the Us template onto the library. The approved parts above stand.

- **A More-folder tile marked new comes out of the folder**, as one with a filled count does. A tile whose `new` dot shows (no number) sits on the home, before the folder, read "{Name}, new". A plain total (an outlined count) still leaves it in the folder. The rule lives in the shared tile module (`sortTiles`), so the side menu follows it too.
- **`menuIcon`** (see the [app shell](../app-shell/SPEC.md)): the grid keeps drawing `icon` (or `picture`). Only the side menu reads `menuIcon`.

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **Depth.** A tile's square takes `--sheen-surface` and `--elev-1`, and `--press` while pressed. The fallback for both is the inset 1 px `border` edge. A loading square takes no sheen. **The depth shows only when the theme sets it.** `appTheme` sets it, and so does any theme that sets the depth variables. With none set, each rule below falls back to the look it had before.
- **The More folder's small squares** read `--icon-ground`, with `muted` as the fallback.
- **The press takes 120 ms, was 150 ms**, and the shadow moves with it. This shows with or without depth.
- Test: `test/tile-grid/conformance.test.tsx`, "Changed 2026-12-24".
