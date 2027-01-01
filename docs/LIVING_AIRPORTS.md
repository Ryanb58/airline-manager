# Living Airports · release and playtest notes

The atlas is still home. **My airport** takes you into the San Francisco terminal. This is the only cutaway to develop. You can still serve every other airport without constructing or staffing a second campus.

**Watch:** [Mira’s 20-second transfer](../evidence/living/mira.mp4) · [Opening and keepsake](../evidence/living/journey.jpg) · [Terminal growth](../evidence/living/terminal.jpg) · [Passengers and return mail](../evidence/living/travelers.jpg) · [Operations](../evidence/living/operations.jpg) · [Loan and return](../evidence/living/event.jpg) · [Collectibles and campus](../evidence/living/collection.jpg) · [An exported postcard](../evidence/living/postcard.jpg).

These are production Chromium captures, not concept art. The clip uses an 18-plane test save with a booked passenger and a stepped browser clock. The late-game screenshots use a funded 300-plane fixture. The opening, café, stories, loan, poster, patch and mail were played from a fresh save using the touch UI and accelerated absences.

## Three ways in

* **Check in:** Read the return mail. Tap a story arrival to open its gift, or tap café sales to go straight to the terminal. Deposits happen automatically. Zoom in on your first aircraft, meet its window-seat passenger, and choose **Custom paint** to distinguish this one plane.
* **Take a trip:** Open SFO–LAS after the first SFO–LAX grant. With two routes, use one of your two lots for the $4,000 café. After four completed legs, pick up Mira's request on the map. Book LAX → SFO → LAS. Follow the red case at SFO, then save her signed ticket as a postcard. If you started elsewhere, any two eligible passenger routes sharing a stop work. Requests don't expire.
* **Rebuild the network:** After 80 flights, visit **Routes → Connecting flights**. Note which spoke is feeding a longer service. Preview a short spoke in the planner. Later, build Operations, compare priorities and apply a policy at one hub. Try an underserved city in an event and lend a plane instead of buying one. Research, a cargo depot, or a completed heritage gallery can change which fleet you want to keep.

## What unlocks

| License | New decisions | What doesn't require work |
| --- | --- | --- |
| Local | Inspect the first passenger and plane. Add a second service, open a café, collect First Feather, meet Mira. | Flights settle even while naming the airline. |
| Regional | Gift shop, faster baggage, land, links between early patch goals and the original tours. | Shops settle on flights, no restocking. |
| National | Crew, hotel, lounge, hangar, Operations, eight rotating world events. | Automatic transfers, smart fares, suggested crew assignments, existing routes score in events. |
| International | Pilot academy, international hall, sky deck. | Existing employees train on eligible flights. |
| Continental | Research focus, cargo depot and four rival schedules. | Race results and world prizes settle at market close. |
| Transoceanic | Collect eight model exhibits and improve prop fares. | Active aircraft contribute to the museum automatically. |
| Global | Partner with a rival, acquire it after qualifying wins, build the tower, commission air displays. | Acquisitions retain specialist perks and pay prorated dividends; no second fleet to dispatch. |
| Pioneer | Finish the tower and the upper tiers of the air parade. | Keep your network. No reset or rotating ownership. |

## Simulation contract

