# Garage app: backlog and working instructions

Read this and [../DESIGN.md](../DESIGN.md) before changing `apps/garage`. Written 2026-12-11 from the owner's instructions and decisions made while building the owner app: this file's earlier entries, [marketplace.md](marketplace.md), [feature-status.md](feature-status.md), the handover notes, the usage log, and conversations from 2026-12-02 on (older ones only as far as the documents record them). Technician-app work is included only where the two share a flow.

## Status, 2026-12-20 (omarchy-left)

Built in code and typechecked, **not yet seen on a phone** (Expo Go has not connected). Details: [garage-home-variations/port-gap-analysis.md](garage-home-variations/port-gap-analysis.md) and [feature-status.md](feature-status.md).

| Item | State |
|---|---|
| B1 formal estimate | Built (`EstimateSheet`, 2026-12-17); free-cancel note on the cancel sheet added 2026-12-20 |
| B2 new payment date | Built (`NewDateSheet`, `NewDateRow`); earlier balance at the next handover not checked |
| B3 row 2, in-person items | Built 2026-12-20 (`InPersonSheet`) |
| B3 row 3, warranty claim | Reply built 2026-12-20; the Guarantee deductible is set aside by the owner |
| B3 row 4, part check right or wrong | Built 2026-12-20 in the garage's own `PartsContext` (`rejectOwnerPart`, `OwnerPartsSheet`): right, or wrong with a reason from `MART_RETURN_REASONS`; handover keeps waiting. No move to shared was needed: the owner app keeps its own `partChecks` and the two are not linked. `neededBy` not sent yet |
| B3 rows 1, 5, 6, 7, 8, 9 | Not checked this round. Row 8 partly: SOS vehicle types and profile vehicle types can be chosen, nothing filters by them yet |
| B3 row 10, cancel sheet | Built 2026-12-20 |
| B4 profile publishing | Per-day hours, vehicle types, publish switch, offers and packages built 2026-12-20. Makes, gallery, videos, certificates, facilities not built (needs a decision on how photos and files are stored) |
| B5 OnMart sync | Pinned cart done; baskets already in the garage form; order cards wait for the owner's decision on the delivery model; the Requests page redesign is not started. See [garage-home-variations/onmart-sync-list.md](garage-home-variations/onmart-sync-list.md) |
| New screens (not in B) | Money, Schedule day plan, Team, Customers, Reviews and level, Help, Settings, Offers |
| D step 0, design scale | Not done |
| Open: slice E | Bid sheet offer line, waits for the owner side to take an accepted offer off the price |

**Nothing here has been checked on the garage app's screens.** Look at the screen and the code before starting an item; some may already be done. Where the technician app shares a sheet, it changes too.

## A. How the owner wants the work done

- Review and recommend first, with a small wireframe and the plan in steps. Build only after the owner agrees.
- Use `/ui-ux-principles` with information hierarchy and progressive disclosure; name the principles used and log them.
- Follow [../DESIGN.md](../DESIGN.md) (spacing, radius, type, colour, branding) on the first pass, for every element in the part being changed.
- The owner app is the benchmark: the same role looks and behaves the same in the garage app. Bids is the reference page.
- Finish with numbered phone steps: where to tap and what to look for. The owner tests in Expo Go (Xiaomi 17 Ultra).
- Before / after screenshots only when asked, saved in `docs/before-after/`.
- Commit and push only when asked. Keep the seminar zip and `.env` files out of git.
- Add demo data for any new state, so it can be tested on the phone.
- The owner dictates by voice; ask when a garbled word changes the meaning.

## B. Decided features waiting for the garage app

### B1. Finish the formal estimate (owner's decision, 2026-12-11)

**Goal:** the garage sends a written estimate the owner can approve and keep, as the trade's estimate form does (Fair Trade seminar: list every part, keep labour and parts apart, approve in writing or in the app).

The owner app side comes first and runs on demo data. The garage side still has to fill it in:

| Field | Where the garage enters it |
|---|---|
| Estimate number | Given when the diagnosis is sent (`packages/shared/src/ui/workshop/DiagnosisSheet.tsx`) |
| Labour as hours × hourly rate | Each labour line in the diagnosis; the rate from the garage's profile |
| Odometer reading | At check-in (`CheckInSheet.tsx`); today only the routine service record has it |
| The same fields for extra work | Extra work found mid-repair and extras agreed by phone |
| A short reason on each line (seminar: say why each line is needed) | Each line in the diagnosis; needs a new optional `note` on `DiagnosisLine`, which the owner app does not show yet |
| Link lines that can't be done without each other (a part and its fitting) | Diagnosis lines: `linkId` and `linkName` |
| A part price can be exact, a rough range, or unknown | Each part line: `priceKind` (`about` / `unknown`) and `priceMax`; labour always has a price. A garage-supplied part without a price must be sent again once priced |
| Free cancellation (owner's rule, 2026-12-11) | A linked job whose part the owner buys can be cancelled free until the part is reserved or bought; the garage must be told and not charge it |

Also open from earlier:

- Show the owner's accepted bid discount (the garage app does not know about it).

**Before building:** read the optional fields the owner app added in `packages/shared/src/types.ts` and fill those; do not add a second set.

The owner app fields are `estimateNo` and `mileageKm` on `DiagnosisReport`, and `hours` and `hourlyRate` on `DiagnosisLine`; `buildEstimate` in `packages/shared/src/marketplace/billDocument.ts` makes the shared PDF. Extra work has no number of its own (the owner app adds -1, -2).

### B2. Accepting a late customer's new payment date (owner's idea, not built)

Today a new date never lifts the limit on new bookings (owner app, done).
- The garage sees the customer's new date and accepts or refuses it.
- If accepted, the customer may book **that garage only** until that date. Every other garage, quote requests and bids stay held. SOS stays open.
- Suggested, to confirm before building: not offered while the customer is also late with a second garage; one acceptance per balance; the access ends if the accepted date passes unpaid.
- Needs the owner app too: the held-booking check (`openBooking` / `openPost` in `apps/user/src/App.tsx`) and the pay-first message must know the one allowed garage.

**Update:** the owner app side is built (`newDate`, `acceptedUntil`, `answerNewDate`, `onlyGarage` in shared). The garage app still needs: accept / refuse the new date, and the earlier balance shown and recorded at the new job's handover.

### B3. Show and answer what the owner app already does

| # | Owner side does | Garage app needs |
|---|---|---|
| 1 | Applies the garage's offer when a bid is accepted; shows discounted prices | Publish offers; show the accepted discount on the bid, job and bill |
| 2 | Asks "will you be with the vehicle?" and lets it change mid-job | Show the answer and each switch; record items agreed face to face (`decision.via 'inPerson'`) |
| 3 | One "the fault came back" claim with text, voice or photo | Show all three; answer within 24 hours, accept, refuse or pass to OnGarage; show the Guarantee deductible |
| 4 | Buys a part for the job from OnMart | Confirm it arrived and say right or wrong with a reason (`partChecks`); send when it is needed by (`neededBy`) |
| 5 | May say "I did not agree" to an in-person part, or add a part the technician asked for | Answer the held part; confirm the added part before it counts or is billed |
| 6 | Keeps the garage bill and the owner's own shop purchases apart | Never bill an owner-bought part. Its part warranty is the shop's; the garage only records that it fitted it |
| 7 | Approves the SOS repair estimate at arrival; declining pays the call-out fee only | Send the estimate and wait for the answer, in the dispatch steps and the technician app |
| 8 | Filters booking categories, search and towing by vehicle kind | Let the garage state vehicle types and makes served; filter SOS responders and `BREAKDOWN_TYPES` by kind. There is no motorbike category for garages yet |
| 9 | Posts "Parts Fitting" jobs and fit requests | Check the part shows on job cards and the bid sheet |
| 10 | Cancels a job (three-step request) | Check `CancelQuoteSheet` against the free-cancellation rule in B1 |

### B4. Publish the profile the owner sees (made-up data today)

- Vehicle types and makes served (the owner's profile header says whether the garage takes their vehicle).
- Opening hours and open / closed (drives the tag and dimmed photo on garage cards).
- Cover photo and gallery, videos, staff, facilities, certifications.
- Services and sub-services by category, offers, packages ("gigs").
- Reply to reviews.

### B5. Bring the garage's OnMart up to the owner's

The rule is that the two copies change together, and the owner's has changed a lot since (see the git log of `apps/user` from 2026-12-02). Compare screen by screen:

- Forest-green palette and section tabs.
- Shops landing, part search page with map and distance slider, pick list that understands misspellings.
- Request flow (no recipient step, distance on the summary, one line per part), requests and orders cards, cart.
- Where a part goes and how the shop is paid; PickMe Flash delivery.
- Open / closed tag on shop cards, as on garage cards.
- On Feed is owner-only so far: **ask the owner** whether garages get it.

### B6. Not designed yet

- A tow interface for the garage app.
- Rare owner features with no garage side: saved garages, notifications and reminders.

## C. UI rules the owner has asked for (apply while refining each screen)

**Words**
- Sinhala, short and plain. English where it is the familiar word: "Reviews" (never "සමාලෝචන"), "Undo", "Cart".
- Amounts are written `රු.` with no money icon. Distance is number first: `5 km`.
- Remove text that repeats a tag, title or icon that already says it.
- Headings and key lines fit on one line on a phone; shorten the words, do not truncate.

**Layout and hierarchy**
- Lead with what the person came for; put the rest behind "details". Say each fact once.
- Cards of one kind in a row are the same size.
- Roomy rather than packed; use free space on the right before adding height.
- Keep emphasis for the main thing. Secondary icons (heart, ⋮) stay quiet.
- Never colour alone: pair it with a word or icon. A closed business has a dimmed photo and "වසා ඇත"; open shows "● විවෘතයි".

**Controls**
- A selected tab, chip or toggle keeps the same width.
- Two choices: a two-way toggle, not chips.
- Pop-ups close by swiping down; no corner ✕ where the handle does it.
- Delete and cancel ask in one bottom sheet.
- Filter chips fold away on scroll, as in Bids and Activity.
- Empty states look like the others in the app and name the next step.
- No transition between tabs, except entering OnMart.

**Money warnings**
- A late-payment notice stays calm in size, with the "!" beating three times (no slide-in); while it shows, other money cards do not animate.

## D. Design system: step 0 before refining screens

[../DESIGN.md](../DESIGN.md) applies to this app from now on. The code does not yet:

1. Switch on `setDesignScale({ radii, spacing, type })` in `apps/garage/src/App.tsx`, then check every tab at 412 × 915, light.
2. Move `designTokens.ts` from `apps/user/src/constants` to `packages/shared` (two apps will use it).
3. Extend `npm run design-check` to the garage app if it does not already read it.

## E. Business rules to keep (full text in [marketplace.md](marketplace.md))

- OnGarage earns **per job**; monthly plans exist for premium garages and the Guarantee. Levels cannot be bought; paid placements never buy ranking and are labelled "දැන්වීම".
- The SOS fee is the technician's call-out fee, never a platform fee.
- A job closes only with the owner's code. Closed does not mean paid.
- A new payment date never lifts the owner's booking limit by itself.

**Discussed 2026-12-11, not decided. Do not build without asking.**
- PayHere's published terms do not allow OnGarage to collect for garages. Owner pays the garage directly.
- A running commission balance per garage, settled weekly, pausing new jobs past a limit.
- Commission on labour only, with the breakdown shown (collected, our fee, you keep), lower for busy garages.

## SOS after arrival (approved 2026-12-26)

The build steps, payment rules and backlog are in [sos-outcomes-plan.md](sos-outcomes-plan.md). Next after it: optimise the garage job flow for this app, the same way as SOS.

Found on the phone, 2026-12-26 (not fixed):
- Step 3 (take it to the garage) is built, and so is the garage job it lands in (`components/sos/SosJobView.tsx`, 2026-12-26, checked on a phone with the fixes that followed; still to see there: the condition photos shown once, and refusing the repair). Ordinary bookings keep the old job screens. There, "send the bill" still opens the phone's share window and counts as sent even when that window is closed without sending (the SOS page sends it in the app instead): decide the same for bookings, minding walk-in customers without the app.
- To decide: the garage's price message in an SOS job's chat gives the repair price only; the customer's price page adds the SOS fees, so the two totals differ.
- **Keep the live SOS job on the phone: built 2026-12-26** (`utils/sosLive.ts`). The live jobs, the open step and a half-typed price or move form are saved and come back when the app starts again; a job older than 24 hours is dropped. Still open: only live SOS jobs are saved, so a garage job made from an SOS (Schedule) is lost on a restart like every other job until there is a backend. Condition photos stay in the phone's cache; one that Android cleared is asked for again. Every other photo (`pickPhotos`) still opens the phone's camera app.
- No shop near Galle stocks a tyre, fuel filter, radiator hose or fan belt in the demo data, so a tyre SOS cannot show the OnMart path.

## F. Suggested order

1. Step 0 (design scale).
2. Jobs tab: requests and bidding (offers, vehicle kind, stays or leaves).
3. Estimate and diagnosis (B1).
4. Handover and payment (B2, old balance).
5. Warranty claims and parts checks (B3).
6. Profile publishing (B4).
7. SOS dispatch, then OnMart (B5).

Show the app to two or three real garage owners early, from step 2.
