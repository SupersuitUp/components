# Face: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

A person's face, or their initials in a colour that is theirs. Three parts share it: one **face**, a few **faces** overlapped, and the **people** at the top of a home.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=face`). Four columns, each 390 px wide: the terracotta sample app by day and by night, then the lagoon sample app by day and by night.
- **Code:** `src/face`. **Test:** `test/face/conformance.test.tsx`.

## Purpose

These apps are for a handful of people who know each other. A face says "from Mum" faster than a label. So each person gets one colour, worked out from their id, and an app for five people opens on those five people.

## Anatomy

**Face:** a circle with a photo, or with initials on the person's colour. It may carry a ring (something new from them) and a small badge at its bottom right.

**Faces:** up to four small faces, overlapped, each with one letter. When there are more, the last circle says "+N".

**People:** a row of faces, each with the name under it. It scrolls sideways when it does not fit. One more item may follow the last face, such as an invite.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Initials | Two letters for a name of two words or more ("AJ"), one for one word ("M"). White on the person's colour. |
| 2 | Photo | The photo fills the circle. |
| 3 | Short | One letter, for a small face in a stack. |
| 4 | New from them | A 2 px `accent-ink` ring, 4 px outside the face. |
| 5 | Badge | A 20 px circle at the bottom right. |
| 6 | Faces, all shown | Each face overlaps the one before by 22% of its width. |
| 7 | Faces, more than the most | The first three, then "+N" on the `muted` fill. |
| 8 | People, a link | The face and name open what that person shared. Pressed, it shrinks to 95%. |
| 9 | People, no link | The face and name are only a picture. |
| 10 | People, the end item | A pressed-in circle with an icon, and its words under it. |

## Sizes

| Part | Size |
| --- | --- |
| Face | 40 px by default, any size; letters at 38% of it, semibold |
| Faces | 28 px each by default; a 2 px `card` edge between them |
| People, one person | 76 px wide; a 60 px face; the name 14 px medium, one line, ending with an ellipsis; 9 px between them |
| People, the row | 6 px between people; no scrollbar drawn |
| Badge | 20 px tall, at least 20 px wide |

## The colours

- There are eight. They share one lightness and one strength, so no person is louder than another.
- White letters read at 4.5 to 1 or better on each.
- They are fixed. They do not follow the app's theme: a person is not a brand colour.
- `faceTone(id)` gives a person's own colour, 0 to 7, from their id alone.
- `faceTones(ids)` gives a group its colours. Each person keeps their own unless two would match. Then one of them takes the next free colour. No two people of eight or fewer share one. Past eight, colours repeat.
- The order of the list never matters.

## Rules a screen reader and a finger meet

- A face beside a written name is decoration and is hidden. A face alone takes `label` and is a picture with that name.
- A photo's name comes from the label, never from the image, so it is read once.
- Faces are read as one sentence: "Seen by Mum, Teo and Aunt June", "Seen by Mum, Teo, Aunt June and 2 more", "Seen by nobody yet".
- People is a list named "People". Each person who opens something is one link, named after them.
- Something new is said in words too: "Mum, 2 new".
- Each person is a target 76 px wide and over 44 px tall. Focus shows a 2 px `ring` outline.

## Words

| When | Words |
| --- | --- |
| The people list, for a screen reader | People |
| Something new, for a screen reader | {n} new |
| Faces, more than the most | and {n} more |
| Faces, nobody | nobody yet |

The first two can be replaced with `words`. The last two are fixed in English today (open question 3).

## Props

| Part | Props |
| --- | --- |
| `Face` | `person` (`id`, `name`, `src`), `size`, `tone`, `fresh`, `label`, `badge`, `short`, `className` |
| `Faces` | `people`, `label` (what the group is: "Seen by"), `max` (default 4), `size`, `everyone`, `className` |
| `People` | `people` (each may carry `href` and `fresh`, a count), `size`, `end` (`label`, `href`, `icon`), `linkAs`, `words`, `className` |

Hand `Faces` the ids of everyone in the app as `everyone`, so a person has the same colour there as at the top of the home.

## Theme roles used

`accent-ink` (the ring), `card`, `foreground`, `muted`, `muted-foreground`, `border`, `ring`. Depth: `well` (the end item).

## What it does not do

- It does not load or crop photos. The app hands in a square picture.
- It does not show who is online.
- It does not pick who comes first. The app orders the people.
- It does not keep a person's colour anywhere. The colour is worked out each time.

## Open questions for the maintainer

1. **A colour can move when someone joins.** When a new person's own colour matches someone's, and the new person's id sorts first, the person already there is moved. In the demo, Aunt June is colour 6. Ike joins, takes 6, and Aunt June becomes 7. The promise "nobody's colour changes when someone joins" cannot hold for a rule that only sees ids. Recommended: hand `faceTones` the ids in the order people joined, so the one who joins is the one who moves. The test holds this as a known defect.
2. **A lone face can differ from the group.** A `Face` alone, and the face on a stack of prints, draw the person's own colour. `People` and `Faces` draw the group's. For Teo in the demo these differ. Recommended: an app hands every lone face its `tone` from `faceTones` of everyone.
3. **Fixed words.** "and {n} more" and "nobody yet" cannot be replaced. Recommended: a `words` prop on `Faces`, as `People` has.
4. **A photo that fails to load** shows nothing. Recommended: fall back to the initials.