* `engine.advance` is the settlement clock for visible and suspended play. It stops at the National unlock, dispatch, market, chart and station boundaries. `resume` consumes an elapsed interval once; the original 366-day upper bound remains. The field `edition: 1` versions the new records inside the existing v2 save envelope. v1 goes through the earlier conversion first. Old saves get empty optional ledgers, not guessed historical visits or receipts. Keep the two rotating slots, single-writer lock, export and backup paths. Future editions aren't silently opened as older saves.
* `stories.ts` tags real, already sold passenger seats; a party must fit. An itinerary has one or two directed legs and must wait for a departure after booking or transfer. Only one optional party travels at once. If the service disappears the story waits and can be rebooked. Completing an encore changes the existing stamp, not the chapter count. Ten three-part arcs are indexed in `storyCast.ts`. Keep indices stable. Sixteen other recurring travelers use one rotating counter per completed passenger flight; they are samples, not unique-person census data.
* `links.ts` sells a separate **one-stop** through product. One hub wins the flexible market for each pair, with a penalty for detours and existing nonstops. Up to 40% of an aircraft's seats per hub are available. A free seat earns a ticket plus through yield; a local converting to a through fare earns only the difference. Fast feeders can deliver up to three groups to a slower service. Group arithmetic handles the middle of a long absence; only boundary reservations persist by aircraft and flight serial. The next eligible departure must respect transfer time. Replanning closes existing bookings to new sales. Dropping the onward route does not pay an unflown leg. Additional filled seats, not upgrades, count toward destination objectives. Map and planner rates are steady-state estimates, not promises about the next arrival.
* `port.ts` prices land and 14 projects. Local retail uses traffic, fare or tourism on SFO services; hotel income comes from completed SFO transfers. Shop sprites illustrate this aggregate activity; touching a sprite never grants sales. Upgrades preserve turnaround progress. Specialists have automatic network coverage or a focused station; matching their interests improves their effect. They complement the existing airport managers rather than replacing them.
* `festivals.ts` rotates with four-hour markets. Existing flights qualify, even offline. Objectives include unique origins, small aircraft, bidirectional traffic, tonne-distance and mixed loads. A win unlocks a print when earned; cash is paid at close. A loan attempts to return only if still on its assignment and the old service is feasible. Each rival has a three-aircraft schedule in a particular segment, not an unlimited AI empire. They do not evict player routes.
* `patches.ts`, `parade.ts` and `Airmail.tsx` handle 15 patches, 16 commissions and local postcard export. No upload or analytics service. The existing six illustrated tours and station guests remain. `terminalShow.ts` draws only the SFO slice, caches the backdrop by development state and samples the visible crowd. The world renderer pauses in the terminal; leaving disposes of terminal observers and animation. Reduced motion suppresses ambient motion and slows scene updates.

## Playtest journal

Subjective scores out of ten, not retention data. The first three columns are assessments of the builds before their respective changes; the last is the retest. The evidence column records why the ratings changed or stopped.

| Category | 1 | 2 | 3 | Retest | Evidence |
| --- | ---: | ---: | ---: | ---: | --- |
| Immediate enjoyment | 7 | 8 | 8 | 8 | First landing still paid $2,585 at 29 seconds. No install decision before seeing the plane. |
| Visual charm | 8 | 8 | 8 | 9 | First gate, red case, busy international apron and parade are visibly different. Some tiny actors repeat. |
| Emotional attachment | 6 | 6 | 8 | 8 | The first window seat initially sounded like a report. Mira and Kit returned for distinct finales; their souvenir now travels outside the save. |
| Strategic depth | 7 | 7 | 8 | 8 | Matched 26-aircraft layouts reversed relative profitability. A change of priority can still have zero effect on uncongested banks. |
| Discoverability | 5 | 7 | 7 | 8 | Above-map lead and Piper improved the second-route handoff; 320px event and fit targets initially touched. |
| Progression pacing | 7 | 7 | 8 | 8 | Seven policies built at 145 seconds. First Feather and Three Spokes no longer require waiting for the Andes. |
| Economic balance | 5 | 5 | 7 | 7 | International hall loss fixed; upper deck and depot paybacks shortened. Late cash and some fleet choices still concentrate. |
| Mobile usability | 5 | 7 | 7 | 8 | Clipped LAX, overlapping coach and narrow-screen badge spacing fixed. Tested rotation and actual canvas taps; no real handset performance claim. |
| Idle satisfaction | 7 | 7 | 8 | 8 | Mail links to actual arrivals, sales and wins. A week produced exactly one ticket from one booking, not an automatic chain of stories. |
| Replayability | 6 | 7 | 7 | 8 | Two full touch-played arcs, 30 chapters under simulation and optional gold replays. Written scenes are finite. |
| Late-game longevity | 4 | 6 | 6 | 6 | Air commissions improved the cargo spender's longest gap, but it is still 14.5 simulated days. Dominant networks can beat rivals easily. |
| Technical quality | 7 | 7 | 7 | 8 | Fixed directional transfer attribution and paused-flight presentation; migration and week tests pass. Large absences have measurable cost. |

