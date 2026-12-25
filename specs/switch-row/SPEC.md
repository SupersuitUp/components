# Switch row: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

One setting that is on or off, with a sentence that says what it does now. A **switch list** holds several in one raised card.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=switch-row`). Four columns, each 390 px wide: the terracotta sample app by day and by night, then the lagoon sample app by day and by night.
- **Code:** `src/switch-row`. **Test:** `test/switch-row/conformance.test.tsx`.

## Purpose

Settings pages drew their own switches, some of them 24 px targets beside a label that did nothing. Here the whole row is the switch.

## Anatomy

1. **Label**, 17 px medium.
2. **Sentence** (optional), 14 px quiet: what the setting does now. It may change with the state ("Your phone buzzes", "Off").
3. **Switch** at the right: a track and a thumb.
4. **Status line** under the row: empty, "saving" words, or a failed save.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Off | The `input` track, the thumb at the left. |
| 2 | On | The `accent-fill` track, the thumb at the right. |
| 3 | Pressed | The `muted` fill on the row. |
| 4 | Focus | A 2 px `ring` outline inside the row. |
| 5 | Saving | The status line says so. A tap does nothing until it ends. |
| 6 | Failed save | The status line says so in `destructive`. A tap tries again. |
| 7 | Cannot change | The switch at 45%. The reason takes the place of the sentence. |

## Sizes

| Part | Size |
| --- | --- |
| Row | at least 60 px tall; padding 12 px 16 px; 16 px between words and switch |
| Label | 17 px on 22 px, medium |
| Sentence, status line | 14 px on 19 px |
| Switch | 52 px by 32 px; thumb 26 px, 3 px in |
| Switch list | 20 px corners; a 1 px `border` line between rows, starting 16 px in |

## Rules a screen reader and a finger meet

- The row is one `<button role="switch">`, named by the label and described by the sentence.
- `aria-checked` says on or off. The thumb moves, so the state never rests on colour alone.
- The app keeps the state. A tap asks for the other one with `onChange`.
- While saving, the row carries `aria-busy` and asks for nothing.
- The status line is a live region that is always on the page, so a screen reader hears a failed save arrive.
- A switch list is a group with a name ("Alerts").

## Props

| Prop | What it does |
| --- | --- |
| `label` | The setting's name. |
| `help` | The sentence. |
| `checked`, `onChange` | The state, and the ask to change it. |
| `disabled`, `reason` | It cannot change, and why. |
| `status` | `{ state: 'saving' or 'failed', words }`. |
| `className` | The app's own class. |

`SwitchList` takes `children`, `label` and `className`.

## Theme roles used

`card`, `foreground`, `muted-foreground`, `muted`, `border`, `input`, `accent-fill`, `primary`, `destructive`, `ring`. Depth: `elev-1`, `sheen-surface`.

## What it does not do

- It does not save. The app saves and reports with `status`.
- It does not flip before the app agrees. A failed save leaves it where it was.
- It is not a checkbox in a form. It takes effect at once.
- It does not replace the switches inside the [notice settings](../notice-settings/SPEC.md) yet.

## Open questions for the maintainer

1. **The off switch is faint by day.** In the five sample apps the off track reads at about 1.8 to 1 against the card, and the white thumb at about 1.8 to 1 against the track. A shape that must be seen wants 3 to 1. Recommended: a darker off track, or a hairline round the thumb.
2. **The thumb on the on track by night** reads at 2.2 to 2.4 to 1, because the night accent is light. Recommended: a dark thumb by night.
