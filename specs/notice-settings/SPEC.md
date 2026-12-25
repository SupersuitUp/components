# Notice settings: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-06, with the shared notification bell design

Each person's notification settings: this phone, what buzzes the phone, and quiet hours.

- **Mockup:** [approved-2026-12-06.png](approved-2026-12-06.png), the settings screen of the approved prototype at phone width (390 px).
- **Plan:** the shared notification bell design, approved 2026-12-06 (sections "Settings, per person", "The push opt-in" and "The game").
- **Engineering promise:** `eng:every-screen`.

## Purpose

One settings screen for every app's notifications. It takes plain props: the app knows the phone's state and each person's choices, and the settings draw them.

## Anatomy

Three sections, each a heading (12 px semibold, uppercase, `muted-foreground`) over a `card` with 16 px corners.

1. **This phone**: one row with a name, a line under it, and one button at the right.
2. **What buzzes your phone**: one row for each kind of news: its name, its line, and a three-way switch under them: **Buzz**, **Bell only**, **Off**. Under the card, the note: "Everything still shows in the bell. "Off" hides it from the bell too."
3. **Quiet hours**: one row, "Hold buzzes at night", its line, and an on and off switch. While on, the two times under it: "From 10:00 PM" and "To 7:00 AM".

## States

**This phone** (the same five states as the [push opt-in](../push-opt-in/SPEC.md)):

| State | Name | Line | Button |
| --- | --- | --- | --- |
| `install` | Not on your Home Screen yet | Add the app to your Home Screen to get buzzes. | How (opens the install steps) |
| `ask`, `later` | Buzzes are not on yet | Your phone will ask once. | Turn on |
| `denied` | Turned off in your phone's Settings | Settings, Notifications, {app}. | none |
| `on` | Buzzes are on for this phone | Checked just now with the server. | Send a test |
| refused (any state, with a reason) | as the state | the reason, such as "This phone is already set up for another member" | as the state |

**What buzzes your phone**: each kind shows its value selected (an `accent-ink` fill with `background` text), the other two plain.

**Quiet hours**: on (the times show) or off (the times hide).

## Sizes and breakpoints

| Part | Size |
| --- | --- |
| Row | 13 px 14 px padding; name 15 px medium; line 13 px `muted-foreground` |
| Three-way switch | 2 px padding on a `muted` track, 10 px corners; each option at least 44 px tall to tap, 13 px semibold |
| On and off switch | 51 x 31 px |
| Phone button | at least 44 px tall, a filled pill (Send a test is a quiet text button) |

**Breakpoints.** The sections fill their column with 16 px side margins (the phone column, or the app shell's page on a desktop). Below 1024 px each kind's three-way switch sits under its name. From 1024 px it sits at the right of its name, so the wide page reads as a table, never a tall phone column.

## Behaviour

- **Turn on** calls `phone.onTurnOn`. The phone's own prompt comes from that tap, never from opening the page.
- **Send a test** calls `phone.onTest`.
- **A tap on Buzz, Bell only or Off** calls `onKind(id, value)`. The app saves it; the settings draw what the app says.
- **The quiet hours switch** calls `quiet.onToggle(on)`. **A changed time** calls `quiet.onChange(from, to)`, each "HH:MM" in 24 hours.
- **Quiet hours are on by default, 10 PM to 7 AM**, in the phone's own time zone. The app keeps the default.

### Keyboard, focus and screen readers

- Each section is a `<section>` named by its heading (an `h2`).
- Each three-way switch is a `radiogroup` named after its kind. Its options are radios. One option is in the tab order; the arrow keys move the choice.
- The quiet hours switch is a `switch` named "Hold buzzes at night".
- The times are time fields named "From" and "To".

## Words

| When | Words |
| --- | --- |
| Sections | This phone, What buzzes your phone, Quiet hours |
| The three options | Buzz, Bell only, Off |
| Note | Everything still shows in the bell. "Off" hides it from the bell too. |
| Quiet hours | Hold buzzes at night; Nothing buzzes then. It waits in the bell. |
| Times | From {time}, To {time} |
| This phone | as in the table above |

## Maison tokens used

| Role | Use |
| --- | --- |
| `card`, `border` | the section cards |
| `muted-foreground` | headings, lines, the note |
| `muted` | the three-way switch's track, the time chips |
| `accent-ink`, `background` | the selected option, the switch when on |
| `primary`, `primary-foreground` | Turn on |

## Decided in the design

1. **Three channels**: Buzz, Bell only, Off. "Off" hides the kind from the bell too.
2. **Quiet hours on by default**, 10 PM to 7 AM.
3. **No pop-up on open**: the phone's prompt comes only from Turn on.

Approved: Gary Sheng, 2026-12-06, approved with the shared notification bell design.

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **Section headings are 15 px semibold in sentence case, were 12 px capitals.** The colour stays `muted-foreground`. This shows with or without depth.
- **A heading has 22 px above it and 10 px under it, was 18 px and 8 px.**
- **Depth.** Each card takes `--sheen-surface` and `--elev-1`, with the 1 px `border` edge as the fallback. **The depth shows only when the theme sets it.** `appTheme` sets it, and so does any theme that sets the depth variables. With none set, each rule below falls back to the look it had before.
- **The selected option of the three-way switch is a raised key with ink words, was an accent block.** A page holds a dozen
  of these switches, and a dozen filled blocks were louder than the names they belong to. The other two options are quiet
  words. All three are 14 px, were 13 px.
- **The quiet hours switch looks like the [switch row](../switch-row/SPEC.md)'s:** `--track-off` when off, a white thumb.
- **The sections sit on the page's edge** (`--ss-gutter`: 16 px on a phone, 32 px in the desktop shell), were 16 px at every
  width. An app that padded its wrapper on a desktop to line them up takes that padding out.
- The quiet hours switch takes `--switch-on` for its track and `--switch-dot-on` for its dot while it is on (2026-12-25), so the dot shows at night.
- Test: `test/notice-settings/conformance.test.tsx`, "Changed 2026-12-24".

## Changed 2026-12-25 (proposed)

An app with forty kinds of news had a settings page 5,700 px tall.

- **Kinds are grouped by their tile.** Give each kind a `group` ("Cowitness"). A tile with several kinds is one row: its name, how it is set ("All buzz", or "3 buzz, 1 bell only"), and an arrow. It opens to its kinds, each with the same three-way switch.
- A kind alone in its tile keeps its own row, and its line names the tile.
- With no `group` given nothing changes.
- The words are `groupLine`.
- Test: `test/notice-settings/conformance.test.tsx`, "Changed 2026-12-25".
