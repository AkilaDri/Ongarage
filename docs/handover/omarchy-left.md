# Handover: omarchy-left

Written only by the session on this machine. Rules: [README.md](README.md). Updated 2026-12-04.

## Claimed now

**OnMart sections on top, OnGarage's bottom bar kept** (the owner asked this machine, 2026-12-04).

- `apps/user/src/App.tsx`, `components/OwnerNav.tsx`, `components/home/HomeHeader.tsx`, `screens/MartScreen.tsx`
- `apps/user/src/components/mart/MartSectionTabs.tsx` (new), `MartBandHeader.tsx`, `RequestsHeader.tsx`

## Seen on the other machine

omarchy-main has taken over the OnMart home page and OnMart's new layout (the owner confirmed the move on 2026-12-04). This session released its claim on those files.

## Done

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

Handed to omarchy-main with the OnMart home job:

- Saying on the first action that a photo is enough, after checking the request form takes one for every part.
- Only one offer tile (battery) is left: drop the tile row or add another offer (owner to decide).
- `32-owner-mart`: the open wall checks fail and the run stops there (cause not found).

Not claimed by anyone:

- The review of the completed-job record (`RecordDetailView`) is still owed to the owner.
- Links such as "විස්තර ›" and "වෙනස් කරන්න" on Requests are a lighter blue than the new card links (owner to decide).
