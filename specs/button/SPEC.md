# Button: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

One raised key that sinks when pressed. It is a link when it goes somewhere and a button when it does something. A **button row** puts two or three of them on one line.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=button`). Four columns, each 390 px wide: the terracotta sample app by day and by night, then the lagoon sample app by day and by night.
- **Code:** `src/button`. **Test:** `test/button/conformance.test.tsx`.

## Purpose

Every app drew its own buttons, each with its own height, corner and pressed look. The parts that already had a button (the empty state, the push opt-in, the page header) each drew one more. This is one button for all of them, with the depth from the 2026-12-01 review ("Looks too flat ... I'd like more dimension").

## Anatomy

1. **Icon** (optional), 20 px, before the words. It is decoration.
2. **Words.** They are the button's name.
3. **Count** (optional), a small pill after the words: how many wait behind the button.
4. **Spinner**, in place of the icon while busy.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | `second` (default) | A raised light key with the page's ink for words. |
| 2 | `main` | The `primary` fill. A screen has one. |
| 3 | `accent` | The `accent-fill`. Used in place of `main` when the action is about another person. |
| 4 | `quiet` | No ground and no shadow. The `muted` fill on hover and while pressed. |
| 5 | `danger` | The `second` key with words in `destructive`. |
| 6 | Pressed | The key moves down 2 px and takes the pressed shadow. Reduced motion: no move. |
| 7 | Focus | A 2 px `ring` outline, 3 px out. |
| 8 | Busy | The spinner, then the busy words (or its own words). It cannot be pressed. |
| 9 | Not yet (`disabled`) | The `muted` fill, quiet words, a hairline, no depth. |
| 10 | With a count | The count pill after the words. A count of 0 draws nothing. |
| 11 | Wide | The full width of its container. |

With no depth set in the theme, every look draws flat: `second` with a hairline, `main` and `accent` as plain fills. `appTheme` with `depth: 0` draws the same: no sheen, no shadow, no ledge under the button, and no move when pressed.

## Sizes

| Part | Size |
| --- | --- |
| Small | at least 44 px tall; padding 8 px 14 px; 15 px words; 12 px corners |
| Medium (default) | at least 48 px tall; padding 10 px 20 px; 16 px semibold words; 14 px corners |
| Large | at least 56 px tall; padding 14 px 24 px; 18 px words; 17 px corners |
| Icon | 20 px, 8 px from the words |
| Count | 24 px tall, at least 24 px wide, 14 px tabular figures |
| Spinner | 18 px |
| Button row | 8 px between buttons; each button shares the width and may shrink; side padding 12 px |

No size is shorter than 44 px. Long words wrap inside the button; they are never cut.

## Rules a screen reader and a finger meet

- With `href` it is a link (drawn with `linkAs`, default `a`). Without, it is a `<button type="button">`, so it never sends a form by accident. Pass `type="submit"` to send one.
- The name is the words. The icon and the spinner are hidden from a screen reader.
- The count is read after the words.
- **Busy** sets `aria-busy` and `aria-disabled`. The button keeps its place in the tab order, and a press does nothing: not the app's handler, not a form, not a link.
- **Not yet** is a real `disabled` button. A disabled button with an `href` is a disabled button, not a link.
- Focus shows on keyboard use only.

## Props

| Prop | What it does |
| --- | --- |
| `children` | The words. |
| `look` | `main`, `accent`, `second` (default), `quiet` or `danger`. |
| `size` | `small`, `medium` (default) or `large`. |
| `wide` | Fill the container. |
| `icon` | Drawn before the words. |
| `count` | A number drawn after the words, and read after them with a comma: "See what is new, 3". None is drawn for 0. |
| `busy`, `busyWords` | Doing it now, and what to say while it does. |
| `href`, `linkAs` | Make it a link, and the app's own link component. |
| any button attribute | `onClick`, `type`, `disabled`, `aria-label` and the rest pass through. |

`ButtonRow` takes `children` and `className`.

## Theme roles used

`raised`, `card`, `foreground`, `primary`, `primary-foreground`, `accent-fill`, `accent-foreground`, `destructive`, `muted`, `muted-foreground`, `border`, `ring`. Depth: `btn-quiet`, `btn-primary`, `btn-accent`, `press`, `press-move`, `sheen-quiet`, `sheen-primary`, `sheen-accent`.

## What it does not do

- It does not keep the busy state. The app sets `busy` and clears it.
- It does not draw an icon with no words. A round icon button belongs to the page header and the home header.
- It does not confirm a danger. The app asks first.
- It does not replace the buttons inside the empty state, the push opt-in or the page header yet. Those keep their own until each part moves.

## Open questions for the maintainer

1. **One `main` per screen** is a rule for the app, not a check in the part. Recommended: keep it a rule.

## Changed 2026-12-25 (proposed)

- **Not yet, for a main or an accent button: its own colour, faded, was the `muted` fill.** A grey one looked like a second button that works. The other looks keep a hairline and quiet words, with no fill.
- **In a row, a button is never narrower than its longest word** (was: as narrow as the row made it). Three in a 320 px
  column read "Camer" over "a". From three buttons, the room at each side is 10 px.
