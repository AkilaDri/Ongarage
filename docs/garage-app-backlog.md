# Garage app: waiting changes

Work for `apps/garage` (and the technician app where it shares the sheet) that was decided while working on another app. Start here when work on the garage app begins.

## 1. Finish the formal estimate (owner's decision, 2026-12-11)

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

## Accepting a late customer's new payment date (owner's idea, not built)

Today a new date never lifts the limit on new bookings (owner app, done).
- The garage sees the customer's new date and accepts or refuses it.
- If accepted, the customer may book **that garage only** until that date. Every other garage, quote requests and bids stay held. SOS stays open.
- Suggested, to confirm before building: not offered while the customer is also late with a second garage; one acceptance per balance; the access ends if the accepted date passes unpaid.
- Needs the owner app too: the held-booking check (`openBooking` / `openPost` in `apps/user/src/App.tsx`) and the pay-first message must know the one allowed garage.

**Update:** the owner app side is built (`newDate`, `acceptedUntil`, `answerNewDate`, `onlyGarage` in shared). The garage app still needs: accept / refuse the new date, and the earlier balance shown and recorded at the new job's handover.
