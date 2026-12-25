# Row: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-02, with every recommendation in the open questions taken

One line in a list: an optional picture, a title, a quieter second line, and one item at the end (a count, a chevron or a time). A **fold** header groups rows, says how many it holds, and opens or closes.

- **Mockup:** [approved-2026-12-02.png](approved-2026-12-02.png), from [its HTML source](approved-2026-12-02.html). It shows every state below at phone width (390 px) and desktop width (1440 px, shown at 50%), in Maison Dawn and Maison Night.
- **Plan:** the component library adoption and desktop superarchitecture, approved 2026-12-02 (component 4 of 7).
- **Engineering promise:** `eng:every-screen`.
- **No code before approval.**

## Purpose

Five apps draw list rows by hand, each with its own height, divider and type. The desktop list in a list-and-detail screen ([app shell](../app-shell/SPEC.md)) also needs a selected row, which no app has yet. The row is one part for all of them, and the fold is its group header.

## Anatomy

**Row:**

1. **Lead** (optional): a 40 px avatar circle with initials or a photo, or a 40 px rounded square with an icon.
2. **Text:**
   - **Title**, 17 px medium, one line.
   - **Second line** (optional), 14 px `muted-foreground`, one line.
3. **End** (optional, one at most): a **count** badge, a **chevron**, or a **time** (13 px, tabular figures).
4. **Unread dot** (optional): 8 px, `accent-ink`, at the row's left edge.
5. **Divider:** 1 px `border` line between rows. It starts at the text, after the lead.

**Fold:**

1. **Label and count**, "{Label} · {n}", 15 px semibold `muted-foreground`.
2. **Arrow** at the right. Down when open, right when closed.
3. Its rows under it, while open.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Default | Lead, title, second line, end. |
| 2 | Pressed | `muted` fill while a finger or the mouse is down. |
| 3 | Selected | `secondary` fill and a 3 px `accent-ink` bar at the left. Used for the open item in a desktop list. |
| 4 | Unread | The dot at the left edge and a semibold title. |
| 5 | Long title | Title and second line each end with an ellipsis. The end item never shrinks. |
| 6 | Focus | A 2 px `ring` outline inside the row. |
| 7 | Ends | Count, chevron, time, or none. A row with no lead is allowed. |
| 8 | Fold, open | Arrow down. Its rows show. |
| 9 | Fold, closed | Arrow right. The count says what it hides. |

Selected and unread may show together. The dot stays at the left, inside the selected bar.

## Sizes and breakpoints

| Part | Size |
| --- | --- |
| Row | at least 60 px tall; padding 8 px 12 px 8 px 16 px; 12 px gap |
| Lead | 40 px; avatar a circle; icon square radius 12 px, icon 20 px |
| Title | 17 px on 22 px, medium (semibold when unread) |
| Second line | 14 px on 19 px |
| Time | 13 px, tabular figures |
| Count | 22 px tall, at least 22 px wide, 12 px semibold |
| Chevron | 18 px |
| Unread dot | 8 px, 4 px from the left edge |
| Selected bar | 3 px wide, 8 px in from the top and bottom |
| Divider | 1 px, from 16 px (no lead) or 68 px (with a lead) |
| Fold | at least 48 px tall |

**Breakpoint behaviour.** The row has no breakpoint. It fills its container.

- On a phone, rows sit in a `card` list with 18 px corners.
- On a desktop, the same rows fill the 360 px list pane edge to edge, on `background`, with no card.
- Selected is used only where a list sits beside its item (desktop list and detail). On a phone a tap opens the item's own page, so nothing stays selected.

## Behaviour

- **The whole row is one target.** It is a link when it opens something, else a button. It carries at most one end item; an action in a row is a separate button beside it, never inside the link.
- **Pressed** shows while the pointer is down. A drag past 10 px is a scroll, and the press is dropped.
- **Unread** clears when the app says so (usually when the item opens). The row does not decide.
- **The fold** toggles on tap. The app keeps the open or closed state.

### Keyboard, focus and screen readers

- A list of rows is a `<ul>`; each row is an `<li>` holding one link or button.
- The row's accessible name is its title, then its second line, then its end ("Weekly sync, Ada and Bo, 45 minutes, Tuesday").
- Unread adds "Unread" before the name. A count adds "{n} waiting".
- Selected sets `aria-current="page"` on the link.
- The fold is a `<button>` with `aria-expanded` and `aria-controls` pointing at its list.
- Focus shows a 2 px `ring` outline inside the row.

## Words

| When | Words |
| --- | --- |
| Fold label | {Label} · {n} |
| Unread, for a screen reader | Unread |
| A count, for a screen reader | {n} waiting |

Times follow the app's own format. The mockup uses "9:41" (today), "Tue" (this week), "Nov 28" (older).

## Maison tokens used

