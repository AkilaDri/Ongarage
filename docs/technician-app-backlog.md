# Technician app backlog

Changes waiting for `apps/tech`. Read this before starting work there.

## SOS: match the owner and garage apps (noted 2026-12-26)

The SOS flow was brought into line between the owner and garage apps (see [sos-flow-audit-fixes.md](sos-flow-audit-fixes.md) and [marketplace.md](marketplace.md)). The technician route was left for later.

- [ ] **Setting off.** The owner can cancel free until the technician sets off. The technician app must report that moment (accepting the job, then starting to travel).
- [ ] **Owner cancels.** Show it to the technician: free before setting off; the call-out fee after. Decide who records the money received, the technician or the garage. Today the garage screen shows only an "inbox" button while it is following the technician app.
- [ ] **"I cannot come".** Offer it until "arrived", with the same reasons as the garage app. The owner pays nothing and can search again.
- [ ] **Price.** Inspect first, then send that exact price for the owner to approve; a changed price is approved again. There is no price step in the technician app.
- [ ] **Parts.** The part goes inside the price (`SosPrice.part`): own stock, OnMart shop (ordered on approval, `marketplace/sosParts.ts`) or bought by the customer. There is no part step in the technician app.
- [ ] **What the owner told.** Show the owner's note, voice message and photos.
- [ ] **No repair needed**, the closing code and the payment record (part payment allowed): check each against the garage app.
- [ ] **Step names** from `SOS_STEP_NAMES` (`marketplace/sosSteps.ts`).
- [ ] **After arrival, three choices** (fix here, take to the garage, cannot do it), the part inside the price, and the four ways to move the vehicle: see [sos-outcomes-plan.md](sos-outcomes-plan.md). "Take to the garage" shows only when the job came through a garage (`canTakeVehicleIn` in `marketplace/sosMove.ts`); a mobile technician working alone gets the other two choices. Until then technician-app jobs keep today's flow.
