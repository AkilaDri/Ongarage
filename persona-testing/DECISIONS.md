# Product owner's decisions

These are deliberate. They override `CLAUDE.md`, the persona files and any earlier rule. Do not report them, do not list them in a summary, and do not recommend changing them, even if a persona would notice them.

1. **Mixed Sinhala and English is intended** (2026-12-05). It is how our users speak and read. English words inside Sinhala sentences, and English tab names, headings, chips, buttons and category names, are all correct. Never suggest a Sinhala replacement for them.
2. **The floating OnChat icon is intended** (2026-12-05). Do not report it as distracting or as covering content. Report it only if a control stays unreachable even after scrolling to the end.
3. **The shop-order sentence names garages on purpose** (2026-12-06). "වෙළඳසැල් අනුපිළිවෙල ගරාජවල කොමිස් මත රඳා නොපවතී" says shop order does not depend on commissions paid to garages. Do not report it or suggest removing "ගරාජ".
4. **The two icons on a received request are deliberately discreet** (2026-12-06): price rows and map, with no text labels. Do not ask for labels or bigger buttons.

Still defects, so report them:

- broken or spliced words (for example "Your rating්");
- internal code words on screen (for example "GarageChoice");
- one thing called by two different names;
- a technical term the persona must understand to make a money decision: ask for a one-line explanation and keep the English term.
5. **A page reload loses On Feed posts, and OnMart reopens on Shops** (2026-12-07). Posts are simulated and live in memory until the backend exists; every OnMart tab opens on its Shops section. Do not report either.
