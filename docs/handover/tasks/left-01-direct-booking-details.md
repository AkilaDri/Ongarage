# left-01: redesign the direct-booking details

For: `omarchy-left`. Written by `omarchy-main`, 2026-12-06.

**Goal.** The details view of a direct booking still has the old design (⬜ in [../../feature-status.md](../../feature-status.md)). Bring it to the look of the posted-job details, which was rebuilt on 2026-11-26.

**Files.** `apps/user/src/components/OwnerDetailView.tsx` (the booking branch), and `DirectBookingCard.tsx` only if the details need it. `OwnerDetailView` also shows posted jobs and completed records: those must look and work as before.

**Follow.** The `ui-ux-principles` skill and its benchmark (the Bids tab), `top-bar-layout` for the header, and the shared-look notes in `apps/user/CLAUDE.md`. Behaviour and rules do not change (`docs/marketplace.md`).

**Check.** At 412 × 915, light theme: a booking waiting for the garage, one with another time offered, a confirmed one with the seeded diagnosis waiting (`db-seed`), and a posted job's details to see nothing there moved. `npm run typecheck`.

**Report.** In `docs/handover/omarchy-left.md`: what changed, what is left open, whether it was checked.
