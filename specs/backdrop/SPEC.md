# Backdrop: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

Soft light behind a whole app, in the app's own colours, that drifts so slowly it is felt more than seen. It takes the place of one flat page colour.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, then `?part=backdrop&app=rose&look=night`). Each app twice, at the two ends of the drift, by day and by night.
- **Code:** `src/backdrop`, and `--light-1` to `--light-3` in `src/theme/app.ts`. **Test:** `test/backdrop/conformance.test.tsx`.

## Purpose

An app's page was one solid colour from edge to edge, so a wide screen felt empty and the cards had nothing to stand on. The maintainer asked for "a background that's like subtly not just one solid color. Maybe like subtly animates as well, right? In a beautiful way." (2026-12-24)

## Anatomy

1. **The page's own colour**, under everything.
2. **The first light**, high and to one side, as from a window: the accent's hue at the page's own lightness, with the page's paper lit up below it.
3. **The second light**, low on the other side: the hue a sixth of the way round the wheel from the accent.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | Day | The lights are a little deeper than the page. |
| 2 | Night | The lights are embers, brighter than the dark page: the accent's at least 1.3 to 1 with it, its neighbour's 1.2 to 1. |
| 3 | Less motion asked for | The same light, standing still. |
| 4 | A flat theme (`depth: 0`), or one that sets no lights | The page's own colour alone. |
| 5 | Printed | Nothing. |

## Behavior

- It slides and breathes over 52 and 67 seconds, there and back, so the two never fall into step.
- Only `transform` moves. Nothing is painted again, and there is no blur, no blend and no script. Measured in the demo at phone size over ten seconds: 2 ms of the page's own time, no layout and no style work.
- The edge of a light never enters the window, at any width.
- The browser stops it while the app is out of sight.

## Accessibility

- It is hidden from a screen reader, holds no text and takes no tap.
- **No words read worse because of it.** The words, quiet text, accent text and a problem keep 4.5 to 1, and a mark and a focus ring 3 to 1, on every mix of the three lights. The theme moves a text colour toward the ink where it must.

## Use

- Put `<Backdrop />` once, first in `<body>`, in the root layout, and import `@supersuit/components/backdrop/styles.css`. [The app shell](../app-shell/SPEC.md) then lets it through.
- An app's own `body { background }` is outside the library's layer and hides it: set the page colour on `html` alone.
- A bar or a pane painted in `var(--background)` shows as a flat patch over the light. Leave it clear, or give it the card's colour.
- A theme of your own sets `--light-1`, `--light-2` and `--light-3`. `transparent` turns one off.

## Open questions

1. **May a person turn it off?** Recommended: not as a setting. The phone's own "less motion" already stills it.
