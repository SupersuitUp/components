# Reactions: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

What people gave a thing, and one small way to give one. The owner, 2026-12-24: "the emoji reaction component can be
like much more cleaner and less obtrusive."

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=reactions`). Four columns, each 390 px wide: two sample apps, each by day and by night.
- **Code:** `src/reactions`. **Test:** `test/reactions/conformance.test.tsx`.

## Purpose

The apps drew six or seven outlined buttons under every shared thing, whether or not anyone had reacted. The buttons were
louder than the words above them. This part shows what happened, and keeps the picks out of sight until someone asks.

## Anatomy

1. **Given**: one chip for each emoji people gave, in the order it first came. The emoji, and a count from two people up.
2. **Smiley**: one small button that opens the picks. Beside it, the word "React", only while nobody has reacted.
3. **Tray**: the one-tap picks in a row. It floats over the page, under the smiley, so what is being reacted to stays in view.
4. **Any emoji** (optional): a plus at the end of the tray. It turns the tray into a field for the phone's own emoji keyboard.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Nothing given | The smiley and the word "React". No emoji. |
| 2 | Nothing given, quiet | The smiley alone. For messages, where the row repeats. |
| 3 | Given | The chips, then the smiley. |
| 4 | Yours | Your chip is tinted with the accent. |
| 5 | Open | The tray, on the row itself, over the chips and the smiley. It covers no words above or below. It is pulled back from the right edge. |
| 6 | Any emoji | The tray is a field. What is not one emoji is ignored. |
| 7 | Picks shown | The tray sits on the page, with no shadow. For a screen that is there to react. A pick that only you gave is marked in the tray and has no chip. |
| 8 | Given only | The chips, and no smiley. Nothing at all when nothing was given. |
| 9 | Busy | Every button is off. |

## Sizes

| Part | Size |
| --- | --- |
| Chip | 32 px tall, at least 44 px wide, round ends; emoji 17 px, count 14 px semibold |
| Smiley | a 20 px drawing in a button 32 px tall and at least 44 px wide; no ground, no outline |
| Target of a chip and of the smiley | 44 px tall |
| Gap | 6 px |
| Tray | 52 px tall, 4 px inside, round ends; each pick 44 px round, emoji 25 px; 10 px past the row above and below |
| Tray's width | never more than the window less 24 px; the picks shrink to 38 px before that |

## Rules a screen reader and a finger meet

- A chip says who gave it: "🔥 from Ben and Cy", "❤️ from you". It is pressed when one is yours.
- A tap on a chip adds yours. A tap on yours takes it back.
- The smiley says "React" and whether the tray is open.
- Opening puts focus on the first pick. The left and right arrow keys move along the picks.
- A pick closes the tray and gives focus back to the smiley. Escape does too. A tap outside closes it.
- Opening moves nothing on the page.
- The tray opens under the finger. The second tap of a double tap gives nothing.
- A typed emoji only ever gives. It never takes back one you already gave.
- With reduced motion nothing grows or fades.

## Props

| Prop | What it does |
| --- | --- |
| `me`, `names`, `marks` | Who is reading, each person's name by id, and `{ by, emoji }` for each one given. |
| `quick` | The one-tap picks, in order. The app owns the list. |
| `onToggle(emoji, value)` | `true` gives it, `false` takes it back. |
| `readEmoji(typed)` | Returns the one emoji in what was typed, or null. Given, the tray offers any emoji. The app's own rule decides, so the server and the screen agree. |
| `quiet` | The smiley alone, for messages. |
| `picksShown` | The picks stay on the page. |
| `givenOnly` | What was given, and no way to give one here. |
| `addOnly` | The smiley alone, for the end of a line that is already there. It takes no height. (2026-12-25) |
| `face(id)` | Draws a person's face, about 20 px. Each chip then carries the faces of the others who gave it. (2026-12-25) |
| `busy`, `words`, `className` | Off while saving, the app's own words, the app's own class. |

## Theme roles used

`foreground`, `muted-foreground`, `popover` (or `card`), `border`, `accent-ink`, `ring`. Depth: `elev-3`.

## Changed 2026-12-25 (proposed)

The conversation under a picture said each reaction twice: once as a list with names, and once as a chip. Each message had an empty row of its own for the smiley.

- **A chip can carry faces.** With `face`, it shows the others who gave it, three at most, then "+2". Yours is the chip's tint, so your own face is not on it. The names are still what a screen reader says.
- **The smiley can stand alone** (`addOnly`) at the end of a line that is already there, such as a message's name and time. It adds no height. Its tray opens inwards from the right edge.
- Under a message, draw what was given with `givenOnly`, so a message with no reaction has no row.
- Tests: `test/reactions/conformance.test.tsx`, the two blocks named "changed 2026-12-25".
