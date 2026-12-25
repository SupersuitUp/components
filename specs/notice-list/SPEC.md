# Notice list: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-06, with the shared notification bell design

The Notifications page's list: one row for each thread, grouped as Today and Earlier, with Mark all read and Show older.

- **Mockup:** [approved-2026-12-06.png](approved-2026-12-06.png), the bell page of the approved prototype at phone width (390 px).
- **Plan:** the shared notification bell design, approved 2026-12-06 (sections "Read state", "Grouping", "Every platform" and "The game").
- **Engineering promise:** `eng:every-screen`.

## Purpose

Today each app that has a bell draws its own list. The notice list is one list for every app, built on the library's [row](../row/SPEC.md). It takes plain rows: the app groups the notices and writes each sentence, and the list draws them.

## Anatomy

1. **Section heading**: "Today", then "Earlier". 12 px semibold, uppercase, `muted-foreground`. A section with no rows is not drawn.
2. **Mark all read**: a text button at the right of the first heading, in `accent-ink`. Shown only while a row is unread.
3. **Rows**: a [row](../row/SPEC.md) for each thread:
   - **Lead**: the person's avatar (initials or a photo), with the tile's icon in a 20 px circle at its bottom right.
   - **Sentence**: the row's title, with the names in bold. The app writes it ("**Ana** and **2 others** replied to your moment").
   - **Detail** (optional): the second line ("Open to read their replies").
   - **For you** (optional): a small third line, when the news is addressed to this person.
   - **When**: the time at the end ("12m", "Thu").
   - **Unread**: the row's unread dot and a semibold sentence.
4. **Show older**: a text button under the list, while there are older rows.
5. **Empty**: the library's [empty state](../empty-state/SPEC.md) when no row is in either section.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Today and Earlier | Both headings, each with its rows. |
| 2 | Unread rows | The dot and the semibold sentence. Mark all read in the first heading. |
| 3 | Nothing unread | No Mark all read. |
| 4 | Only Earlier | No Today heading. Mark all read moves to the Earlier heading. |
| 5 | For you | The "For you" line under the detail. |
| 6 | Older rows | Show older under the list. |
| 7 | Empty | "Nothing here yet" and "When someone replies to you or shares something, it shows here." |
| 8 | Desktop | In the app shell from 1024 px, the list fills the list pane edge to edge (the row's `pane` look), beside the open item. The open row is selected. |

## Sizes and breakpoints

| Part | Size |
| --- | --- |
| Heading | 12 px semibold, 0.08em letter spacing, 18 px above, 8 px below, 16 px side margin |
| Mark all read, Show older | 14 px semibold, at least 44 px tall |
| Row | the row's own sizes |
| Tile icon | 20 px circle, `card` fill, 1 px `border` edge, at the avatar's bottom right |
| For you | 12 px `muted-foreground` |

**Breakpoints.**

- Below 1024 px (and outside the app shell): each section is a `card` list with 18 px corners, 16 px from the screen's edges.
- From 1024 px inside the app shell: the app puts the list in the shell's list-detail layout (`layout="list-detail"`, the list as `list`). The list then takes the row's `pane` look by itself. The open item shows in the detail pane, so the page is never a phone column in the middle of a desktop.

## Behaviour

- **A tap on a row opens the thing it is about.** The list calls `onOpen(row)`. With `href` (the app's `/n/<id>` door) the row is a link too.
- **The list never marks a row read.** The app says when a row is unread. Opening the page clears nothing by itself.
- **Mark all read** calls `onMarkAll`. One tap.
- **Show older** calls `onShowOlder`. The app loads the next 30.
- **No filters** in this version.
- **No guilt words**: the page never says "missed".

### Keyboard, focus and screen readers

- Each section is a `<section>` named by its heading (an `h2`), holding a `<ul>` of rows.
- A row's name is "Unread" (when unread), the sentence as plain text, the detail, "For you" (when set), then the time.
- Mark all read and Show older are buttons.

## Words

| When | Words |
| --- | --- |
| Sections | Today, Earlier |
| Mark all | Mark all read |
| More | Show older |
| Addressed to you | For you |
| Empty, title | Nothing here yet |
| Empty, line | When someone replies to you or shares something, it shows here. |

## Maison tokens used

| Role | Use |
| --- | --- |
| `muted-foreground` | headings, For you |
| `accent-ink` | Mark all read, Show older, the unread dot |
| `card`, `border` | the list card, the tile icon circle |
| the row's tokens | the rows |

## What it replaces

| App | File |
| --- | --- |
| Cofounders template | `src/app/inbox/inbox-list.tsx`, `src/app/components/home-news.tsx` |
| Us template | its notifications list |

Each file is read again at its move.

## Decided in the design

1. **Today and Earlier, 30 rows at a time, Show older.** No filters in the first version.
2. **On a desktop the list sits in the library's list-detail layout**, never a phone column in the middle.

## Library changes it needs

The row gains three optional props, recorded in the row spec under "Changed 2026-12-06": `titleContent` (a sentence with bold names), `note` (the small third line) and a lead `badge` (the tile icon).

Approved: Gary Sheng, 2026-12-06, approved with the shared notification bell design.

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **Section headings ("Today", "Earlier") are 15 px semibold in sentence case, were 12 px capitals.** The colour stays `muted-foreground`. This shows with or without depth.
- The list's rows take the [row](../row/SPEC.md)'s depth, recorded there.
- Test: `test/notice-list/conformance.test.tsx`, "Changed 2026-12-24".
- **A notice's avatar is the person's [face](../face/SPEC.md), was one dark circle for everyone.** The same 40 px circle, with the initials or the photo, in the person's own colour. The colour comes from `avatar.id` when the notice has one, else from `avatar.name`, else from the initials. Hand the list `tones` (the face's `faceTones` of everyone in the app) and a person has the colour they have in the rest of the app. A photo that fails to load gives way to the initials. The tile badge stays at the bottom right.
- **An app must import `face/styles.css`** beside `row/styles.css` and `notice-list/styles.css`. Without it the avatar has no circle.
