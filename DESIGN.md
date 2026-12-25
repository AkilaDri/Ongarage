# OnGarage design system (owner app is the reference)

The owner app (`apps/user`) is the standard. The garage app (`apps/garage`) follows this document from 2026-12-11; the parts and technician apps follow later. The design-scale switch and tokens are not yet in the garage app: see step 0 in `docs/garage-app-backlog.md`. Written 2026-12-09 after steps 0–3 of the design-scale work.

## Palette
- **OnGarage**: navy `#0e2a5c` (bands, active pills, nav ink), yellow `#fcd535` (accent, nav accent), blue `#1c69d4` (primary actions, links).
- **OnMart** (only while the OnMart tab is open, via `martSwap`): forest `#00482f` (band), green `#008254` (primary), lime `#9ae600` (accent), panel `#e8fdac`. Map in `apps/user/src/utils/martInk.ts`.
- Never hardcode surface or text colours: use `Colors.*`. Light is the default theme; design and screenshot in light.

## Shape, space, type (the scale)
| | Values | Notes |
|---|---|---|
| Radius | 8, 12, 16, 22, 26, pill | 2–6 stays for small shapes (dots, segments). A circle or pill keeps half its height. |
| Space (padding, margin, gap) | 4, 8, 12, 16, 20, 24, 32, 40, 48 | Nearest value, ties up. 1–3 (hairlines, nudges), negatives and values above 48 stay. |
| Type (size / line height) | 12/18, 13/20, 15/22, 17/24, 20/28, 24/32 | Every line height is 1.4× or more so Sinhala marks fit. Sizes above 26 (big numbers) stay. |

Font: Inter and Noto Sinhala Sans (`FONTS`); the UI is Sinhala, English only for proper nouns, category names and the owner bottom tabs.

## How the scale is applied
- Tokens: `apps/user/src/constants/designTokens.ts` (`RADIUS`, `SPACE`, `TYPE`). Write new styles from them.
- Run time: `packages/shared/src/theme/designScale.ts`. `themedStyles()` snaps every themed sheet after its other passes, **only** for an app that called `setDesignScale({ radii, spacing, type })` (today only the owner app, in `App.tsx`). Other apps are unaffected.
- `themedStyles()` also enlarges every text size in all apps (`facebookSize` in `theme/colors.ts`: a written 12 shows as 15). A sheet written in the type pairs above passes `{ exactType: true }` so they show as written (today: garage Home).
- Inline or un-themed styles are not reached: use `rad()`, `sp()` or the tokens there. `KEEP_SPACING` in `designScale.ts` lists styles that keep their own spacing (empty now).

## Look and feel
Soft surfaces, not outlines: `softCard()`, `softFill()`, pill buttons (`ActionButton`), icons on round discs (`GlassIcon`), navy active pills, sky/navy `headerBand()` with the page overlapping it on rounded corners. Helpers are in `packages/shared/src/ui/Glass.tsx`. Page headers follow the top-bar-layout skill; Bids is the benchmark page.

## Checks
- `npm run design-check` lists style numbers off the scale per file and whether the run-time layer reaches them (report only; `-- --strict` exits 1 when some are not reached). Run it after adding or moving styles.
- `npm run typecheck`, `npm test`, and look at the screen at 412 × 915 in light.

## Rules for changes
- Do not add a number that is off the scale; if a design really needs one, say why in the PR or commit.
- Phone first: check at 412 × 915, not a desktop window.
- Changing a shared component affects all four apps: gate any look change behind the design-scale switch until the other apps are brought in.
