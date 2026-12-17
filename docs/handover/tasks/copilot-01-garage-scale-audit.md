# copilot-01: garage app design-scale audit

For: VS Code Copilot (on the owner's machine). Written by `omarchy-main`, 2026-12-16.

**Goal.** `omarchy-main` is switching the design scale on for the garage app (`setDesignScale({ radii: true, spacing: true, type: true })` in `apps/garage/src/App.tsx`, as the owner app does). The scale snaps sizes inside `themedStyles(() => ...)` automatically. It does **not** reach inline style objects, `StyleSheet.create` outside `themedStyles`, or numbers in props. Find those and make them follow the scale. **No behaviour or layout changes beyond snapping to the scale.**

**Files you may change (only these).**
- `apps/garage/src/components/ChatHeaderButton.tsx`
- `apps/garage/src/components/SosApprovalBanner.tsx`
- `apps/garage/src/components/FlyLayer.tsx`
- `apps/garage/src/components/WaitingDots.tsx`
- `apps/garage/src/screens/SOSInboxScreen.tsx`
- `apps/garage/src/screens/SOSDispatchScreen.tsx`
- `apps/garage/src/screens/PartsScreen.tsx`

Do **not** touch `App.tsx`, `constants/`, `components/home/`, `components/mart/`, `context/`, or anything in `packages/shared` or the other apps (another session owns them).

**The scale** (from `DESIGN.md` and `packages/shared/src/theme/designScale.ts`): radius 8, 12, 16, 22, 26 or pill; spacing 4, 8, 12, 16, 20, 24, 32, 40, 48; type 12/18, 13/20, 15/22, 17/24, 20/28, 24/32 (size/line height).

**Do.**
1. Wrap any `StyleSheet.create` in these files in `themedStyles(() => StyleSheet.create({...}))`, imported from `@ongarage/shared`.
2. For an inline style or prop number outside `themedStyles`, use `sp(n)` (spacing) and `rad(n)` (radius) from `@ongarage/shared`.
3. Replace hard-coded surface or text hex colours with `Colors.*` (keep white text on fixed-colour gradients or pins).
4. Every pressable needs an `accessibilityLabel` (English; e2e specs click by it). Keep existing labels unchanged.
5. UI text stays Sinhala. Never add `Alert.alert`.

**Check.** `npm run typecheck` from the repo root passes. Do not run e2e. Do not commit; leave the changes in the working tree.

**Report.** In your own handover note (create `docs/handover/copilot.md` with the headings used in the other notes): files changed, what was snapped, anything you left and why.
