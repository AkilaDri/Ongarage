# Handover: omarchy-main

Written only by the session on this machine. Rules: [README.md](README.md). Updated 2026-12-06.

## Claimed now

2026-12-26 omarchy-main (the live SOS job is kept on the phone): `apps/garage/src/` new `utils/sosLive.ts`, `context/GarageContext.tsx`, `screens/SOSDispatchScreen.tsx`; `docs/garage-app-backlog.md`. Restart checked on the phone (cancelled fee, half-typed price, waiting for an answer, payment question). Committed and pushed 2026-12-26.

2026-12-26 omarchy-main (places that are not garages left out of the Sri Lanka list): `apps/user/scripts/build-garage-directory.cjs`, `apps/user/src/constants/garageDirectory.ts` (generated). Committed and pushed 2026-12-26.

2026-12-26 omarchy-main (SOS after arrival, [plan](../sos-outcomes-plan.md), steps 1 to 3, done): `packages/shared/src/` `types.ts`, `index.ts`, `marketplace/sos*.ts`; `apps/garage/src/` `types.ts`, `context/GarageContext.tsx`, `screens/SOSDispatchScreen.tsx`, `components/sos/`; `apps/user/src/` `App.tsx`, `screens/SOSFlowScreen.tsx`, `context/SOSRecordsContext.tsx`, `context/BookingsContext.tsx`, `components/`, `i18n/en-sos.ts`; `apps/garage/src/screens/ScheduleScreen.tsx`; `apps/garage/` `package.json`, `app.json`, `src/components/BookingJobCard.tsx`; `docs/marketplace.md`, `docs/photos.md`. `expo-camera` added: run `npm install` on the other machine. Committed and pushed 2026-12-26; files no longer claimed.

