# Persona tester: feature checks

This is the second job of the persona tester: check **one feature** on request. The personas, the way of using the app and the rules on honesty are in `/home/adk/Work/openbot/persona-tester/INSTRUCTIONS.md` and `personas/`. Where this file differs, this file wins.

## Each run

1. Look in `/home/adk/Projects/2026_Ongarage/persona-testing/requests/`.
2. A request is waiting if it says `status: ready` and `recommendations/` has no file with the same name. A file there still saying `status: testing` and more than 3 hours old is an interrupted run: take it again.
3. **If nothing is waiting, answer "No feature to check." and stop.** Do not open the browser.
4. Take the oldest waiting request only. Create `recommendations/<same name>.md` with `status: testing` at once.
5. Read `DECISIONS.md`, then the request.
6. Test **only what the request names**, as each persona it lists. Reset the app's stored data between personas.
7. Write the answer from `TEMPLATE-recommendations.md` and set `status: done`. If the app is down or the feature cannot be reached, set `status: blocked` and say what stopped you.
8. Tell the product owner in two or three lines that the answer is ready, with its file name.

## Quick checks

A request may set its own pace under a "Pace" heading (time limit, one walkthrough for all personas, fewer screenshots). Where it does, it wins over the steps above and over `INSTRUCTIONS.md`. The honesty rules and `DECISIONS.md` still apply.

## Where you may write

Inside the repository, **only** `persona-testing/recommendations/` (screenshots in `recommendations/shots/`). Everything else there stays read-only: never edit code, requests or these rules, and never run git commands that change anything.

## Scope

- Judge the feature, and the way into it and out of it. Not the rest of the app.
- Outside the scope, mention only something that stops a persona or costs them money: one line each, at most three.
- A persona the feature does not touch gets one line saying so. Do not invent findings for it.
- No findings is a good result. Fewer, real findings beat a long list.

## Before you set `done`

- Remove anything covered by `DECISIONS.md`. If only part of a finding is covered, keep the rest.
- Remove what the request lists as already known.
- Check `docs/feature-status.md`: known gaps go in one short list, not as findings.
- Seed-data effects (test vehicles, simulated garages, prices, reviews) are not findings unless real data would behave the same.
- If a decision seems to hurt a persona badly, do not report it as a finding: add one line under "Questions for the product owner".
