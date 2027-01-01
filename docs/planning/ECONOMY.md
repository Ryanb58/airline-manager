# Airline Manager economy

Run `npm run sim` to regenerate [the 49 checkpoint records and catalog diagnostics](../../evidence/economy.md). This runs `scripts/sim.ts` against `src/engine.ts` and the actual airports. No browser, debug currency, preset fleets or unlock overrides in the seven playthroughs.

## What the player is trading

The scarce resource changes from **cash** to **hangar slots**, then to **routes worth keeping**. A plane serves one undirected pair; both airports need gate space, a suitable runway and a route within the aircraft's range. Origins must have been connected previously. Opening a route adds its destination to the permanent atlas; it is not a count of simultaneous services.

- A leg settles when its flight and turn time have elapsed. Passengers pay distance-based fares; demand depends on airport size, business/leisure ratings, infrastructure, distance, fare and market. Premium trades seats and demand for yield. Freight has separate capacity, demand and rates. Fuel, service, crew and airport fees come out of each leg's revenue. Quoted profit per minute is `60 × net / seconds`, **not** a continuous payout.
- Six four-hour market windows repeat daily. `advance` counts complete legs within each window and carries residual time forward. It doesn't replay frames. Nonpositive services pause instead of draining cash; a route change can put that aircraft back to work. Automatic pricing picks the most profitable fare for the current window.
- Rank requires **both** completed flights and traffic (passengers + 6 per tonne). See the generated table for thresholds and fleet limits. Expanding an airport adds four gates per level, improves runway access up to class 4 and raises demand. Kits reduce fuel and service costs. A retired aircraft returns 65% of its actual purchase price, rounded down; the kit is not refunded. The 10% sale therefore cannot fund a profitable instant resale.
- Claims and airport contracts pay separately from operations. The report tracks cumulative awards, purchases net of resale, and unspent cash. Its net/min is the **observed interval average**, not the quote for the fleet just purchased. Every simulated time step reconciles opening cash + gross − costs + awards − net investment to the actual balance.

## How we played

Each policy starts at `fresh()` with the same fixed PRNG seed (20261231). A short opening visit uses up to eight spaced decisions between 35s and 9m05s; casual and daily use five slots, poor four. Then visits follow the daily offsets below. One action is a business decision, not one tap. A dispatch order counts once, a retirement plus purchase twice, and claiming, signing, redeeming, switching on automatic pricing or upgrading each use a slot. Visits stop early if nothing is chosen. Checkpoints include any visit at that exact time but **do not cause extra visits**.

| Policy | Visit offsets (hours) | Actions per return | Reserve per purchase¹ | Dispatch maximum |
|---|---|---:|---:|---:|
| Casual | 0, 10 | 4 | 10% | 3 |
| Active | 0, 1, 3, 5, 8, 10, 13, 16 | 5 | 5% | 5 |
| Once/day | 0 | 7 | 5% | 5 |
| Aggressive | 0, 2, 5, 8, 12, 16 | 5 | 0% | 10 |
| Conservative | 0, 7, 14 | 3 | 50% | 2 |
| Efficiency | 0, 4, 8, 12, 16 | 5 | 15% | 4 |
| Poor | 0, 9 | 4 | 0% | 1 |

¹ Fraction of current cash held back on an individual decision after the first expansion, not a fixed account minimum.

Most players use recommendations but sample among the top six, sometimes pick an older type, and opportunistically dispatch during sales. They consider up to three origin/model menus rather than solving the whole network. Claims, auto pricing from National, contracts at busy airports, hub goals and occasional upgrades compete with purchases. At capacity they can reroute or replace older equipment after a landing. Aggressive favors dispatch; conservative often buys a tier down. Efficiency compares top-two suggestions using net/min divided by purchase price to the power 0.2, a heuristic compromise between return on capital and earnings per slot. Active and efficiency sometimes seek a missing airport explicitly after 75 cities, looking for a compatible aircraft at one of its three nearest known neighbors. Poor chooses random affordable types, fares and legal destinations, sometimes misses claims, and ignores contracts, automation and fleet replacement.

## Mileage replay

`round(route km / 1.609344)` miles are credited per completed leg, including offline turns. There is no multiplier for passenger load. The initial service earns 337 miles, above Nevada's 300-mile threshold. Existing saves backfill only the legs identifiable since each current assignment. Visited airports and outstanding Piper stops remain available.

The first pass placed the final market at 20 million miles, which active and aggressive both passed on day one. The 27-level replay instead ends at 1.2 billion miles. At day seven the seven policies ranged from 130 to 874 million miles. By day 30 all seven had access to the entire map, not necessarily service to all airports. See `evidence/economy.md` for the current replay; below is the original baseline before geography gates.