2026-12-26 omarchy-main (SOS payment record kept in the owner's Activity): `apps/user/src/` `context/SOSRecordsContext.tsx`, `screens/{SOSFlowScreen,ActivityScreen}.tsx`, `components/{SosPaymentCard,RecordDetailView}.tsx`, `i18n/en-sos.ts`; `docs/marketplace.md`. Committed and pushed 2026-12-26.

2026-12-26 omarchy-main (garage corrects a disputed payment record): `packages/shared/src/` `types.ts`, `marketplace/{payment,jobUpdates}.ts`; `apps/garage/src/` `context/GarageContext.tsx`, `components/PaymentNote.tsx`; `apps/user/src/` `screens/SOSFlowScreen.tsx`, `i18n/en-sos.ts`; `docs/marketplace.md`. Committed and pushed 2026-12-26.

2026-12-26 omarchy-main (a disputed payment record, full payment too): `apps/garage/src/` `context/GarageContext.tsx`, `components/PaymentNote.tsx`; `apps/user/src/` `context/SOSRecordsContext.tsx`, `screens/SOSFlowScreen.tsx`, `i18n/en-sos.ts`; `docs/marketplace.md`. Committed and pushed 2026-12-26.

2026-12-26 omarchy-main (SOS cancel free until the technician sets off; technician app backlog): `apps/user/src/` `screens/SOSFlowScreen.tsx`, `context/SOSRecordsContext.tsx`, `i18n/en-sos.ts`; `apps/garage/src/` `context/GarageContext.tsx`, `screens/SOSDispatchScreen.tsx`; `packages/shared/src/marketplace/sosCancel.ts`; `CLAUDE.md`, `docs/technician-app-backlog.md`. Committed and pushed 2026-12-26.

2026-12-26 omarchy-main (cancelled SOS in Activity; side menu to SOS without showing Jobs): `apps/user/src/` `context/SOSRecordsContext.tsx`, `screens/{SOSFlowScreen,ActivityScreen}.tsx`, `components/{RecordDetailView,ServiceRecordsSheet}.tsx`, `i18n/en-sos.ts`; `apps/garage/src/App.tsx`. Committed and pushed 2026-12-26.

2026-12-26 omarchy-main (SOS cancelling, owner approved `docs/garage-home-variations/garage-sos-cancel.html`): `packages/shared/src/types.ts`; `apps/garage/src/` `types.ts`, `utils/income.ts`, `context/GarageContext.tsx`, `screens/{SOSDispatchScreen,ScheduleScreen}.tsx`, `components/` `CustomerHistory.tsx`, `EarningsStats.tsx`, `EarningsSummaryCard.tsx`, `GarageActivityView.tsx`, `home/GarageHome.tsx`; `apps/user/src/` `screens/SOSFlowScreen.tsx`, `i18n/en-sos.ts`; `docs/marketplace.md`. Committed and pushed 2026-12-26.

2026-12-26 omarchy-main (SOS owner voice and photos, owner approved `docs/garage-home-variations/garage-sos-voice.html`): `apps/user/src/` `screens/SOSFlowScreen.tsx`, `components/SosTellCard.tsx`, `i18n/en-sos.ts`; `apps/garage/src/` `types.ts`, `constants/mockData.ts`, `context/GarageContext.tsx`, `screens/SOSDispatchScreen.tsx`, `components/sos/` `OwnerSaid.tsx`, `SosRequestCard.tsx`, `SosRequestDetail.tsx`. Committed and pushed 2026-12-26; not seen on a screen.

2026-12-26 omarchy-main (SOS part prices, owner approved `docs/garage-home-variations/garage-sos-parts.html`): new `packages/shared/src/marketplace/sosParts.ts` + test, `partPrices.ts`, `index.ts`; `apps/user/src/` `screens/SOSFlowScreen.tsx`, `components/PartShopSheet.tsx`, `i18n/en-sos.ts`; `apps/garage/src/` `types.ts`, `context/GarageContext.tsx`, `screens/SOSDispatchScreen.tsx`, `components/sos/SosPartRequest.tsx`. Committed and pushed 2026-12-26; not seen on a screen.

2026-12-26 omarchy-main (SOS call-out fee rule): new `packages/shared/src/marketplace/callout.ts` + test, `packages/shared/src/index.ts`, `apps/user/src/screens/SOSFlowScreen.tsx`, `apps/garage/src/` `constants/mockData.ts`, `context/GarageContext.tsx`, `apps/tech/src/constants/mockData.ts`, `docs/marketplace.md`. Committed and pushed 2026-12-26.

2026-12-26 (SOS payment step, owner approved `docs/garage-home-variations/garage-sos-payment.html`, part payment allowed): `apps/garage/src/` `App.tsx`, `context/GarageContext.tsx`, `screens/SOSDispatchScreen.tsx`; `apps/user/src/screens/SOSFlowScreen.tsx`. Built; garage side checked on the phone (part payment and unanswered box); owner app screens not checked; not typechecked; committed and pushed 2026-12-26.

2026-12-26 (SOS arrived button, closing code, no owner-check wait; owner approved `docs/garage-home-variations/garage-sos-finish.html`, 3A): `apps/garage/src/` `types.ts`, `context/GarageContext.tsx`, `screens/SOSDispatchScreen.tsx`; `apps/user/src/screens/SOSFlowScreen.tsx`. Built; the garage side checked on the phone, not typechecked, the owner side not seen; committed and pushed, files no longer claimed.

2026-12-26 (four SOS fixes from the phone check, owner asked): `apps/garage/src/` `App.tsx`, `context/{GarageContext,ChatContext}.tsx`, `components/sos/SosPriceForm.tsx`, `screens/SOSDispatchScreen.tsx`. Checked on the phone (the last withdraw-button change after that was not), not typechecked, committed and pushed; files no longer claimed.

2026-12-26: all the uncommitted garage and owner SOS work described in the notes below (2026-12-25 and 26) is committed and pushed, including the price path in both apps. None of those files is claimed now; "not committed" in the older notes is out of date.

2026-12-25 (garage SOS map overlays, owner approved `docs/garage-home-variations/garage-sos-map.html`): `apps/garage/src/` `components/sos/{SosMapView,SosMapPin,SosRequestDetail}.tsx`, `components/sos/sosSpot.ts` and `utils/roadRoute.ts` (new), `components/home/SosSwitchCard.tsx`, `screens/SOSInboxScreen.tsx`; `packages/shared/src/maps/GoogleMap.tsx` (the overlay also gets the current view; backward compatible). Road route from HeiGIT; the request sheet now uses the approximate spot. Typecheck passes, seen in the browser and on the phone, not committed.

2026-12-25 (SOS map pin switching, owner reported lag): `packages/shared/src/maps/GoogleMap.tsx` now takes a touch from a pin only after a 12 dp drag (affects maps in all four apps); `apps/garage/src/components/sos/SosMapView.tsx` frames all requests and stays still on selection; `SosMapPin.tsx` label is tappable. Garage typecheck passes, checked on the phone, not committed.

2026-12-25 (SOS page tighter top, owner approved `docs/garage-home-variations/garage-sos-top.html`, built): `apps/garage/src/` `screens/SOSInboxScreen.tsx`, `components/sos/{SosHeader (new),SosRequestCard,SosMapView,SosMapPin}.tsx`, `components/home/SosSwitchCard.tsx` (Home only again), `components/Toast.tsx` + `App.tsx` (notices drop below the SOS header). Garage typecheck passes, seen in the browser and partly on the phone. Not committed.

2026-12-25 (SOS one-row header, owner approved `docs/garage-home-variations/garage-sos-header.html`, built): `apps/garage/src/` `components/sos/{SosHeader,SosMapView}.tsx`, `components/PageBand.tsx` (new optional `titleContent` and `tight`; other pages unchanged), `screens/SOSInboxScreen.tsx`, `App.tsx` (notice offset). List / map is a floating button. Garage typecheck passes, checked in the browser. Not committed.

2026-12-25 (SOS details before accepting, mock-up only, waiting for the owner): `docs/garage-home-variations/garage-sos-questions.html` (new). No app code. Not committed.

2026-12-25 (map "Access blocked" on phones, owner approved): `packages/shared/src/maps/osmTiles.tsx` downloads tiles with `fetch` and the app name on phones (Android's `Image` ignores headers). Affects all four apps. The owner confirmed the maps load on the phone. Not committed.

2026-12-25 (garage SOS request sheet, owner approved `docs/garage-home-variations/garage-sos-detail.html`): `apps/garage/src/` `components/sos/SosRequestDetail.tsx`, `context/GarageContext.tsx`, `components/home/GarageHome.tsx`. Accept is asked once (team owner goes to the technician step, solo owner to the trip); a garage with no technicians is no longer blocked from accepting. SOS now follows the garage type chosen on Home (also `context/HomeLayoutContext.tsx`): a one-person garage gets no technician line or step. Typecheck passes; one-person version seen on the phone, team version in the browser only. Not committed.

2026-12-25 (garage SOS settings pop-up, owner approved `docs/garage-home-variations/garage-sos-settings.html`): `apps/garage/src/` `components/sos/{SosSettingsSheet.tsx,sosVehicles.ts}`, `screens/SOSInboxScreen.tsx`, `components/home/GarageHome.tsx`. Two questions, photo tiles with the shared `VehicleIcon3D`, ticks start from the profile's vehicle types. Then six tiles, three across (Car | SUV, Van | Bus, Lorry | Truck, Motorbike, Tuk, Heavy | Construction with a drawn `apps/garage/assets/vehicles/excavator.png`). Typecheck passes, seen on the phone, not committed.

2026-12-25 (garage SOS settings sheet made compact, owner's request): `apps/garage/src/components/sos/SosSettingsSheet.tsx`, `components/sos/sosVehicles.ts`, `screens/SOSInboxScreen.tsx`. Vehicles are chips with "සියල්ල", the OK button is gone, Car/SUV and Van/Lorry are one choice each, and the vehicle filter now matches the request's type. Pop-up redesign mock-up: `docs/garage-home-variations/garage-sos-settings.html` (waiting for the owner's view, not built). Typecheck passes, seen on the phone, committed.

2026-12-25 (garage SOS page, owner approved `docs/garage-home-variations/garage-sos-page.html`): `apps/garage/src/` `screens/SOSInboxScreen.tsx`, `components/sos/{SosRequestCard,SosRequestDetail,SosMapView,SosEstimateSentCard}.tsx`, `components/sos/SosSettingsSheet.tsx` (was `SosFilterRow.tsx`), `components/home/{SosSwitchCard,DoNow,GarageDrawer}.tsx`, `context/GarageContext.tsx`, `utils/sosClock.ts`. The 4-minute limit is gone: a request stays until accepted, declined or cancelled, and cards show the waiting time (another garage / owner cancel is simulated after 10 minutes). Call-out fee stepper removed. Typecheck passes, checked in the browser, not on the phone, committed.

2026-12-25 (garage page header, owner's choice of version B in `docs/garage-home-variations/garage-page-header.html`): `apps/garage/src/` `components/{PageBand,HomeHeaderButtons,home/SosSwitchCard}.tsx`, `screens/SOSInboxScreen.tsx`, `App.tsx`, `e2e/lib.cjs`. Back arrow on every page except Home, Android back goes Home, SOS page uses Home's SOS card. Garage typecheck passes, checked in the browser and on the phone, committed.

2026-12-25 (garage SOS switch and closing, owner's request): `components/CloseGarageSheet.tsx` (new), `components/{GarageHeader.tsx,home/SosSwitchCard.tsx}`, `context/GarageContext.tsx`, `App.tsx`. Only the switch changes SOS, with undo; closing asks whether to stop SOS; open/closed is remembered. Typecheck passes, seen on the phone, committed.

2026-12-25 (garage busy/quiet Home, steps 2 to 4 of `docs/garage-home-variations/garage-home-busy-quiet.html`): `apps/garage/src/` `context/{GarageContext,HomeLayoutContext}.tsx`, `constants/homeLayout.ts`, `utils/today.ts` (new), `components/home/{GarageHome,DoNow,GarageDrawer,SosSwitchCard,TeamBlock}.tsx`, `components/sos/SosRequestDetail.tsx`, `components/ProfileHero.tsx`, `screens/SOSInboxScreen.tsx`, `App.tsx`, `e2e/lib.cjs`. Done, garage typecheck passes, checked in the browser and on the phone (quiet day and booking warning in the browser only), committed. SOS now has its own switch (`sosOn`); closing the garage no longer stops SOS.

2026-12-25 (garage running SOS job card, step 1 of `docs/garage-home-variations/garage-home-busy-quiet.html`): `apps/garage/src/components/home/{RunningSosJobs,GarageHome,GarageDrawer}.tsx`, `screens/SOSDispatchScreen.tsx` (two exports). Done, garage typecheck passes, checked in the browser, not yet on the phone, not committed.

2026-12-25 (garage side menu, variant B of `docs/garage-home-variations/garage-menu-variants.html`, owner's choice): `apps/garage/src/components/home/{GarageDrawer,drawerIcons}.tsx`, `drawerItems.ts`, `apps/garage/src/App.tsx`. Done, garage typecheck passes, seen on the phone.

2026-12-25 (garage Home header, variant B of `docs/garage-home-variations/garage-header-variants.html`): `apps/garage/src/components/home/{GarageHome,GarageDrawer}.tsx`. Done, typecheck passes, seen on the phone.

2026-12-25 (storage version, owner's request): `apps/*/package.json`, `packages/shared/package.json`, `package-lock.json`, `apps/garage/src/App.tsx` (chat badge). `async-storage` is now 2.2.0 everywhere (what Expo SDK 57 lists; 3.1.1 kept nothing in Expo Go). Typecheck and 277 unit tests pass; the garage app remembered its Home layout on the phone. The other machine needs `npm install` after pulling.

2026-12-25 (garage Home review fixes, owner's request): `apps/garage/src/components/home/{GarageHome,DoNow}.tsx`, `components/sos/{SosRequestCard,SosRequestDetail,SosMapView}.tsx`, `utils/{sosClock,homeWhen}.ts`, `App.tsx`. Done, garage typecheck passes, seen on the phone, committed.

2026-12-25 (garage Home edit mode, approved mock-up `docs/garage-home-variations/garage-home-edit-mode.html`): `apps/garage/src/components/home/EditBar.tsx` (new), `GarageHome.tsx`, `context/HomeLayoutContext.tsx`, `constants/homeLayout.ts`, `App.tsx`. Done. Garage typecheck passes, browser-checked, not yet seen on a phone.

2026-12-25 (chat button slides half off while Home scrolls, owner's request): `apps/user/src/App.tsx`, `apps/garage/src/App.tsx`, `apps/garage/src/components/home/GarageHome.tsx`. Done.

2026-12-25 (garage Home review, owner's request; claim: `apps/garage/src/components/home/GarageHome.tsx`, `apps/garage/src/screens/CustomersScreen.tsx`, `apps/garage/src/utils/customers.ts`, `apps/garage/src/context/GarageContext.tsx`, `packages/shared/src/theme/colors.ts`, `DESIGN.md`). Uncommitted: Home text and box sizes, the four misleading tiles (real unpaid balances, Booking accept opens the reply sheet, due customers only, today plus in-workshop jobs), Sinhala SOS kind names. Mock-up for the owner to judge: `docs/garage-home-variations/garage-home-two-zones.html`. Committed as `55cb901`. Then the approved mock-up was built into Home: `components/home/DoNow.tsx`, `GarageHome.tsx`, `constants/homeLayout.ts` (three views), `context/HomeLayoutContext.tsx` (own layout kept, first-use question), `utils/homeWhen.ts`, `App.tsx` (`onOpenParts`), `e2e/lib.cjs` (answers the question). Garage typecheck and unit tests pass, browser-checked; specs not run, not seen on a phone.

2026-12-23 (garage OnMart port, owner's request; claim: `apps/garage/src/components/mart/**`, `apps/garage/src/screens/MartScreen.tsx`, `OnMartScreen.tsx`, `apps/garage/src/context/MartContext.tsx`, `apps/garage/src/utils/roadTimes.ts`). Done and pushed (to `497d3eb`): map pins, range ring and slider; road distance and time on shop cards (HeiGIT/OpenRouteService matrix, key in the git-ignored `apps/garage/.env` as `EXPO_PUBLIC_ORS_API_KEY`); full-screen order details; checkout steps (workshop or counter, bank transfer or on arrival, PickMe Flash) with the delivery plan now in the garage `MartContext`; Orders chips (all / job parts / own stock) and a link to the Job parts page; specs `13` and `14`. Uncommitted: `ThreadDealCards.tsx` (transfer box and rider line in the shop chat). Open: map tiles are blocked on the phone (OSM) until a Google Maps key is set in `apps/garage/.env`; Job parts page is still its own store (`PartsContext`), only linked from Orders; no "for a job / own stock" choice at checkout; checkout primary buttons are the app's blue, not OnMart green. The HeiGIT key was pasted in a chat: rotate it if the chat is shared.

2026-12-17 PHASE 1 (owner: start with defaults): garage SOS pop-up, request-detail sheet, fee stepper removed. **Files claimed:** `apps/garage/src/screens/SOSInboxScreen.tsx`, `apps/garage/src/components/sos/**`. Not touched: `SOSDispatchScreen.tsx`, `App.tsx`, `GarageContext.tsx`, `types.ts`, `packages/shared`.

2026-12-17 PLAN (no code yet, owner to confirm the open points): garage SOS flow to match the owner's live SOS flow (`apps/user/src/screens/SOSFlowScreen.tsx`).
- First garage to accept an SOS request gets it; the claim is final for everyone else (shared rule + unit test, lead).
- Garage shows a pop-up of SOS requests around its area; accepting one opens a fuller request-detail view, then the dispatch.
- Garage never chooses a price on SOS: remove the call-out fee stepper and fee lines from garage SOS screens. OnGarage sets the fee.
- Keep the current garage map and step display exactly as they are (owner's wish). Change only the stage order on the SOS path: accepted, en route, arrived, repairing, QR code, done. Quote / awaiting-customer / assign stay for normal bookings.
- Parts during SOS repair: owner approves, as the owner app's popup does.
- Open points for the owner: (1) owner app widens the search automatically instead of asking, with the extra fee only on the receipt? (2) remove the owner's nearby-list fallback? (3) garage sees the fee read-only or not at all? (4) garages may request parts during SOS repair?

2026-12-16 (owner asked): omarchy-main ports the garage Bento mock-up (`docs/garage-home-variations/garage-bento-app.html`) into `apps/garage`, phases 1 to 3 only (design scale on, drawer, Bento Home, navigation). **Files claimed:** `apps/garage/src/App.tsx`, `apps/garage/src/constants/tabs.ts`, `apps/garage/src/constants/home.ts`, new `apps/garage/src/components/home/**` (Bento Home, drawer), new `apps/garage/src/context/HomeLayoutContext.tsx`, `apps/garage/src/components/GarageHeader.tsx`, `apps/garage/src/screens/JobFeedScreen.tsx` (only if the Jobs tab moves), and one optional export added to `packages/shared/src/index.ts` if the drawer goes shared. **Not claimed, free for the other machine or Copilot:** `apps/garage/src/components/mart/**`, `apps/garage/src/context/MartContext.tsx`, SOS screens (see `tasks/copilot-01-garage-scale-audit.md`). Tasks for VS Code Copilot live in `docs/handover/tasks/copilot-*.md`.

**Status 2026-12-17 (committed):** garage app port, phases 1 to 4 written by omarchy-main with agents: design scale on; Bento Home (5 presets, edit mode), launch-style drawer, no main bottom bar (avatar + Home button in each header; OnMart keeps its section bar); formal estimate sheet (`components/estimate/`); new payment date (`components/payments/`, shared `payment.ts` answer rule + test); profile photo and hourly rate (`components/profile/`). Not checked on a phone yet. Open: `earlierBalance` and refusal reason not shown in the owner app; owner's simulated garage auto-accepts a new date after 6 s; some Home money tiles are approximations; drawer places without a screen are dimmed; Copilot task `copilot-01` was not completed (its edits were reverted, files unchanged except ChatHeaderButton and SosApprovalBanner, now themed). Claim released except `apps/garage/src/components/home/**`.

2026-12-10 RELEASED (done): omarchy-main finished the owner app design scale (steps 0 to 4, commits f1f70b4, 8e947f2, c0a8b21, 1c3cb98, 5828efd). Radii, spacing and type sizes are applied at run time by `packages/shared/src/theme/designScale.ts`, switched on only by the owner app in `apps/user/src/App.tsx` (`setDesignScale`); garage, parts and tech are unchanged. New owner-app styles should use `designTokens.ts` and be checked with `npm run design-check`; see `DESIGN.md`. `apps/user/src` is free for both machines again (pull first).

2026-12-09 (owner asked): omarchy-main is applying the new OnGarage palette (navy `#0e2a5c`, action blue `#1c69d4`, yellow `#fcd535`, tints `#eaf1fc`) by replacing the old hex literals in all four apps and `packages/shared/src` in one pass. DONE and released: use the new values in new code (navy `#0e2a5c`, action blue `#1c69d4`, yellow `#fcd535`, tints `#eaf1fc` / `#e6eefb` / `#d6e4fa` / `#bcd3f4`, SOS red `#d92d20`). Not done: dark theme literals, `rgba` blues, SOS gradient reds; garage, parts and tech apps were changed by the same replace but not looked at.

2026-12-09 (owner asked): omarchy-main is recolouring OnMart to forest green + lime (palette from the owner's side-by-side preview): `apps/user/src/utils/martInk.ts`, `App.tsx` (MART_TONE only), `packages/shared/src/theme/colors.ts` (AppTone `edge`), `packages/shared/src/ui/Glass.tsx` (yellow edge reads the tone) and the colour literals in `apps/user/src/components/mart/*` and `screens/MartScreen.tsx`. DONE and released: OnMart is forest `#00482f` / green `#008254` / lime `#9ae600` (map in `utils/martInk.ts`, `MART_TINTS`; wrap any new blue or yellow literal in `martSwap(...)`). Not done: dark theme (`#8db1ff`), kit tile gradients, `MartHeader.tsx` (unused).

2026-12-09 DONE main-02 (task from omarchy-left; owner chose my recommendations). **B. Search and category browse** (`e29f758`): `HomeSearch.tsx` (search sheet only; omarchy-left's animated hint untouched): results follow the active vehicle's kind (`categoriesForVehicle`), the repeated "ලංසු ලබාගන්න" row pills are gone (the bottom Quotes card stays), counts read "ළඟ ගරාජ N ක්" on one line ("නැත" for 0), open dot on garage rows, a hint on no-result. `ServiceBrowseScreen.tsx`: one-line count, filter chips hidden when their count is 0 or equals the whole list, the location chip moved from the sheet onto the map (so the peek sheet is short), an empty state with a "ලංසු ඉල්ලන්න" button when no garage is in range. **A. SOS flow** (`96a6ab0`, `SOSFlowScreen.tsx`): consent states that the fee grows Rs. 250 per km when the radius widens (and that it asks first), shows the chosen breakdown type, button "SOS යවන්න · රු. 500 සිට"; step 1 button is "ඊළඟ ›"; the radius pop-up's primary button carries the new fee; "0 ළඟ ඇති" renamed "පිළිතුරු"; the static "1.6 km · ~5 min" is hidden on tracking / arrived / repairing (the live figure stays); one fee term ("පැමිණීමේ ගාස්තුව"). Checked on screen at 412 × 915, light: browse (peek, collapsed), search (empty), SOS map picker, step 1, consent, searching, radius pop-up, tracking, arrived. NOT checked on screen: repairing, QR step, rating, the no-result search after the change, the zero-garages empty state, the tracking card after the distance change. Corrections to my own review: the map's many wrench icons are real garages in the OpenStreetMap tiles, not app pins; the workshop `RatingSheet` was already built to match the SOS rating, so nothing to align. **Open for the owner:** (1) at arrival the SOS flow shows an estimated repair charge (e.g. Rs. 3,500) with no approval step; should the owner approve it like the workshop `ApprovalSheet`? (the marketplace doc says the repair charge is "settled after inspection"). (2) Tow screens: REVIEWED later the same day (`2ff1f68`): the cancel rule is now in shared `towCancel.ts` (free until a truck accepts, 10% of the agreed fee while it is on its way via `towEnrouteCancelFee`, locked from arrival; test and `docs/marketplace.md` updated), the extra "ඉල්ලීම යවන්න ද?" confirmation is gone, bid cards restack (price and button on their own row), tracking no longer shows raw coordinates, the unreachable `TowPayScreen` and the old `screens/TowingScreen.tsx` are deleted (payment is not in the tow flow; the `pay` phase is removed), the tow search row reads "ට්‍රක් රථ ඉල්ලීම". Checked on screen: vehicle, route, bids, tracking en route. NOT checked on screen: the en-route cancel card, tracking arrived / loaded / dropped, QR, rate, hold (scheduled tow), `TowAddVehicleSheet`, `TowOperatorSheet`. `TowContext.tsx` is now used only by the app's provider. (3) Optional: a visible "අවලංගු කරන්න (fee)" link while the technician is on the way (cancelling works through ✕ and states the fee). omarchy-left: main-02 is finished; the claim on these files is released.

2026-12-09 DONE main-01 (task from omarchy-left; owner chose my recommendations). **A. Vehicle sheets** (`26c3ade`): the add sheet asks name, type and plate only; chassis, engine, make, model, colour sit behind a collapsed optional row with labels; insurance and the duplicate registration field are gone from the add flow (the plate fills `registrationNo`; `insuranceNo` stays on `Vehicle` and in `VehicleDetailsSheet`). Details sheet: three groups with helper lines, "n / 7" in the subtitle, save in the footer and active only after a change. Remove sheet: says where "ඉවත් කළ වාහන" is; the removed list has a fuller empty state. **B. Quote request steps 3 and 4** (`f210787`, `PostJobScreen.tsx`): garage's choice and 6 hours preselected, a short meaning under each part chip, the map card replaced by one line ("සිතියම ›" opens the full-screen map), slider and scale removed, an arrival row in the summary, final button "ලංසු ඉල්ලන්න" with the hours as its detail line. Checked on screen at 412 × 915, light: details sheet, steps 3 and 4. NOT checked: the add sheet and remove sheet on screen, the final button in its ready state, `ServiceRecordsSheet` beyond its empty state (not reviewed on screen), OnBuddy's open state. Browser specs not run (none mention these screens). Also done this day outside main-01: the Account vehicle selector and Home next-service pop-up (`553f9e9`, replaces the Home vehicle card). omarchy-left: main-01 is finished; the claim on those files is released.

2026-12-09 DONE (uncommitted until owner says): left-03 done here: emoji section headings are now plain headings in the profile tabs and `ShopSheet` (row icons like 📍 kept), empty states for photos and videos. Not done: certificates/staff empty states (content is never empty today). 2026-12-09 (owner): omarchy-left is busy, so this machine also does task left-03 (garage profile `InfoTab`, `MediaTab`, `ReviewsTab`, `ShopSheet.tsx`). omarchy-left: leave those files.

2026-12-09 garage profile sheet: Step 0 split done (not yet pushed): `GarageReviewsSheet.tsx` is now the shell; `components/garageProfile/` holds `styles.ts`, `helpers.ts`, `ProfileHeader.tsx` (hero + pinned actions/tabs), `OverviewTab.tsx`, `InfoTab.tsx`, `MediaTab.tsx`, `ReviewsTab.tsx`. **omarchy-main claims:** `GarageReviewsSheet.tsx`, `ProfileHeader.tsx`, `OverviewTab.tsx`, the footer. **omarchy-left (task left-03):** `InfoTab.tsx`, `MediaTab.tsx`, `ReviewsTab.tsx`, `components/mart/ShopSheet.tsx`. Left: pull after main pushes the split.

2026-12-09 (owner asked this machine to take omarchy-left's proposed split, Activity card work): item 6 is done (see Done). Next, the garage profile sheet (`GarageReviewsSheet` and the garage profile in `components/`), once the owner says what to change. omarchy-left keeps items 4, 7, 8, 9 (`DirectBookingCard.tsx`, `PostCard.tsx`, `OwnerDetailView.tsx`), which are committed (88ee08f).

Nothing. 2026-12-07 (owner): this machine is off. **omarchy-left may work on everything, with no restrictions**: any area, any file. This replaces every earlier claim and limit.

**Latest, committed and pushed from here:** a garage's offer is now applied when a bid is accepted, and every bid price shows the discounted figure; the bid card holds the offer and market note inside the price box. Typecheck passes; browser specs not run; map pins and the warranty-offer case not seen on screen. Open: Apex Motors shows 1.2 km in its profile and 3.5 km on the bid; the garage app does not know about the discount yet. Pull before committing the held OpenBot round 2 fixes.

**Full list of remaining work: [next-work.md](next-work.md).**

## Next on omarchy-left

1. `git pull`. All app code is committed and pushed (973a392).
2. Decide the OpenBot findings below. **Nothing is changed yet; the owner chooses first.** The persona files are git-ignored and stay on omarchy-main, so the findings are copied here.

### OpenBot: OnMart part request, round 2 (all six tasks passed)

Checked against the code, not re-run in the app. `EnquirySheet.tsx` and the other files are in `apps/user/src/components/mart/`.

| | Finding | Check | Suggestion |
|---|---|---|---|
| F1 | Adding a part from the summary loses "සාරාංශයට ආපසු"; next goes to step 4 | Likely: the add-part path in `EnquirySheet.tsx` (about line 199) clears `fromSummary` | do |
| F2 | A finished part's row on step 3 cuts off the type | Confirmed: `numberOfLines={1}` (about line 397) | do |
| F3 | A friend's car request shows an empty "—" number plate | Confirmed: `plate: '—'` (about line 93); hide the plate box | do |
| F4 | With 3-4 parts the open-time slider is below the screen | Seen earlier in this work too | owner decides: move open time up, or fold the parts list |
| F5 | The voice note does not show on the owner's On Feed post | Confirmed: `WallFeed.tsx` has no voice handling | owner decides: play it on the post (recommended) |
| F6 | Different wording after sending: time left formats; "පවතින කාලය" vs "ඉල්ලීම් කාලය"; "වෙළඳසැල් 1ක" vs "1ක්"; "Any" vs "ඕනෑම වර්ගයක්" | Labels and "ක / ක්" confirmed; the "Any" case not traced | do |

### Done today, for reference

Activity tab: a five-persona pass by Claude Code, all seven fixes applied (973a392). A stopped job stays under පවතින until collected; its fee then counts as spent. Payment message dates changed in shared code, so the garage app shows them the same way. Typecheck (owner app) and unit tests pass; browser specs not run.

## Seen on the other machine

The owner says it is refining the **OnMart home page**. Its commits today touched `apps/user/src/screens/MartScreen.tsx`, `apps/user/src/components/mart/ShopSheet.tsx`, `ShopRow.tsx`, `MartWaiting.tsx`, `e2e/specs/32-owner-mart.cjs`, `docs/marketplace.md` and `apps/user/CLAUDE.md`. This session leaves those alone.

## Done

- 2026-12-09 (uncommitted): Activity item 6, a plain count label above each list (`TurnCount` in `ActivityScreen.tsx`): පවතින / Booking and පවතින / ලංසු show "ඔබ තීරණය කළ යුතු N ක් · ඉතිරි M ක් ගරාජය සමඟ" (N = a proposed time or a workshop step waiting for the owner, the same test as the card's amber edge); අවලංගු lists show "අවලංගු N ක්". 13px semi-bold muted, as Bids. Not on සම්පූර්ණ (it has the spend card), SOS or OnMart. Typecheck passes; seen at 412 × 915, light (Booking list: "1 ක්"). Not seen: the "ඉතිරි M ක්" part, the ලංසු list and අවලංගු lists with items. Left open: the garage profile sheet, waiting for the owner's list (the review items are not written anywhere in the repo).

- 2026-12-07 (uncommitted): OnMart part request flow, from left's recommendation, owner's answers (new part defaults to "Any"; one vehicle per request; type before quantity). `EnquirySheet.tsx` is now three steps (vehicle and parts / where and when / summary): "My vehicle" or "Another vehicle" (type, brand, model, optional year, plate, chassis, engine), one card per part (category, name, part number, photo or voice, details, type Original / OEM / Reconditioned / Any, quantity last; folded to a line when another is open), each with its own type. `FlowSummary`, `ActionButton` primary follow OnMart's violet. `32-owner-mart` follows the new steps (its map step was already stale; not run to the end). Typecheck passes; walked in the browser to a sent two-part request. Left open: English labels for the new Sinhala lines, a doc line in `docs/marketplace.md`.

- 2026-12-06 Activity bugs from the persona check, and a phone-only crash (layout events read too late in `HomeServices`, `CategoryStrip`, `GarageReviewsSheet`): calendar button; stopped jobs under අවලංගු; past jobs counted on their chip; OnMart records follow the tab; warranty "until" or "over" (`ActivityScreen.tsx`, `CompletedRecord.tsx`); extra-work amounts named (`WorkshopTracker.tsx`); `OrdersList.tsx` heading. Typecheck passes; extra-work label not seen on screen. Task `left-02` written.

- 2026-12-06: two-machine task flow: `user-app-plan.md`, `tasks/`, standing permission to push handover files.

- 2026-12-06: committed and pushed the persona-testing setup and today's OnMart fixes. Typecheck and unit tests pass (the check caught the missing price-row line in `RequestDetailView.tsx`, now added). Browser specs were not run. Older "uncommitted" / "not type-checked" notes below are superseded.

- 2026-12-06 (uncommitted): the total with delivery shows from the cart to the buy button (cart top line, chat message, thread and Orders cards, order details, inspect sheet); the feed form title is "On Feed පෝස්ට් එක". Not type-checked; a one-part delivery order was clicked through (the order details screen and a several-parts delivery were not).

- 2026-12-06 (uncommitted): OnMart fixes from the persona check: cart bar on all four tabs; pickup / delivery per shop in the cart (one fee per trip); warranty and delivery on price rows; map range chips inside the bottom card; the feed named "On Feed" everywhere; part-type explanation in search; selected vehicle picture visible (`Header.tsx`); warranty years (`formatDateYear`, new in shared `format.ts`). `32-owner-mart` updated for the new post button (not run). Not type-checked (the owner asked not to); clicked through in a headless browser.

- 2026-12-05 (uncommitted): added `persona-testing/` (Claude ↔ OpenBot feature checks) and a short section for it in `CLAUDE.md`. Request and answer files are git-ignored and exist only on this machine.

- 2026-12-05 (uncommitted): "සියලු වාහන" is the first row of the vehicle list wherever it is offered (spend card, Bids, Activity). Not type-checked.

- 2026-12-05 (uncommitted): the spend card's vehicle choice is quiet text that opens the app's `VehiclePicker` as an overlay (`SpendVehiclePick.tsx`; `VehiclePicker` takes an optional `allRow`; `SpendCard` takes `control`). Not type-checked or browser-tested (the owner asked not to).

- 2026-12-05 (uncommitted): OnMart Orders has no vehicle row in its header; the completed list's total card has a vehicle choice (all by default; `SpendCard` takes an optional `picker`, Activity unchanged). The list under the card follows the choice. Not type-checked or browser-tested (the owner asked not to).

- 2026-12-05 (uncommitted): OnMart Shops shows Home's full vehicle sentence in place of the vehicle chip, with the map icon beside it; `32-owner-mart`'s check follows the new label (not run). Typecheck passes.

- 2026-12-05 (uncommitted): the OnMart logo is on its own row at the top right, above the OnMart sections, on all four sections; it folds away on scroll. Not type-checked or browser-tested (the owner asked not to).

- 2026-12-05 (uncommitted): the OnMart logo is back in the headers of Shops, Requests and Orders (not On Feed); it also stays in the bottom bar. Requests' row holds only the logo and folds again.

- 2026-12-05 (uncommitted): OnMart Requests has no vehicle selector or header icons; each Received request card has its own rows (☰) and map icons (`OfferViewButtons` in `SingleRequestCard.tsx`, used by `BasketRequestCard.tsx` too), showing that request only. Not type-checked or browser-tested (the owner asked not to). Reverting trial 2 also removes this.

- 2026-12-05 (uncommitted, part of trial 2): the OnMart logo replaces the bottom bar's OnMart icon and label (shared `BottomNav` items take an optional `art`; other apps unchanged) and is removed from OnMart's headers. `32-owner-mart` and `35-owner-basket` open OnMart by label. Reverting trial 2 also means restoring `BottomNav.tsx`, `constants/tabs.ts` and those two specs.

- 2026-12-05, TRIAL 2 (uncommitted, the owner decides keep or revert): OnMart sections are underlined text tabs at the top of the blue header; each page's tabs are back in the white bar on Bids' line, with sort / order-kind chips back on the blue band. To revert: restore `MartBandHeader.tsx`, `RequestsHeader.tsx`, `MartSectionTabs.tsx`, `home/HomeHeader.tsx` and `MartScreen.tsx` from 412b312. Typecheck passes.

- 2026-12-05: tried OnMart sections as icons on top of the header with each page's tabs on Bids' line; the owner had it reverted. The code is as in 412b312.

- 2026-12-05: commit b563731 held conflict markers in `ActivityScreen.tsx` and `MartScreen.tsx`. Resolved by keeping your spend card (job / own split); this side's by-shop version is dropped.
- Then: a map button in Shops' pinned ask bar.
- Then: removed the මැප් button from the Shops search bar (the header icon opens the map); `32-owner-mart` updated to match. Not run.
- Then: OnMart Shops' vehicle sentence replaced by the Requests vehicle chip on the logo's row, with a map icon (opens the shop map). `32-owner-mart`'s vehicle check updated to the chip's label. Not type-checked or browser-tested.
- Then: the OnMart logo replaces the titles on Requests / On Feed / Orders, and on Shops it takes the location pill's place (pill removed on OnMart only). Not type-checked or browser-tested.
- Then, same day: OnMart headers take Bids' row positions (title "Your Requests" / "Your Orders" / "On Feed", vehicle and icons on top; section tabs on Bids' tab line, Shops too). Not type-checked or browser-tested (the owner asked for the change only).
- OnMart pinned headers matched to Bids / Activity (2026-12-04), on top of your sections-on-top layout: `MartBandHeader` draws the lists as Bids' chips (`UnderTabs.tsx` deleted), On Feed uses the same band and fold (`WallFilters` restyled for blue), Shops' pinned sections have the same flat band. Fixed a type error in `MartSectionTabs.tsx` (`MartSegment` is imported from `constants/tabs`). Typecheck passes, `35-owner-basket` passes, `32-owner-mart` still fails only at its wall checks.
- OnChat steps 1 to 6 for the owner app: truthful inbox rows, sections and five filters, the app's page look, short job card with round call button, reply bar and quote card, Sinhala labels with English entries.
- Also touched: `packages/shared/src/ui/Sheet.tsx` (`barColor`), `FilterChips.tsx` (`hug`), `apps/user/src/i18n/en.ts` (adds `EN_CHAT`). All opt-in; the other apps are unchanged.

## Left open

- The inspection report's total includes the agreed work, which its lines do not list. A one-line fix is waiting for the owner's yes.
- The usage log has no entry for OnChat step 3.
- Chat filter chips are 36px high (Activity's size), under the 44px tap target.
- Browser tests, 2026-12-04: `20-owner-workshop` and `35-owner-basket` pass. `32-owner-mart` has two stale checks from text this session renamed ("OnMart ඉල්ලීම" is now "OnMart කොටස් ඉල්ලීම", "ඔබේ ඉල්ලීම" is now "ඔබේ කොටස් ඉල්ලීම"), lines 51 and 54. The spec is the OnMart machine's: please update those two. Its wall checks and `36-owner-job-parts` (first step) also fail, cause not found.

**Owner decision, 2026-12-09 (Bids received price box):** keep the earlier spacing in the "මුළු ගාස්තුව" box in `BidsScreen.tsx` (`sumBox` gap 6, `priceNotes` marginTop -2). Commit `e753323` had tightened it (gap 3, marginTop 3) and the owner asked for the earlier spacing back because the card reads more comfortably. Please do not tighten it again unless the owner asks.

**2026-12-09 (feature status):** omarchy-main updated `docs/feature-status.md` from the commit log of both machines (15 rows, a header line, and a "Remaining after 2026-12-09" section). omarchy-left: when you finish a screen, edit only its row so merges stay clean. "Direct-booking details" is 🟡 until it is seen on screen.

## 2026-12-22 omarchy-main: header band on every garage screen (in progress, uncommitted)
New shared garage header `apps/garage/src/components/PageBand.tsx` (navy compact band: avatar + Home + one-line title + optional right action, rounded bottom). Claims, so the other machine leaves them alone:
- omarchy-main (lead + one agent): PageBand.tsx, `GarageActivityView.tsx` (Money), `TeamScreen.tsx`, `JobFeedScreen.tsx`, `ScheduleScreen.tsx`, `DayPlanner.tsx`, `SOSInboxScreen.tsx`, `components/sos/*`, App.tsx.
- omarchy-left (started over ssh from main, headless Claude): `CustomersScreen`, `ReviewsLevelScreen` + reviews components, `OffersScreen`, `HelpScreen`, `SettingsScreen`, `MyShopScreen` + `MyShopSummary`, `GarageProfileScreen` + `components/profile/*`, `ProfilePublishSheet`, `ProfileHero`, `ServicesSheet`. It also fixes the content gaps from the 2026-12-22 phone pass for those screens (report: /tmp/phonepass-left/report.md on the left machine).
- Nothing committed yet; the owner commits when both sides are done.

## 2026-12-22 omarchy-main: garage phone pass, later work (all pushed)
- Header bands, calmer Jobs header, Customers and Performance bars, Messages in the owner's OnChat layout, profile sections (from omarchy-left), response time (first answers recorded in `GarageContext`, shown in Performance), the OnChat pill floating bottom right on every page.
- Check-in sheet (shared, opt-in `withDetails`): odometer, fuel level, owner stays or leaves. The garage app turns it on; user, tech and parts are unchanged. `WorkshopProgress` has `checkInMileageKm` and `checkInFuel`.
- Help phone number 071 262 7364; the Money commission label no longer says "temporary" (the 5% rate in `constants/commission.ts` is still a placeholder).
- Browser specs `garage 10`–`13` rewritten and passing; `e2e/lib.cjs` has `t.go()` (retries) and `t.checkIn()`.
- Left machine stashes dropped. The parts and tech dev servers started here were stopped.

## 2026-12-22 omarchy-main: garage work done (committed in the same push)
- Response time (average first answer) in Performance; OnChat pill floats bottom right on every garage page.
- Check-in sheet (`packages/shared/src/ui/workshop/CheckInSheet.tsx`) has optional `withDetails`: odometer, fuel level, owner stays or leaves; only the garage app turns it on (`WorkshopProgress.checkInMileageKm`, `checkInFuel`). Odometer feeds the estimate.
- Help support number 071 262 7364; the money commission line no longer says "temporary" (the rate stays 5%, `constants/commission.ts`).
- Browser specs 10–13 rewritten and passing (shorter flows); `e2e/lib.cjs` has `t.checkIn()` and a retrying `t.go()`.
- Planned, not started: OnMart buying flow in the garage app (plan waiting for the owner).
- 2026-12-25: SOS flow audit page `docs/sos-flow-audit.html` (garage against owner, side-by-side screenshots). Analysis only, no app code changed; waiting for the owner to choose.
- 2026-12-25: price path decided (inspect, send, owner approves that exact amount); noted in `docs/marketplace.md`. Mock-up `docs/garage-home-variations/garage-sos-price.html`. No app code yet.
- 2026-12-26: built the SOS price path (claimed: apps/user `SOSFlowScreen.tsx`, `components/map/AppMap.tsx`; apps/garage `SOSDispatchScreen.tsx`, `components/sos/SosPriceForm.tsx`, `GarageContext.tsx`; shared `types.ts`). Also fixed an owner-app type error from the earlier map change. Typecheck (four apps), 277 unit tests and browser walks pass. Not seen on a phone. Not committed. `apps/tech` unchanged.
- 2026-12-26: the garage job after an SOS with one final bill, and the faults found on the phone: done, checked on the phone and pushed. Files no longer claimed. What was not tried is in `docs/sos-outcomes-plan.md`, step 4.
- 2026-12-26: SOS mock-up steps 5A to 5D done and pushed; not seen on a phone yet.
- 2026-12-26: SOS mock-up step 5E done and pushed; phone check of step 5 finished, three cut-off texts fixed after it. Files no longer claimed.
- 2026-12-26: garage app: the "gives jobs to mechanics" answer can be changed in Settings; a refused SOS price with an app mechanic now closes by itself. Done and pushed; checked on the phone the same day.
