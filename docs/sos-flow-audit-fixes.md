# SOS flow audit: what was corrected

Record of the corrections made against [sos-flow-audit.html](sos-flow-audit.html) (25 December 2026), which compared the SOS flow of the garage app with that of the owner app and listed 17 findings.

- **Corrections made:** 26 December 2026, on `main`.
- **Status:** all 17 findings are addressed in the code.
- **Limits:** there is no backend. Each app still simulates the other, so nothing here was tested between a real owner phone and a real garage phone.

## How to read "Checked"

| Term | Meaning |
|---|---|
| Phone | Seen in the **garage** app on an Android phone |
| Browser | Seen in a hidden browser at 412 × 915 |
| Code only | Typecheck passes; the screen was not looked at |

## Summary

| # | Finding | Commit | Checked |
|---|---|---|---|
| 1 | Owner approves a price the garage never sent | `fad0f20` | Garage: phone. Owner: not fully checked |
| 2 | Final price can change without the owner | `fad0f20`, `5c4b559` | Garage: phone. Owner: not fully checked |
| 3 | "Not approved" goes to two different places | `fad0f20` | Garage: phone. Owner: code only |
| 4 | Three prices for one battery | `8c348d6`, `749c2e5` | Garage: phone. Owner: code only |
| 5 | Call-out fee breaks the owner's rule | `5c9ab46` | Garage: phone. Unit tests |
| 6 | Garage cannot say "I have arrived" | `b9b5192` | Phone |
| 7 | Closing code cannot be entered | `b9b5192` | Garage: phone. Owner: code only |
| 8 | Garage waits for an answer nobody is asked for | `b9b5192` | Garage: phone |
| 9 | No payment step | `3767b3d` | Garage: phone. Owner: code only |
| 10 | Step numbers and names differ | `fad0f20`, `054e31b` | Numbers: phone. Names: browser, in part |
| 11 | Roadside estimate is the workshop form | `fad0f20`, `5c4b559` | Garage: phone |
| 12 | Owner's decision is below the fold | `fad0f20` | Not fully checked |
| 13 | Garage repair step is very long | `fad0f20`, `e8ff3b5` | Browser |
| 14 | ✕ and ⌄ mean different things | `fad0f20` | Phone |
| 15 | Messages cover the step; no chat button | `16301cc`, `df7114a`, `054e31b` | Button: phone. Pop-ups: browser, in part |
| 16 | Header text cut off | `fad0f20`, `5fb092f` | Garage: phone. Owner: browser |
| 17 | Owner cannot send what the garage shows | `e617a7f`, `5fb092f` | Garage: phone. Owner: browser |

## Money

### 1. The owner approves a price the garage never sent
- **Was:** the owner app showed a fixed Rs. 3,500 before anyone had looked at the vehicle. The garage's own estimate never reached the owner.
- **Now:** there is one path. The garage inspects, sends a price with its lines, and the owner approves that exact amount. No repair price is shown before inspection.

### 2. The final price can change without the owner
- **Was:** the garage could type any final repair fee.
- **Now:** a changed price goes back to the owner. Until it is approved, the old price stands. The garage can take the new price back, and cannot send a "change" to the same amount.

### 3. "Not approved" goes to two different places
- **Was:** the owner app jumped to the closing code while the garage app offered to send a new estimate.
- **Now:** if the owner declines the first price, both sides end the job at the call-out fee only. If the owner declines a later change, the approved price and work stand.

### 4. Three prices for one battery
- **Was:** the garage list, the owner's message and the shop offer showed three prices.
- **Now:** both apps use one shared part list, price and set of shop offers ([sosParts.ts](../packages/shared/src/marketplace/sosParts.ts)). A part the owner orders is paid to the shop and left out of the technician's amount. A part the garage brings goes into the SOS bill. Offers are tagged Genuine, OEM or Recon, new parts come first, and shops more than 60 minutes away are not offered.

### 5. Call-out fee does not follow the owner's rule
- **Was:** sample requests and one owner path used other figures.
- **Now:** one shared function, `calloutFeeFor` ([callout.ts](../packages/shared/src/marketplace/callout.ts)): Rs. 500 inside the first km, plus Rs. 250 for each further km or part of one.