## Observed progression (pre-mileage baseline)

First landing **29 seconds**, $2,585 operating net before the $6,000 grant. Second service **53 seconds** for six policies, **145 seconds** for poor. All reached National by one hour, International by eight hours and Transoceanic by day seven. The once-daily player made no extra purchases at those early checkpoints.

| Aircraft owned | 10m | 1h | 8h | Day 1 | Day 7 | Day 30 | Day 90 | Cities at 90d | Operating net/min, days 30–90 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Casual | 2 | 2 | 2 | 6 | 43 | 150 | 300 | 143 | $47.82M |
| Active | 3 | 5 | 15 | 35 | 85 | 150 | 300 | 210 | $62.71M |
| Once/day | 2 | 2 | 2 | 4 | 58 | 150 | 300 | 143 | $47.18M |
| Aggressive | 4 | 4 | 16 | 48 | 85 | 150 | 300 | 159 | $66.75M |
| Conservative | 4 | 4 | 4 | 8 | 38 | 150 | 300 | 148 | $43.64M |
| Efficiency | 4 | 4 | 5 | 17 | 85 | 150 | 300 | 210 | $71.40M |
| Poor | 2 | 2 | 2 | 6 | 32 | 121 | 300 | 187 | $10.75M |

## What changed after running it

1. **Short-hop rank exploit.** Flight-only progression put the poor policy at Pioneer by day 30, ahead of all six others. The first 260M traffic requirement still allowed it through at 281M. With 120M for Global and 520M for Pioneer, its 2.54M flights but only 276M traffic now qualify for Global at day 30. All policies still reach Pioneer by day 90.
2. **Unspendable money and a dominant flagship.** The first aggressive run finished with $6.81T and 300 Halo X aircraft. The engine raised Halo's price from $9.6B to $17.5B, cut its ticket multiplier from 2.8 to 2.15, and raised the costs of the last two hub levels. The final aggressive run retained $84B with 261 Halos. On the top initial SFO recommendation, static Halo payback increased from 343 to 831 hours. These are whole-run comparisons, not isolated causal estimates.
3. **Two impossible destinations.** Atlas-seeking players stalled at 208. Punta Arenas and Ushuaia could reach each other, but neither admitted aircraft capable of arriving from the rest of the network. Raising PUQ to class 2 allows a Swift from Santiago and a short hop to USH. The simulator now asserts graph reachability with empty gates. Actual active and efficiency playthroughs reached 210 cities on days 15.04 and 34.67.
4. **Loss protection.** The final pair scan found negative standard quotes on 206 of 8,086 compatible Osprey pairs outside operating bonuses, versus none for the other types. The engine now suspends nonpositive services. Ordinary profitable assignments require a landing before another reassignment, preventing repeated free instant atlas hops on these services.

## Limits and next tests

These are seven reproducible scenarios, not retention evidence, human playtests or a proof of optimality. Return actions occur together; timings do not include reading or navigation. Airport and airline counts are finite, and no policy searches every route combination. The separate catalog experiment isolates a single model on its best initially offered SFO route at a fixed fare for 24 hours; payback extrapolates that result without hub expenditure or resale. The pair scan ignores prior discovery and occupied gates, not runway or range. Neither experiment is a fresh-save purchase path.

Fleet size stops growing around day 40–79. Active exhausted the atlas early and had 34 actionless returns; efficiency still ended with 295 Halos. Infrequent players can accumulate trillions while taking fewer investment decisions. Test recurring regional challenges that require **current** mixed-fleet service, and bulk refits for established networks, before adding another rank. Track whether smaller types remain useful and how often a return offers no productive decision. No claim of an exploit-free economy or of sustainable play beyond day 90.

Post-replay response: the game now includes six fixed collectible circuits with sustained service, grade-specific fleet diversity and retrofit requirements. Bulk eco refits are implemented. The simulation policies have not been changed to pursue these optional noncash achievements; their effect on actual retention is unknown.

### Manager and factory demonstrators
One non-renewing term costs $100,000 in airline cash upfront for 604,800 simulated seconds, including offline time. Salary and fleet investments affect cash separately from route operating profit. Piper may assign up to ten idle aircraft for no further cost, or buy up to five approved planes, at most one each minute. The spending ceiling is the sum of list prices, with market discounts applied at delivery. Reserves apply to manager purchases only. Expiry takes precedence over a purchase at the same timestamp; pending orders clear without charge. The daily factory demo is one aircraft at 75% of list price per elapsed 24-hour airline day after the first flight. Resale uses 65% of the actual price paid. No ad or streak requirements. The earlier strategy simulation tables do not model these optional features.
