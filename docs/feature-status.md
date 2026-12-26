# Feature status

_Updated 2026-12-09 by omarchy-main from the commit log of both machines (checked against omarchy-left's claims at 18:41 +0530; no claim on this file). Rows marked 2026-12-09 were not all seen on a phone. If you change a row, edit only that row so merges stay clean._

A working checklist of every feature in the four apps: whether its **design is optimized** (refined to the Bids tab benchmark and the shared flow look: `BookingShell`, `FlowButton`, 26px cards, 16px bold headings) and whether it has a **real process** behind it. Written 2026-11-23, last updated 2026-11-26, from the code, the refinement log (`.claude/skills/ui-ux-principles/usage-log.md`) and the work done in conversations. It is an assessment, not a test run: correct any line that is wrong.

**Design:** ✅ optimized · 🟡 partly refined · ⬜ not yet reviewed
**Process:** 🟢 real logic (rules and state work; only the other side is simulated) · 🟠 simulated (the other app or the backend is faked) · 🔴 shown but nothing behind it · ➖ nothing to back

## Owner app (`apps/user`)

### Tabs
| Feature | Design | Process | Notes / next step |
|---|---|---|---|
| Bids tab (job cards, bid cards, timers, accept, rows view, map, empty states) | ✅ | 🟠 | The benchmark. 2026-11-26: map header with sort chips, empty states with next step, rows view resets, booked jobs move to Activity. Bids are simulated. |
| Activity tab (list, header, opens on ongoing, one place per job) | ✅ | 🟠 | Opens on ongoing; only confirmed quote jobs. The list cards, history, calendar and spending panel are not reviewed against the benchmark. 2026-12-09 (both machines): cards use the Bids frame, count labels, amber/red countdown, cancel inside details, chips fold. History, calendar and spending panel not reviewed. |
| Posted-job details (bids, progress, what was sent) | ✅ | 🟠 | Rebuilt 2026-11-26 (job card, countdown, bid cards, one "sent" card). |
| Completed job and SOS record details | ✅ | 🟢 | Rebuilt 2026-11-26 (summary and total first, bill, warranty, history last). The workshop record inside keeps the old look. |
| Direct-booking details | 🟡 | 🟠 | Still the old design. Rebuilt 2026-12-06 by omarchy-left (left-01); check on screen before calling it done. |
| Home (header, vehicle chip, greeting) | ✅ | 🟢 | Header refined 2026-11-15. |
| Home (services grid, job chips, banners, offer tiles, garage rows, saved garages row) | 🟡 | 🔴 | EV and fuel tiles hidden from Quick Booking. Offers, banners and sponsored rows are fixed lists. Job chips ignore the vehicle type. 2026-12-09: job chips and search hint follow the vehicle kind; due-first tiles; offers below garages. Banners and offers are still fixed lists. |
| OnMart tab (shops, my requests, open wall, orders) | 🟡 | 🟠 | Shops landing rebuilt in Home's layout 2026-11-27 (header, action card, search, Quick Parts, banner, four shop rows, bar that stays; map behind its button), not checked on a phone. Requests matched to the Bids tab 2026-11-29/30 (header, offers on the page, waiting and ended cards, several-part cards, rows view, offers map), checked in the browser only; Orders matched to the Activity tab 2026-12-01/02 (header, tabs, chips, one card per pickup, completed and cancelled cards, cancel confirmation), checked in the browser only (delivery and job-part orders seen on screen once); On Feed not reviewed. Shops are simulated; banners and deals are fixtures. 2026-12-09 (omarchy-left): kit cards, Cart wording, spend card, order button fixed; the two landing action cards merged into one Part card plus a small rare-part link; the request form's five steps seen on a phone-size screen, no defects (open: pre-fill the year from the saved vehicle). Shop, kit, cart, reserve, counter and shop-chat sheets not yet seen on screen. Part search, map, request form (four steps) and request-to-On Feed reworked 2026-12-10, checked on the owner's phone and by browser tests. |
| Account tab (vehicles card, rows, theme, language, help, about) | ✅ | 🟢 | New layout 2026-12-08 (one-row profile, money owed first, book from the next service, details and payment record folded). Language in one place (EN still partial), dead notification switches removed, 44px targets. Emergency contact can be called or sent the location during SOS; changing or removing the photo asks first. Reviewed plan complete. All vehicles' next services show in one card, with the booking once one is made. 2026-12-09 (omarchy-left): payment row, one language switch, emergency contact sheet, privacy, saved-garages empty state, service records tappable. |

### Booking and request flows
| Feature | Design | Process | Notes / next step |
|---|---|---|---|
| Book a time after accepting a bid (3 steps: day and time, staying, summary) | ✅ | 🟠 | Same date step, soonest-slot confirmation, staying step, summary card and back button as the garage booking. |
| Book a garage directly from a garage card (6 steps: service and vehicle, details, day and time, part type and place, staying, summary) | ✅ | 🟠 | Summary lines edit and return. Categories not filtered by vehicle type; ✕ closes without asking. |
| Quote request: step 1 (vehicle card, OnBuddy, service card) and step 2 (problem, photos, voice) | ✅ | 🟠 | Its header has not had the new back button and close placement. |
| Quote request: step 3 (spare part type, place, home pickup) and step 4 (bidding time, summary) | ✅ | 🟠 | Cards and footer done; contents (choice chips, slider, map card, switch) not reviewed. 2026-12-09 (main-01): defaults, part meanings, place as one line, no slider, final button. |
| OnBuddy (AI describes the problem, suggests the service) | 🟡 | 🟠 | Card restyled; the open chat/results area keeps its old look. Not in the garage booking. |
| SOS flow (11 steps) | 🟡 | 🟠 | The pattern source for towing; not reviewed here. Operators are simulated. 2026-12-09 (main-02): confirm, consent, radius pop-up, repair-estimate approval at arrival. Tracking, repairing, QR and rating not reviewed; responders are not filtered by vehicle kind (waits for the garage-app step). |
| Staying or leaving (both bookings, two job paths, switch during the job, bill check for in-person items) | ✅ | 🟠 | Built 2026-11-26; replaces the tracking choice. Garage side (see the answer, record in-person items) waits for "match up with the user app". Not checked on a phone. |
| Towing flow (6 steps) | ✅ | 🟠 | Refined 2026-11-10. Tow operators simulated; no vehicle-type rule. 2026-12-09: cancel rule in shared, vehicle-kind matching (omarchy-left), hold, rating, add-vehicle hints. Later stages and operator sheet not seen on screen. Tow operators simulated. |
| EV charging booking, fuel station finder, place reports | ⬜ | 🟠 | `PLACES` is a fixed list; reports have rules. Off the menus for now (owner decision 2026-12-09); code kept. |
| Search (Home search, category browse, "did you mean") | ✅ | 🟢 | Learns from real queries (see memory). 2026-12-09 (main-02): results follow the vehicle kind, no repeated bid pills, dead chips hidden. |

### Garage profile and trust
| Feature | Design | Process | Notes / next step |
|---|---|---|---|
| Garage profile sheet (rating, reviews, history tag) | ✅ | 🟠 | Content is generated from a hash of the garage id. 2026-12-09: header, fit line, overview, tabs, empty states; content is still generated from a hash of the garage id. |
| Offers (detail sheet, apply discount or warranty at confirmation) | 🟡 | 🔴 | Owner side built; garages cannot publish offers yet. |
| Packages ("gigs") | ⬜ | 🔴 | Planned; garage side waits for "match up with the user app". |
| Gallery, reels, hours, staff, facilities, certifications, wall | ⬜ | 🔴 | No publishing in the garage app. Reels cannot play. |
| Saved garages (heart, Home row, list) | ⬜ | 🔴 | Saved on the phone only; no benefit to anyone. |
| Garage history tag ("first time", "last time") | ✅ | 🟢 | Built from the owner's own jobs. |

### Vehicles
| Feature | Design | Process | Notes / next step |
|---|---|---|---|
| Add vehicle sheet | ✅ | 🟢 | Old design. 2026-12-09 (main-01): name, type, plate; rest optional. |
| Vehicle details sheet, service records, next service | 🟡 | 🟢 | Not reviewed. Details grouped with hints (2026-12-09). Service records sheet reviewed in code only. |
| Remove vehicle (archive, restore, open-work block) | ✅ | 🟢 | Built 2026-11-23. |
| Hand over history to a buyer (code, preview, consent for prices, warranty, free) | ✅ | 🟠 | Built 2026-11-23 as a one-device simulation; demo code 246810 / plate CAR-4567. Warranty claims and QR not built. |
| Vehicle-type rules (bike, three-wheeler, heavy menus) | 🟡 | 🟡 | Applied to Home grid, all-services and offers only. Missing: Home job chips, quote and booking categories, garage matching, towing and SOS. |
| Test vehicles, one per type | ➖ | ➖ | Added 2026-11-23. |

### After the booking (workshop)
| Feature | Design | Process | Notes / next step |
|---|---|---|---|
| Job tracker, diagnosis approval, extra work, recon, handover with owner's code, receipt | ✅ | 🟠 | Refined 2026-11-26 in six steps (your turn, pop-ups, rare actions, buttons and text, finished card, payment and cancel). Receipt sheet content not redesigned. Not yet checked on a phone. |
| Rating, review reply, problem report, OnGarage Guarantee claim | ✅ | 🟠 | Buttons and text updated; layouts not reviewed in detail. 2026-12-09 (omarchy-left): problem, rating, receipt and Guarantee sheets. |
| Warranty claim | ✅ | 🟠 | To be revisited with the user. 2026-12-09 (omarchy-left): one "came back" entry, 24 h garage answer, Guarantee after the garage's say. |
| Part request to shops (four steps in the quote request's shape, summary, starts at the right step) | ✅ | 🟠 | Built 2026-11-27, with an OnBuddy part helper (rules, not a real AI yet); checked in the browser only. |
| Parts the owner buys for a job (task card, one status, pop-up from offers to the garage's check, delivery to the garage) | ✅ | 🟠 | Built 2026-11-27, not checked on a phone. Garage replies and checks are simulated; delivery for an owner who has left and cannot pay is not designed. |
| Payments and reminders (balance, promised day, standing) | 🟡 | 🟠 | Payment box buttons, wording and colours done 2026-11-26; late warnings hidden on the dev server; no push. |
| Chat (OnChat) with garages and shops | 🟡 | 🟠 | Replies simulated. 2026-12-09 (omarchy-left): inbox header, job cards, status chip, quick replies. Replies simulated. |

### Settings and system
| Feature | Design | Process | Notes / next step |
|---|---|---|---|
| Notification switches | ⬜ | 🔴 | Saved but nothing reads them; no push (`expo-notifications` missing). |
| Service reminders | ⬜ | 🔴 | Show in the app only. |
| Language (Sinhala, English) | ⬜ | 🟡 | English text only partly translated. |
| Dark theme, theme toggle | 🟡 | 🟢 | Review in light by default. |
| Photos and voice notes (`MediaAttachments`) | ✅ | 🟠 | Redesigned 2026-11-23, per-photo remove added; camera/mic need the native build. |
| Weather animation, vehicle turntable | ➖ | ➖ | Decoration; leave. |

## Garage app (`apps/garage`) — port of the Bento mock-up, 2026-12-20 (omarchy-left); none of it seen on a phone yet
Design ✅ is not claimed anywhere here: the screens are built and typecheck clean, but the Expo Go phone check has not happened. Details: `docs/garage-home-variations/port-gap-analysis.md`.
| Feature | Design | Process | Notes / next step |
|---|---|---|---|
| Home (Bento grid, edit mode, presets, drawer) | 🟡 | 🟢 | Tiles open Money, Jobs, Schedule, SOS, Team, Customers, Reviews and level, OnMart, chat. |
| Jobs tab (job feed, bidding, bid sheet) | ⬜ | 🟠 | Red banner for an open warranty claim. Bid sheet offer line waits for the owner side to apply an accepted offer. |
| SOS inbox and 10-step dispatch | ⬜ | 🟠 | Vehicle types served can be chosen (session only; the owner app does not read it). The call-out fee stays platform-set. 2026-12-26: the garage job after an SOS has its own page and one final bill (checked on a phone in both apps, with the fixes that followed). |
| Schedule (day strip, day and week, hourly plan, list) | 🟡 | 🟠 | New 2026-12-20. Free hour opens a walk-in booking sheet; each job card has an assign-a-mechanic chip. A job sits in its start hour only. |
| Money (income, receivables, transactions) | 🟡 | 🟠 | New 2026-12-20. Chart by week or month; commission shown as a placeholder 5% tagged "not final"; remind button only shows a toast. |
| Warranty claim reply (accept, refuse, pass to OnGarage) | 🟡 | 🟠 | New 2026-12-20. 24 h note shown. Guarantee deductible not shown (set aside by the owner). |
| Agreed in person (extra work on "stays" jobs) | 🟡 | 🟠 | New 2026-12-20. Records which lines were agreed; the owner checks them on the bill. |
| Cancel request (CancelQuoteSheet) | 🟡 | 🟠 | 2026-12-20: lists linked jobs the owner cancelled free and says not to charge them. Compensation prefill does not subtract them. |
| Team (members, skills, current job, unassigned jobs, add member) | 🟡 | 🟠 | New 2026-12-20. Skills are an optional field of the garage app only. |
| Customers (all and regular tabs, customer sheet, book) | 🟡 | 🟠 | New 2026-12-20. No "service due" (no data) and no message button (chat is tied to a job). |
| Reviews and level (reviews, level, performance) | 🟡 | 🟢 | Built 2026-12-17; no response-time or repeat-customer numbers (not computed). |
| Offers and packages (create, switch, delete) | 🟡 | 🟠 | New 2026-12-20. Kept while the app is open; the owner app does not read them yet. |
| Profile publishing (per-day hours, vehicle types, publish switch) | 🟡 | 🟠 | New 2026-12-20. Goes live at once, as the owner decided. Makes served, gallery, videos, certificates and facilities not built. |
| Settings and Help | 🟡 | 🟠 | Settings has a Home-layout row and a profile link; notification switches are not saved. Help: support phone and FAQ text are placeholders. |
| OnMart (marketplace, parts for jobs, referrals) | ⬜ | 🟠 | Pinned cart bar added 2026-12-20. Baskets exist in the garage form. Order cards wait for a decision on the owner's delivery model. See `onmart-sync-list.md`. |

## OnMart Shop (`apps/parts`) and Technician (`apps/tech`) — not reviewed
| Feature | Design | Process | Notes |
|---|---|---|---|
| Parts: requests and enquiries, orders and dispatch, stock, catalogue, shop profile | ⬜ | 🟠 | |
| Tech: duty check-in, SOS field steps, job cards, parts pickups, garages and rates, earnings | ⬜ | 🟠 | |

## Not built yet
Admin app (OnGarage staff) · backend · Claude-backed AI provider · Laya · push notifications · real publishing for offers, packages, gallery, hours (the garage app now has screens for offers, packages and hours; the owner app does not read them) · payments to the platform · real garage matching by vehicle type.

## Pareto: the vital few (use this to pick what to work on next)
The 80/20 rule (Universal Principles of Design, 133 Pareto): about 80% of use comes from 20% of the features, so work on the few that most owners use most often, or that cost the most when they fail, before the long tail. Until there is real usage data (the search log, then the backend) this ranking is an estimate; replace it with data when it exists.

**The vital few (owner app), in order of use × cost of failure**
1. **Find a garage and book it:** Home (services grid, job chips, search) → garage profile → garage booking form.
2. **Post a quote request and take a bid:** quote request → Bids tab → accept → book a time.
3. **Follow the job to the end:** Activity tab and the workshop sheets (approval, extra work, handover with the code, receipt, rating).
4. **The vehicle:** the active vehicle chip, picking a vehicle, and menus that match the vehicle type (bikes and three-wheelers are common in Sri Lanka, so the vehicle-type gaps belong here).
5. **Emergencies:** SOS and towing: rarely used but the highest cost when they fail.

**The trivial many (leave until the vital few are done):** reels, gallery, staff, certifications, saved garages, language, theme, EV charging, OnMart deals and banners, vehicle removal and handover, weather animation.

**When the user asks "what should we work on?":** read this file, list the not-finished items among the vital few first (design ⬜/🟡 or process 🔴/🟠 that blocks the journey), say why each one earns its place (how many owners meet it, how bad a failure is), name the smallest next step, and only then mention the long tail. Do not suggest a long-tail feature while a vital-few feature is unfinished, unless the user asks for it.

## Suggested order
1. **Finish the owner flows** (design): quote steps 3 and 4, OnBuddy open state, Activity list cards, direct-booking details.
2. **Close the process gaps:** vehicle type (job chips, quote and booking categories, towing and SOS).
3. **Owner tabs not yet reviewed:** OnMart, Account rows and sheets, add vehicle, vehicle details.
4. **Workshop sheets** (approval, handover, rating, receipt).
5. **Replace the dead controls** (process): notification switches and reminders (one push setup), saved garages.
6. **"Match up with the user app":** garage side for offers, packages, profile content, sub-services, vehicle types served.
7. **Parts shop and technician apps.**
8. **Backend, admin app, AI provider.**

## Remaining after 2026-12-09 (owner app first)
1. SOS later steps (tracking, repairing, QR, rating) and tow later stages and operator sheet: look at them on a phone.
2. OnMart Requests, Orders, open wall and enquiries after the landing; OnBuddy open state; Home banners and offers.
3. Handover history, service records sheet, QR bill wording on the tow screen (owner decision).
4. Dead controls: notification switches, service reminders, saved garages.
5. Garage app, parts shop app and technician app (not reviewed); SOS responders filtered by vehicle kind belongs with the garage-app step.
6. Open owner decisions: tester findings F5, F6, F7 and the "Garages with parts" filter.
