# UX/UI principle usage log

This is the working memory of [ui-ux-principles](SKILL.md). Add one entry per refinement (see SKILL.md section 0, step 3). Newest entries first. Keep each entry to a few lines.

Entry format:

```
## YYYY-MM-DD · screen · short description
- 2026-12-06 · owner OnMart persona fixes (cart bar on all tabs, pickup / delivery in the cart, price rows, map card, On Feed naming, part-type help, vehicle picture, warranty year) · C4, C5, C10, C7, C1 · missing: none
- Principles used: C-numbers first, then fallback numbers (UX/UPD/Typography).
- Core missing: none, or the case the core set did not cover and what was used instead.
- Outcome: what changed, and whether the user accepted it.
```

## Entries

- 2026-12-26 · SOS price path built (both apps): inspect, send, owner approves that exact price; approval screen leads with the amount. C2, C4, C6, C10; UX 90, 92; UPD 035, 099.
- 2026-12-25 · SOS flow audit, garage against owner (web 412x915, analysis only): price and approval path split between apps, solo step numbering, missing arrive / code / payment actions, workshop estimate form used at the roadside. C1, C2, C4, C5, C6, C7, C8, C9, C10, C11, C12; UX 90, 91; UPD 099.
- 2026-12-25 · SOS details before accepting (plan only): owner sends voice / photo / one-tap answers; garages ask from a fixed list, answers shared and anonymous. C2, C3, C4, C10, C14; UX 35, 49, 89.
- 2026-12-25 · garage SOS header hierarchy (phone, recommendation only): list/map toggle and settings chip outweigh the title; one title row with a quiet status line, list/map as a floating button. C2, C6, C13; UPD 069, 091, 194; Typography 52.
- 2026-12-25 · garage SOS page, list and map (phone, recommendation only): top area too tall; move switch, settings and list/map into the header band. C1, C2, C5, C7; UX 11, 50; UPD 148, 152.
- 2026-12-25 · garage SOS map view (plan and mock-up `docs/garage-home-variations/garage-sos-map.html`, not built) · C1, C2, C3, C10, UPD 005 · found: the request sheet's map shows the exact spot while the SOS map hides it until accept.
- 2026-12-25 · garage SOS request sheet (recommendation and mock-up `docs/garage-home-variations/garage-sos-detail.html`, not built) · C2, C3, C4, C10, C13, UPD 099, Typography 24 · finding: the sheet's accept is followed by a second accept on the job screen; the place is missing from the sheet.
## 2026-12-25 · garage SOS settings pop-up: two questions, photo tiles, result on the button
- Principles used: C3, C4, C5, C6, C14.
- Core missing: none.

## 2026-12-25 · garage SOS settings sheet: half the height
- Principles used: C2, C3, C5.
- Core missing: none.

## 2026-12-25 · garage SOS page: cards that decide, waiting time, one settings row
- Principles used: C2, C4, C9, C14, C15, UPD 099, UPD 171.
- Core missing: none.

## 2026-12-25 · garage page header: Home's shape, back arrow, one SOS switch
- Principles used: C2, C5, UX 29.
- Core missing: none.

## 2026-12-25 · garage Home: SOS switch mis-taps and closing the garage
- Principles used: C1, C4, C8, C9.
- Core missing: none.

## 2026-12-25 · garage Home: SOS switch, busy and quiet day, team block, booking clash warning
- Principles used: C2, C3, C4, C6, C9, C15.
- Core missing: none.

## 2026-12-25 · garage Home running SOS job card, and the menu's SOS box
- Principles used: C4, C6, C11, C5.
- Core missing: none.
- Outcome: built from the busy / quiet day mock-up; checked in the browser.

## 2026-12-25 · garage Home by kind of garage (one person, team, SOS), mock-up
- Principles used: C2, C4, C6, C7, C14, C15, UPD 035.
- Core missing: none.
- Outcome: mock-up only (docs/garage-home-variations/garage-home-by-kind.html), waiting for the owner.

## 2026-12-25 · garage side menu review (phone), mock-up of three variations
- Principles used: C2 (UX 11), C4, C5 (UPD 035), C7, UPD 094, UPD 168, UX 24.
- Core missing: none.
- Outcome: review and mock-up only (docs/garage-home-variations/garage-menu-variants.html); recommended B (four daily-work boxes + short rows); the owner chose B; built into the app and seen on the phone (fits one screen).

