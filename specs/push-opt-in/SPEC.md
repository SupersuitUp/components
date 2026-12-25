# Push opt-in: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-06, with the shared notification bell design

The card at the top of the Notifications page that helps a person turn buzzes on. It has three cards, one for each state a phone can be in.

- **Mockup:** [approved-2026-12-06.png](approved-2026-12-06.png), the install card and its steps sheet, from the approved prototype at phone width (390 px).
- **Plan:** the shared notification bell design, approved 2026-12-06 (sections "Every platform" and "The push opt-in").
- **Engineering promise:** `eng:every-screen`.

## Purpose

An iPhone buzzes only for an app on its Home Screen, and asks once. The card meets the person where their phone is. The app works out the state (with `@supersuit/home-screen-app`) and passes it in; the card draws it.

## Anatomy

A card with 16 px corners, `muted` fill and a 1 px `border` edge, 16 px from the screen's edges:

1. **Title**: 18 px, the display face.
2. **Line**: 14 px `muted-foreground`.
3. **Buttons** (none, one or two): a filled pill, and a quiet text button.

## States

| State | Title | Line | Buttons |
| --- | --- | --- | --- |
| `install` | Get a buzz when someone replies to you | Phones only allow it for apps on the Home Screen. Add {app} there once, then open it from the icon. | Show me how |
| `ask` | Want a buzz when someone replies to you? | Only things addressed to you buzz. Everything else waits here quietly. You can change it any time. | Turn on, Not now |
| `denied` | Buzzes are off for {app} | Your phone has them turned off. Open Settings, then Notifications, then {app}, and turn on Allow Notifications. | none |
| `on` | nothing is drawn | | |
| `later` | nothing is drawn | | |

**The install steps** open in the library's `ShellSheet` (a sheet from the bottom on a phone, a centred dialog from 1024 px):

- Title: "Add {app} to your Home Screen"
- Steps:
  1. Tap the Share button at the bottom of Safari.
  2. Tap **Add to Home Screen**.
  3. Open {app} from the new icon, then tap Turn on here.
- Button: "Got it", which closes the sheet.

## Sizes and breakpoints

| Part | Size |
| --- | --- |
| Card | 14 px padding, 16 px corners, 12 px under it |
| Buttons | at least 44 px tall; the pill 18 px side padding |

The card has no breakpoint. It fills its container.

## Behaviour

- **Turn on** calls `onTurnOn`. The phone's own prompt comes from that tap, never from opening the app.
- **Not now** calls `onNotNow`. The app sets the state to `later` until the next time someone replies to the person.
- **Show me how** opens the steps sheet and calls `onShowHow`.
- **Never a pop-up when the app opens.**

### Keyboard, focus and screen readers

- The card is a `<section>` named by its title (an `h2`).
- The sheet traps focus while open and gives it back to Show me how when it closes (the `ShellSheet` rules).

## Words

As in the tables above. {app} is the app's name.

## Maison tokens used

| Role | Use |
| --- | --- |
| `muted`, `border` | the card |
| `foreground`, `muted-foreground` | title, line |
| `primary`, `primary-foreground` | the filled button |

## Decided in the design

1. **Three cards** (install, ask, denied), nothing when on or later.
2. **The prompt only after a tap on Turn on.** Pluma decided this; a note changes it.

Approved: Gary Sheng, 2026-12-06, approved with the shared notification bell design.

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **The card's ground is `card`, was `muted`.** It takes `--sheen-surface` and `--elev-1`, with the same inset 1 px `border` edge as the fallback. The ground change shows with or without depth.
- **The buttons have 14 px corners, were pills**, to match the [button](../button/SPEC.md). This shows with or without depth.
- **Depth.** The main button takes `--sheen-primary` and `--btn-primary`, and `--press` while pressed. The quiet button takes no shadow. **The depth shows only when the theme sets it.** `appTheme` sets it, and so does any theme that sets the depth variables. With none set, each rule below falls back to the look it had before.
- Test: `test/push-opt-in/conformance.test.tsx`, "Changed 2026-12-24".
- **Reduced motion.** With reduced motion a pressed button does not move down.
