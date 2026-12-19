# Garage Bento mock-up: port gap analysis

Written 2026-12-17. Read-only analysis; no app code was changed.

Mock-up: `docs/garage-home-variations/garage-bento-app.html` (14 screens, about 25 sheet keys). Real app: `apps/garage/src`.

## How this was checked, and what was not

Checked:
- I read the mock-up's script with the base64 stripped: `SCREENS`, `PRESETS`, `TILEN`, `TGO`, `RAT`, `BL`, `COVER`, each screen builder, `sheetHTML()` and the action table.
- I read the real `App.tsx`, `constants/tabs.ts`, `constants/homeLayout.ts`, `components/home/drawerItems.ts`, and grepped screens, components, contexts and shared types. I read `docs/garage-app-backlog.md`, `docs/handover/omarchy-main.md` and the OnMart and commission parts of `docs/marketplace.md`.

Not checked:
- I did not render the mock-up or the real app, so there are no screenshots. Status comes from code and the mock-up script.
- I did not read every screen's full source. "Present" means found by grep or by reading its header; fidelity to the mock-up is not measured.
- I did not run typecheck or any e2e spec.
- I did not read `DESIGN.md` line by line. Design rules below come from the root `CLAUDE.md`, backlog section C and the handover note.

Facts about the mock-up that matter:
- It is a phone-in-a-page prototype with made-up data (TOPCODE Tuning, six customers, three threads, four jobs).
- Its `RAT.*.q` strings are the owner's open questions; `COVER` maps backlog items B1 to B5 and "Shop" to screens.
- It leaves out tow (B6) and On Feed on purpose.

## 1. Screen and sheet inventory

Status key:
- **Ported**: exists in the new design.
- **Partly**: the function or part of the screen exists, not in the mock-up's layout or not complete.
- **Old design**: the function exists in the pre-mock-up layout.
- **Missing**: nothing in the app does this.

### 1.1 Screens

