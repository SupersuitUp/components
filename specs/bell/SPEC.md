# Bell: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-06, with the shared notification bell design

The bell at the top right of every screen. It shows how many threads are unread and opens the Notifications page.

- **Mockup:** [approved-2026-12-06.png](approved-2026-12-06.png), the home of the approved prototype at phone width (390 px), with the bell beside the app's name.
- **Plan:** the shared notification bell design, approved 2026-12-06 (sections "The bell and the count" and "The game").
- **Engineering promise:** `eng:every-screen`.

## Purpose

Every multiplayer app gets the same bell. Cofounders and Us draw their own today, and the family apps have none. The bell is one part for all of them. It takes plain props: the app counts, the bell draws.

## Anatomy

1. **The button**: a 44 px round target, with a 24 px line bell icon in `foreground`.
2. **The count** (only when it is more than 0): a pill at the icon's top right, in the theme's accent (`accent-ink`) with `background` text and a 2 px `background` ring.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Nothing unread | The bell alone. No count, no dot. |
| 2 | Unread | The count, from 1 to 99. |
| 3 | Many unread | "99+". A screen reader still hears the real number. |
| 4 | A link | `href` given: a link to the Notifications page, drawn with the app's `linkAs`. |
| 5 | A button | `onOpen` given and no `href`: a button. |
| 6 | Focus | A 2 px `ring` outline. |
| 7 | In the page header | `PageHeader`'s `bell` slot: the bell sits before the screen's own buttons, as a round 44 px button on a phone and on a desktop (never a pill). |

## Sizes

| Part | Size |
| --- | --- |
| Target | 44 x 44 px, round |
| Icon | 24 px, stroke 1.8 |
| Count | at least 19 px wide, 19 px tall, 11 px bold, 5 px side padding; its left edge 27 px from the target's left, 1 px down, so a wider count grows away from the glyph (0.7.10) |

The bell has no breakpoint.

## Behaviour

- **The count is the number of unread threads**, given by the app. The bell never counts.
- **The count uses the library's one count rule** (`countText` in `src/app-shell/tiles.ts`): over 99 it reads "99+". 0 draws nothing.
- **Never red.** The count is the theme's accent, so it reads as news, never as an alarm.
- A tap opens the Notifications page. Opening it clears nothing by itself.

### Keyboard, focus and screen readers

- The name is "Notifications, {n} unread", or "Notifications" when nothing is unread. `label` replaces "Notifications".
- The drawn count is hidden from a screen reader, because the name says it.

## Words

| When | Words |
| --- | --- |
| Name | Notifications |
| Name with unread | Notifications, {n} unread |

## Maison tokens used

| Role | Use |
| --- | --- |
| `foreground` | the icon |
| `accent-ink` | the count's fill |
| `background` | the count's text and ring |
| `ring` | focus |

## What it replaces

| App | File |
| --- | --- |
| Cofounders template | its own bell in the home header |
| Us template | its own bell |

Each file is read again at its move.

## Decided in the design

1. **The count is never red** ("The game", no guilt).
2. **The bell is in the shared page header**, so it shows on every screen, not only the home.

Approved: Gary Sheng, 2026-12-06, approved with the shared notification bell design.
