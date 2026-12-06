# Persona testing handover (Claude Code ↔ OpenBot)

Claude Code asks the OpenBot persona tester to check one feature. The tester answers with recommendations. The product owner decides what is done.

```
persona-testing/
  README.md                    this file: the flow
  TESTER.md                    what the OpenBot tester does
  DECISIONS.md                 the product owner's decisions, read on every run
  TEMPLATE-request.md
  TEMPLATE-recommendations.md
  requests/<id>.md             written only by Claude Code        (git-ignored)
  recommendations/<id>.md      written only by the OpenBot tester (git-ignored)
```

`<id>` is `YYYY-MM-DD-<feature>-r<round>`, for example `2026-12-05-onmart-header-r1`. The same id names the request and its answer.

## Flow

1. **Claude** finishes a change a user can see, checks the app builds and loads, and writes `requests/<id>.md` with `status: ready`.
2. **Tester** (on its schedule) takes the oldest `ready` request that has no file of the same name in `recommendations/`, creates that file with `status: testing`, tests, and ends with `status: done` (or `blocked`).
3. **Owner** tells Claude "check the recommendations".
4. **Claude** reads the answer, verifies each point, drops what `DECISIONS.md` covers, and presents what is worth attention. It changes nothing yet.
5. **Owner** says which to do and which to discard.
6. **Claude** does the chosen ones, records the outcome at the foot of the request, adds any new "never report this" ruling to `DECISIONS.md`, and writes a round 2 request if a retest is worth it.

Each side writes only its own folder, so the two never edit the same file. To withdraw a request, Claude sets `status: cancelled`.

The tester runs on the machine with OpenBot (`omarchy-main`) against that machine's dev server (`http://localhost:8091`), including uncommitted work.