1. **Opening, small screens, veteran goals.** At 320 and 390 the original framing lost the destination behind the new welcome art. Reframed the intro, shortened coaching on short screens, preserved normal map focus and moved installation after expansion. Added the earned air parade rather than more fleet slots. Replayed from setup through the café; inspected map and campus sizes again. The first cargo run went 33.58 days without a purchase, the second 14.33.
2. **People, revenue, strategy.** Followed the same two aircraft for six stories. Gave the first traveler a personal observation, separated staff portraits, tracked the bag on the atlas and added keepsake export. In the loaded network, checked transfer income against event and LAS counts. Added missing new seats by direction, without adding local upgrades twice. Compared returns, retuned the international hall, sky deck, cargo depot, long-haul fares and heritage props, and ran all eight policies again.
3. **Phone polish, reliability, endgame verification.** Inspected the full campus, acquisition, policy and parade flows. Separated the event chip from Fit at 320, corrected overlapping postcard lettering and excluded loss-paused planes from live traffic while labeling them on the board. Replayed the six sizes and the two arcs, inspected the new PNG, checked save import using the old engine, tapped both a vacant lot and Mira on the canvas, then lent Bluebell to Neon Nights offline. Reloaded and verified the win and return to the original route. Kept the endgame score low: the extra displays are goals, not a cure for all surplus.

## Reproduction and trade-offs

Run the [README commands](../README.md#verification-and-tools). [Economic gauntlet](../evidence/gauntlet.md) includes 5m, 30m, 2h, 1d, 7d, 30d and 90d checkpoints, controls and the historical seed. `npm run sim` separately replays the original seven policies. Timing is simulated, not a month of human play.

* **Economy:** The balanced policy traded first-day income for infrastructure ($360K → $209.8K per minute in that interval) before overtaking the baseline at a week ($4.966M → $5.62M). At day 90 the regional specialist completed 988M transfers, but made far less per slot than the optimizer. The sky deck's third tier went from 84.78 to 16.14 days' payback and cargo's third from 69.38 to 28.71 on the lab fleet. The museum and tower are prestige choices, not fast cash investments. The matched-budget lab deliberately ignores license progression: 220 regional jets cannot be purchased at the same stage as one wide-body.
* **Offline:** The five independent returns (5m, 1h, 8h, 24h, 7d) matched 137-second steps. The seven-day control had 59,997 flights, 129,600 transfers, 17 event wins, one filled dispatch order and $283.8M operating net. A separate test compares an 18-plane week to 373-second steps, ignoring chart sampling and rounding fractional aircraft phase only.
* **Browser:** `living` uses a fresh save and advances the clock, not balances. `campus` uses a funded test save, 300 planes and 192 destinations. Six sizes: 320×568, 375×667, 390×844, 430×932, 768×1024, 1440×900; also 844×390 rotation. Ran onboarding, QA, workflows, session, performance, tower, manager, install and stations against production. [136-screen audit](../evidence/audit.json), [session](../evidence/session.json), [126 tests](../evidence/unit.txt), [map timings](../evidence/performance.json). The 390×844 test measured 29.1 map draws/s at 260 aircraft. The 300-plane campus test measured 16.74ms between browser animation callbacks over 80 intervals, **not** 60 rendered frames/s.
* **Migration and cost:** Run `node --import tsx scripts/compare-saves.ts /path/to/84eea05` using a separate checkout with dependencies. The [comparison](../evidence/living/compatibility.json) asserted the four serialized fleets were identical after import except for the edition field. Times in milliseconds: mean of 400 ticks of 50ms game time, three consecutive eight-hour advances, one 90-day advance, with automatic pricing and charts. At 300 planes: 0.556 → 0.865ms per tick, 58.86 → 166.17ms for eight hours, 438 → 918ms for 90 days. This is one Node run on the VM. The build warns about a 643KB minified JS chunk (229KB gzip).

**Next bets:** test on physical low-memory iOS and Android devices; show a side-by-side marginal transfer forecast for two whole proposed networks; give returning characters alternate late chapters based on routes kept or lost; add harder opt-in rival leagues that reward profitable small-plane coverage instead of simply raising prices.