## Steps that dead-ended

### 6. The garage cannot say "I have arrived"
- **Now:** an "I have arrived" button replaces the simulation timer. If the pin is still more than 200 m away, it asks once.

### 7. The closing code cannot be entered
- **Now:** the garage scans the owner's QR or types the six digits. The owner's self-close button is removed; the app tells the owner to check the vehicle before giving the code. The close is simulated after 15 seconds.

### 8. The garage waits for an answer the owner is never asked for
- **Now:** finishing the repair goes straight to the closing code. Giving the code is the owner's confirmation.

### 9. No payment step on either side
- **Now:** after the code, the garage records what was received. Part payment is allowed, with the balance and due date shown. The owner sees whom to pay and can answer the garage's record.

## Layout and wording

### 10. A one-person garage starts at step 2 of 6
- **Now:** a one-person garage has 5 steps and starts at 1. A team has 6, starting with assigning. Both apps take the shared step names from [sosSteps.ts](../packages/shared/src/marketplace/sosSteps.ts).

### 11. The roadside estimate is the workshop form
- **Now:** a short form: what is wrong (voice or text), photos, price lines, send. A line says why the price cannot be sent yet. The explanation screen in front of it is gone.

### 12. The owner's decision is below the fold
- **Now:** the amount comes first, then the reason and the price lines, then the technician. The approve button carries the amount.

### 13. The repair step is very long on the garage side
- **Now:** two tick boxes instead of three, a line saying why the finish button is off, and the part list folded behind one row.

### 14. Same icons, different meaning
- **Now:** the garage SOS screen has only ⌄ (minimise). ✕ is left to mean cancel, in the owner app.

### 15. Messages cover the step, and there is no chat button
- **Now:** OnChat floats on the garage SOS screen, where Home has it, and opens this job's chat. It slides half off the edge while there is more of the step below. No message pop-up appears for that job while its screen is open, or over a chat that is already open (both apps).

### 16. Cut-off header text
- **Now:** the garage header shows the customer's first name and a short step name. The owner's step count sits beside the title, so the step name has a full line.

## What the owner sends

### 17. The garage shows a description the owner cannot give
- **Now:** before sending an SOS the owner can add a voice message, up to three photos and a few words, and voice or photos while the technician travels. The garage sees them on the request and during inspection. All of it is optional.

## Also fixed while checking

- While an SOS job is open, only its own notices show, below the header.
- The phone's clock and battery stay readable on the map step and in chats.
- A second shop's price no longer breaks onto two lines.

Found by walking one job through both apps side by side:

- The owner app had no screen for a job the garage ends as "no repair needed". It now says so, asks for the call-out fee only and shows the closing code. In dev builds the simulation does this when the owner's description contains "no repair".
- While a changed price waits for approval, the garage header now reads "මිල අනුමැතිය", as the owner's does.

## Cancelling (added 2026-12-26)

Not in the audit; found by testing cancellation. Built from `garage-home-variations/garage-sos-cancel.html`:

- An owner who cancels on the way now keeps a screen with the fee, whom to pay and the garage's record to confirm.
- The garage records what it received instead of the fee being added to income by itself.
- A garage can say it cannot come until it has arrived; the owner can search again or end the SOS.

A cancelled SOS is kept in the owner's Activity, under the cancelled tab, when a garage had taken it: the owner cancelled on the way, or the garage could not come. A request cancelled while still searching is not kept.

## Still open

| Item | Note |
|---|---|
| Screens not fully checked | See the summary table; the owner app's price approval matters most |
| Two-phone test | Needs the backend |
| No chat button on the owner's SOS screen | Not an audit finding. Message pop-ups are kept there so nothing is missed |
| Garage asking the owner for more details | Set aside by the owner of the project |
| Technician app | Has no SOS price or part path yet |

## Related

- Rules as they now stand: [marketplace.md](marketplace.md)
- Mock-ups the screens were built from: `docs/garage-home-variations/garage-sos-*.html`
