---
format: spec
name: brand-theme
version: 1
essence: Everything a screen needs to look and sound like one brand.
approved: 2026-12-01 (component library on shadcn superarchitecture, call early-package)
---

# brand-theme/v1

**Everything a screen needs to look and sound like one brand.**

**Where this spec lives.** This file is the spec: `specs/brand-theme/v1/SPEC.md` in the `@supersuit/components` repo, and the same path inside the installed package (`node_modules/@supersuit/components/specs/brand-theme/v1/SPEC.md`). It has no public URL yet: `standards.supersuit.co/brand-theme` does not exist. When the spec gets a public page, this line and `supersuit-theme --help` change to point at it.

One JSON file per theme. It holds no part: the parts read the variables it compiles to.
`validateTheme` (`@supersuit/components/theme`) checks a record; `supersuit-theme build` compiles it.

## Fields

| Field | What it holds |
|---|---|
| `format` | `"brand-theme/v1"`. Any other value is refused as unknown. |
| `id` | kebab-case. The compiled scope is `.theme-<id>, [data-theme="<id>"]`. |
| `name` | The name a person reads. |
| `essence` | One line. |
| `ground` | `"light"` or `"dark"`. Dark grounds use the `raise` measure and the dark `sheen-tint`. |
| `tokens` | The brand's named colours, each a hex. **The only place a hex may appear.** |
| `colors` | Every role below, each a colour expression over the tokens. |
| `type` | `display`, `text` (font stacks), `displayWeight`, `displayTracking`. |
| `radius` | One corner, `px` or `rem`. |
| `depth` | Five settings and the glow (below). |
| `sounds` | A recipe, never files (below). |
| `depthBar` | `"default"` (Supersuit's bar, `default-bar.json`), `"flat"` (a brand flat on purpose, with its owner's yes in `approval`), or the brand's own thresholds. |
| `approval` | `by`, `at` (a date), `words` (their words), optional `pass` (the review pass id) and `hash`. |
| `contrastExceptions` | Optional. A text pair the owner approved under 4.5: `pair`, `contrast`, `why`. Refused when the measured contrast moves more than 0.01 from the recorded value, so it cannot get worse unseen. |

### Roles

- The 19 shadcn roles: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `destructive`, `destructive-foreground`, `border`, `input`, `ring`.
- The 10 extra roles: `field`, `raised`, `skeleton`, `scrim`, `placeholder`, `accent-ink`, `rec`, `rec-text`, `on-rec`, `eyebrow`.

A missing role is refused, naming it. A key that is not a role is refused.

### The colour grammar

A colour value is one of:

- `name`: a token.
- `name / N%`: the token at N% opacity.
- `mix(a, b N%)`: an OKLab mix of two tokens, `b` at N%. It equals CSS `color-mix(in oklab, a, b N%)`.

A bare hex outside `tokens` is refused ("bare hex"), so a token change moves every role made from it.

### Text contrast

Each text role must read at 4.5 or more on its ground, measured flat and with depth on (the lower counts):
`foreground` on `background`, `card-foreground` on `card`, `popover-foreground` on `popover`,
`primary-foreground` on `primary`, `secondary-foreground` on `secondary`, `muted-foreground` on `muted`,
`background` and `card`, `accent-foreground` on `accent`, `rec-text` on `background`.

### depth

