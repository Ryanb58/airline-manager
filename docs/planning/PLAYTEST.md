# Airline Manager · playtest log

All completed in the development VM. These are executable scenario tests and visual reviews, not a user study. No claims of human retention or physical phone testing.

## Round 1 — play from nothing

- Built a running SFO–LAX service, planning, fare choices, upgrades and advancement. Ran the economic engine, opened the app from a clean browser context, inspected the initial map at 1440×900, 390×844 and 360×680. Ran a real-time opening and subsequent fresh-context mobile workflow.
- Critique: flight counts alone let short-hop spam beat better networks to the final license. Unlimited profitable jets homogenized the fleet. The furthest South American pair was inaccessible. Negative service and zero-time route changes could be abused.
- Changed the license gates to include traffic, retuned Halo X and premium hubs, corrected the PUQ runway, locked first-leg reroutes, disallowed loss bookings and paused loss-making market windows. Fixed duplicate clock credit after rollback. Added independent unit and reachability probes. Replayed seven strategies and 49 checkpoints. [economy replay](../../evidence/economy.md) has every record. A final real-time Playwright run logged the first grant prompt at 29.8 seconds from navigation, SFO–LAS open at 30.3s. See [session log](../../evidence/session.json).

## Round 2 — the phone and a returning player

- Captured screens at 320×568, 360×680, 390×844 and 440×932. Contact sheets revealed action rows stacking instead of aligning, destination text clipped in selects, a small-screen label covered by New route, and an early instant with labels floating over unpainted water. A non-overflowing DOM alone did not catch these issues.
- Corrected row flex layout and sizing; use airport codes on pickers and names on the ticket; added first-paint gating, camera offsets and a ground-service countdown ring. Added aircraft-aware group dispatch defaults and bulk eco refits. Rebuilt and reran the mobile audit. Confirmed a returning report, no duplicate report after reload, contract settlement, malformed import handling, recovery and multi-tab exclusion.
- A full touch tap—not just a Playwright mouse click—caught synthesized click-through onto the backdrop. Moved inspection to completed click, then tapped a real map marker successfully. Reran a full three-leg purchase workflow. `evidence/workflows.json`.

## Round 3 — scale and a reason to care

- Reviewed mid and late captures. Full network fit on portrait initially cut off distant continents. Dense route labels overlapped aircraft; high-frequency earning bubbles were distracting. The day-90 earnings race left little incentive for small-plane operators.
- Enabled a full-width polar-fade world view, decluttered selected labels and planes, grouped cash feedback, added flight-card swipe, a regional preset and six illustrated collectible circuits with silver/gold mixed-fleet goals. Enlarged postcard touch targets after another visual pass. Tested reaching gold on every circuit, saving after retirement and restoring the ink. Played the California circuit on touch emulation and painted the airline with the prize. Verified smart pricing, dispatch, eco kit purchase, hub expansion, 260-aircraft search and camera focus. Final four-width audit: **124 captures**, no captured browser errors or measured horizontal overflow in audited components. Visual checks used contact sheets and selected full-size images; not every transition, device or text combination was inspected.

## Critic's top ten risks → mitigations

1. Empty opening → start midflight with a grant and guided next investment.
2. Blind purchases → pre-purchase route, fare, cost and payback preview.
3. A misclick ruins a save → block duplicate and unaffordable orders, pause losses, allow rerouting.
4. Landing feels broken → show refueling/boarding time and explain settlement after the turn.
5. Aircraft feel interchangeable → custom silhouettes, capacities, airfield constraints, names and paint.
6. A thicket of flight paths → fit and locate controls, tap selection, occupancy filtering and route search.
7. Too many repetitive taps → smart pricing, group dispatch and bulk retrofits.
8. Nothing changes while away → timed markets and automatic settlement with an itemized return sheet.
9. Every endgame is the same → collectible circuits and tiered mixed-fleet goals. Pure profit still favors Halo X.
10. Losing a long-running airline → backups, rotating mirrored saves, migration checks, file export and import.

## Verification and limits

- Production typecheck, Vite build, generated precache, 50 passing Vitest cases. `tests/engine.test.ts` includes a separate per-landing daily ledger, accelerated intervals through 90 days and malformed transaction tests. All 289 atlas sheets present; ten camera coverage checks passed. Chromium installability returned zero errors; 303 entries in the offline cache. Tested offline reload, cached atlas fetch and continued gameplay using Playwright offline emulation. Synthetic visibility changes and stepped clock offsets tested separately from simulated engine time. Updates wait for old clients; no test of a real App Store, browser eviction or carrier outage.
- `evidence/performance.json`: headless Chromium localhost, 390×844 DPR 2 and 1440×900 DPR 1. 1, 18 and 260 aircraft. Sampled rAF callbacks and actual canvas layer blits over ~1.6s per case. Map intentionally targets 30 redraws/s idle, bypassing that throttle on camera changes. Browser callbacks are not game FPS. At phone size the 260-plane case was 60.3 browser callbacks/s and 30.4 map redraws/s, 16.8ms p95 callback interval. No battery, thermal, pinch latency or physical device FPS claims. Performance timing varies by host load.
- Source includes diagnostic tooling (`#lab` on reload or seven version taps). Preset balances and histories are synthetic. The standard game starts fresh. The screenshots of the 18- and 260-plane airlines are generated from those test saves. `evidence/return.png` uses a clock offset for an 8h24m absence.
- Launch assessment: suitable for personal play and feedback. Public release still needs device and human testing. The highest-value improvement after this pass is connecting feeder traffic to intercontinental departure banks; see [ROADMAP.md](ROADMAP.md).

### Welcome and first route
`node tests/onboarding.mjs` against production on port 8000: Chromium passed at 320, 390, 440, and 1440 px. Checked setup sizing, blank-name validation, selection persistence through Back, saved identity, skip and replay. Simulated a 40-second return, claimed the first grant, launched a second route, and confirmed guidance disappeared across reload. Visual review led to more sky clearance above the wing and relocating the SFO label on short screens. Physical phone keyboards still need a device check.

### First-load installation
`node tests/install.mjs` against the production build: Chromium emulations for iPhone, Android and desktop passed manual instructions, one-time dismissal and Settings replay. Verified standalone suppression, simulated prompt acceptance and dismissal, offline SVG/PNG/ICO responses and zero Chromium installability errors. The install dialog hands off to the welcome flow; the full onboarding script and 50 Vitest tests passed. Native installation on physical phones remains untested.

### Control tower and World levels
65 Vitest tests passed. `node tests/tower.mjs` passed at 320, 390, 440 and 1440 px on the production build. Checked the blocked Las Vegas route, synthetic one-hour return and unlocked markets, chart inspection, badge navigation and persistence. `npm run session` confirmed the same planner unblocked on the first real-time turn, accepted the grant and launched service to LAS. Piper regression flows passed at all three phone sizes. Seven automated 90-day replays include mileage gates; they are not player-retention data. Physical device checks remain outstanding.

### Piper and fleet operations
`node tests/manager.mjs` on the production server passed in Chromium at 320×568, 390×844 and 440×930. Exercised insufficient cash, suggestion → planner, demo purchase, idle filtering and assignment, hire, queue, cancellation, reload, two hours away and renewal after advancing a week. Visual review led to brighter labels on navy, clearer dispatch rows and making the starter-day demo a Pipit. `tests/manager.test.ts` covers funding, expiry, clock rollback, offline equivalence, conflicting orders, preserved cash, duplicate purchases and validation. The full suite passed 60 tests. Physical-device playtesting and long-term balance tuning remain outstanding.
