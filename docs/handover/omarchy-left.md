# Handover: omarchy-left

Written only by the session on this machine. Rules: [README.md](README.md). Updated 2026-12-06.

## Claimed now

2026-12-07: task area 2, vehicle sheets: `apps/user/src/components/AddVehicleSheet.tsx`, `VehicleDetailsSheet.tsx`, `ServiceRecordsSheet.tsx`, `RemoveVehicleSheet.tsx`. Nothing is changed yet.

## Seen on the other machine

omarchy-main has taken over the OnMart home page and OnMart's new layout (the owner confirmed the move on 2026-12-04). This session released its claim on those files.

## Done

- 2026-12-07, left-02 committed (`feat(user): booking card approved total, stopped job wording`), claim released. Merged with origin/main first (no conflict in `WorkshopTracker.tsx`; both changes kept). Typecheck passes; `20-owner-workshop` 14 of 14; `21-owner-history` 13 of 13. The booking branch's stopped line and the card's approved total are still not seen on screen.

- 2026-12-07, left-02 (booking card and stopped-job details), code NOT committed, awaiting the owner's look: (1) `DirectBookingCard.tsx` shows the approved total (`workshopBill` once a decision or handover exists) on the card's price and under the confirmed line, instead of the estimate. (2) `OwnerDetailView.tsx` booking branch: a stopped job says "ඔබ නැවැත්වූවා · date" in place of තහවුරුයි. (3) `workshop/WorkshopTracker.tsx` (added to the claim): under a stopped job the step line reads "වාහනය රැගෙන යන්න" while not collected, and no step line once collected. Typecheck passes. `20-owner-workshop` 14 of 14, `21-owner-history` 13 of 13. Seen at 412 × 915, light: a stopped posted job's details show "පියවර 7/7 · වාහනය රැගෙන යන්න". NOT seen: the booking branch's stopped line and the approved total on the card (the stop on the seeded direct booking could not be reached by script). Activity's posted-job card (omarchy-main's `ActivityScreen.tsx`) was not changed.

- 2026-12-06, left-01 check (owner's decisions): the confirmed booking's chip is green now (`TimeChip settled`, the posted job's completed-tag colours); amber stays for waiting, red under an hour. Typecheck passes. `20-owner-workshop` passes 13 of 13. Posted job details (Bids → Mechanical details) look as before at 412 × 915, light. NOT checked: a requested booking, a proposed time, a declined or cancelled booking. The direct-booking form could not be finished by script: the description text went into the page's "Search text" box, not the description field (`DirectBookingSheet.tsx`, not changed). The code is not committed until the owner says.

- 2026-12-06: task left-01, direct-booking details (`OwnerDetailView.tsx`, booking branch only; `DirectBookingCard.tsx` not changed). The booking details now follow the posted-job details: the subject card (category photo, service, chat at the right, the request in the soft box, vehicle, BKG tag), a status chip, the garage as a bid card (photo or icon, rating, estimate, when, service place, address, phone), the proposed time as a warning card, the map as a round card, then the workshop, completed record and sent photos / voice notes in one card. Old timing row and helper removed. Typecheck passes. Checked at 412 × 915 in light theme on the seeded confirmed booking (Speed Works Garage, diagnosis waiting): the top and bottom of the page look right. Not checked on screen: the requested and proposed states, and a posted job's details (its branch was not edited, but not screenshotted either). Not committed: the code change (owner asked to decide).

- 2026-12-04: bought order details laid out like the completed job report (`OrderDetailView.tsx`, new `BoughtOrderBody.tsx`). Not type-checked.

- Orders completed: no kind chips, card spaced as Activity's; three demo bought parts seeded in the owner `MartContext` (they also count in Activity's totals). Not type-checked or spec-tested.

- OnMart Orders completed has the total spending card; Activity's card moved to `components/SpendCard.tsx`. Not type-checked.

- OnMart header: no greeting, sections as pill tabs, `UnderTabs` for Received / Pending / Expired and the order states, chips on the page. Shared `SegmentTabs` got optional `fit` and item `a11y`. Not type-checked or spec-tested (the owner asked to wait).

- Owner OnMart: OnGarage's bottom bar stays inside it; section tabs on top (`MartSectionTabs`), `OwnerMartNav` removed. Not type-checked or browser-tested yet (the owner asked to wait); specs that use OnMart's old bar may need updating.

- Pinned cart bar on OnMart Requests (`PinnedCart.tsx`), built here: do not build it again. Also touched `MartScreen.tsx`, both request cards, `App.tsx` and `utils/chatDock.ts` (`chatLift`). `35-owner-basket` passes; `32-owner-mart` fails only its wall checks, as before.
- Not done: the same bar on the Requests map and details views.

- Cart step on the offer cards: the added button confirms and opens the cart, with a not-reserved line and a remove link. `35-owner-basket` passes.

- Offer cards on Bids and Requests: details reads "විස්තර ›" (`BidsScreen.tsx`, `SingleRequestCard.tsx`, `BasketRequestCard.tsx`); Requests link colour matched to Bids. Nothing from this stays claimed.
- Offer cards on Bids and OnMart Requests: only accept is a button, details and directions are links; `benchmark-bids.md` updated. `BidsScreen.tsx` and the request files released.
- For omarchy-main: the two stale part request checks in `32-owner-mart` now match the new titles and pass.
- OnMart Requests, Received tab: each request is drawn as Bids draws a job (flat block, thick grey band between), in `SingleRequestCard.tsx` and `BasketRequestCard.tsx`. Claim released.
- OnMart home made to read like OnGarage Home: its section titles and spacing, shop cards like garage cards with demo photos, free delivery moved to the shop page.
- One offers section with kits / deals chips; the wall, kit and all-deals offer tiles removed in the owner app.
- No shop list at the end of the page: one button opens the full list with sorting, distance and stock.
- Nearby cards show reply time while sorted by fast replies.
- Waiting rows (garage job parts, shop answers) under the action card.
- Fixed unreadable selected filter chips.

## Left open

- Left-01: on a confirmed booking the status chip is amber, which reads like a warning; a green confirmed chip would be clearer (owner to decide). The requested and proposed states still need a screen check.
Handed to omarchy-main with the OnMart home job:

- Saying on the first action that a photo is enough, after checking the request form takes one for every part.
- Only one offer tile (battery) is left: drop the tile row or add another offer (owner to decide).
- `32-owner-mart`: the open wall checks fail and the run stops there (cause not found).

Not claimed by anyone:

- The review of the completed-job record (`RecordDetailView`) is still owed to the owner.
- Links such as "විස්තර ›" and "වෙනස් කරන්න" on Requests are a lighter blue than the new card links (owner to decide).
