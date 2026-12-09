# left-03: garage profile, details / media / reviews tabs

For: `omarchy-left`. Written by `omarchy-main`, 2026-12-09. **Pull first**: the profile was split into `apps/user/src/components/garageProfile/` (a refactor, no visible change).

**Goal.** Bring the three secondary tabs of the garage profile to the same quality as the rest of the owner app.

**Files (yours).** `garageProfile/InfoTab.tsx` (තොරතුරු), `MediaTab.tsx` (මාධ්‍ය), `ReviewsTab.tsx` (සමාලෝචන), and `components/mart/ShopSheet.tsx` (uses the same `garageProfile/styles.ts`; keep it consistent). Do not edit `GarageReviewsSheet.tsx`, `ProfileHeader.tsx`, `OverviewTab.tsx` (main is changing them). Changing `styles.ts`: only add new keys, do not alter existing ones.

**Do.**
1. Section headings: replace the emoji headings with the app's line icons (or plain headings where no icon fits). Same in `ShopSheet`.
2. Info tab will also receive facilities, staff, brands, vehicle types, fees and contact moved from the overview by main: the order is hours, fees, certificates, vehicle types, brands (labelled row), facilities, staff, contact. Main will do the move; you only style them once it is pushed.
3. Empty states for every list (no photos, no videos, no reviews, no certificates, no staff): say what is missing and what to do next (ui-ux-principles C14).
4. Media tab: photos and reels at one consistent size; tap behaviour as today unless unclear (ask).

**Follow.** `ui-ux-principles` (benchmark Bids tab), Sinhala UI, theming via `Colors` and `themedStyles`, 44 px targets.

**Check.** 412 × 915, light theme, each tab; the OnMart shop profile; `npm run typecheck`.

**Report.** In `docs/handover/omarchy-left.md`.
