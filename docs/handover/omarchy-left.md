# Handover: omarchy-left

Written only by the session on this machine. Rules: [README.md](README.md). Updated 2026-12-04.

## Claimed now

**Owner app OnMart home page (Shops landing)**, claimed 2026-12-04 07:05. One item left: saying on the first action that a photo is enough (after checking the request form takes one for every part).

- `apps/user/src/screens/MartScreen.tsx`
- `apps/user/src/components/mart/MartTop.tsx`, `MartWaiting.tsx`, `ShopRow.tsx`, `ShopSheet.tsx`
- `e2e/specs/32-owner-mart.cjs`
- Shared files, only small local additions: `docs/marketplace.md`, `apps/user/CLAUDE.md`, `.claude/skills/ui-ux-principles/usage-log.md`

## Seen on the other machine

omarchy-main claims the owner app's OnChat files, including `apps/user/src/components/mart/ThreadSheet.tsx` and `ThreadDealCards.tsx`. This session leaves those alone.

## Done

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

- Only one offer tile (battery) is left: drop the tile row or add another offer (owner to decide).
- `32-owner-mart` browser spec: only the open wall checks fail and the run stops there (cause not found).
- The review of the completed-job record (`RecordDetailView`) is still owed. Not claimed.
