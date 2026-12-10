# Parts shop app: waiting changes

Work for `apps/parts` that was decided while working on another app. Start here when work on the parts shop begins.

## 1. Show shops the demand for a part (owner's decision, 2026-12-10)

**Goal:** a shop sees how much a part is wanted, from OnMart's own statistics, so it can decide what to stock and which requests to answer.

**Possible signals** (none is collected or sent anywhere yet):

| Signal | Where it happens in the owner app | Today |
|---|---|---|
| "Me too" on an On Feed post | `components/mart/WallFeed`, `context/WallContext` | Simulated, on the device |
| Part requests sent to shops, by part | `context/MartContext` | Simulated, on the device |
| Requests no shop could fill | same, and the On Feed post made from them | Simulated, on the device |
| Part searches in OnMart | `screens/MartScreen` search | Not recorded (only Home's service search is logged, `utils/searchLog`) |

**Rules to keep**

- Counts only: no owner name, number plate or exact location.
- Show only real counts. No invented urgency or "hot" labels without numbers behind them.
- Count each owner once per part in a period, so one owner asking repeatedly does not look like demand.

**To settle with the owner before building**

- Where it shows: on each request and On Feed post, a separate "most wanted parts" list, or both.
- The period and area counted (for example the last 30 days; nearby or the whole island).
- Whether a very small count is shown at all.

**Needs:** the backend for real numbers. Until then the parts app can only show seeded demo figures, and the screen should be built so real counts can replace them.
