# Handover: omarchy-left

Written only by the session on this machine. Rules: [README.md](README.md). Updated 2026-12-06.

## Claimed now

2026-12-20 omarchy-left (garage Phase 2, slices A and B): `apps/garage/src/components/WorkshopPanel.tsx` (warranty-claim answer buttons, 24 h note), `components/InPersonSheet.tsx` (new), `components/BookingActions.tsx` (stays jobs record extra work agreed in person), `screens/JobFeedScreen.tsx` (red claim banner, opens the job), `context/GarageContext.tsx` (`answerWarrantyClaim`, `agreeExtraInPerson`), `constants/mockData.ts` (demo open claim on job e1). Not typechecked, not seen on a phone.

2026-12-20 omarchy-left (garage Bento port, re-check + Phase 0/1): changed `apps/garage/src/constants/homeLayout.ts` (level, team, cust tiles now open Reviews, Team, Customers), `types.ts` (optional `sosVehicleIds`), `context/GarageContext.tsx` (`setSosVehicles`), `screens/SOSInboxScreen.tsx` (vehicle choice kept in the profile). Owner decisions 2026-12-20: commission line shows 5% for now (not final); My Shop stays a link to the OnMart Shop app plus the sell-parts switch; On Feed for garages = answer through chat only; Guarantee deductible set aside; profile publishing goes live at once. The call-out fee stays read-only (owner-app rule: platform sets it, Rs. 250 per km when the radius widens), so the mock-up's garage-set fee is not built. Not typechecked, not seen on a phone. Next phases per `docs/garage-home-variations/port-gap-analysis.md`.

