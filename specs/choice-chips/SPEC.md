# Choice chips: the spec

Status: approved by the maintainer (Gary Sheng) on 2026-12-02, with every recommendation in the open questions taken

Pick one or pick several, as pills. **Pick several** is a row of toggle chips. **Pick one** is a segmented track with radio semantics. Every chip is at least 44 px tall.

- **Mockup:** [approved-2026-12-02.png](approved-2026-12-02.png), from [its HTML source](approved-2026-12-02.html). It shows every state below at phone width (390 px) and desktop width (1440 px, shown at 50%), in Maison Dawn and Maison Night.
- **Plan:** the component library adoption and desktop superarchitecture, approved 2026-12-02 (component 3 of 7).
- **Engineering promise:** `eng:every-screen`.
- **No code before approval.**

## Purpose

Six apps draw these pills by hand. They differ in height (36 px and 40 px, both under the 44 px tap target), in the chosen colour, and in semantics (`aria-pressed` for a single choice in one app, `role="radio"` in another). One part fixes all three.

## Anatomy

**Toggle chips (pick several):**

1. **Label** above the group, 15 px semibold. An optional "(optional)" in `muted-foreground`.
2. **Chips** in a row, 8 px apart. Each is a pill with one word or a short phrase.
   - Off: `card` fill, a 1 px `input` edge.
   - On: `primary` fill, `primary-foreground` text, and a tick before the word, so the state never rests on colour alone.
3. **Help line** under the group (optional), 14 px `muted-foreground`. It also carries why an option is disabled.

**Segmented (pick one):**

1. **Label** above, as above.
2. **Track:** a pill of `muted` with a 1 px `border` edge and 2 px padding. It holds the options side by side.
3. **Options:** the chosen one is a `primary` pill with a small shadow. The others are bare text.
4. **Help line**, as above. It may change with the choice ("The company paid, so nothing is paid back to you.").

## States

| # | Variant | State | What shows |
| --- | --- | --- | --- |
| 1 | Several | None chosen | Every chip outlined. |
| 2 | Several | One chosen | That chip filled, with a tick. |
| 3 | Several | Several chosen | Any number filled. |
| 4 | Several | A disabled option | `muted` fill, `placeholder` text, no edge. The help line says why. |
| 5 | Several | Focus | 2 px `ring` outline, 2 px outside the chip. |
| 6 | Several | Overflow on a phone | The chips wrap to the next line, 8 px apart. |
| 7 | One | None chosen | Only for an optional question. No option filled. |
| 8 | One | One chosen | The chosen option filled. |
| 9 | One | Disabled option and focus | A disabled option has `placeholder` text. The focused option shows the ring. |
| 10 | One | Overflow on a phone | Too wide for one track: the options become wrapping chips, keeping radio semantics. |
| 11 | Both | Desktop, one line | With room, each group sits on one line. It still wraps when it has no room. |

## Sizes and breakpoints

| Part | Size |
| --- | --- |
| Chip | at least 44 px tall; 16 px side padding; fully rounded; 15 px medium text |
| Tick | 16 px, before the word, 6 px gap |
| Gap between chips | 8 px, across and down |
| Track | 2 px padding, 2 px between options |
| Segment | at least 44 px tall; 16 px side padding |
| Label | 15 px semibold, 8 px above the chips |
| Help line | 14 px, 6 px under the chips |

Every tap target is at least 44 × 44 px.

**Breakpoint behaviour.** The part has no breakpoint of its own. It reacts to the width it is given:

- Toggle chips always wrap when they run out of room. At phone width a long set wraps. At desktop width the form column is wider, so the same set sits on one line.
- A segmented track never wraps inside itself and never scrolls sideways. If it does not fit its container, it draws as wrapping chips (state 10), with the same radio semantics. The switch is measured, not set by a breakpoint.

## Behaviour

- **Pick several:** a tap toggles one chip. Nothing else changes.
- **Pick one:** a tap chooses that option and clears the others. If the question is optional, a tap on the chosen option clears it (the Cofounders category chips do this today). If the question is required, it does not.
- **A disabled option** cannot be chosen. It stays in place, so the set does not jump.
- **Changes are immediate.** The part calls `onChange` on every tap. It has no Apply button.

### Keyboard, focus and screen readers

- **Pick several:** a `role="group"` named by the label. Each chip is a `<button>` with `aria-pressed`. Tab moves between chips. Space or Enter toggles.
- **Pick one:** a `role="radiogroup"` named by the label. Each option is `role="radio"` with `aria-checked`. One option is in the tab order (the chosen one, else the first enabled one). Arrow keys move the choice and skip disabled options. This holds in the wrapped form too.
- **Disabled:** `aria-disabled="true"`. It stays focusable in a toggle group so a screen reader can hear it and its reason (the help line is its `aria-describedby`). It is skipped in a radio group.
- **Focus** shows a 2 px `ring` outline.