## 2026-12-25 · garage Home header, one quiet line (photo, name, open / closed button); level and rating moved to the menu
- Principles used: C2 (UX 11), UPD 067, C13, C4 (the toggle's toast).
- Core missing: none. Also considered: how the header sits under the phone's status bar.
- Outcome: owner chose variant B over A (status as the large word), then asked for the roomier B+ (band 16 taller, photo 48, name 17/24).

## 2026-12-25 · garage Home, seven fixes after the preset review (picker sheet, one SOS countdown, customer reasons, empty boxes, one edit button, one box title style, chat button half off at rest)
- Principles used: C4, C5, C2, C13, C15, UPD 067, UX 06.
- Core missing: none.
- Outcome: checked on the phone; awaiting the owner and garage owners.

## 2026-12-25 · garage Home first-use question, header hierarchy
- Principles used: C13 (question, then what it does, then reassurance: three sizes and two colours), UX 06 (title broken at a phrase).
- Core missing: none.
- Outcome: awaiting the owner's view.

## 2026-12-25 · garage Home first-use question
- Principles used: C8 (a waiting SOS stays on top of the question), C2 / UX 06 (the question now fits all three answers), C4 (each answer says what Home will show), C1 (icon and chevron), C9 (a named skip).
- Core missing: none.
- Outcome: rejected. The owner prefers the plain sheet (title, subtitle, ✕, text-only options); only the space between the options was reduced.

## 2026-12-07 · owner Bids card · offer and market note moved into the price box
- Principles used: C2, C10, C13, UPD 152 (proximity), UPD 148.
- Core missing: none.
- Outcome: one price (after the offer), offer and comparison inside the box, distance joins the time line, category dropped.

## 2026-12-05 · Owner OnMart header trial 2: sections as underlined text tabs
- Principles used: C5 (white tab bar and blue-band chips exactly as Bids), C13 / UPD 035 (two tab levels look different; one weight, so no word moves), UPD 030 (the open section has a line as well as brighter text).
- Open: notices cover the section tabs while shown; awaits the owner's keep / revert.
- Core missing: none.

## 2026-12-05 · Owner OnMart header trial: sections as icons on top
- Principles used: C5 (Received / Pending / Expired and order states use Bids' tabs on Bids' line), C11 / UPD 127 (the order is sections, then identity, then the page's lists), UPD 030 (the chosen section has a filled backing, not only yellow), C7 (44px section targets).
- Result: reverted at the owner's request the same day.
- Core missing: none.

## 2026-12-04 · Owner OnMart pinned headers matched to Bids / Activity
- Principles used: consistency (same band, spacing, flat foot and chip style as Bids, the benchmark), recognition (Received / Pending / Expired keep Bids' icons and counts).
- Core missing: none.
- Outcome: Requests and Orders show their lists as outlined chips on the blue band, On Feed's categories moved onto the band and fold like the others, Shops keeps its own top and only its pinned sections match. UnderTabs removed. Typechecked; checked in the browser at 412 and 360, not on a phone. The user then asked for Bids' row positions: title, vehicle and icons on top, OnMart's sections on Bids' tab line (Shops too). That second change is not type-checked or viewed.

## 2026-12-04 · Owner OnMart sections on top (steps 1 and 2) · reverted
- Principles used: none; a revert.
- Core missing: none. Do not move OnMart's sections to the top or remove its bottom bar or greeting unless the user asks again.
- Outcome: the user saw steps 1 and 2 and asked for the previous design back. Stand-in part pictures kept. Typechecked; checked in the browser.

## 2026-12-04 · Owner OnMart as a space inside OnGarage, step 1 of 5 · header and sections on top
- Principles used: UPD 113 and C5 (back arrow = leaving a space; sections of the space on top), C2 and UPD 148 (greeting removed), C3 (vehicle always visible, sections visible with badges), UPD 069 noted (top tabs are a longer reach), C14 (stand-in pictures instead of empty circles).
- Core missing: none. Open: the bottom bar still duplicates the sections until the other three have the header.
- Outcome: user approved. Typechecked; 412 and 360 checked; OnMart browser test: only the open wall checks fail, as before. Not on a phone.

## 2026-12-04 · Owner offer cards · chevron on details
- Principles used: C1 and UPD 005 (the chevron says it opens more), C5 (same as the card's own "විස්තර ›" link).

## 2026-12-04 · Owner Bids, Activity, Requests, Orders tabs · equal width, badges kept
- Principles used: Typography 31 and C13 (a chosen tab keeps its width), UPD 035 (all five tab rows the same, with OnChat), UPD 069 (equal targets), C4 (count badges unchanged and always readable).
- Core missing: none. The benchmark note "the open pill keeps its width" now also holds for position.
- Outcome: user asked for it. Measured at 412 and 360, including two-digit counts; not on a phone.
## 2026-12-04 · Owner offer cards · only accept is a button
- Principles used: C6 and UPD 067 (one filled action per card), UPD 091 highlighting, C1 and C7 (blue links, 44px tap height). Requests and Bids (after its release), benchmark updated.

## 2026-12-04 · Owner OnChat header tabs · equal and still
- Principles used: Typography 31 and C13 (a selected tab keeps its width), UPD 035, UPD 069 (two large equal targets).
- Core missing: none. Deviates from Activity and Bids, where the chosen tab still fits its label.
- Outcome: user reported it looked like a bug. Measured the same width for both choices at 412 and 360; not on a phone.

## 2026-12-04 · Owner OnMart Requests · one request apart from the next
- Principles used: C5 and UPD 035 (the Bids job block and grey band, Received only), UPD 152 proximity and 067 figure-ground.
## 2026-12-04 · Owner OnChat empty states · the app's empty page
- Principles used: C5 and UPD 035 (EmptyPage as on Bids and Activity: no card, centred, same height), C14 (each chip and the search keep their message and a next-step link).
- Core missing: none.
- Outcome: user asked for it. Typechecked all apps; measured in the browser at 412 against Activity; not on a phone.

## 2026-12-04 · Owner OnChat inbox header · measured as Activity's
- Principles used: C5 and UPD 035 (Activity's band, title row, pill tabs and icon chips, same positions), C3 (current and ended as visible tabs), UX 24 (four chips), UX 50 (search behind a visible icon, as Activity's calendar).
- Core missing: none. Trade-off: search is one tap away instead of always on screen.
- Outcome: user asked for it. Typechecked all apps; measured in the browser at 412, checked at 360; not on a phone.

## 2026-12-04 · Owner OnChat, step 6 of 6 · Sinhala labels and final check
- Principles used: UX 06 and C5 (job card heading, terms and new-messages line in Sinhala, with English entries), Typography 60 (the reply bar's text may take two lines at 360).
- Core missing: none. Open: the inspection report's total includes agreed work its lines do not list (C10); chips are 36px.
- Outcome: user approved. Typechecked all apps, 248 unit tests pass; browser checked at 412 and 360 and in English, not on a phone.

## 2026-12-04 · Owner OnMart landing · what waits for the owner
- Principles used: UX 13 and C4 (answers and job parts shown with the next step), UPD 168 (under the action card, seen on opening), UX 33 (a quiet row, nothing when nothing waits), UPD 148 (the all-deals tile repeated the chip).

## 2026-12-04 · Owner OnMart landing · no list at the end, no repeated tiles
- Principles used: UX 11 and UPD 035 (Home ends without a full list), UPD 148 (wall and kit tiles repeated), UPD 155 (reply time shown while sorted by it). Offers stay above nearby (owner's choice).

## 2026-12-04 · Owner OnChat conversation, step 4 of 6 · header and job card
- Principles used: UX 11 and UX 50 (job card short: job, date, price; the rest behind "විස්තර"), UPD 006 alignment (left-aligned, 13px), UPD 069 and C9 (cancel off the top bar, into the opened job details; also in Activity's details), C7 (44px round call and buttons, full garage name).
- Core missing: none. Opt-in props; other apps unchanged.
- Outcome: user approved. Typechecked all apps; checked in the browser at 412x915, not on a phone.

## 2026-12-04 · Owner OnMart landing · made to read like Home
- Principles used: C5 and UPD 035 (Home's section titles, spacing and garage card), C2 and UPD 148 (card cut to three lines, one ad mark per card, no emoji), C3 (live stock shown where it helps choose), UPD 006 alignment (all-shops list moved to 16px).

## 2026-12-04 · Owner OnChat inbox, step 2 of 6 · sections, five chips, empty states
- Principles used: UPD 099 and C4 ("needs your reply" first, by the same ownerNeed rule as the job cards), UX 24 (seven chips to five), C14 (a message and a next step for each chip and for a search), UX 06 and C5 (tags use the chips' words).
- Core missing: none. Open for step 3: the fifth chip is still off screen at 412; row tags repeat the section heading.
- Outcome: user approved. Typechecked all apps; checked in the browser at 412x915, not on a phone.

## 2026-12-04 · Owner OnChat inbox, step 1 of 6 · truthful rows
- Principles used: C4 and C14 (a shop's quote shows instead of "no messages"), C3 and UPD 155 (each row names its part or job), C7 and Typography 20 (row text 12px and up, preview 13.5px), UPD 035 (row tags match the filter chips' words).
- Core missing: none. Opt-in props and optional fields; other apps unchanged.
- Outcome: user approved starting step 1. Typechecked all apps; checked in the browser at 412x915, not on a phone.

## 2026-12-02 · Owner app quick service and quick part flows · echo the choice, stock first, one filter row, map parity
- Principles used: C4 and UX 13 (the chosen service or part is the page title, and each list names it), C6 and UPD 035 (the result card leads with stock and price, as the benchmark leads with the price), C3 and C2 (range and count say the distance once; sort and range read as one kind of choice), C5 (one selected style on every chip row), UPD 067 (the map's range ring and labelled pins, as on OnGarage), C7 (labels 12px and up).
- Core missing: none. Not done: the floating OnChat pill over the list while scrolling (App-level control; the list already has 110px bottom room). Garage and parts apps still use the card's old order (opt-in prop). The "Free Quote" label stays English: it is the benchmark's term on Bids and Home.
- Outcome: built as the user asked, in the suggested order. Typechecked all four apps; not yet in a browser or on a phone.

## 2026-12-02 · Owner app job details · cards / rows switch beside the time chip
- Principles used: C5 and UPD 035 (the Bids hamburger and rows), C3 and UX 24 (one line per bid to compare), C1 (a visible 40px control), C2 (request details already show rows, so no switch there).

## 2026-12-02 · Owner app OnMart Requests · a quotation opens the garage-style profile
- Principles used: UPD 035 and C5 (the bid view's frame, tabs and styles from the Bids benchmark), C10 (the offer's price and terms in a receipt-style block at the top), C6 and UPD 069 (Add to cart in the accept button's place, the lowest offer in green), UPD 099 (price, then terms, then profile), C1 (the cart state shows on the button).
- Core missing: none.
- Outcome: built in the single-part card; basket cards (several parts from one shop) still use the shop sheet. Typechecked; not yet in a browser or on a phone.

## 2026-12-02 · Owner app OnMart · search and map as one pill
- Principles used: UPD 035 and C5 (Home-style pill), C1 and UPD 069 (the map is a visible 40px button inside the bar, with a label), UPD 067 (navy figure on the white pill), C4 (a blue ring shows the bar is active), UPD 094 (line icons, not emoji).

## 2026-12-02 · Owner app · order details matched; header tag removed from every details window
- Principles used: UPD 035 and C5 (same frame as jobs and requests), C2 (the tag had no function), UPD 099 (hold time, steps and code before the rest), C6 (the next action in the footer), C13 (a label on the request's type).

## 2026-12-02 · Owner app · request details matched to the job details
- Principles used: UPD 035 and C5 (one full-screen frame and subject card for jobs, bookings and requests), UPD 099 (what was asked, time left, then the answers to choose from), C15 (the real time left), C3 (counts with words and icons), C9 (cancel asks first), C2 (reference and range after the decision).

## 2026-12-02 · Owner app · one empty state everywhere
- Principles used: UPD 035 and C5 (the Bids empty tab everywhere), C14 (the empty state names the next step with a link or button where one exists), C2 (no card around a message).

## 2026-12-02 · Owner app OnMart Orders · step 4 (checks)
- Checked on screen at phone size: an expired hold, a rejected and a returned part, delivery to a garage, the fitting-garage button, the job chip and the folding header. No new principle needed.

## 2026-12-02 · Owner app OnMart · shop profile as the garage profile (all shop entry points)
- Principles used: UPD 035 and C5 (ShopSheet now uses GarageReviewsSheet's frame, styles, tabs overview / info / media / reviews and five-action row), C1 (the profile is a tab, not a text link to a second sheet), C2 (one profile, the second "full details" sheet removed), C6 (footer: ghost "විමසීම" and the primary parts request), UPD 067 (picked-parts count sits in the primary button).
- Core missing: none. Trade-off: the in-page parts menu became a stock search button (C3 recognition kept in the search sheet). Reviews are mock data (user chose option 1).
- Outcome: user chose mock shop reviews and asked for it everywhere in OnMart. Typechecked; not yet checked in a browser or on a phone.

## 2026-12-01 · Owner app OnMart Orders · step 3 (completed and cancelled cards)
- Principles used: C9 (cancelling a reservation asks first and says what happens), C10 and UPD 064 (what an ended order means for the money), C1 (another shop, rate and fit on the card), UPD 094 (a speech bubble for chat), UPD 069 (Show code above the list), C14 (a chip-hidden tab says so).

## 2026-12-01 · Owner app OnMart Orders · step 2 (current order cards)
- Principles used: C1 and C6 (show code and check on the card), C2 (one card per pickup), C11 (step progress), C15 (the real hold time), C10 (check before paying), UPD 194 (amber label when the owner is needed).

## 2026-12-01 · Owner app OnMart Orders · step 1 of matching Activity (header, tabs, chips)
- Principles used: UPD 035 and C5 (Activity's band, measured the same), C3 (stage tabs and source chips), C2 (no calendar), C14 (centred empty tabs).

## 2026-12-01 · Owner app OnMart Requests · empty message at the Bids height; empty cart text
- Principles used: UPD 035 and C5 (measured to the same position as Bids), C4 (the empty cart names the next action).

## 2026-12-01 · Owner app OnMart Requests · empty tabs as on Bids
- Principles used: UPD 035 and C5 (the Bids empty tab itself: no card, centred, soft pill button), C14.

## 2026-12-01 · Owner app OnMart · two small layout fixes (cart, search range)
- Principles used: C7 and Typography 60 (no label under the price, no word or number alone on a line).

## 2026-11-30 · Owner app OnMart Requests · step 6 of matching Bids (cleanup and checks)
- Principles used: UPD 067 figure-ground and UPD 069 (the chat button steps aside from offer buttons while scrolling), UPD 148 (the old request card and comparison screen removed).

## 2026-11-29 · Owner app OnMart Requests · step 5 of matching Bids (rows view and offers map)
- Principles used: UPD 035 and C5 (the Bids header icons), C10 (a price button says how many parts it adds; fit and referral stay visible), C3 (one request on the map, chosen at the top), C8 (no notice over the map's controls), UPD 067 figure-ground (pins moved apart; the owner's dot under them).

## 2026-11-29 · Owner app OnMart Requests · step 4 of matching Bids (several-part card)
- Principles used: UPD 035 and C5 (same card as a single part), C10 (a total says which parts it covers; no "cheapest" across different part counts), UPD 099 (shop offers on the page), C2 (cheapest mix only when it helps; range row instead of the map), C9 (cancelling the rest says reserved parts stay).

## 2026-11-28 · Owner app OnMart Requests · step 3 of matching Bids (waiting and ended single-part cards)
- Principles used: UPD 035 and C5 (the Bids waiting and expired cards), C9 (delete asks first and says what happens), C4 (the summary says the new request replaces this one), UX 35 (sending again needs no retyping).

## 2026-11-28 · Owner app OnMart Requests · step 2 of matching Bids (single-part card)
- Principles used: UPD 099 and C3 (offers on the page, not behind pop-ups), C13 (part first, price largest), C15 (the request's real time left), C2 (a range row replaces the large map; details hold the rest), UPD 091 and 087 (no pulsing or sweeping), C9 (cancel moved into details).

## 2026-11-28 · Owner app OnMart Requests · step 1 of matching Bids (header, tabs, grouping)
- Principles used: UPD 035 and C5 (Bids header and Received / Pending / Expired), Typography 31 (pill tabs keep their width), C4 and C14 (empty tabs say where the request is), UPD 064 (finished requests open Orders; an open window is never moved from under the owner).

## 2026-11-28 · Owner app OnMart · sending a part request
- Principles used: UPD 035 and C5 (the job request's flying token), C4 (it shows where the request now is).

## 2026-11-28 · Owner app Quick Parts, parts shop requests · same part categories
- Principles used: UPD 035 and C5 (one category list in the request, on the OnMart home and in the shop app), C3 (the shop sees the buyer's category by name).

## 2026-11-28 · Owner app · part categories by vehicle type
- Principles used: UX 24 and C3 (seven categories shown, the rest behind +N), C2 (only the vehicle's own categories), UPD 035 (same grid, tick and chips as the quote request). Tile pictures are placeholders.

## 2026-11-28 · Owner app · three bugs found by the browser tests
- Principles used: C10 (a stopped job shows only the inspection fee, no warranty or rating), C1 and UPD 069 (details link clear of the OnChat button; Minimize not covered by a faded bar).
- Core missing: none.
- Outcome: fixed and checked in the browser; not on a phone; not type checked.

## 2026-11-27 · Owner part request, step 3 · OnBuddy for parts
- Principles used: C5 (the quote request's helper, same place), C3 (names to recognise instead of recall), UX 05 and C10 (suggestion only, fit not promised), C14 (waiting and unclear states).
- Core missing: none.
- Outcome: user said start step 3. Checked in the browser; not on a phone; not type checked.

## 2026-11-27 · Owner part request, step 2 · summary and starting at the right step
- Principles used: C10 (everything shown before sending), C5 (the quote request's summary card), UX 89 and UX 49 (a named part skips the step it answers), UPD 148 (unused short form removed).
- Core missing: none.
- Outcome: user said start step 2. Checked in the browser; not on a phone; not type checked.

## 2026-11-27 · Owner part request and quote request, step 1 · one shape for both
- Principles used: C5 and UPD 035 (same header, cards, chips and footer), C3 (vehicle changeable, categories and common parts shown), C11 (four named steps), UX 89 (usual answers preselected), C2 (delivery left to the offer).
- Core missing: none.
- Outcome: user approved all five; it replaces the short pop-up. Checked in the browser, not on a phone; not type checked.

## 2026-11-27 · Owner part request, step 4 · short form
- Principles used: C2 and UX 35 (only what is needed first), C3 (a photo stands for an unknown name), UX 89 (usual answers prefilled in one line), UX 50 (details hidden behind a clear control), C4 (disabled button says what is missing).
- Core missing: none.
- Outcome: user approved. Checked in the browser at 390 wide; not on a phone.

## 2026-11-27 · Owner job parts, step 3 · buy without leaving the job
- Principles used: UX 49 (whole purchase over the job card), UPD 099 and C10 (offer order, total before reserving), UX 05 (referral disclosed beside the offer), C4 and C6 (one footer action per state), C14 (waiting, wrong and done states), UPD 074 (wrong part has a way back).
- Core missing: none.
- Outcome: user approved all four. Not yet checked on a phone; not type checked.

## 2026-11-27 · Owner job parts, steps 1 and 2 · one status per part, a task not an approval
- Principles used: C4 and UPD 035 (one status and one next action everywhere), C3 (details prefilled), C8 and UX 33 (one reminder), C10 (not billed until confirmed), UPD 074 forgiveness (disagree with undo, no duplicate requests), UX 49 (job link kept on every route).
- Core missing: none.
- Outcome: user said yes to all three. Not yet checked on a phone; not type checked.

## 2026-11-27 · Owner OnMart rows · Home's garage rules for shops
- Principles used: C3 (saved and bought-from rows), C1 and C4 (the heart now saves), UX 05 (ads after organic rows, still labelled), C2 and UX 24 (one nearby row with three choices), UPD 099 (own shops first), C5 (same rules as Home).
- Core missing: none.
- Outcome: user approved all four decisions. Not yet checked on a phone; not type checked.

## 2026-11-27 · Owner OnMart Shops, step 3 · Home's banner and rows, a bar that stays
- Principles used: C5 (Home's banner, row titles, card text sizes), UX 24 (four shop rows instead of six), UX 05 (paid banners and rows still marked), C6 and UPD 069 (ask stays in reach), C7 (shop card text 12px and up).
- Core missing: none.
- Outcome: user said go. Not yet checked on a phone; not type checked.

## 2026-11-27 · Owner OnMart Shops, step 2 · Quick Parts tiles, filters with the shop list
- Principles used: C5 (Home's Quick Booking measurements), C3 and UPD 140 (picture with a name, no two tiles share a picture), C2 and UX 50 (sorting and distance only at the shop list and map), Typography 60 (short one-line tile names).
- Core missing: none.
- Outcome: user said go. Not yet checked on a phone; not type checked.

## 2026-11-27 · Owner OnMart Shops, step 1 · Home's header, action card and search
- Principles used: C5 and UPD 035 (Home's header, card styles and order), C3 (vehicle shown and changeable), C6 and UPD 168 (ask for a part first), UPD 099 (parts the garage waits for before shopping), UPD 030 (red kept for SOS), UX 50 (map behind its button).
- Core missing: none.
- Outcome: user approved all four decisions. Not yet checked on a phone; not type checked.

## 2026-11-27 · Owner running job · a waiting approval follows the toggle
- Principles used: UPD 113 mapping and C4 (the card answers the toggle at once), C2 (no approval asked of someone standing at the garage), C10 (switching approves nothing; in-person items are checked on the bill).
- Core missing: none.
- Outcome: user changed the earlier rule that a waiting request stays open. Not yet checked on a phone.

## 2026-11-26 · Owner booking, staying step · same toggle as the job card
- Principles used: C5 and UPD 035 (one shared StayToggle in both places), C2 and UPD 148 (two large cards and a repeated sentence removed), C6 (choice lighter than the next button's job), UX 05 (nothing preselected), C4 (meaning line in a fixed space).
- Core missing: none.
- Outcome: user asked. Not yet checked on a phone.

## 2026-11-26 · Owner running job card · stay or leave as a two-way toggle
- Principles used: C1 and UPD 005 (looks changeable), C3 (both answers visible, unlike an on/off switch), C4 (line under it says what the choice means), C5 (navy chosen pill), C7 (44px), Typography 31 (constant width and weight), C9 (no confirm, reversible).
- Core missing: none.
- Outcome: user asked for a toggle. Not yet checked on a phone.

## 2026-11-26 · Owner running job card · the "your turn" tint removed
- Principles used: C2 (the pill, the amber "your reply" tag and the progress line already say it is the owner's turn).
- Core missing: none.
- Outcome: user asked. Not yet checked on a phone.

## 2026-11-26 · Owner booking and running job · stays or leaves
- Principles used: UX 89 and UPD 148 (one question instead of tracking plus staying), UX 05 (nothing preselected), C10 (in-person items shown against the agreed price before the code), C2 (no approval or buy nudges for someone standing there), UX 28 (matches how people wait at the garage), C9 (the switch is one tap, reversible).
- Core missing: none.
- Outcome: user approved all three decisions. Not yet checked on a phone; not type checked.

## 2026-11-26 · Owner OnMart entry · permission pop-up removed
- Principles used: C8 and UX 33 (the user says owners already know this, so it does not earn an interruption). Replaces the pop-up entry below.
- Core missing: none.
- Outcome: user asked to remove it. The owner's phone number is still not sent to shops.

## 2026-11-26 · Owner OnMart permission pop-up · one row per thing asked for
- Principles used: UX 05 and C10 (copy matches what is sent; owner phone no longer sent to shops), C13 and UPD 099 (title says what is asked; name, detail, reason), C2 and UPD 148, C4 ("දැන් නොවේ"), C8 and UPD 087 (asked once, switch in settings).
- Core missing: none.
- Outcome: user chose to hide the phone number. Not yet checked on a phone.

## 2026-11-26 · Owner running job cards · total-and-note box removed
- Principles used: C2 and UPD 148 (the approval pop-up already shows the total and the rule).
- Core missing: none. Trade-off: the first approval card now shows no price before opening (C10).
- Outcome: user asked to remove it. Not yet checked on a phone.

## 2026-11-26 · Owner workshop buttons · action line, then price line
- Principles used: C13 and Typography 52 (action first, figure bold on its own line), C10 (price stays on the button), C5 (one shared FlowButton `detail` line), C7 and Typography 60 (no forced wrap or stray separator), UPD 006 (icon beside the action so both lines centre).
- Core missing: none.
- Outcome: user asked for it on all phone widths. Not yet checked on a phone.

## 2026-11-26 · Owner running job card · new total on its own line
- Principles used: C13 (condition and figure on separate lines, the figure stands out), C5 (same two lines on both approval cards).
- Core missing: none.
- Outcome: user gave the format, to hold on every phone width. Not yet checked on a phone.

## 2026-11-26 · Owner Recon sheet · two cards as the choice, fewer words
- Principles used: C2 and UPD 148 (the same fact said three times removed), C10 (warranty and new total before choosing), UPD 006 (same rows in both cards), UX 05 (nothing preselected), C1 and UPD 113 (cards are the choice, one button that names it).
- Core missing: none.
- Outcome: user approved. Garage warranty periods shown when given. Not yet checked on a phone.

## 2026-11-26 · Owner running job card · pill aligned, clock in the job box
- Principles used: UPD 006 alignment (pill on the same left edge as the box), UPD 152 proximity (the clock beside the job it times), C2 (the clock's empty row removed).
- Core missing: none.
- Outcome: user asked for it. Not yet checked on a phone.

## 2026-11-26 · Owner Activity header · never rests half folded
- Principles used: UPD 064 and 113 (the band moves one to one with the scroll), UX 13 (it settles at once to open or folded).
- Core missing: none.
- Outcome: user reported it stuck mid-way. Not yet checked on a phone.

## 2026-11-26 · Owner approval sheet · evidence, decision, total
- Principles used: UPD 099 (finding and photo, then the choice, then the total), UPD 152 and C10 (the not-charged rule under the question), C6 and UPD 069 (one full-width approve; stop as a quiet red link under it), Typography 60 (no wrapped button leaving a stray word), C5 (soft box, 22px cards, amber chip, receipt total).
- Core missing: none.
- Outcome: user asked for it. Also used for extra work and changing an answer. Not yet checked on a phone.

## 2026-11-26 · Owner Activity header · folds as the Bids header does
- Principles used: C5 (same fold distance and behaviour), UPD 064 feedback in step with the finger (no layout jump under the scroll).
- Core missing: none.
- Outcome: user reported a rough fold. Not yet checked on a phone.

## 2026-11-26 · Owner running job · inspection stage
- Principles used: C4 and UX 13 (expected time for a long wait), UPD 087 and C8 (calm card, notify only for changes), C15 (late only when the time has passed), C10 (fee stated before the report).
- Core missing: none.
- Outcome: approved. Not yet checked on a phone.

## 2026-11-26 · Owner running job · the bar waits for the owner's confirmation
- Principles used: UPD 116 mental model and C11 (the step number matches what the owner is being asked; it never jumps past a step they have not accepted).
- Core missing: none.
- Outcome: user reported confusion at 4/7. Not yet checked on a phone.

## 2026-11-26 · Owner handover question · a real process behind "no"
- Principles used: C4 and UPD 116 (the card says what happens next; progress goes back to step 1), C9 and UPD 074 (one question before sending, a way back, "handed over now"), C10 (free cancel stated), C5 (same box on card and chat).
- Core missing: none.
- Outcome: user approved with two reasons only, no police advice, 2 hours. Not yet checked on a phone.

## 2026-11-26 · Owner running job, step 6 · payment and cancellation wording
- Principles used: C10 (the claim names the amount and says the garage confirms), C4 (chosen date on its button; work shown as paused), UPD 029 (red only for lateness), UPD 074 (safe choice first, cancel with a fee second in soft red).
- Core missing: none.
- Outcome: approved; the six steps are done. Warranty claim to be revisited. Not yet checked on a phone.

## 2026-11-26 · Owner finished job card, step 5 · one next step
- Principles used: C2 and UPD 099 (pay, then rate; history only in details), C8 and UPD 087 (the garage's rating on the card only when a low one is unanswered), C5 (quiet foot row).
- Core missing: none.
- Outcome: approved. Not yet checked on a phone.

## 2026-11-26 · Owner running job, step 4 · one button style and readable text
- Principles used: C5 (FlowButton on the card and pop-ups), C7 (13px minimum, long labels wrap), UPD 029 (soft red only for a risky confirm).
- Core missing: none.
- Outcome: approved. Warranty pop-up left for later. Not yet checked on a phone.

## 2026-11-26 · Owner running job, step 3 · rare actions in the details view
- Principles used: C2 and UX 50 (rare actions off the card), C9 and UPD 069 (cancel away from confirm buttons, last and red), C7 (44px rows).
- Core missing: none.
- Outcome: approved. Not yet checked on a phone.

## 2026-11-26 · Owner running job, step 2 · collect and approval pop-ups
- Principles used: UPD 099 (unapproved handover items first), UPD 113 and UX 06 (buttons named in full), C10 (new total and finish time before opening; extra work's effect on current work stated).
- Core missing: none.
- Outcome: approved. Not yet checked on a phone.

## 2026-11-26 · Owner running job card, step 1 · the owner's turn
- Principles used: C4 and UPD 116 (one source, ownerNeed, drives the pill, the action box and the progress line), UPD 099 and C6 (the action sits above the progress bar), UPD 087 (nothing shown while waiting on others), C5 (Bids amber chip).
- Core missing: none.
- Outcome: user approved step 1 of 6. Buttons, text sizes, rare actions and pop-ups are later steps. Not yet checked on a phone.

## 2026-11-26 · Owner Bids and Activity headers · made the same
- Principles used: C5 and UPD 035 (one header on both), UPD 006 alignment (rows at the same height, wrapper padding removed), C13, C7 (32px icon boxes with extra hit area). Bids was the model.
- Core missing: none.
- Outcome: built; not yet measured in a browser.

## 2026-11-26 · Owner Bids map · floating header like the SOS map
- Principles used: C5 (SOS map's round button and pill; the Bids sort chips and colours), C2 and UPD 067 (the blue band steps aside so the map fills the page; a title and bid count instead of a search box), C1 (the chips now do something on the map: the first pin of the chosen order is picked out), framing round the owner and all pins.
- Core missing: none.
- Outcome: built as asked. Not yet checked on a phone.

## 2026-11-26 · Owner booking, tracking step · the rule box stays put
- Principles used: UPD 035 consistency of position and C5 (what does not change with the choice does not move), UPD 152 (the explanation stays next to the choice it explains). Space is reserved for the longer text instead of a fixed height.
- Core missing: none.
- Outcome: user asked for it. Not yet checked on a phone.

## 2026-11-26 · Owner Bids · next step in empty tabs
- Principles used: C14 and UX 15 (the empty state names the next step), UPD 087 and C2 (a post button only when nothing is waiting or received; a link to the other tab otherwise; none on Expired), C5 (Home's wording, the flow button), C10 ("free" by the button), Typography 60 (Pending title shortened).
- Core missing: none.
- Outcome: user approved. Not yet checked on a phone.

## 2026-11-26 · Owner completed job details · same hierarchy as the job details
- Principles used: UPD 099 (job and cost, then bill, cover, service record, review, history), C2 (the three-cell strip, the repeated garage row and the repeated receipt number removed), C5 (the same card, soft box, headings and money style), C13.
- Core missing: none.
- Outcome: built as asked. CompletedRecord's new order also shows in a session job's details. Direct booking details still old. Not yet checked on a phone.

## 2026-11-26 · Owner booking, soonest confirmation · one answer on screen
- Principles used: C2 and UPD 067 figure-ground (the day and time choices hide while the soonest slot waits for a yes, so two dates are never shown together), UPD 074 forgiveness (saying no brings the owner's choice back unchanged).
- Core missing: none.
- Outcome: user asked for it. Not yet checked on a phone.

## 2026-11-26 · Owner posted-job details · Activity card on top, decision first
- Principles used: UPD 099 inverted pyramid (job, time left, bids, then map and what was sent), C2 (the three-cell strip repeated the count and lowest price; empty photo and voice sections merged into one card), C5 (Bids-tab chip, count label, bid cards, FlowButton), C1 (other bids folded behind a visible link once one is chosen).
- Core missing: none.
- Outcome: built as asked. The direct-booking details view is unchanged. Not yet checked on a phone.

## 2026-11-26 · Owner Bids · empty tabs without a card
- Principles used: UPD 067 figure-ground and C2 (no card around nothing; the message alone, centred), C14 (the empty state says what is missing and when it appears).
- Core missing: none.
- Outcome: user asked for it. Suggested, not built: a "new quote" button in the empty state. Not yet checked on a phone.

## 2026-11-26 · Owner Bids and Activity · one place per job
- Principles used: C2 (each tab answers one question), C4 and UX 134 (a notice says where the job went), C15 (the Bids badge counts only what needs the owner). The job's bid history stays in its detail view.
- Core missing: none.
- Outcome: user approved the hand-off at the garage's confirmation. Not yet checked on a phone.

## 2026-11-26 · Owner bid booking, tracking step · same step as the garage booking
- Principles used: C5 (one shared TrackStep and the same return-to-summary behaviour), C11 (step count updated), C10 (approval rule shown for both choices).
- Core missing: none.
- Outcome: user asked for it. Open: muting for "without live". Not yet checked on a phone.

## 2026-11-26 · Owner bid booking, review step · same summary card as the garage booking
- Principles used: C5 (BookingSummaryCard in both), C10 (the agreed price inside the card; the 2-hour answer rule before sending), C1 (chevron only on lines that can be changed here), C2 (garage named once; empty attachments line left out).
- Core missing: none.
- Outcome: user asked for it. Not yet checked on a phone.

## 2026-11-26 · Owner bid booking, date and time · merged as in the garage booking
- Principles used: C5 (one day-and-time step with the same cards, soonest confirmation and back button), UX 49 (one step fewer), C4 (the button names what is missing).
- Core missing: none.
- Outcome: user asked for it. Not yet checked on a phone.

## 2026-11-26 · Owner garage booking, header · back first, close quiet and last
- Principles used: C6 and UPD 067 (the often-used back is the solid white button; close, which drops the request, is faint), UPD 069 (46px targets kept apart by the pill), C7 (white at 75% on the navy band stays legible). Trade-off: close moved from the app's usual left place; user's decision.
- Core missing: none.
- Outcome: user asked for it. Open: confirm on close; bid booking and quote headers still have close on the left. Not yet checked on a phone.

## 2026-11-26 · Owner garage booking, header · back chevron in the step pill
- Principles used: C1 (a chevron on a round disc), C7 (40px disc with extra hit area), C5 (mirrors the icon disc). Trade-off noted: back usually sits left; the user chose the right end, which also keeps it away from close.
- Core missing: none.
- Outcome: user chose the position. Open: confirm on close not decided. Not yet checked on a phone.

## 2026-11-26 · Owner garage booking, tracking step · choice apart from explanation
- Principles used: C5 (laid out like the part-type step), C2 and UPD 099 (two short choices, the picked one explained below), C10 (the approval and close-code rule shown for both choices), UPD 107.
- Core missing: none.
- Outcome: user chose option A of three. Open: muting step updates for "without live" is not built yet. Not yet checked on a phone.

## 2026-11-26 · Owner booking, soonest slot · confirmed before moving on
- Principles used: C4 (a sheet names the date and time and says nothing is sent yet), UPD 074 forgiveness (a way out that changes nothing), C6 (confirm is the filled button), C5 (the soonest card's colours and the flow buttons). C9 noted: the step is reversible, so a confirm is not required by it; the user asked for one because one tap chose and advanced.
- Core missing: none.
- Outcome: user asked for it. The soonest card stays after a choice, and the short time chips are back. Not yet checked on a phone.

## 2026-11-26 · Owner booking, day and time · times drawn like the day cards
- Principles used: C5 and UPD 171 (one card for date and time: small label, big number, small label), C3 and UPD 127 (six times in a 3x2 grid, in order), C2 (the repeated picked-day line is left out where the day is in view; the soonest shortcut leaves once a day is picked).
- Core missing: none.
- Outcome: user chose the grid option. Not yet checked on a phone.

## 2026-11-25 · Owner garage booking, summary step · drawn as an Activity card
- Principles used: C5 (the Activity card: picture and garage, soft box with job and plate, footer line), C2 (the garage card above is hidden here so the garage is named once; empty attachments line left out), C1 (each choice line has a chevron and opens its step), C10 (the 2-hour answer rule before sending), UPD 099.
- Core missing: none.
- Outcome: built as asked. Not yet checked on a phone.

## 2026-11-25 · Owner garage booking, tracking step · choices drawn like the other steps
- Principles used: C5 (same heading with tick and the navy-with-yellow-edge choice as the part types), C1 (benefit chips that looked tappable became plain lines; a radio mark shows the choice), C2 (removed lines that repeated each title), C7.
- Core missing: none.
- Outcome: built as asked. Not yet checked on a phone.

## 2026-11-15 · Owner Home header · vehicle line weight, logo spacing
- Principles used: C13 (plate and vehicle name share one weight, so the chip reads as one control), C2 (16px gap keeps the logo clear of the location chip), UPD 152 proximity.
- Core missing: none.
- Outcome: user asked for the small change set. Not yet checked on a phone.

## 2026-11-10 · Owner Bids tab · accept on the card, timer in hours, map permanent
- Principles used: C6 (accept sits on the card as the one primary action), C9 (the accept confirm and the new delete confirm stay; no other window opens), C4 (the timer names the closing time in hours and minutes, and updates per minute, not every second: UPD 087), C7 (delete target 44px), C13 (the title is Sinhala, as every other label; English only for brand names).
- Core missing: none.
- Outcome: user asked for accept from the card, no navigation to other windows, the timer to show time left, and the map to stay. Not yet checked on screen.

## 2026-11-10 · Towing step 2 (route) · placing feedback
- Principles used: C2 (removed the "දැන් සකසන්නේ" chip: the pin label and the highlighted row already say which place is set), C8 and UPD 087 (spinner only after 1 s, not on every move), C4 (the pin label names the place being set), C7 (names wrap onto two lines), coordinates never shown as text.
- Core missing: none.
- Outcome: user agreed with the proposed changes.

## 2026-11-10 · Towing step 5 · arrival as SOS, owner waits for operator
- Principles used: C4 (the arrival card says the truck is here and that the owner is waiting for its confirmation), C11 (the ETA and distance drop away at arrival, as on SOS), C12 (the flow ends on a clear confirmation).
- Core missing: none.
- Outcome: user asked for the SOS arrival pattern, with the operator confirming arrival and the owner waiting.

## 2026-11-10 · Towing step 4→5 · send hands over to a tracking screen with notices
- Principles used: C11 (send moves to the next window at once, so the step is clear), C4 (each truck event arrives as a notice, newest first: accepted, arrived, moving), C8 (notices are a quiet list, not modals), C9 (no cancel once accepted, as before).
- Core missing: none.
- Outcome: user asked for the transition on send and the acceptance and arrival notices in the tracking window.

## 2026-11-10 · Towing step 5 · tracking matched to SOS tracking
- Principles used: C11 (step pill "5/6" and six progress segments, as on SOS), C4 (the pill names the stage; the banner says the truck accepted; the stage blocks say what to confirm), C1 (call button on the truck card), C12 (ends on the drop, not on an open question), C2 (the SOS verified-operator chip is left out: the app does not hold that fact for towing operators).
- Core missing: none.
- Outcome: user asked for the SOS accepted and arrival confirmation pattern and the step count.

## 2026-11-10 · Towing step 4 · search screen matched to SOS search
- Principles used: C5 (same three stat tiles, the nearby list always visible under a section label, as on SOS search), C2 (the SOS emergency-number pill is left out because a tow is not an emergency), C3 (the non-quoted trucks are listed once; quoted ones stay in the cards above).
- Core missing: none.
- Outcome: user asked for the towing search screen to match the SOS search screen.

## 2026-11-10 · Towing step 4 · confirm waits for the truck to accept (SOS pattern)
- Principles used: C4 (after confirm the bar says the request is with the truck, then names the truck that accepted), C9 (no cancel fee before acceptance; the screen does not warn), C11 (the owner stays on the same screen through the steps, as in SOS), C1 (other quotes are locked while the request is out).
- Core missing: none.
- Outcome: user asked for the SOS-style acceptance step. Tow tracking screen not yet restyled to the SOS card.

## 2026-11-10 · Towing step 2 + 4 · site condition named before quotes
- Principles used: UX 35 and C3 (site tags as tap chips, not free text), C10 (labour for mud and rock sites is priced into the quote and shown as its own line), C2 (chips sit in the route card; no new step), C1 (trucks that cannot do the site show "මෙම වැඩට නොහැක" rather than vanishing silently).
- Core missing: approval of extra work found on site (C8/C9 cover it, but the workshop approval pattern is not yet built here).
- Outcome: user asked for the recommendation to be built. Garage-app tow interface not yet built.

## 2026-11-10 · Towing step 4 (bids) · profile access without a text link
- Principles used: C1 (the truck disc and a chevron after the name show the card opens something, with no words needed; UPD 005 affordance, UX 82 icons), C3 (the same profile is reachable from the disc, the name, the map pin and the nearby row), C6 (the price button still chooses the truck, so the two actions stay apart).
- Core missing: none.
- Outcome: user asked to drop the written link and still let owners open a profile from the card.

## 2026-11-10 · Towing step 4 (bids) · review of the quote screen
- Principles used: C7 (the cheapest tag moved above the name, so names wrap in full), C3 (quoted trucks show their price on the map pin), C2 (the bottom bar keeps only the price; the name is on the card), C10 (the commitment rule under the list, in the empty space), C3 (the nearby toggle says how many trucks have quoted), C4 (card distance is the same straight-line measure the search circle uses).
- Core missing: none.
- Outcome: user asked for all the suggested changes.

## 2026-11-10 · Towing step 4 (bids) · profile from quoted trucks
- Principles used: C1 (the name and a visible "ප්‍රොෆයිල් බලන්න" link show the profile is tappable), C3 (the quoted trucks reach the same profile as the nearby list and map pins), C6 (the rest of the card still chooses the truck).
- Core missing: none.
- Outcome: user asked that quoted trucks open their profile too, not only the expanded nearby list.

## 2026-11-10 · Towing step 4 (bids) · truck profile as a garage profile
- Principles used: C5 (the profile reuses the garage profile's layout: hero with status and close, name, rating, round action buttons, tabs, shared review cards), C11 (sheet over the search, flow kept), C10 (fees on the info tab before choosing), C6 (choose button only when the truck has quoted).
- Core missing: none.
- Outcome: user asked for the garage-profile window for tow operators. The garage's own sheet is tied to garage data, so a tow-specific sheet with the same parts was built.

## 2026-11-10 · Towing step 4 (bids) · empty slot state, nearby trucks, truck profile
- Principles used: C4 (one meaning per status: area, truck state, quoted; the empty card says the next step), C1 (rows show a chevron and are 56px tall), C11 (profile opens as a sheet over the search, flow state kept), C3 (map pins and rows link to the same truck), C7 (names wrap, not cut off), C2 (radar stops when the slot has no truck), C6 (main button "වේලාව වෙනස් කරන්න" when no truck is free at the time).
- Core missing: none.
- Outcome: user asked for the recommended order to be built. Open decision left for the user: whether the profile may request a truck outside the area.

## 2026-11-10 · Towing step 3 (timing) · places pinned, schedule grid, own cancel result
- Principles used: C11 (the two places stay in view while the time is chosen), C3 and UX 24 (3 days then "තවත්", hours in an even 3-per-row grid), C4 (the button names what is missing; tapping it scrolls to the schedule), C10 (the owner's own cancellation result once the day and hour are set), C1 (change buttons 44px in the pinned strip), C2 (map chip removed: one way to change places).
- Core missing: none.
- Outcome: user asked for the recommended changes; today and tomorrow kept as one-word labels, later days unchanged.

## 2026-11-09 · Towing step 3 (timing) · edit paths, Now/Schedule clarity, cancel note
- Principles used: C1 (visible change action on each place row, map chip), C3 (both choices and the helper line visible), C4 (helper line says what the next button does), C2 (duplicate "කවදාද?" removed from header; step name in pill), C10 (cancellation rule shown in the empty space), C13 (selected segment uses navy active pill; label size raised), C7 (label 13px, 44px hit area on row buttons).
- Core missing: none.
- Outcome: user asked for all six suggestions to be implemented.

## 2026-11-09 · Towing step 2 (route) · overview confirm
- Principles used: C5 (overview reuses the map and card pattern of the SOS picker), C1 (rows say "වෙනස් කරන්න").
- Core missing: none.
- Outcome: pickup label named "ඔබ සිටින තැන" (user reverted an earlier rename; the request was to revert, no new principle).

## 2026-11-09 · Towing step 4 (bids) · quote reveal, bid choice
- Principles used: C4 (status card says what the app is doing: searching, quotes found), C3 (every quote visible as a whole-card choice), C8 (widen-radius asked only in a modal after a wait), C6 (one filled "තෝරන්න" button on the cheapest quote, bottom bar holds the confirm).
- Core missing: none.
- Outcome: implemented earlier in the session.

## 2026-11-17 · Owner Bids tab · set as the benchmark page
- Principles used: C1, C2, C5, C6, C7, C8, C10, C13 (header and tabs, count label above the list, amber countdown chip, price receipt with a green total, price-as-button rows, delete moved to the detail view).
- Core missing: a rule for consistency across screens; added section 0a and benchmark-bids.md.
- Outcome: signed off by the user as the reference page; later recommendations must follow it.
- 2026-12-04, owner OnMart Requests, add to cart: the added button now reads "තහවුරු කරන්න ›" and opens the cart, with "තවම වෙන් කර නැත" and "ඉවත් කරන්න" under it. C4 feedback that says what next, C1 visible controls, C6 primary action near the tap.
- 2026-12-04, owner OnMart Requests, pinned cart bar: one bar above the tabs, in-card bars removed, chosen offers open the cart, shop swap said on the bar, no add toast. C6, C4, C5, C7, C2, C8.
- 2026-12-04, owner OnMart navigation: OnGarage's bottom bar stays; sections as underlined tabs on the blue band, above the pill status tabs. C5, C11, C13, C3.
- 2026-12-04, owner OnMart header: greeting removed; sections as Activity's pill tabs, status lists as underlined tabs (UnderTabs), sort and order chips on the page. C2, C5, C11, C13, UX 24.
- 2026-12-04, owner OnMart Orders completed: Activity's total spending card (shared SpendCard), split into job parts and own parts. C5.
- 2026-12-04, owner OnMart Orders completed: same card spacing as Activity (also when empty), kind chips removed, demo bought parts. C2, C5.

- 2026-12-04 · owner OnMart bought order details · C2, C5, C13: same card order and spacing as the completed job report; dropped bought badge, finished progress bars, repeated message button · missing: none

- 2026-12-06 · owner direct-booking details (left-01) · C5, C13: booking details laid out as the posted-job details (subject card, status chip, bid card, round map, sent card) · missing: none

## Review history

- 2026-11-09: core set created (C1–C13) from the refinements above. Nothing demoted yet. Next review due after 10 entries.
- 2026-12-07 · OnMart cart (CartSheet) · C2, C6, C7, C9, C10, C15; UPD 074, 135, 194; no missing core principle
- 2026-12-07 · OnMart cancel / delete pop-ups · C2, C5, C6, C9; UPD 033, 074; no missing core principle
- 2026-12-07 · Job parts request from Activity (BasketSheet, short OnMart flow) · C2, C3, C5, C10, C11; no missing core principle
- 2026-12-07 · Job part quotes (PartBuySheet: OnMart cards, rows, map) · C3, C5, C6, C10; UPD 152 proximity; no missing core principle
- 2026-12-08 · owner Account tab (one-row profile, owed card, book button, details and payment record folded, reminder held) · UPD 155, UX 11, UPD 168, UPD 069, UX 33; C1, C2, C6, C8
- 2026-12-08 · owner Account honest controls (one language switch, dead notification switches removed, 44px targets) · UX 13, UPD 035, UPD 069; C4, C5, C7
- 2026-12-08 · owner emergency contact in SOS, photo removal asks first · UX 92, UPD 033, UPD 069; C1, C7, C9
- 2026-12-08 · owner Account branding to match Bids/Activity (navy band, navy selected chip, yellow-edge button) · UPD 035; C5, C6
- 2026-12-08 · owner Account header with Home's pieces (city, logo, name on navy, overlapping card) · UPD 035; C5
- 2026-12-08 · owner Account: all vehicles' next services in one card with booked state, first-service row, account/app groups, direct emergency form, softer payment wording · UPD 155, UX 13; C2, C3, C4, C14
- 2026-12-08 · owner Account upcoming services made compact (one line per vehicle, three shown) · UPD 148, UPD 070; C2, C3, C7
- 2026-12-08 · owner Account upcoming services as dials with a detail pop-up · UPD 094, UPD 130, UPD 155; C1, C2, C3
- 2026-12-08 · owner Account service pop-up: status and due first, last-visit facts, one action · UPD 099, UPD 148; C2, C4, C10, C13
- 2026-12-08 · owner booking from Account's next service: starts at day, no vehicle/category/problem steps, vehicle shown read-only, no Recon · UX 89, UX 35, UPD 135; C2, C5, C11
- 2026-12-08 · owner service booking suggests the due day within garage hours and flags a later day · UX 89, UX 13; C3, C4, C10
- 2026-12-08 · owner part checkout: choices moved out of the offer card into steps (review, where, send only if delivered) · UPD 135, UX 49, UX 50; C2, C3, C5, C10, C11
- 2026-12-08 · owner part order tracking: status pop-up removed; Home notice strip, job card line, OnMart card · UX 33, UX 13, UPD 035; C2, C4, C8
- 2026-12-08 · owner part check: four ticks and vehicle numbers replaced by photo comparison + count/part no, two buttons; cancel on order card · UPD 155, UPD 135, UX 11, UX 92; C2, C3, C6, C9
- 2026-12-08 · Owner OnMart card, PickMe Flash and bank transfer boxes: two-stop route with copy buttons, chunked code, optional field behind a link, step label says it is the owner's turn · C1, C2, C3, C4, C7, UPD 117, UPD 035
- 2026-12-08 · Owner Home order notice (and must-buy warning once ordered): state as headline, part and shop below, progress bar, one hint, action pill only on the owner's turn · UPD 099, UX 11, UX 13, C4, C11
- 2026-12-08 · Vehicle type pictures: owner's side photos replace the drawn icons; larger where there is room; white backing on the selected navy chip · C7, UPD 140, UPD 067
- 2026-12-08 · Vehicle photos without tiles, discs, rings or pills (add-vehicle, Account, vehicle picker, tow add-vehicle), larger; chosen one named in blue with a bar; service ring became a bar under the car · C2, C7, UPD 067, UPD 035
- 2026-12-08 · Account selected vehicle: Animation Lab 'Garage › Scan & appear' bay for all types, name and plate to its right; still frame when reduce-motion is on · C4, UX 13, UPD 140
- 2026-12-08 · Vehicle switch arrival moved to a full-screen dimmed overlay, skippable by touch; new vehicle fades into its place after · UPD 067, UX 14, C4
- 2026-12-08 | owner Bids, bid cards | C7, C13, UPD 092 (white space): smaller garage name (13.5), larger photo, wider spacing between every block and card (owner request)
- 2026-12-08 | owner Account, my vehicles | UPD 148, UX 11, C1, C3: vehicle strip removed (duplicate of the chosen vehicle); a switch button opens a sheet of all vehicles (option A)
- 2026-12-08 | owner Account, switch vehicle | C3, C5, UX 13, UPD 134: list unfolds under the chosen car (no pop-up), scrolls, folds on pick; new car drives in from the right in the card, then name and plate
- 2026-12-08 | owner Account, switch vehicle list | C5, UPD 035: sideways strip like the upcoming-services row instead of a vertical list
- 2026-12-08 | owner Account, switch button | UPD 091, C2: filled pill made a quiet grey link; advised against a prominent delete (UPD 069, 033)
- 2026-12-08 | owner Account, vehicle details | UPD 127, 069, 033, C5: lab HUD scan pop-up; actions arrive after the details, remove last, plain red text, confirmation kept
- 2026-12-08 | owner Account, vehicle details | C5, UPD 035: standard bottom sheet (no close button, swipe down) with the lab's leader-lines drawing
- 2026-12-08 | owner service reminder pop-up | UPD 091, 087, C15: lab alert-pulse (rings, count, pill, state border) only for real due states; pulsing rests after a few seconds
- 2026-12-08 | owner service reminder pop-up | C1, C3, UPD 035: swipe sideways between vehicles with position dots; close button removed like vehicle details (swipe down)
- 2026-12-08 | owner service reminder swipe | UPD 113, C4, C5: frame stays; next vehicle drives in (shared DrivingVehicle), then the frame takes its due colour
- 2026-12-08 | owner service reminder header | C2, C5, UPD 152: name and plate under the vehicle (as on Account), title row removed, position dots inside the frame
- 2026-12-08 | owner service reminder size | UPD 035, C5: same rows and line counts for every vehicle so the pop-up never resizes on swipe
- 2026-12-08 | owner Account, switch strip | C2, UPD 148: photos removed, name and plate only; the drive-in shows the chosen one
- 2026-12-08 | owner job parts, bought part | UX 89, 135, C2: owner's "handed it in" tap removed; the garage confirms receipt and checks (demo simulates it)
- 2026-12-08 | owner Bids, bid cards | UPD 092: spacing eased back a little (owner: comfortable, not loose)
- 2026-12-08 | owner app, prices | UPD 094, C5: banknote icon on headline amounts (totals, card prices); item rows, struck prices, map pins and in-sentence amounts left plain
- 2026-12-08 | owner Account, vehicle picker | C1, C2: the "වෙනත් වාහන" pill background removed (plain navy text link); count of the other vehicles added
- 2026-12-08 | owner Account, vehicle card | UPD 006 alignment, 092: photo and name+plate centred as one group with a wider gap
- 2026-12-08 | owner Account, other-vehicles strip | C2, UPD 148: grey tiles and plate frames removed; name over a muted number, tighter spacing
- 2026-12-08 | owner Account, other-vehicles strip | C1, UPD 005: a plus entry at the end of the strip opens Add vehicle
- 2026-12-08 | owner vehicle details pop-up | C5, UPD 134: points on the vehicle removed; the vehicle drives in and stops (shared DrivingVehicle) before the rows appear
- 2026-12-08 | OnMart header band | UPD 029, 030, C5: trial: the band in the logo's own yellow (#ffed2f) with navy text, chevrons and map icon; one switch (MART_BAND_YELLOW) turns it off
- 2026-12-08 | OnMart action card | UPD 030, C5: part request light blue, rare-part wall light yellow (was violet)
- 2026-12-08 | owner tab transition into OnMart | C5: the brand veil keeps the header blue (not OnMart's yellow band), logo and tagline unchanged
- 2026-12-08 | owner Account, profile band | UPD 006, 092: photo stays left as a rounded rectangle; name larger, text uses the width, chevron moved to the end of the member line
- 2026-12-08 | owner Account, profile band | UPD 006: the whole profile block nudged right (12px left, 6px right padding) to balance it
- 2026-12-08 | owner Account, profile band | UPD 006: the city pill matches Home's; the profile block nudged further right (22px left padding)
- 2026-12-08 | owner Account, payment record pop-up | C2, C13, C7, C10, UX 06, UPD 152, 099 inverted pyramid: verdict first, rule beside it, flat list of garage ratings with quiet text links, expiry note once; no italics on Sinhala quotes
- 2026-12-09 Account top cards (next services, vehicle hero): smaller photos, more air between items — C2, C13, UPD 092 horror vacui, UPD 067
- 2026-12-09 Add vehicle sheet: smaller type icons, looser grid, no ✕ (swipe) — C2, UPD 092
- 2026-12-09 Add vehicle sheet: arc wheel type selector replaces the 3x3 grid (gets ~300px back) — C2, C3 recognition, UPD 092, UPD 073 feedback
- 2026-12-09 Next services row: staggered pop-in, then late vehicles in focus (others dim 3 s) — UPD 194 von Restorff, UX 13 feedback, UPD 087 (plays once)
- 2026-12-09 Activity and OnMart Requests/Orders/On Feed: chip rows fold away on scroll, chips disappear completely (no link left), Bids included — C2, UPD 148, UPD 067, UX 50
- 2026-12-09 · owner Bids Pending and Expired built as Received jobs (job header, time chip, next-step line, one card with facts, links and one pill) · UPD 035, UPD 099, UPD 152; C2, C4, C5, C6, C7 · note: reshapePickMe lifts the gap of any box with radius >= 10 to 24
- 2026-12-09 Business kind (parts shop / garage / garage + parts): tag on every shop card and profile, meaning line and link to the other storefront, own-stock disclosure — C5 consistency, C10 conflict of interest, UPD 094, UPD 152, UX 05
- 2026-12-09 Garage app profile: 'sell parts in OnMart' switch with the business tag; own shop hidden from own OnMart search — C1 affordance, C3, C4 helper line, C5
- 2026-12-09 Parts app profile: business tag and meaning line, link between the garage app and the shop app — C5, UPD 094, UX 22
- 2026-12-09 Home header: vehicle drop-down replaced by swipe 'drive-through' (dots / count, arrows, swipe hint until first swipe) — C1 affordance (hint, arrows, dots), UPD 094, UX 13 feedback, UPD 064
- 2026-12-09 Home vehicle stage: size compensated by type (equal footprint), ground line and shadow, tidier controls — UPD 067 figure-ground, UPD 092, Typography 52
- 2026-12-09 Account vehicle card: swipe to change (drives in from the swipe side), ‹ n / N › controls, count opens the list — C1, C3, UPD 135 (less effort), C5 same as Home
- 2026-12-09 | Account vehicle card | dropped the ⌄ (swipe replaces it), black silhouette 'add a vehicle' slot at the list end | UPD 155, UX 50, C1, C3 | none
- 2026-12-09 | Add-vehicle type wheel | true circular arc (x, y, tilt, scale, fade follow R=340), easier horizontal grab on phones | UPD 113, 065 | none
- 2026-12-09 | Add-vehicle type wheel | gentler arc (R=900), focused 1.25x vs ~0.4x, per-type visual-weight scaling | UPD 067, 194, 113 | none
- 2026-12-09 | Add-vehicle sheet | preview card removed (the type wheel's centre vehicle is the preview), no pop animation on pick | UX 11, 45, UPD 148, 067 | none
- 2026-12-09 | Add-vehicle sheet | sticky compact wheel + name card that settles in (spring 60/12, yellow edge), swipe hint in the step dots | UPD 064, 135, 067, C4 | none
- 2026-12-09 | Add-vehicle sheet | letters pop in as typed (Latin only, Sinhala whole), details fade while the type wheel turns, right-hand neighbours give way | UPD 064, 065, Typography 96 | none
- 2026-12-09 | Add-vehicle sheet | plate field only accepts Sri Lankan shapes (auto dash, letters/digits not mixed, 4 digits), formats shown as a hint | UX 90, 91, 35, UPD 074 | none
- 2026-12-09 | Home header | carousel exit + enter (old vehicle drives off with its text, new one arrives), logo mark lowered so the G's top touches the header's top edge | UPD 064, 113, 067 | none
- 2026-12-09 | Home header vehicles | headlight glow removed; every type drawn at a width from measured photo area (60%) and outline height (40%) so all weigh the same | UPD 067, 194, Typography 53 | none
- 2026-12-09 | Vehicle arc chooser (Bids / Activity chip) | arc re-centred on the bottom-right corner for the thumb, details moved to the lower left | UPD 069 Fitts, 113, 127 | none
- 2026-12-09 | Vehicle arc chooser | dial ticks turn with the wheel, drag anywhere (even on a vehicle) turns it, lab values step 24 / radius 0.62 / damping ratio 0.8 | UPD 064, 065, 069 | none
- 2026-12-09 | OnMart band + accents | logo yellow deepened to gold #8c6a05 (white text 4.9:1, nearer the navy's lightness), violet accents replaced by the app navy | UPD 030, 107, 035, UX 18 | none
- 2026-12-09 | OnMart band | applied deep teal #0f6b66 (white 6.3:1), logo yellow kept as the small accent (underline, badges), controls stay navy | UPD 029, 030, 035, 067 | none
- 2026-12-09 | Account vehicle card | pager (‹ n / N › swipe) moved under the vehicle, as on Home; name and plate centred on the picture | UPD 035, 152 | none
2026-12-09 | Owner garage profile (header, overview, footer) | C2 less is more (UX 11, UPD 148), C5 consistency, C1 affordance, C6 primary action | none missing
2026-12-09 | Owner garage profile tabs + ShopSheet headings, empty states | C2 less is more, C14 five states, C5 consistency | none missing
2026-12-09 | Owner Home: vehicle service card to switch pop-up | C8 interrupt only when needed (UX 33, UPD 087), C6 primary action, C2 less is more | none missing
2026-12-09 | Owner vehicle sheets (add flow, details, remove) | C2 less is more, C3 recognition over recall (UPD 155), C4 feedback, C14 empty states | none missing
2026-12-09 | Owner quote request steps 3 and 4 | C2 less is more, C4 feedback/button names action, C3 recognition, C14 defaults | none missing
2026-12-09 | Owner category browse and search sheet | C2 less is more (repeated actions, dead chips), C14 empty states, C5 consistency | none missing
2026-12-09 | Owner SOS flow (confirm, consent, searching pop-up, tracking) | C10 show the cost before commitment (UX 05, 89), C15 true cost, C4 button names the action, C5 consistent terms | none missing
2026-12-09 | Owner towing flow (route confirm, bids cards, tracking, cancel rule) | C9 confirm only the costly, C7 legibility, C10 rule before commitment, C5 consistency | none missing
2026-12-09 | Owner SOS repair estimate approval (arrival card, fixed bottom bar, decline path) | C9 confirm the costly, C10 cost before commitment, C6 primary action reachable (UPD 069), C4 | none missing
2026-12-09 | Owner tow hold, rating and add-vehicle sheet | C6 primary action reachable (UPD 069), C12 peak-end (UX 134), C5 consistency, C10 rule before commitment, UX 90 errors at the field | none missing
2026-12-09 | OnMart recolour (forest green + lime from the design-md palette study) | C5 consistency, UPD 030 colour theory (one family per place), C7 contrast (white on forest 10.7), C1 | none missing
2026-12-09 | OnGarage palette pass (navy 0e2a5c, action blue 1c69d4, yellow fcd535, tints, SOS red) across the four apps | C5 consistency, UPD 030 colour theory, C7 contrast, C10 | none missing
- 2026-12-09 | owner app design scale step 0/1 (tokens, radii snapped to 8/12/16/22/26, owner-only shared switch) | principles: UPD 035 consistency | core set: none missing
- 2026-12-09 | owner app design scale step 2 (spacing on 4/8/12/16/20/24/32/40/48, owner-only switch, Bids price box kept) | principles: UPD 035 consistency, UPD 092 white space | core set: none missing
- 2026-12-09 | owner app design scale step 3 (type scale 12/13/15/17/20/24 with line heights, owner-only switch) | principles: UX 107 legibility, Typography 20/21, UPD 035 | core set: none missing
- 2026-12-09 | owner app design scale step 4 (design-check script, DESIGN.md) | principles: UPD 035 consistency | core set: none missing
- 2026-12-10 | owner app: 12 un-themed/inline files converted to the scale (radius, spacing, type) | principles: UPD 035 | core set: none missing
- 2026-12-10 | OnMart: Find a garage (fit a part) job flow keeps OnGarage navy/yellow, not OnMart green; Quick Parts chevron as Quick Booking | principles: UPD 035 consistency, UX 22 | core set: none missing
- 2026-12-10 | owner PostJob flow from an OnMart order (fit a part): known answers not asked, 3 steps, order's own vehicle | principles: UX 89, UX 35, UPD 148, C4, C10 | core set: none missing
- 2026-12-10 | OnMart On Feed phase 1 (post card hierarchy, labelled I-have-it action, reply preview, capped photo, avatar composer) | principles: C1, C2, C6, C3, UPD 092, UPD 091 | core set: none missing
- 2026-12-10 | OnMart On Feed phase 2 (me too, found status and best answer, task chips, for-my-vehicle tag) | principles: C1, C3, UX 24, UX 50, C14 | core set: none missing
- 2026-12-10 | OnMart On Feed: band without vehicle row and record button, vehicle chip, 3 scope tabs (all, mine, following), found posts sink | principles: C2, UX 50, UX 24, UPD 155 | core set: none missing
- 2026-12-10 | OnMart On Feed phase 3 (shop/garage badges, I-have-it tag on answers, search replaces category chip, simulated shop answer with notice, photo tip in the request form) | principles: C10, C3, C4, UX 34, UX 24 | core set: none missing
- 2026-12-10 | OnMart On Feed: voice note plays on the post; browser spec updated for the new feed | principles: C4, C14 | core set: none missing
- 2026-12-10 | OnMart On Feed: shops' offers on my own post (3 shown, reserve), shop name / badge opens the shop, simulated comment removed | principles: C1, C2, C6, C10, C3 | core set: none missing
- 2026-12-10 | OnMart On Feed own post: edit / delete behind a ⋯ menu; 'part found' is a full-width quiet button under the offers | principles: C2, C6, C1, C7 | core set: none missing
- 2026-12-10 | OnMart On Feed offers: cheapest then nearest lead, each labelled | principles: C13, C3, UPD 194, UX 24 | core set: none missing
- 2026-12-10 | OnMart On Feed: followers told when a part is found; news dot on mine and following tabs | principles: C4, C8, UX 13 | core set: none missing
- 2026-12-10 | OnMart On Feed: post photos open full screen, swipe and tap to zoom | principles: C1, C4, UPD 005 | core set: none missing
- 2026-12-10 | OnMart On Feed: 'still looking?' prompt on the owner's old open posts | principles: C4, C8, C9, C15 | core set: none missing
- 2026-12-10 | OnMart On Feed search matches Sinhala and English words for the same part or vehicle | principles: UPD 155, C3, UX 91 | core set: none missing
- 2026-12-10 | OnMart On Feed: nearest-first chip and distance on posts | principles: C3, C13, UPD 070, UX 24 | core set: none missing
- 2026-12-10 | OnMart On Feed: its own one-screen post form (vehicle, part, photos, description), also for editing | principles: C2, C5, UX 89, UPD 199 | core set: none missing
- 2026-12-10 | OnMart On Feed post: the part order's vehicle section; no number plate on posts | principles: C5, UPD 035, UX 89 | core set: none missing
- 2026-12-10 | OnMart On Feed post: 'nearby shops have this' line, draft kept | principles: C15, C4, UPD 074 | core set: none missing
- 2026-12-10 | OnMart part search: band with back, one chip row, honest stock count, bottom ask button, back to post | principles: C1, C2, C6, C15, UPD 067 | core set: none missing
- 2026-12-10 | OnMart part search map: button in the band, price pins, shop card on the map | principles: C5, C4, C13, UPD 070 | core set: none missing
- 2026-12-10 owner OnMart map, part search, Home cards: UPD 035, UPD 155, C3, UX 24
- 2026-12-10 owner part search and request-to-feed: UX 13, UX 49, UX 50, C2, C5
- 2026-12-10 owner part request form, recipient step removed: C2, UX 45, UX 89, UPD 148
- 2026-12-10 owner On Feed rules button and own-post offers: C2, UX 50, UPD 035
- 2026-12-10 · Owner On Feed: full-width post box, rules as a filter chip, camera-first post, money icon, offers open in place, shop profile over the feed · UPD 005, 035, 152, UX 13, 50
- 2026-12-10 · Owner On Feed offers: add to cart replaces reserve, same as Requests · UPD 035, UX 92
- 2026-12-11 · Owner On Feed persona fixes F1-F13: private reply, offer drawbacks on closed rows, time left, held shop, scroll kept, reason by the box · UX 13, 05, 89, 90, UPD 155
- 2026-12-11 · Owner On Feed phone numbers: blocked in public, allowed owner to owner in private, safety line, message a commenter · UX 05, 90, UPD 035
- 2026-12-11 · Owner On Feed comments: action row under the bubble (Reply, Message, helped), time by the name · UPD 035, 067, 005, UX 11, 13
- 2026-12-11 · Owner On Feed: Message on every comment, screened business chats, undo after helped, part quick messages in owner chats · UPD 035, UX 10, 14
- 2026-12-11 · Owner On Feed: soft 'I have it' button, solid OnMart green kept for cart steps, 🌐 removed (DESIGN.md palette) · UPD 067, 091, 194, UX 11
- 2026-12-11 · Owner On Feed comments: name, tags, message in order with space; Undo with its icon replaces the sentence and the repeated actions · UPD 067, 152, 005, UX 11
- 2026-12-11 · Owner On Feed: the reply card's spacing and hierarchy applied to posts, offers, still-looking, reply form · UPD 035, 152, 067
- 2026-12-11 · Owner On Feed offer: cart button under the details, details no longer cut off · UPD 168, 069, UX 05
- 2026-12-11 owner completed job record: C2 / UPD 148 (each fact once, duplicate workshop block removed), UPD 099 (bill first, history last), UX 50 (history closed until tapped), C1 (receipt number is the receipt link), UX 06 ("අයිතම" for "රේඛා").
- 2026-12-11 · Owner warranty claim form: task before rules, rules as quiet bullets, no dividers, add-photo box fits its label (shared) · UPD 091, 099, 152, UX 11
- 2026-12-11 · Owner warranty claim form: 8 within a group, 24 between, photo box without a hole, hanging bullets, button aligned (DESIGN.md scale) · UPD 152, 006
- 2026-12-11 · Owner warranty claim form: voice note and photo buttons, any one is enough, one heading; garage shows them · UX 19, 82, 91, UPD 035
- 2026-12-11 · Owner spend card: donut + list from the Animation Lab (layout 1), one tour then rest, reduce-motion respected · UPD 087, 091, UX 13
- 2026-12-11 · Owner spend card: total as hero, small donut, one line per part with aligned amounts, unpaid on its own · UPD 091, 006, 168, UX 11
- 2026-12-11 · Owner completed record: approval proof under the total; warranty as date, giver, action, coverage; checklist to history · UPD 091, 099, UX 50, C15
- 2026-12-11 · Owner completed record bill: grouped by approval, each item once, labour and parts subtotals · UPD 155, 152, UX 06, C13
- 2026-12-11 · Owner estimate approval: total and vehicle first, labour and parts grouped with subtotals, button says what it approves, PDF share · C4, C6, C10, C13, UPD 152 · missing: none
- 2026-12-11 · Owner estimate: lines on the first screen, one live total over the button, labour and parts apart, stop link away from the thumb; PDF copy before share · UPD 099, 069, C2, C4, C10, UX 05 · missing: none
- 2026-12-11 · Owner estimate: one reading path (headline, why, one box to choose, quiet agreed line, total), three text levels · UPD 067, 091, 099, C2, C13 · missing: none
- 2026-12-11 · Owner estimate: linked part and fitting as one tick, unknown price said as unknown, ask OnMart before deciding, free cancel with confirm · UX 90, C9, C10, C15 · missing: none
- 2026-12-11 · Owner estimate: headline removed, finding with its photo is the opening, bottom paragraph became fact rows · UPD 168, 152, C5, C10 · missing: none
- 2026-12-11 · Owner linked job box as name/figure rows by payee; finished record keeps garage bill and shop purchase apart, proof of fitting · UPD 152, 006, C2, C10 · missing: none
- 2026-12-11 · Owner handover: amount checked against approvals first, one list to inspect, labelled photos, one wide action; bill PDF at handover and on the record · C10, C2, C6, UPD 152 · missing: none
- 2026-12-11 · owner PayFirstSheet (booking held by overdue balance) · C4, C6, C10, UPD 091, UPD 155
- 2026-12-11 · owner Activity owed-balance card · C2, C4, C6, C9, C10, UPD 091
- 2026-12-11 · owner late-payment banner motion (user's lab variant 1) · C8, UPD 091
- 2026-12-11 · owner owed-balance card simplified, three-beat mark · C2, C6, C8
- 2026-12-11 · owner accepted-date states, pay-first, handover old balance · C4, C10, C5
- 2026-12-11 · owner garage profile: makes row and your-vehicles list · UPD 155, C2, C4
- 2026-12-11 · owner garage cards: open / closed on the photo · UPD 030, C2, C5
- 2026-12-11 · owner garage profile header: fit and makes on one row · C2, UPD 152
- 2026-12-11, garage profile header (phone): UX 11 / C2 removed the sentence that repeated the Garage · Parts tag; C2/C5 tag and OnMart link on one centred row, link label shortened to fit; 44px link target (C7).
- 2026-12-26 · garage SOS assign and travel, review and 4 layout options (mock-up only) · C2, C5, C6, UX 89, UPD 035, UPD 069
- 2026-12-26 · garage SOS, every screen from accept to rating, option C (mock-up only) · C2, C3, C4, C5, C6, C9, C10, C11, C12, C14
- 2026-12-26 · SOS three outcomes, garage + customer paired mock-ups (17 moments) · C2, C3, C4, C9, C10, C14, UX 92 · gap: none
