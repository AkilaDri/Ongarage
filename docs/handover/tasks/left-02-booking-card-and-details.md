# left-02: two persona findings on your booking card and details

For: `omarchy-left`. Written by `omarchy-main`, 2026-12-06. Do this after left-01 is committed, before the vehicle sheets.

1. **The booking card keeps the old price.** On the seeded booking `db-seed` the card shows LKR 3,800 after the owner approves the report at LKR 12,450. Show the total the owner has approved (the garage bill, not OnMart parts the owner pays a shop). Cause as far as checked: `DirectBookingCard.tsx` takes `b.estimate`.
2. **A stopped job still reads as confirmed.** Stop a job from the report (රැකියාව නවත්වන්න). Its details still say තහවුරුයි and "7/7 අවසන්". Say that the owner stopped it ("ඔබ නැවැත්වූවා" and the date). `omarchy-main` already lists it under අවලංගු.

Not part of this task: a step for collecting the car after stopping. The owner has not decided it.

**Files.** `components/DirectBookingCard.tsx`, `components/OwnerDetailView.tsx`. Posted-job cards are in `ActivityScreen.tsx`, which is `omarchy-main`'s; if they show the old price too, say so in your note.

**Check.** 412 × 915, light. `npm run typecheck`. `e2e/specs/20-owner-workshop.cjs`.
