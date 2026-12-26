# SOS: what happens after arrival (build plan)

Approved by the owner 2026-12-26. Mock-ups: [garage-home-variations/sos-outcomes/index.html](garage-home-variations/sos-outcomes/index.html) (garage and customer side by side).

## Steps

Each step ends with typecheck and unit tests, then the owner checks it on the phone, then commit.

- [x] **0. Prepare:** commit the mock-ups, claim the files, write the backlog notes.
- [x] **1. Three choices** (mock-up groups 1 and 4): Fix it here / Take it to my garage / I can't do this. The reason sheet for "can't do"; the customer's "garage can't do this" screen with another technician or towing (offered after the closing code, so the fee is recorded first). Done 2026-12-26; checked on the phone.
- [x] **2. Fix it here** (group 2): part from own stock, OnMart shop or bought by the customer, inside one total price; customer approves once, and again if the shop cannot supply; no repair tick boxes; one money question. Replaces the separate part request. Done 2026-12-26; checked on the phone, except the shop running out of the part (no shop near the test phone).
- [x] **3. Take it to the garage** (group 3): four ways to move, condition photos, customer code, a garage job created. Done 2026-12-26; checked on the phone, except in the garage app: its own tow, the OnGarage tow and the "reported as paid" line. Only a garage can take the vehicle in, not a mobile technician.
- [x] **4. The garage job and one final bill** ([mock-up](garage-home-variations/sos-garage-job/index.html), approved 2026-12-26): one page in each app, from "on the way" to paid. Built 2026-12-26; typecheck and unit tests pass. Checked on the phone from start to finish in both apps the same day (own tow); the faults found were then fixed, and the fixes were checked on the phone in both apps the same day (own tow in the customer app, a tow contact in the garage app). One later fix is not seen on a phone: the four condition photos no longer show twice on the garage's job page. Not tried: refusing in the garage app and collecting after it, reporting a problem, OnGarage towing, English, a restart during the garage job. Open for the owner: the garage's price message in the chat gives the repair price without the SOS fees, while the price page gives the full total.

## Scope

- Only the steps from arrival onwards. The redesign of accept, assign and travel ([garage-home-variations/sos-full/](garage-home-variations/sos-full/index.html)) is for later.
- Jobs run by a mechanic with the technician app keep today's flow. The three choices show only when the garage records the steps.

## Payment rules when the vehicle moves

| How it moves | Customer pays for the move | When |
|---|---|---|
| Technician drives it | Nothing extra | Repair bill at the end |
| Garage's own tow truck | The technician's quoted price | On the final bill |
| Garage's tow contact (independent) | The partner's price | Immediately, to the partner |
| None of these | OnGarage tow fee | To the tow operator, under towing rules |

- The call-out fee goes on the final bill; nothing is paid to the garage on the road.
- If the customer refuses the repair at the garage, the call-out fee and the garage's own tow fee are still payable. The approval screen says so.
- A job brought in from SOS does not count against the daily work limit.

## Backlog (placeholders in this build)

- [ ] **Putting a part off** is gone with the separate request: the customer approves or refuses the whole price, so SOS no longer adds to the vehicle's "parts still needed" list (`PendingRepairsContext`). Decide whether a refused part should be recorded there.
- [ ] **OnGarage towing from SOS** is not designed. For now the customer's button opens the towing screens as they are, and the garage only shows that it is waiting. Later: pickup and destination filled in, the garage sees the truck's progress. **Carry the SOS details over:** the towing page starts from the beginning and asks what happened to the vehicle again (seen on the phone 2026-12-26). Fill in the place, the breakdown type, and the customer's note, voice message and photos from the SOS, and ask only what towing still needs (can it move, where to). This applies to every way in: after "cannot do", from a garage farther than 25 km, from the "no answer" screen, and when the garage asks for an OnGarage tow.
- [ ] **Condition photos** stay on the garage's phone: the customer's handover screen shows the four sides ticked, not the pictures. Sending them needs the backend.
- [ ] **After handover** the two apps each make their own job from the SOS and simulate the other side, until there is a backend.
- [ ] **Saved tow contacts** in the garage profile. For now the technician types the name, phone and price.
- [ ] **Partner tow payment** is only the customer saying they paid. The partner does not confirm.
- [ ] **A part ordered by the garage** during an SOS job is still ordered from the job card in Schedule, not from the new page. A part the customer buys is asked for from their job card.
- [ ] **Technician app**: see [technician-app-backlog.md](technician-app-backlog.md).