| # | Mock-up screen | What it shows and does | Real-app counterpart | Status | Gap |
|---|---|---|---|---|---|
| 1 | **home** | Bento grid, 14 tile types, 5 presets, edit mode (move, resize, remove, add), online switch, preset chip. Every tile opens a screen through `TGO`. | `components/home/GarageHome.tsx`, `constants/homeLayout.ts`, `context/HomeLayoutContext.tsx` | Ported | Three tile targets differ from `TGO` (see 1.3). Some money tiles are approximations (handover note). Not checked on a phone. |
| 2 | **jobs** (රැකියා සහ ලංසු) | 3 tabs: new, my bids, lost. Category chips. Job card with budget, distance, age, bid count and a Parts Fitting line. Red warranty-claim banner at the top. Bid sheet. | `screens/JobFeedScreen.tsx` (908 lines), `BidSheet.tsx`, `JobDetailView.tsx` | Old design | The real screen has segments Bids, Booking, SOS, my bids, lost, and a header chip that opens SOS full screen. The function exists in the old layout. The claim banner, offer line and fit line on cards need a check. |
| 3 | **sched** | Day strip (six days), day and week toggle, hour-by-hour jobs with a colour each, a free slot with "add booking". A job opens the job sheet. | `screens/ScheduleScreen.tsx` (389 lines; upcoming, completed, cancelled), `ActivityCalendar.tsx`, `GarageCalendar.tsx` | Old design | The real screen is a list by status plus a calendar sheet. No hourly day or week view, no add booking from a free slot. |
| 4 | **sos** | Page of settings and a queue: big open switch, range km picker, call-out fee stepper, vehicle types served (toggles), live requests with accept, an accepted state with the estimate wait (B3.7). | `screens/SOSInboxScreen.tsx` (631 lines, map full-bleed and a peek sheet), `SOSDispatchScreen.tsx` (dispatch steps), `SosApprovalBanner.tsx`. Opens full screen from the Jobs tab. | Partly | The real screen is map-first (repo rule for SOS) and shows the coverage radius and the call-out fee per request. Missing: a garage-set call-out fee, vehicle types served (B3.8), a range picker, a clear "estimate sent, waiting" state in the list. |
| 5 | **team** | Mechanic cards with status and skills tags, current job. Unassigned jobs with an assign sheet. | Data and logic exist (`GarageContext` `team`, `addMember`, `crew`, attendance). UI is only inside `SOSDispatchScreen` / `SOSInboxScreen`. | Missing as a screen | No Team screen. `TeamMember` has no skills field. No assign flow for workshop jobs. |
| 6 | **cust** | Search plus 3 tabs (all, service due, regular). Customer card. A customer sheet with vehicle history, call, message, book. | Pieces only: `CustomerHistory.tsx`, `CustomerBadge.tsx`, `VehicleRecordPanel.tsx`, `VehicleSearchSheet.tsx`, `ReceivablesCard.tsx` | Missing as a screen | No customer list. No customer store apart from jobs and bookings. "Service due" needs service history the garage app does not hold. Home tile `cust` goes to Activity. |
| 7 | **money** | 3 tabs: income (week and month chart, OnGarage commission line, "you receive"), receivables (total owed, remind button, new-payment-date row), transactions. | `components/GarageActivityView.tsx` (178 lines, every transaction and commissions), `EarningsSummaryCard.tsx`, `EarningsStats.tsx`, `ReceivablesCard.tsx`, `PaymentReminders.tsx`, `components/payments/NewDateRow.tsx` and `NewDateSheet.tsx`. Tab id `activity`. | Partly | New payment date (B2) is ported. The 3-tab layout, the chart and the "remind" button need a compare. The commission rate is undecided (see section 2). |
| 8 | **mart**, buy side | Forest-green band, ask bar, open shops with a distance slider, quick parts, job parts waiting, cart, requests, On Feed (flagged as a question), orders with PickMe Flash, referral code. 4 tabs. | `screens/OnMartScreen.tsx` (113), `MartScreen.tsx` (865), `components/mart/*` (about 30 files), `context/MartContext.tsx`. A copy of the owner's OnMart plus job parts and referrals. | Partly | B5: forest palette, search page with map and distance slider, misspelling-tolerant pick list, request flow without a recipient step are not confirmed in the garage copy. The owner's OnMart changed a lot after 2026-12-02. Needs a compare, not a rebuild. |
| 9 | **mart**, My Shop side | With "Parts Shop ද?" on, a switch "buy / my Shop". Shop view: requests to answer, counter-pickup orders, own stock (reduced when used on a job). | `GarageProfile.sellsParts` switch exists. The shop back office is `apps/parts`, reached by deep link. | Missing | The repo keeps shop work in the OnMart Shop app. The mock-up puts both sides in one app. Product decision (section 2). |
| 10 | **rev** | 3 tabs: reviews with reply, level with progress, performance bars. | `ReviewsSheet.tsx` (replies exist), `LevelSheet.tsx`, `LevelBadge`, `DashboardTiles.tsx`, cards in `GarageProfileScreen.tsx` | Partly | The function exists as sheets from the Profile tab. No stand-alone screen. Home `level` tile goes to Profile. Performance bars (response time, completion) have no data source. |
| 11 | **offers** | Offer on/off switches, packages ("Full service") with a price. | `components/home/OfferTiles.tsx` is the OnMart promo row, not the garage's offers. | Missing | Publishing offers and packages (B3.1) is not built. Shared `offer` on a booking exists (owner side applies it). |
| 12 | **profile** | Photos, services, vehicle types and makes served, opening hours with per-day on/off, team and facilities, certificates and videos, Parts Shop switch, "as the customer sees it", Publish toggle. | `screens/GarageProfileScreen.tsx` (316), `ProfileHero.tsx`, `ServicesSheet.tsx`, `PublicProfileSheet.tsx`, `components/profile/HourlyRateRow.tsx` | Partly | Photo, hourly rate, services, customer view and the sell-parts switch exist. Missing: vehicle types and makes served, per-day hours (`openHours` is one string), gallery and videos, facilities, certificates, publish step. |
| 13 | **msg** | Thread list (customers and shops) with unread, chat view with quick replies. | `ChatContext.tsx`, `ChatInboxSheet.tsx`, `ChatHeaderButton.tsx`, `ThreadSheet.tsx`. Home chat tile calls `openInbox()`. | Ported (real one is richer) | Keep the real chat; check only that its list reads like the mock-up. |
| 14 | **help** | Searchable FAQ accordion plus a "call OnGarage support" row. | none | Missing | Static screen. FAQ text and support phone number must come from the owner (the mock-up's are made up). |
| 15 | **settings** | Re-open Home layout, notification switches, theme, sign out, version. | Theme toggle and sell-parts switch live in `GarageProfileScreen.tsx`. | Missing | No settings screen. No notification model. No login, so sign out has nothing behind it. |

The mock-up has 14 screens; row 8 and row 9 are the two sides of its single `mart` screen.

Tally: Ported 2 (home, msg), Partly 5 (sos, money, mart buy, rev, profile), Old design 2 (jobs, sched), Missing 6 (team, cust, mart shop side, offers, help, settings).

### 1.2 Sheets (keys in `sheetHTML()`)

| Key | Mock-up | Real-app counterpart | Status | Gap |
|---|---|---|---|---|
| `custom` | Choose a preset, add and move tiles | Home edit mode and preset sheet | Ported | None known. |
| `bid:ID` | Budget, price stepper, "when" chips, the garage's offer line, send | `BidSheet.tsx` (239 lines) | Partly | Offer line needs the offers feature (row 11). Not compared field by field. |
| `job:ID` | Six-step track, next-step button, customer present or left (B3.2), OnMart part arrived right or wrong (B3.4), customer disagrees with an in-person item (B3.5), call | `JobDetailView.tsx` (504), `WorkshopPanel.tsx`, `BookingActions.tsx`, `JobCardUpdates.tsx` | Old design | The workshop flow exists. `via: 'inPerson'` exists in shared types. `partChecks` was not found in `packages/shared/src` (grep). Garage UI for these is not confirmed. |
| `checkin:ID` | Odometer stepper, fuel, photos, customer stays or leaves | "Check-in" wording in `WorkshopPanel.tsx`, `BookingActions.tsx`; `EstimateSheet.tsx` reads the odometer | Partly | No single check-in sheet found. Needs a look. |
| `est:ID` | Formal estimate: labour hours x rate, parts with price type (exact, about, unknown), linked lines, other lines, offer discount, total, free-cancel note | `components/estimate/EstimateSheet.tsx` (387) | Ported | Committed in 092fc4c. Check the discount line and the free-cancel note. |
| `newdate` | Accept or refuse a late customer's new payment date | `components/payments/NewDateSheet.tsx`, `NewDateRow.tsx`, shared `payment.ts` | Ported | The owner app's simulated garage auto-accepts after 6 s (handover note). |
| `claim` | Warranty claim reply: accept, refuse or pass to OnGarage, with the Guarantee deductible | `WorkshopPanel.tsx` shows the claim (text, voice, photos) | Partly | Display exists. The reply actions and deductible are not found. Shared `WarrantyClaim` and `GuaranteeClaim` exist. |
| `inperson` | Note what was agreed face to face | Shared `via: 'inPerson'` | Missing (garage UI) | No garage UI found. |
| `cancel:ID` | One cancel sheet, three-step explanation, free-cancel rule | `CancelQuoteSheet.tsx`, `CancelRequestNote.tsx` | Partly | Backlog B3 row 10 asks to check it against the free-cancel rule. |
| `booking` | New booking: customer, service, time | `DirectReplySheet.tsx` answers a request only | Missing | Walk-in or phone booking is not a flow today. |
| `cust:N` | Customer sheet: history, call, message, book | `CustomerHistory.tsx`, `VehiclePlateTap.tsx` | Partly | Parts exist; no list to open them from. |
| `assign` | Give a job to a mechanic | `SOSDispatchScreen.tsx` crew pick only | Missing | No assign step for workshop jobs. |
| `reply:` | Reply to a review | `ReviewsSheet.tsx` | Ported | The function exists. |
| `mreq` | OnMart request, one part per line, misspelling tolerant, distance, send | `components/mart/EnquirySheet.tsx` | Partly | The owner's version changed (four steps, 10 km default). Compare. |
| `cart` | Cart by shop, order button | `components/mart/CartSheet.tsx` | Ported | Exists. |
| Drawer | Photo opens a menu: search, recent three, all places, settings, version | `GarageDrawer.tsx`, `drawerItems.ts` | Ported | Six places have no screen yet and show dimmed "ඉක්මනින්". |

### 1.3 Home tile targets (`TGO` against `TILE_INFO`)

| Tile | Mock-up target | Real target | Match |
|---|---|---|---|
| sos | sos | `sos` (opens the Jobs tab, then full-screen `SOSInboxScreen`) | Yes |
| earn, recv | money | `activity` | Yes |
| bids | jobs | `jobs` | Yes |
| book, jobs, cap, next, quick | sched | `schedule` | Yes |
| level | rev | `garage` (Profile) | No, needs the Reviews and level screen |
| team | team | `garage` | No, needs a Team screen |
| cust | cust | `activity` | No, needs a Customers screen |
| msg | msg | `chat` (inbox) | Yes |
| parts | mart | `parts` | Yes |

**What tapping the Home SOS tile should do.** In the mock-up it opens the SOS screen: availability, range and fee controls above a list of live requests. In the real app it already opens `SOSInboxScreen` full screen. Keep that destination (it is the map screen the repo rule asks for) and add the missing controls to its sheet. This is the most used tile, so it comes first.

## 2. Can each gap be ported as is?

Rules used:
- **Design system**: `DESIGN.md` scale, `themedStyles`, `softCard`, palette (OnMart forest and lime via `martSwap`), Sinhala UI with English only for names, no `Alert.alert`, accessibility labels (e2e clicks by label).
- **Shared contract**: `packages/shared/src/types.ts` is the future backend contract, so optional fields only, and shared code only when more than one app needs it.
- **More complete existing screens** win over the mock-up.
- **No backend**: apps run on seed data and simulate each other.

| Gap | Verdict | Reasons |
|---|---|---|
| Jobs layout (3 tabs, chips, claim banner) | Yes, with adaptation | The mock-up has 3 tabs; the real screen also has Booking requests and SOS, which are real flows the mock-up does not show. Keep them. Filter chips fold on scroll (backlog C); reuse shared `FilterChips` and `SegmentTabs`. |
| Schedule day and week strip | Yes | UI over `bookings`. The free-slot row needs an availability rule; `bookingSlots.ts` exists in shared. Bay view is the mock-up's own open question. |
| Check-in sheet | Yes | Odometer already reaches the estimate. Fuel, photos and "customer stays" need optional `Booking` fields. |
| Estimate | Already ported | Check discount line and free-cancel note. |
| Warranty claim reply | Yes, but confirm the deductible | Shared types exist. The Rs. 2,000 in the mock-up is a made-up figure; confirm against `guarantee.ts`. The owner app promises a 24-hour answer, so a timer is needed. |
| Part checks (right or wrong) | Needs a shared type first | `marketplace.md` describes `partChecks`, but grep found it nowhere in `packages/shared/src`. Verify where it lives; if it is in `apps/user` only, move it to shared (two apps need it) before the garage can answer. |
| In-person decisions | Yes | `via: 'inPerson'` is in shared. Garage UI only. |
| Cancel sheet | Yes | Check against the free-cancel rule (B1). |
| SOS controls | Yes, not in the mock-up's layout | The mock-up has no map; the repo rule is map full-bleed with the step in a bottom sheet. Add the controls to `SOSInboxScreen`. Vehicle types served need a new optional profile field, plus an owner-side filter (the owner app already filters by vehicle kind). |
| SOS estimate wait (B3.7) | Probably built | Dispatch stage `approval` and `SosApprovalBanner.tsx` exist. Verify the garage shows "waiting for the owner". |
| Team screen | Yes | The data exists. Skills need an optional `skills` on the app-local `TeamMember`. Assigning a workshop job to a technician depends on the technician app; shared has `TechWorkshopStage`. Treat as a stub until checked. |
| Customers and vehicles | Partly | No customer table. Build the list from bookings, directs and `Customer` records in context. "Service due" has no data: show it only where the garage's own past jobs give a date, or leave it out. |
| Money (3 tabs, chart, remind) | Yes | The commission line stays flagged: the mock-up itself says the rule is undecided. `constants/commission.ts` already holds the placeholder. |
| OnMart buy side | Yes, as a compare and sync | B5. The two copies change together; `13-garage-onmart` spec exists. |
| OnMart My Shop | **No, owner decides** | See below. |
| Reviews and level screen | Yes | Reuse the sheets' content. Performance bars need data the app does not track; use `levelProgress` and what exists, or drop the bars. |
| Offers and packages | Yes, with a contract change | The owner already applies an accepted offer. Garage-side list can start as local state. Packages have no shared type; add an optional one only if the owner app will show them. |
| Profile publishing | Partly | Per-day hours need a structured optional field beside the string. Vehicle types and makes, gallery, videos, certificates: optional fields. Approval before publish is an open question. |
| Messages | Keep the real one | More complete than the mock-up. |
| Help | Yes | Static. Copy and phone from the owner. |
| Settings | Partly | No notification model, no login. Build the Home-layout row and theme only. |

### Cannot be ported as is, owner must decide

1. **Commission line on the money screen.**
   - Why: the rate is not decided. Backlog E lists three undecided models (running balance, labour only, lower for busy garages), and PayHere terms do not allow OnGarage to collect for garages.
   - Options: (a) show the placeholder 5% with a visible "not final" tag; (b) hide the line until decided; (c) show only what OnGarage already charged per job. I lean to (b) or (a).
2. **OnMart "My Shop" inside the garage app.**
   - Why: today shop work lives in the separate OnMart Shop app with deep links, and one login for both roles is "not done yet". The mock-up shows both in one app.
   - Options: (a) keep the link and the sell-parts switch only; (b) add a read-only stock and shop orders view (needs data from `apps/parts`, which the garage app cannot read); (c) merge the apps (large, not planned).
3. **On Feed for garages.**
   - Why: owner-only today; the mock-up shows a tab but says to ask the owner.
   - Options: garages get it; garages only answer posts through chat; not at all.
4. **Referral code card.**
   - Why: the mock-up shows a code; the referral rules (3% default, 5% cap) exist in shared, but how garages are told is partly open.
   - Options: keep `GarageReferralsView`; or take the mock-up's code card as a header only.
5. **Tow (B6).** Not designed; left out of the mock-up on purpose. Not part of this port.
6. **Customers: service-due reminders.**
   - Why: needs service history across apps and a message-sending rule.
   - Options: a manual "remind" button only; or wait for the backend.
7. **Profile publishing approval.**
   - Why: needs OnGarage staff approval or not; there is no admin app yet.
   - Options: publish at once and review later; or wait for the admin app.
8. **Open questions in `RAT`:** SOS auto-pause hours, schedule by bay, voice and photo messages (real chat already has voice), help videos, level perks. These are the mock-up's questions, not decisions.
9. **Guarantee deductible amount** in the claim reply (the Rs. 2,000 is invented).
10. **Sign out and notification switches.** No login or notification model exists; build only the Home-layout row and theme until the backend does.

Cannot be built yet because data or backend is missing: customer "service due", performance bars, a real support phone line, Parts Shop stock in the garage app, technician-app job assignment, sign out.

## 3. Recommended phases

Order: shared pieces and the most used screens first.

### Phase 0. Design check and tile targets (small)
- Goal: every ported screen follows the scale, and the Home tiles and drawer have somewhere to go.
- Screens: Home, drawer.
- Files: `constants/homeLayout.ts`, `components/home/drawerItems.ts`, `App.tsx` (lead), `scripts/check-design-scale.cjs` (extend to `apps/garage` if it does not cover it; backlog D step 3).
- Depends on: nothing. Risk: low.
- Verify: typecheck, `npm run design-check`, phone check of Home and drawer at 412 x 915 in light, spec `01-smoke`.

### Phase 1. SOS requests screen (medium)
- Goal: the Home SOS tile opens a screen with the mock-up's controls: open switch, range, call-out fee, vehicle types, estimate-sent state.
- Files: `screens/SOSInboxScreen.tsx`, `components/SosApprovalBanner.tsx`, `context/GarageContext.tsx` (lead), `types.ts` (optional fields, lead).
- Depends on: Phase 0. The owner app must read the vehicle-kind field later.
- Risk: medium. Keep the map; do not turn it into a list.
- Verify: phone (toggle open, change range, accept a request); specs `10-garage-workshop`, `11-garage-trust`; typecheck.

### Phase 2. Jobs and bids (large)
- Goal: `JobFeedScreen` in the mock-up layout; offer line in the bid sheet; claim banner; job sheet with check-in, in-person decisions, part check, claim reply, cancel.
- Files: `screens/JobFeedScreen.tsx`, `BidSheet.tsx`, `JobDetailView.tsx`, `WorkshopPanel.tsx`, `BookingActions.tsx`, `CancelQuoteSheet.tsx`, new `components/checkin/*`.
- Depends on: Phase 0; offers (Phase 6) for the discount line, which can sit behind an optional field first; the `partChecks` type check in section 2.
- Parallel: one worker for the list and bid sheet, one for the job-sheet pieces. Disjoint files.
- Risk: high (most used screen, biggest file).
- Verify: phone (bid, check-in, estimate, claim); specs `10`, `11`, `12`; typecheck; unit tests if shared changes.

### Phase 3. Schedule (medium)
- Goal: day strip, day and week toggle, hourly list, free-slot add booking, job sheet from a row.
- Files: `screens/ScheduleScreen.tsx`, `GarageCalendar.tsx`, `ActivityCalendar.tsx`, new `components/booking/NewBookingSheet.tsx`.
- Depends on: Phase 2 (job sheet). Can run in parallel with Phases 4 and 5.
- Risk: medium. Verify: phone; typecheck; spec `10`.

### Phase 4. Earnings and payments (small to medium)
- Goal: 3 tabs, chart, receivables with remind, transactions; commission line as the owner chooses.
- Files: `GarageActivityView.tsx`, `EarningsSummaryCard.tsx`, `ReceivablesCard.tsx`, `PaymentReminders.tsx`.
- Depends on: commission decision. Parallel with Phase 3.
- Verify: phone; spec `12-garage-fairness`; shared payment tests if touched.

### Phase 5. Team, Customers, Reviews and level (medium)
- Goal: three new screens behind the dimmed drawer entries and the Home tiles.
- Files: new `screens/TeamScreen.tsx`, `CustomersScreen.tsx`, `ReviewsLevelScreen.tsx`; reuse `ReviewsSheet`, `LevelSheet`, `CustomerHistory`; optional `skills` in `types.ts`.
- Depends on: Phase 0; the lead edits `App.tsx` and `TabId` once for all three.
- Parallel: three workers, one per screen.
- Risk: low to medium (Customers data is thin). Verify: phone; typecheck.

### Phase 6. Offers, packages and profile publishing (medium)
- Goal: offers list with switches, packages, per-day hours, vehicle types and makes, gallery, certificates, publish.
- Files: new `screens/OffersScreen.tsx`, `GarageProfileScreen.tsx`, `ServicesSheet.tsx`, `components/profile/*`, `types.ts`, possibly `packages/shared/src/types.ts` (lead only).
- Depends on: the publishing decision (item 7).
- Risk: medium (contract). Verify: phone; typecheck of all workspaces; `npm test`; spec `24-owner-profile` if the owner view reads new fields.

### Phase 7. OnMart sync with the owner's (large)
- Goal: forest palette, search page with map and distance slider, pick list, request flow, cart, orders, Flash, open and closed tags.
- Files: `screens/MartScreen.tsx`, `components/mart/*`, `context/MartContext.tsx`.
- Depends on: nothing from the other phases. Start with a compare of `apps/user` OnMart against the garage copy.
- Parallel: one worker per sub-area (shops and search, request flow, orders and cart), split by file name.
- Risk: high (large copy). The `mart`, `referral`, `programme`, `kits` unit tests and spec `13-garage-onmart` must still pass.
- Verify: phone; spec `13`; `npm test`.

### Phase 8. Help, Settings and the My Shop entry (small)
- Goal: static Help, slim Settings, My Shop entry points as the owner chooses.
- Files: new `screens/HelpScreen.tsx`, `SettingsScreen.tsx`; the sell-parts row in `GarageProfileScreen.tsx`.
- Depends on: answers to items 2, 3 and 10. Risk: low. Verify: phone; typecheck.

## 4. Work breakdown for agents

**Lead agent edits alone:**
- `apps/garage/src/App.tsx`, `constants/tabs.ts`, `constants/homeLayout.ts`, `components/home/drawerItems.ts`.
- `context/GarageContext.tsx`, `apps/garage/src/types.ts`, and everything under `packages/shared` (especially `types.ts` and `index.ts`).
- The handover claim in `docs/handover/omarchy-main.md`, and the typecheck, unit tests, design check and e2e run after each phase.

**Workers (one per screen group, disjoint files):**
- Each gets a list of files it may create or edit, the mock-up screen key to read from the script (never the whole HTML), and the state or types it needs.
- If a worker needs a change in a lead-only file, it writes the request in its report and does not edit.
- Suggested groups: SOS; Jobs list and bid; job-sheet pieces; Schedule; Money; Team; Customers; Reviews and level; Offers; Profile; OnMart (shops and search, requests, orders and cart); Help and Settings.

**Checklist for every worker, every phase:**
1. Read `DESIGN.md` and backlog sections C and D first. Use the scale; no hardcoded surface or text colours; every `StyleSheet.create` inside `themedStyles(() => ...)`.
2. Use `softCard()` or `softEdge()` with `softShadow()`, `softFill()` for chips, pill buttons, `GlassIcon` discs, `NAVY` for active tab pills. OnMart screens use `martSwap` for forest and lime.
3. Sinhala copy, short. English only for proper names, category names, and words like "Reviews", "Cart", "Undo". Amounts as `රු.`, distance as `5 km`.
4. Every pressable gets an English `accessibilityLabel`; keep existing labels stable (e2e clicks by them).
5. No `Alert.alert`; use `notify()` or a bottom sheet. Sheets close by swiping down, with no corner close button.
6. Add demo data for any new state so the owner can test it on the phone.
7. Shared types: optional fields only, and only the lead edits them.
8. Run typecheck for the touched workspace and report errors; do not commit.
9. Final report: files changed, what was not done, and numbered phone test steps.

## 5. Size per phase

| Phase | Size | Why |
|---|---|---|
| 0 Design check, targets | Small | A few edits and a check. |
| 1 SOS screen | Medium | One big screen, new controls, a small contract change. |
| 2 Jobs and bids | Large | Biggest file, most sheets, several workers. |
| 3 Schedule | Medium | One screen and one new sheet. |
| 4 Earnings | Small to medium | Mostly compare and tidy; waits on a decision. |
| 5 Team, Customers, Reviews | Medium | Three new screens, thin data, easy to run in parallel. |
| 6 Offers, Profile | Medium | Several new fields; the contract change is the risk. |
| 7 OnMart sync | Large | A compare and many ports across about 30 files. |
| 8 Help, Settings, My Shop | Small | Static screens; waits on answers. |

## 6. Open points I could not verify

- Whether `partChecks` lives only in `apps/user`: `marketplace.md` names it, but grep found nothing in `packages/shared/src`.
- I did not read `JobFeedScreen`, `WorkshopPanel` or `GarageActivityView` in full, so "Old design" and "Partly" for Jobs, Money and the job sheet come from structure and grep, not a line-by-line compare.
- Garage e2e specs are `10` to `13`. The root `CLAUDE.md` says some owner specs are stale, so a failing spec should be checked against the current screen before changing code. I ran none.