| Role | Use | Dawn | Night |
| --- | --- | --- | --- |
| `card` | the list card on a phone | `#FAF7F2` | mist 8% into night (raised) |
| `foreground` | title | ink `#2A231B` | marble `#F4F1EC` |
| `muted-foreground` | second line, time, fold label | `#665B4D` | mist 62% into night |
| `border` | divider, card edge | `#D9CDBB` | mist 12% into night |
| `muted` | pressed, icon lead | oat `#EFE4D6` | mist 11% into night |
| `secondary` | selected | sand `#EADCC9` | mist 20% into night (raised) |
| `accent-ink` | selected bar, unread dot, lead icon | slate `#2B3B50` | bronze `#A8834F` |
| `primary` / `primary-foreground` | count, avatar | navy / paper | bronze / night |
| `placeholder` | chevron | pebble `#A39C93` | mist 46% into night |
| `ring` | focus | slate | bronze |

## What it replaces

| App | File |
| --- | --- |
| Supertools (moves last) | `helm2/src/golden/waiting-list/waiting-list.tsx` (`WaitingRow`, `Fold`) |
| Cofounders template | `src/app/meetings/page.tsx`, `src/app/inbox/inbox-list.tsx`, `src/app/signals/page.tsx`, `src/app/components/signals-section.tsx`, `src/app/components/home-news.tsx`, `src/app/components/search-groups.tsx` |
| Us template | `src/app/components/covenant-list.tsx`, `src/app/components/notes-list.tsx`, `src/app/components/poems-list.tsx`, `src/app/components/excerpts-list.tsx`, `src/app/components/activity-list.tsx`, `src/app/components/more-folder.tsx` (its fold) |
| Continent template | `src/app/components/feed-view.tsx`, `src/app/deals/page.tsx` |
| First Years template | `src/app/app/milestones/milestone-row.tsx`, `src/app/app/activity/activity-screen.tsx` |

Each file is read again at its move. A list that is really a grid or a thread stays as it is.

## Open questions for the maintainer

1. **The title's face:** DM Sans medium (drawn), or the display face as Supertools' `WaitingRow` uses? Recommended: DM Sans, because a list of display-face titles reads as a list of headings.
2. **Long titles on a phone:** one line with an ellipsis (drawn), or two lines then an ellipsis? Recommended: one line in a desktop list pane, two lines on a phone, where there is no detail pane to show the rest.
3. **The fold's sign:** an arrow (drawn), or Supertools' `+` and `−`? Recommended: the arrow, which is the common sign for open and closed.
4. **A row with an action** (Supertools' `WaitingRow` carries one): part of the row, or a separate button the app puts beside it? Recommended: an optional `action` slot after the end item, as its own button.

## Changed 2026-12-06

Additive, for the [notice list](../notice-list/SPEC.md), approved by Gary Sheng on 2026-12-06 with the shared notification bell design. The approved parts above stand.

- **A title with markup.** `titleContent` draws the title with markup (a notice's sentence with the names in bold: "**Ana** and **2 others** replied to your moment"). `title` stays the plain text: the row's name for a screen reader and its tooltip. The line rules do not change.
- **A note.** `note` is a small third line under the second line: 12 px `muted-foreground`, one line with an ellipsis ("For you" on a notice). The row's name reads it after the second line.
- **A badge on the lead.** An avatar or photo lead may carry a `badge`: a 20 px circle at its bottom right, `card` fill and a 1 px `border` edge, holding a small icon (the tile's icon on a notice). The lead's 40 px size does not change.
- Test: `test/row/conformance.test.tsx`, "Changed 2026-12-06".
- **0.7.10: the lead clips again.** 0.7.9 dropped the lead's clip to let the badge hang over its edge, and a scaled picture (an app's `.ss-row-lead img { transform: scale(1.5) }`) spilled out of the circle. The avatar or photo now sits in a round inner clip (`.ss-row-lead-clip`, `overflow: hidden`); the badge is its sibling, 7 px out at the right and 6 px at the bottom, and initials drop to 13 px when a badge is present so the badge never covers them.

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **Depth.** A card list takes `--sheen-surface` and `--elev-1`, with the 1 px `border` edge as the fallback. **The depth shows only when the theme sets it.** `appTheme` sets it, and so does any theme that sets the depth variables. With none set, each rule below falls back to the look it had before.
- **The icon lead's ground** reads `--icon-ground` (the card with a little of the accent in it), with `muted` as the fallback.
- **The note is 13 px, was 12 px.** Nothing a person must read is smaller.
- Test: `test/row/conformance.test.tsx`, "Changed 2026-12-24".
- **A face as the lead.** `lead={{ face }}` draws what the app hands in, at 40 px, with no ground of its own. An app passes `<Face person tone size={40} />` from the [face](../face/SPEC.md), so a person has the same face in a row as everywhere else. It may carry the same `badge` at its bottom right. The face is decoration: the row's name is still its words. An app that uses it imports `face/styles.css`.
