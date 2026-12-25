# Prints: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

New moments, drawn as a small stack of photo prints with the face of who shared on the corner.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=prints`). Four columns, each 390 px wide: the terracotta sample app by day and by night, then the lagoon sample app by day and by night.
- **Code:** `src/prints`. **Test:** `test/prints/conformance.test.tsx`.

## Purpose

What someone you love just shared is the one bold thing on a home. It arrives as prints on the table, so everything around it can stay quiet. It sits in the lead of a [card](../card/SPEC.md).

## Anatomy

1. **Prints**, one to three: a white paper square with the picture inside a 5 px margin. The first lies on top, turned a little. The second and third show behind it.
2. **Paper slip:** a print with no picture shows its words, up to five lines. With no words it says "A voice note".
3. **Mark** (optional): drawn over the picture, such as a play sign.
4. **Face** of who shared the top print, on its bottom right corner.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | One print | One print, turned 2.5 degrees. |
| 2 | Two or three | The others fan out behind the first. |
| 3 | More than three | Only the first three are drawn. |
| 4 | None | Nothing is drawn at all. |
| 5 | A slip | Words on the page's own ground, inside the paper. |
| 6 | Touched | While the card, link or button that holds the stack is pressed or pointed at, the prints behind fan out further. |
| 7 | Night | The paper takes the theme's `print` role, a soft light grey, so it does not glare. |

## Sizes

| Part | Size |
| --- | --- |
| One print | 116 px across by default, any size; 9 px corners; a 5 px paper margin |
| The stack | 1.22 times a print wide, 1.2 times tall |
| Face | 31% of a print, 8 px out at the right and 7 px at the bottom |
| Slip words | 13 px on 1.35, five lines at most |

## Rules a screen reader and a finger meet

- The stack is a picture, not a control. Nothing in it takes a tap or the keyboard. The card or button around it is what opens.
- Where the card beside it already says what it is ("3 new moments, from Mum and Teo"), the stack is hidden from a screen reader. Used alone, it takes `label` and is one picture with that name.
- The pictures inside carry no names of their own.
- It moves only in answer to a touch. It never loops. With reduced motion it does not move.

## Props

| Prop | What it does |
| --- | --- |
| `prints` | Newest first. Each has `id`, `by` (the person), and `src` or `words`; it may carry `tone` (the person's colour from `faceTones` of everyone, so the corner face matches the home) and `mark`. |
| `size` | Pixels across one print. |
| `label` | What the stack is, for a screen reader. |
| `words` | `voiceNote`: what a slip says when it has no words of its own. Default "A voice note". |
| `className` | The app's own class. |

## Theme roles used

`print`, `background`, `foreground`. The ground behind a picture is the print's own paper, a shade darker: a dark ground
showed as a jagged line along a turned edge at night. It draws a [face](../face/SPEC.md), so import the face stylesheet too.

## What it does not do

- It does not open anything.
- It does not play a video or a voice note.
- It does not count. The card says how many are new.
- It does not load pictures lazily: it is the first thing on a home, so the top print loads first.

## Open questions for the maintainer

1. **A long slip shows part of a sixth line** under the ellipsis (see the picture, "mine"). Recommended: clip the words at the fifth line.
