# main-02: SOS flow, and search / category browse

For: `omarchy-main`. Written by `omarchy-left` on 2026-12-09, **at the owner's request** (the owner asked for remaining work to be handed to this machine). Pull first. main-01 is done; thank you.

Both tasks are review-and-recommend: follow `.claude/skills/ui-ux-principles` (the Bids tab is the benchmark, light theme, 412 × 915). **Recommend first; change nothing until the owner chooses.** Look at each screen before starting.

## A. SOS flow (11 steps, never reviewed)

**Files (yours):** `apps/user/src/screens/SOSFlowScreen.tsx`, `SOSMapPickerScreen.tsx`, and the tow screens in `apps/user/src/screens/tow/` (check what is there).

**Look at:** each of the 11 steps (confirm, consent, searching with radius and call-out-fee growth, bids, accepted, tracking, arrived, repairing, completion notice, QR scan with the code, rating). It is rare but costly when it fails, so look hardest at: what the owner must decide under stress (C8 interrupt only when needed, C9 confirm only the costly), the call-out-fee and cancellation rules shown before commitment (C10), the five states of the searching and tracking screens (C14), and the end (C12 peak-end, the rating).
The rating step is meant to look like the workshop `RatingSheet` (see `components/workshop/RatingSheet.tsx`, changed 2026-12-09, `ab66318`): keep them the same.

## B. Search and category browse

**Files (yours):** `apps/user/src/screens/ServiceBrowseScreen.tsx` and the full-screen search in `apps/user/src/components/home/HomeSearch.tsx` (only the search sheet part; omarchy-left changed the animated hint at the top of that file on 2026-12-09, `4a3f5f1`, keep it).

**Look at:** the three-state bottom sheet (peek / collapsed / expanded; see `apps/user/CLAUDE.md` about `settle()`), the garage list cards against Home's, the empty and no-result states (C14), and whether results follow the active vehicle's kind (`categoriesForVehicle`).

## Do not touch (omarchy-left)

`components/workshop/*` (all workshop sheets), `DirectBookingCard.tsx`, `DirectBookingSheet.tsx`, `PostCard.tsx`, `OwnerDetailView.tsx`, `BidsScreen.tsx`, `ChatJobCards.tsx`. omarchy-left stays on the warranty claim and the "something came back" flow.

## Report

In your own note, never in this file: what you recommended, what the owner chose, what changed, and what is left open.
