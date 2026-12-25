# Appearance: the spec

Status: proposed 2026-12-24, waiting for the maintainer's yes

Light or dark. One setting with three choices: System, Light and Dark.

- **Picture:** [proposed-2026-12-24.png](proposed-2026-12-24.png), taken from the running demo (`npx vite demo/app-look`, `?part=appearance`). Four columns, each 390 px wide: the terracotta sample app by day and by night, then the lagoon sample app by day and by night.
- **Code:** `src/appearance`, and the colours in `src/theme/app.ts`. **Test:** `test/appearance/conformance.test.tsx`, `test/theme/app.test.ts`.

## Purpose

The maintainer, 2026-12-24: "Let's have dark mode for all these apps". Four of the five template apps had no dark look at all. Now each app's night is worked out from its own five colours (`appTheme`), and this part lets a person choose.

## Anatomy

1. **Label**, "Appearance".
2. **Three choices**, each a small sample picture over its word: System (half light, half dark), Light, Dark.
3. **Help line** under them: "System follows this device’s light or dark mode."

It is drawn with the [choice chips](../choice-chips/SPEC.md), as one question with one answer.

## States

| # | State | What shows |
| --- | --- | --- |
| 1 | System (default) | The page follows the device, and changes when the device does. |
| 2 | Light | The page stays light. |
| 3 | Dark | The page stays dark. |
| 4 | The chosen one | A 2 px `accent-ink` ring and a tick at its top right. It is not filled, so the sample pictures stay true. |

## Sizes

| Part | Size |
| --- | --- |
| Each choice | at least 44 px tall and 80 px wide; they share the row, up to 26rem in all; 16 px corners |
| Sample picture | 46 px by 32 px, in fixed colours, so both looks show whichever one is on |
| Tick | 14 px |

## Behaviour

- **The choice belongs to this device.** It is kept in the device's own storage (`app.appearance`), never in the account. A phone in bed and a laptop at a desk are used differently.
- **System keeps nothing.** Choosing System removes the stored choice.
- **Only System follows the device.** On Light or Dark, the device changing does nothing.
- **Another tab's choice is followed** at once.
- **A device that refuses storage** still works. The choice lasts for the visit.
- **No flash.** A small script in `<head>` marks the page before the first paint. With no script at all, the page still follows the device, because the colours are plain CSS.
- **The browser's own bar** takes the page's colour.
- It writes `data-appearance="light"` or `"dark"` on `<html>`. The same three words, default and attribute as Supertools.

## Rules a screen reader and a finger meet

- The choices are one radio group named "Appearance", described by the help line.
- Each choice is a radio named by its word. The sample pictures are decoration.
- The chosen one is marked by a ring and a tick, not by colour alone.
- A second tap on the chosen one never clears it. There is always an answer.
- Arrow keys move between the choices, as in every choice chips group.

## Words

| When | Words |
| --- | --- |
| Label | Appearance |
| Help | System follows this device’s light or dark mode. |
| Choices | System, Light, Dark |

All can be replaced with `words`.

## How an app adds it

1. Put `appTheme(colours)` in the first `<style>` in `<head>`. To keep the app's own type, pass its font families: `appTheme(colours, { text: GeistSans.style.fontFamily, display: 'ui-serif, Georgia, serif' })`. `--font-text` and `--font-display` are written only when given. Without them the parts draw in the library's own faces.
2. Put `APPEARANCE_SCRIPT` in a `<script>` in `<head>`.
3. Put `suppressHydrationWarning` on `<html>`, which the script marks.
4. Mount `<AppearanceSync />` once in the layout. It draws nothing.
5. Put `<AppearanceChoice />` on the Settings page.

## Props and exports

| Export | What it does |
| --- | --- |
| `AppearanceChoice` | The setting. Props: `words`, `className`. |
| `AppearanceSync` | Follows the device and other tabs. No props. |
| `useAppearance()` | The choice: `system`, `light` or `dark`. |
| `setAppearance(choice)` | Sets it, for an app that draws its own control. |
| `APPEARANCE_SCRIPT`, `APPEARANCE_KEY` | The script's text and the storage key. Also at `@supersuit/components/appearance/script`, which is safe to import on a server. |

## Theme roles used

`raised`, `card`, `foreground`, `accent-ink`. Depth: `sheen-quiet`, `btn-quiet`.

## What it does not do

- It does not draw the dark colours. `appTheme` does.
- It does not sync between a person's devices.
- It has no schedule, such as dark after sunset. System covers that where the device does.
- It does not offer more than two looks.