| Setting | What it is |
|---|---|
| `shade` | `color` (the ink of every shadow, a colour) and `strength` (1 on light grounds). |
| `lift` | `surface` and `button`: the 1px light on top of a raised surface and of a filled button. A number is white at that opacity; otherwise a colour. |
| `sheen` | `color` and `amount` (percent): the light mixed into the top of a raised face. |
| `edge` | `primary` (percent `primary` is mixed toward black for the filled button's ledge) and `quiet` (the ledge colour under quiet buttons). |
| `raise` | Dark grounds: the roles a raised surface lightens with depth on (`card`, `popover`, `raised`, `secondary`), each a colour. `0` when nothing is raised by colour. |
| `glow` | The tint of the filled button's drop. |

**Flat** is the same record with every depth setting at zero: every shadow a 1px hairline ring in the shade colour, no lights, no sheens, no ledge, `--press-move: 0px`, and `raise` not applied. It is round 1 of the vibe check, kept as the failing fixture.

### sounds

`family` (`wood` or `bubble`), `pitch` (the base note, Hz), `brightness`, `success` (`marimba` or `bell`), `level` (peak, dBFS, default -12).

## The compiled output

Under the scope: the role variables, `--radius`, `--font-display`, `--font-text`, `--display-weight`,
`--display-tracking`, the depth inputs (`--shade-rgb --shade --lift --btn-lift --sheen-color --sheen
--primary-glow-rgb --primary-edge --quiet-edge`) and the derived values (`--edge --top --elev-1 --elev-3
--btn-primary --btn-quiet --press --press-move --well --sheen-surface --sheen-popover --sheen-primary
--sheen-quiet --sheen-tint`), then the utilities `elev-1 elev-3 elev-primary elev-btn well pressed
sheen-surface sheen-popover sheen-primary sheen-quiet sheen-tint`: the round 3 recipe approved on 2026-12-01.

## The depth check

Run in Playwright at 390 px wide, device scale 3, touch on, in Chromium and WebKit, on a parts page that
draws each raised part on its theme's ground. It reads the screenshot's pixels. Lightness is OKLab L,
0 to 100, over the middle third of the part's width.

1. **ledge** (buttons and the mic): the ground 12 px below the face minus the 2 px row under the face.
2. **drop** (buttons, cards, menus): the ground 24 px away minus the band 3 to 10 px below the part. A menu's drop must be larger than the card's.
3. **top** (raised faces): the face's top 1 px row minus its middle row.
4. **raise** (dark grounds): the face minus the page ground.
5. **well** (text fields): the field's middle row minus its top 3 px inside the border.
6. **press**: `pressMove`, the pressed twin's face top minus the resting face top, in CSS px; `pressLedge`, the pressed twin's ledge, which must be under `pressLedgeOfLedge` (0.5) of the bar's `ledge`.

A failure names the theme, the part, the measure, the value and the threshold. A part missing from the page is a failure, never a skip.

**The crop check.** For each theme the check writes `depth-compare-<theme>.png`: the button row and a card, at 3 times, flat on the left and as compiled on the right, and measures the mean OKLab distance (x100) between the halves in the 12 px band around each part. It must be at least the bar's `diff`.

## The bar

Each threshold is the midpoint between the round 1 (flat) and round 3 (approved) values, moved toward round 1 by no more than a third of the gap. For each measure: `hi` is the smallest round 3 value and `lo` the largest round 1 value, over the three themes and both engines. If `hi <= lo` the measure does not separate the rounds: the measure is fixed, never the threshold.

Supersuit's default bar is [`default-bar.json`](./default-bar.json), with its measured date and every value that produced it. It changes only with Gary's yes. A brand's own bar lives in its record (`depthBar`) and is its owner's to set.

**The default bar, measured 2026-11-30** (`node scripts/calibrate-depth.mjs --write`), Maison Dawn, Maison Night and Garden, Chromium and WebKit, 390 x 844, scale 3, touch:

| Measure | Round 1 max (lo) | Round 3 min (hi) | Threshold |
|---|---|---|---|
| ledge | 0 | 6.61 (Maison Night, secondary) | 3.3 |
| drop | 0 | 1.33 (Maison Night, primary, WebKit) | 0.6 |
| top | 0 | 1.42 (Maison Dawn, outline, WebKit) | 0.7 |
| well | 0 | 3.05 (Maison Night, field) | 1.5 |
| pressMove (CSS px) | 0 | 2 | 1 |
| raise (dark grounds) | 6.46 (Maison Night, secondary) | 7.28 (Maison Night, card) | 6.8 |

`pressLedge` must stay under 0.5 x ledge = 1.65; round 3's largest is 0.

**The crop check's `diff`, measured 2026-11-30:** flat beside flat is 0 for every theme and engine; flat beside compiled is 2.89 at the least (Garden, WebKit) and 3.63 at the most (Maison Night, Chromium). The threshold is 1.4. `npm run check:depth` writes the pictures to `depth-compare/<engine>/depth-compare-<theme>.png` (`DEPTH_OUT` moves them).

**How the measure reads a part** (each a fix the first calibration showed was needed, never a moved threshold):
the face is read in its side padding, not under its label; the ledge is the second pixel row under the face, so a 1px hairline ring is not a ledge, and it counts in either direction (a bronze ledge on a night page is lighter than the page); a white face (L 99.5 or more) cannot show a top light, so `top` is skipped for it and the skip is named; drop and raise read the bare page when the page gives a ground patch, because a menu's shadow still darkens the page 24 px below it. Filled and tinted faces (primary, a hand-drawn primary button, destructive) are not asked for `raise`. Maison Night's round 1 has no `raised` role of its own; the record sets it to the round 1 `secondary`, `mix(night, mist 10%)`.

## Approval

A theme is approved by its owner, in their words, with the date. When a theme is added or its depth settings change, its crop picture goes on the owner's review page, and their yes goes into `approval`. They approve a picture, never prose.
