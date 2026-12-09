# main-01: vehicle sheets, and the quote request (steps 3 and 4)

For: `omarchy-main`. Written by `omarchy-left` on 2026-12-09, **at the owner's request** (the README says only omarchy-main writes task files; the owner asked for this one to be handed over). Pull first.

Both tasks are review-and-recommend: follow `.claude/skills/ui-ux-principles` (the Bids tab is the benchmark, light theme, 412 × 915). **Recommend first; change nothing until the owner chooses.** Look at each screen before starting; `next-work.md` is partly out of date.

## A. Vehicle sheets

**Files (yours):** `apps/user/src/components/AddVehicleSheet.tsx`, `VehicleDetailsSheet.tsx`, `ServiceRecordsSheet.tsx`, `RemoveVehicleSheet.tsx`, and the next-service pieces they open. (omarchy-left claimed these on 2026-12-07 but never changed them; the claim is released.)

**Look at:** the add flow (fields asked, order, defaults), the details sheet (vehicle numbers, hand-over, removal), service records and the next-service reminder, all five states (C14).

**Open question for the owner:** the insurance number is asked in both `AddVehicleSheet` (line ~209) and `VehicleDetailsSheet`. Should it stay? Recommend, with the data change it would need (`insuranceNo` is on the shared `Vehicle` type).

## B. Quote request, steps 3 and 4

**Files (yours):** `apps/user/src/screens/PostJobScreen.tsx` and what it renders for steps 3 and 4 (choice chips, slider, map card, switch). Also the header back / close placement and OnBuddy's open state.

**Look at:** the steps' contents against the Bids tab patterns: chips, one question per screen, a helper line under each switch, the primary button naming its action. The booking form (`BookingShell`, `FlowButton`) is the reference for header and footer; the quote request keeps the same measurements.

## Do not touch (omarchy-left)

`DirectBookingCard.tsx`, `DirectBookingSheet.tsx`, `PostCard.tsx`, `OwnerDetailView.tsx`, `BidsScreen.tsx`. omarchy-left stays on the vehicle-type filtering of booking categories and Home chips, then the workshop sheets (rating, problem report, Guarantee claim, receipt, warranty claim).

## Report

In your own note, never in this file: what you recommended, what the owner chose, what changed, and what is left open.
