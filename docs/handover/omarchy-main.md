# Handover: omarchy-main

Written only by the session on this machine. Rules: [README.md](README.md). Updated 2026-12-04.

## Claimed now

**Owner app OnChat refinement** (inbox and conversations), step 6 of 6: final checks.

- `packages/shared/src/ui/chat/ChatSheet.tsx`
- `packages/shared/src/ui/chat/ChatInboxSheet.tsx`
- `apps/user/src/context/ChatContext.tsx`
- `apps/user/src/components/ChatJobCards.tsx`, `ChatCancelAction.tsx`
- `apps/user/src/components/mart/ThreadSheet.tsx`, `ThreadDealCards.tsx`
- `apps/user/src/i18n/en-chat.ts`

## Seen on the other machine

The owner says it is refining the **OnMart home page**. Its commits today touched `apps/user/src/screens/MartScreen.tsx`, `apps/user/src/components/mart/ShopSheet.tsx`, `ShopRow.tsx`, `MartWaiting.tsx`, `e2e/specs/32-owner-mart.cjs`, `docs/marketplace.md` and `apps/user/CLAUDE.md`. This session leaves those alone.

## Done

- OnChat steps 1 to 6 for the owner app: truthful inbox rows, sections and five filters, the app's page look, short job card with round call button, reply bar and quote card, Sinhala labels with English entries.
- Also touched: `packages/shared/src/ui/Sheet.tsx` (`barColor`), `FilterChips.tsx` (`hug`), `apps/user/src/i18n/en.ts` (adds `EN_CHAT`). All opt-in; the other apps are unchanged.

## Left open

- The inspection report's total includes the agreed work, which its lines do not list. A one-line fix is waiting for the owner's yes.
- The usage log has no entry for OnChat step 3 or step 6.
- Chat filter chips are 36px high (Activity's size), under the 44px tap target.
