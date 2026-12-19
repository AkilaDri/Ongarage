# OnMart shared inventory (owner app ↔ garage app)

Step 4 of the shared-code work. Goal: a fix to an OnMart word, step list, category rule or price maths is made once, in `packages/shared`. React contexts and screens stay in each app.

Shared module: `packages/shared/src/marketplace/martShared.ts` (exported from `packages/shared/src/index.ts`, one line). Tests: `packages/shared/test/martShared.test.cjs`.

## Moved (duplicated, pure, now in shared)

| Item | Owner app (before) | Garage app (before) | Pure | Decision |
|---|---|---|---|---|
| Pickup steps (`PICKUP_STEPS`) | `components/mart/OrdersList.tsx`, `components/mart/ThreadDealCards.tsx` | `components/mart/OrdersList.tsx`, `components/mart/ThreadDealCards.tsx` | yes | moved → `MART_PICKUP_STEPS`; apps alias it |
| Delivery steps (`DELIVERY_STEPS`) | same four files | same four files | yes | moved → `MART_DELIVERY_STEPS` |
| Return reasons (`RETURN_REASONS`) | same four files (identical text) | same four files | yes | moved → `MART_RETURN_REASONS` |
| Pickup / delivery stage ids (`PICKUP`, `DELIVERY`) | `components/mart/orderStatus.ts` | — (no copy) | yes | moved → `MART_PICKUP_STAGES`, `MART_DELIVERY_STAGES` (derived from the steps) |
| Enquiry status labels (`STATUS`) | `components/mart/EnquiryCard.tsx` | `components/mart/EnquiryCard.tsx` (identical) | yes | moved → `MART_ENQUIRY_STATUS` |
| Deal emoji map + `emojiFor` | `components/mart/DealsSection.tsx` | `components/mart/DealsSection.tsx` (identical) | yes | moved → `DEAL_EMOJI`, `dealEmojiFor` |
| Stock categories: words, names, ids, `OTHER`, `categoryOf`, `subOf` | `components/mart/stockCategories.ts` (identical file) | `components/mart/stockCategories.ts` (identical file) | yes, except tints | moved → `STOCK_CATEGORIES`, `STOCK_OTHER`, `stockCategoryIdOf`, `stockSubOf`. Each app keeps its tint map (colours stay out of shared) and the same export names, so importers do not change |
| Price rounding to 50 (`round50`) | `components/PartShopSheet.tsx` | — | yes | moved → `roundTo50` (this file only; see blocked list) |

Totals: 9 duplicated items moved (7 constants/maps, 1 pure rounding helper, 1 file with tints kept in apps). Items are replaced in 11 app files; both apps import from `@ongarage/shared`.

## Already shared before this step (no app copy found)

Search and reach (`SEARCH_RINGS`, `ringFor`, `shopsInRing`, `requestReach`), part prices (`partMarketPrice`, `priceTag`), catalogue helpers (`shopCovers`, `matchingShops`, `queryFromBrief`), sort labels, `rankShops`, batch helpers (`groupByBatch`, `cheapestMix`), deal rules (`dealPrice`, `organicRows`) and referral rules already live in `packages/shared/src/marketplace`. A name-match check across `apps/*/src` found no app-side copy of them. Nothing to move.

## Kept in each app (differences or not pure)

| Item | Owner app | Garage app | Reason |
|---|---|---|---|
| `CounterSheet` reasons (`REASONS`) | 'වෙනස් කොටසක්', 'හානියට පත්වී ඇත', 'ගණන මදි', 'මිල වෙනස්', 'වෙනත් හේතුවක්' | 'වැරදි කොටසක්', 'හානියට පත්වී ඇත', 'විස්තරයට අනුව නැත', 'මිල වෙනස්', 'වෙනත් හේතුවක්' | Differ in text. Not unified; the behaviour of each app is kept |
| `ago` in feed / record sheets | `components/PlaceSheet.tsx` and `screens/BidsScreen.tsx` (Sinhala) | `components/mart/FeedRecordSheet.tsx` (English "min ago") | Different output. Shared `ago` (utils/format.ts) is Sinhala and was not swapped in, so the garage English text is unchanged |
| Tint colours of stock categories | `stockCategories.ts` | `stockCategories.ts` | Colours. Shared code has no colours |
| `TransferStep` helpers (`awaitsOwner`, `preparingText`, `riderText`) | used by `orderStatus.ts` and `ThreadDealCards.tsx` | — | Pure logic but defined in an RN component file; not duplicated, so not moved |
| `PICKUP_STEPS` in `PartsDetailSheet.tsx` | — | `components/PartsDetailSheet.tsx` (parts order statuses) | Different domain (`PartsOrder['status']`), not an OnMart copy |

## Blocked (cannot move without editing a React context)

The step rules forbid editing `MartContext.tsx` and `PartsContext.tsx`. These copies stay until those files may be edited:

| Item | Where | Note |
|---|---|---|
| `round50` | `apps/user/src/context/MartContext.tsx:211`, `apps/garage/src/context/MartContext.tsx:191`, `apps/garage/src/context/PartsContext.tsx:67` | Replace with `roundTo50` in a later step |
| `ACTIVE_STAGES`, `PurchaseStage` type | both `MartContext.tsx` files (identical union) | Shared `MartPurchaseStage` is the same union and can replace them |
| `MartPurchase`, `MartEnquiry`, `CartLine`, `NewEnquiry`, `DeliveryPlan`, `ReserveGroup` types | both `MartContext.tsx` files | Partly duplicated; the owner and garage shapes must be compared first |
| `SEC/MIN/HOUR/DAY` timing constants | both contexts | Trivial; left in place |
| `makeOffer`, `shopReply`, seed data | both `MartContext.tsx` files | Context-level logic, not extracted |

## Notes

- The shared `round50` in `packages/shared/src/constants/martShops.ts` is private to that file and was left alone.
- No behaviour changed: each replaced constant or function has the same value or the same output as before.
- Typecheck was not run (owner preference); the import check was done by grep, see the final report.
