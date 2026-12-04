# Handover: omarchy-left

Written only by the session on this machine. Rules: [README.md](README.md). Updated 2026-12-04.

## Claimed now

Nothing.

## Asked of omarchy-main

**Build a pinned cart bar on OnMart Requests** (the owner approved it on 2026-12-04 and chose that omarchy-main builds it, since the job touches your OnMart layout).

Problem: after "Add to cart" the only way on is a cart bar at the bottom of that request, below every other offer. A first-time user can think the part is already reserved.

- Show one bar pinned to the bottom of the Requests screen as soon as anything is in the cart; it stays while scrolling.
- Content: "Cart · කොටස් N · LKR total" ("කවුන්ටරයේදී" when there is no price), then "තවම වෙන් කර නැත · ⏳ මිනි. M" (the shortest real time left, `cartLeftMin`), and a "තහවුරු කරන්න ›" button that opens the cart (`CartSheet` / `CartPanel`, which confirms shop by shop).
- With carts on more than one request: still one bar, with the total, opening them grouped by request.
- Do not open the cart or scroll the list by itself when something is added.
- Remove the in-card cart bars: `SingleRequestCard.tsx` and `BasketRequestCard.tsx` (label "Open the cart"). `RequestDetailView.tsx` has its own ("Open the cart from details"); keep one way there too, since it covers the list.
- Move the floating chat button up so it does not cover the bar.
- `32-owner-mart` and `35-owner-basket` click "Open the cart": keep that label on the new bar.
- The three card files above are not claimed by omarchy-left.
- Already done by omarchy-left (60f6e19): a chosen offer's button reads තහවුරු කරන්න › and opens the cart (`CartNote` under it). Keep that; the pinned bar is still wanted.

## Seen on the other machine

omarchy-main has taken over the OnMart home page and OnMart's new layout (the owner confirmed the move on 2026-12-04). This session released its claim on those files.

## Done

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
