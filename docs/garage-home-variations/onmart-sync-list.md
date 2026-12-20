# OnMart: garage copy against the owner app (2026-12-20)

Read-only comparison; no code changed. Owner files: `apps/user/src/components/mart`, `screens/MartScreen.tsx`, `context/MartContext.tsx`. Garage copies: the same paths under `apps/garage`.

## Size
- `MartScreen.tsx`: owner 1,459 lines, garage 933. `MartContext.tsx`: owner 1,031, garage 785.
- 20 files exist in both and differ (largest: MartScreen, ShopSheet, WallFeed, EnquirySheet, OrdersList, ShopRow, CartSheet, ReserveSheet, CounterSheet). Part of every difference is the garage's own palette and adapters, so line counts overstate the gap.
- 34 owner files have no garage copy. 8 garage files have no owner copy (MartLanding, MartPageHeader, MartTopTabs, martPalette, RequestCard, BatchCompare, EditPostSheet, FeedRecordSheet): the garage's own landing and headers.

## Owner features the garage copy lacks (checked by name)
| Feature | Owner files | In garage |
|---|---|---|
| Multi-part baskets | BasketRequestCard, BasketSheet | basket words in 6 files, no card or sheet |
| Pinned cart bar above the tabs | PinnedCart | none |
| Checkout asking where each part goes | PartCheckout, PartDestination | none |
| Orders: pickup cards, details, records, status | OrderPickupCard, OrderDetailView, OrderRecordCard, BoughtOrderBody, orderStatus, TransferStep | only OrdersList (471 lines differ) |
| Requests page header, map, reach panel | RequestsHeader, RequestsMap, ReachPanel, RangeSlider, AudienceRange | RequestsMap and ReachPanel partly |
| On Feed post sheet and rules | FeedPostSheet, FeedRules, FeedChatNote | none (garage has EditPostSheet, FeedRecordSheet) |
| Request details page | RequestDetailView, SingleRequestCard | RequestCard instead |
| Owner-only | JobPartsToBuy, VehicleSection, PartBuddy | not wanted (owner buys for a job) |

## Decision needed before any copying
The repo rule says to change the owner OnMart and its garage copy together, but the garage copy was deliberately re-skinned (forest palette, own landing) in 715a850. Options:
1. Bring over the buying flow only (baskets, pinned cart, checkout, order cards): about 15 files, then check each against the garage's adapters.
2. Bring over everything the owner has except the owner-only files: about 30 files, large.
3. Leave the garage copy as it is until the owner's OnMart settles.