2026-12-09 (tow, `020b202`): towing is matched on the vehicle kind (`TowOperator.carries`, `towGroupOf`). **For the garage-app step (owner decision):** SOS has the same gap and is left for it: `BREAKDOWN_TYPES` is one list for every vehicle, and SOS responders are not filtered by the kind of vehicle (needs the garage's served vehicle types first, then `vehicleGroup` on the owner side). Not seen on screen: tow bids for a bike, tow steps 3 to 5 (en-route cancel card, tracking, QR, rating).

2026-12-09 (Account tab): omarchy-left changed `screens/ProfileScreen.tsx` and `components/AddVehicleSheet.tsx` (payment row wording, language row only changes by its chips, emergency-contact sheet with labels and a rule line, one add-vehicle chip with the code route inside the add sheet, headings 16 px). Not yet reviewed: `PayReliabilityCard`, `AppSettingsSheet`, `EditProfileScreen`, `ServiceRecordsSheet`, saved-garages sheet.

2026-12-09 (latest): owner decided EV charging and fuel stations are not in the app for now. omarchy-left removed categories '13' and '16' from the car list in `packages/shared/src/constants/vehicles.ts` (the screens, `PlaceSheet`, `EvBookingSheet` and contexts stay in the code, unused by the menus). `ServiceBrowseScreen.tsx` (main's) was not touched; its place-mode code is now unreachable until they come back.

2026-12-09 (late): omarchy-left works on the warranty claim and the "something came back" flow (`components/workshop/WarrantySheet.tsx`, `ReceiptSheet.tsx`, `GuaranteeSheet.tsx`, `WorkshopTracker.tsx`, `ChatJobCards.tsx`). Released to omarchy-main: SOS flow and search / category browse, see [tasks/main-02-sos-search-browse.md](tasks/main-02-sos-search-browse.md).

2026-12-09 (later): omarchy-left works on the vehicle-type filtering of booking categories and Home chips (`DirectBookingSheet.tsx`, `HomeServices.tsx`, `HomeScreen.tsx` job chips) and the workshop sheets in `components/workshop/`. Released to omarchy-main: the vehicle sheets and the quote request, see [tasks/main-01-vehicle-sheets-and-quote-request.md](tasks/main-01-vehicle-sheets-and-quote-request.md).
2026-12-09 (owner asked to split the Activity card work with omarchy-main):
- **omarchy-left (this machine):** items 4, 7, 8, 9 of the Activity list-card review. Files: `apps/user/src/components/DirectBookingCard.tsx`, `apps/user/src/components/PostCard.tsx`, `apps/user/src/components/OwnerDetailView.tsx` (cancel moves into the booking details with a confirm), `apps/user/src/components/workshop/WorkshopTracker.tsx` only if the Rate chip needs it.
- **Proposed for omarchy-main (owner to confirm there):** item 6 (a plain count label above each Activity list: "ඔබ තීරණය කළ යුතු N ක් · ඉතිරි M ක් ගරාජය සමඟ", 13px semi-bold muted, as on Bids) in `apps/user/src/screens/ActivityScreen.tsx` only. Then the garage profile sheet (`GarageReviewsSheet`, the garage profile in `components/`), which this machine will not touch.
- Context: commit `e64517d` already gave `DirectBookingCard` the Bids card frame, the amber/red countdown chip and standard buttons. Pull first.

## For omarchy-main: persona request to create

2026-12-09. `persona-testing/` is git-ignored, so this request could not be committed. Please save the text below as `persona-testing/requests/2026-12-09-home-activity-r1.md` on your machine (status: ready). Code: pushed up to `88ee08f`.

````markdown
---
id: 2026-12-09-home-activity-r1
status: ready
written: 2026-12-09
app: owner (http://localhost:8091)
code: 88ee08f
---

# Home below the header, and Activity booking cards

## What changed
Home now has a vehicle card under the header (next service, time or distance left, spend this year, last service). The service tiles put the one that is due first. The garage rows show six cards then a "see all" card, with pill chips ("ඉහළ ශ්‍රේණිය", "ඉක්මන් පිළිතුරු") above the nearby row. The offers sit below the garages. In Activity, a booking you sent has the same card as the other Activity cards, an amber (red under an hour) countdown while the garage answers, a green price, and an amber edge when something waits for you. Cancelling a waiting request is now inside the booking details and asks first.

## How to reach it
Home is the first tab. Activity is the bottom bar. To get a waiting booking: Home, "Book the service", All garages, open a garage, "වෙන් කරන්න", and fill the six steps.

## Tasks
1. Your car is due for a service. Find out how soon and book it.
2. Find a garage close to you that is open now, and save it for later.
3. You sent a booking and changed your mind. Cancel it.
4. A garage proposed a different time. Decide.
5. Find out how much you spent on your car this year.

## Questions we want answered
- Is the vehicle card's "next service" line understood without help?
- Can you tell which Activity card is waiting for you, and which is only waiting for the garage?
- Is it clear what happens to a booking you cancel?

## Personas
All five. The cancel and proposed-time tasks matter most for the careful and the impatient owners.

## Out of scope / already known
- Demo data only; the simulated garage answers after a few seconds.
- The count label above the Activity lists is being added from the other machine.
- The waiting and proposed card states, the cancel confirm, the green price and the Rate chip were not checked on screen by the author.

## Outcome
````

## Seen on the other machine

omarchy-main has taken over the OnMart home page and OnMart's new layout (the owner confirmed the move on 2026-12-04). This session released its claim on those files.

## Done

- 2026-12-07, OpenBot round 2 (OnMart part request), F1, F2, F3, F6 fixed, code NOT committed, typecheck passes: F1 adding a part from the summary keeps "සාරාංශයට ආපසු" (`EnquirySheet.tsx`, `addPart` no longer clears `fromSummary`); F2 the fold row shows the type on its own line, so a long name is cut, not the type; F3 a friend's car has no plate: `otherVehicle` plate is empty, shared `VehicleLine` skips an empty plate box (small shared change), and the card and request text drop the empty plate; F6 one wording: "ඕනෑම වර්ගයක්" for Any, "ඉල්ලීම් කාලය" for the request's time, "වෙළඳසැල් Nක" for shop counts. Not seen in the browser yet. F4 and F5 still for the owner.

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

## For omarchy-main: OnMart part request flow (recommendation, not built)

Written 2026-12-07 at the owner's request. Nothing in `components/mart/**`, `EnquirySheet` or `packages/shared` was changed. Please take it into your task list; the owner decides the open questions below.

**Problem (owner's screenshots 17–19).**
1. Step 1 forces the owner's saved car. A person ordering for a friend's or family member's vehicle cannot enter brand and model, so they cannot order or get a code.
2. Step 2 mixes the fields in the wrong order: name, then photo or voice, then quantity, part number, details. The owner wants: name, part number, photo or voice, details for the shop, type, quantity last.
3. The type is chosen once for the whole request (step 3), so one request cannot mix Genuine and Reconditioned parts.

**Recommendation.**
1. **Whose vehicle?** At the top of the first step: "My vehicle" (default, the saved car chips) or "Another vehicle", which opens brand, model, year, and optional number plate, chassis and engine number (the form should say chassis helps shops most). The data model already allows this: `PartVehicle` has `make`, `model`, `year`, `chassisNo`, `engineNo`, with `name` and `plate` free text. Show that the owner's own car is not stored as "another".
2. **One step for parts.** Each part is a card in the owner's order: name (chips plus free text), part number, photo and voice note, details for the shop, type, quantity last. The four types are the labels on the owner's screenshot 3: "Original" (`Genuine`), "OEM / Aftermarket" (`OEM`), "Reconditioned" (`Recon`), "Any" (`GarageChoice`). No new enum. Each card carries its own `partType`, which `PartBrief` already has.
3. **Several parts.** "+ Add another part" under the open card. A finished card folds to one line (name · type · quantity · edit); one card is open at a time.
4. **Drop the separate kind step.** Audience and place move to the last step with the time. Steps become: parts and vehicle; where and when; summary.
5. **Continue is on only when each part has a name or a photo.** A missing name is shown on that card, not as a banner at the bottom.

**Principles** (core set): C2 less is more; C3 recognition over recall (all four types visible); C11 progress (four steps down to three); C14 partial and error states; UX 35 minimise input; UX 89 sensible defaults; UX 90 say where the error is.

**Open questions for the owner.**
- A new part defaults to "Any", as now (recommended), or the owner chooses each time?
- Should one request be able to mix parts for two vehicles? Recommended: no; a second request for the other car.
- Quantity last after type (as built here), or type after quantity?

**Ownership.** `components/mart/**`, `EnquirySheet` and `MartContext` are omarchy-main's. `PartBriefForm` (shared) needs only small, optional additions.

## Left open

- Left-01: on a confirmed booking the status chip is amber, which reads like a warning; a green confirmed chip would be clearer (owner to decide). The requested and proposed states still need a screen check.
Handed to omarchy-main with the OnMart home job:

- Saying on the first action that a photo is enough, after checking the request form takes one for every part.
- Only one offer tile (battery) is left: drop the tile row or add another offer (owner to decide).
- `32-owner-mart`: the open wall checks fail and the run stops there (cause not found).

Not claimed by anyone:

- The review of the completed-job record (`RecordDetailView`) is still owed to the owner.
- Links such as "විස්තර ›" and "වෙනස් කරන්න" on Requests are a lighter blue than the new card links (owner to decide).

- 2026-12-20, garage Phase 3 Schedule: new `apps/garage/src/components/DayPlanner.tsx` (six-day strip, day/week toggle, hourly rows, free-hour "add booking" stub) shown above the list on `ScheduleScreen.tsx`'s upcoming tab. Money screen (`GarageActivityView.tsx`) is committed. Not typechecked or seen on a phone.

- 2026-12-20, garage slice D: `NewBookingSheet.tsx` (walk-in booking via `addWalkIn` in GarageContext, opened from a free hour in DayPlanner) and `AssignSheet.tsx` (assign a mechanic via the existing `assignTech`, a chip on each non-SOS Schedule card). Not typechecked or seen on a phone.

- 2026-12-20, garage Team screen: skills tags, current job, unassigned-jobs list (opens AssignSheet), working add-member sheet (`TeamScreen.tsx`, optional `skills` on TeamMember). Also fixed softFill() spreads in NewBookingSheet/AssignSheet/ScheduleScreen. Not typechecked.

- 2026-12-20, garage Customers screen: All/Regular tabs, tappable rows opening a customer sheet (call, job history, book via NewBookingSheet with prefill). Garage typecheck clean.

- 2026-12-20, garage slice F: `CancelQuoteSheet.tsx` lists linked part jobs the owner cancelled free (part not reserved or bought) and tells the garage not to charge them. Typecheck clean.

- 2026-12-20, garage Phase 6a Offers: working offers and packages (create sheet, switches, long-press delete) in `OffersScreen.tsx`; state in GarageContext (`offers`, `packages`, session only); optional types GarageOffer/ServicePackage in the garage app. Typecheck clean.

- 2026-12-20, garage Phase 6b profile publishing: `ProfilePublishSheet.tsx` (per-day hours, vehicle types, publish switch; row in the garage profile settings), optional profile fields weekHours/vehicleTypes/published, `updateProfile` in GarageContext, `constants/profileOptions.ts`. Session only. Typecheck clean.

- 2026-12-20, garage Phase 8: Settings gets a Home-layout row (opens Home in edit mode) and the dimmed profile-edit row now opens the garage profile; `useHomeNav` + `goTo` added to HomeNavContext. Help screen unchanged (already built; support phone is still a placeholder). Typecheck clean.

- 2026-12-20, garage Phase 7 (OnMart sync, option 1 started): `components/mart/PinnedCart.tsx` ported and mounted in the garage `MartScreen.tsx`. Still to bring over: baskets, checkout (PartCheckout, PartDestination), order cards. See docs/garage-home-variations/onmart-sync-list.md. Typecheck clean.

- 2026-12-20: updated docs/feature-status.md (garage section) and docs/garage-app-backlog.md (status table).

- 2026-12-20, slice C: `rejectOwnerPart` in garage PartsContext + wrong-part buttons in `OwnerPartsSheet.tsx` (garage-local; nothing moved to shared). Typecheck clean.

- 2026-12-20, garage Jobs (mock-up tabs, small adjustment): counts on the ලංසු රැකියා and Lost pills, visible category chip row above the new jobs in `JobFeedScreen.tsx`. Band unchanged.

## 2026-12-20 omarchy-left
SOS review fixes 1, 4, 6 in apps/garage: arrived step emphasis (estimate is the filled button), accept pill reads "පිළිගන්න" with the age as a grey line, reasons under disabled accept / complete buttons. Files: SOSDispatchScreen, SOSInboxScreen, components/sos/SosRequestCard, SosRequestDetail. Not pushed yet.

2026-12-20 omarchy-left: SOS fix 2 (declined estimate): Dispatch.estimateDeclined, simulated 25% decline in sendSosEstimate, declined view + finish-with-call-out-fee / resend buttons in SOSDispatchScreen. Not pushed.

2026-12-20 omarchy-left: SOS fix 3 owner-cancelled card (Dispatch.ownerCancelled, simulated 15% while enroute, call-out fee booked). Not pushed.