## Words

The part has no words of its own. The app gives the label, the options, and the help line. The defaults:

| When | Words |
| --- | --- |
| Optional marker after the label | (optional) |

## Maison tokens used

| Role | Use | Dawn | Night |
| --- | --- | --- | --- |
| `card` | chip, off | `#FAF7F2` | mist 8% into night (raised) |
| `input` | chip edge, off | `#C5B399` | mist 28% into night |
| `primary` / `primary-foreground` | chip on, segment on | navy `#22324A` / paper `#F3EDE3` | bronze `#A8834F` / night `#17171A` |
| `muted` | track, disabled chip | oat `#EFE4D6` | mist 11% into night |
| `border` | track edge | `#D9CDBB` | mist 12% into night |
| `placeholder` | disabled text | pebble `#A39C93` | mist 46% into night |
| `foreground` | chip text, label | ink `#2A231B` | marble `#F4F1EC` |
| `muted-foreground` | "(optional)", help line | `#665B4D` | mist 62% into night |
| `ring` | focus | slate `#2B3B50` | bronze `#A8834F` |

## What it replaces

| App | File | What |
| --- | --- | --- |
| Cofounders template | `src/app/expenses/new/capture.tsx` | the category chips and the paid-with chips (40 px) |
| Cofounders template | `src/app/components/next-actions.tsx` | the reason chips |
| Cofounders template | `src/app/components/usage-view.tsx` | the day-range segmented picker (36 px) |
| Continent template | `src/app/components/usage-view.tsx` | the window picker |
| Continent template | `src/app/components/feed-actions.tsx`, `src/app/sheets/page.tsx` | their `aria-pressed` pickers (to confirm each is a choice, not an action) |
| Liberty app | `src/components/Capture.tsx` | the tag chips and the Other chip |
| Supertools (moves last) | `helm2/src/golden/schema-form/schema-form.tsx` | `choicePill` (already radio semantics and 44 px; the model for pick one) |

The `aria-pressed` buttons in `thread.tsx` (Cofounders, Continent, Us) and the Us game and prayer screens are actions, not choices, and stay as they are.

## Open questions for the maintainer

1. **The chosen colour:** `primary` (navy in Dawn, bronze in Night, as drawn), or the `ink` fill Cofounders uses today? Recommended: `primary`, so it matches every other pressed thing.
2. **The tick on a chosen toggle chip:** keep it (drawn), or rely on the fill? Recommended: keep it, so the state does not rest on colour.
3. **Pick one, optional:** may a second tap clear the choice? Recommended: yes for an optional question, no for a required one.
4. **Too wide for a track:** wrap into chips (drawn), or scroll sideways? Recommended: wrap. A sideways scroller hides options on a phone.

## Changed 2026-12-24

Status of this section: proposed 2026-12-24, waiting for the maintainer's yes. The text above stands.

- **Depth.** A chip's ground reads `--raised` (fallback `card`), with `--sheen-quiet` and `--btn-quiet` (fallback: the inset 1 px `input` edge). A pressed chip moves down by `--press-move` and takes `--press`. A chosen chip takes `--sheen-primary` and `--press`. The segmented track takes `--well` (fallback: the inset 1 px `border` edge). **The depth shows only when the theme sets it.** `appTheme` sets it, and so does any theme that sets the depth variables. With none set, each rule below falls back to the look it had before.
- **The chosen segment's shadow changed**: a light line along its top and a soft shadow under it (`0 1px 3px` at 28%), where it had `0 1px 2px` at 20%. It also takes `--sheen-primary`. The shadow shows with or without depth.
- Used by the new [appearance](../appearance/SPEC.md) setting.
- **`ChipLinks`**, for a filter whose choice is in the address (`?who=ada`): links that look like chips, in a named `nav`, the open
  one with `aria-current="page"`. Each takes a `count`, drawn as a flag with `needsYou`. `scroll` keeps one line that runs to
  both edges of the page on a phone. No hooks, so a server component renders it. Apps drew these by hand with a copied style.
- Test: `test/choice-chips/conformance.test.tsx`, "Changed 2026-12-24".

## Changed 2026-12-25 (proposed)

- **A row of links that scrolls fades at the page's edge.** A chip cut by the edge reads as more to come, never as a broken word. The row ends with 36 px of room, so the last chip is whole.
