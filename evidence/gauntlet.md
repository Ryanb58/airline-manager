# Airline Manager · economic gauntlet

**Before → after** compares commit `84eea05` with the current simulation. A single value means unchanged at the displayed precision. Each column comes from a play policy or an engine experiment, not player telemetry.

SFO–LAX first landing: **29s**, $2.585K before the grant. The visits below schedule the grant at 35s and try the first purchase at 53s; this is not measured human reaction time.

## Investment and growth

| Policy | First spend | Plane 2 | Airport upgrade | New: HQ build | Last fleet growth | Max spend gap | Idle returns |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Casual | 53s | 53s | 1.00d → 145s | 145s | 72.00d → 68.42d | 14.0h | 0 |
| Optimizer | 53s | 53s | 30.0m → 145s | 145s | 53.08d → 46.54d | 3.92d → 10.33d | 125 → 146 |
| Regional | 53s | 53s | 30.0m → 145s | 145s | 43.00d → 38.42d | 4.58d → 11.00d | 91 → 79 |
| Long-haul | 53s | 53s | 30.0m → 145s | 145s | 65.00d → 63.67d | 8.0h | 0 |
| Cargo | 53s | 53s | 30.0m → 145s | 145s | 40.00d → 36.17d | 30.33d → 33.58d | 105 → 118 |
| Developer | 53s | 53s | 7.0m → 145s | 145s | 56.42d → 53.00d | 8.0h → 12.0h | 0 |
| Explorer | 53s | 53s | 30.0m | 30.0m | 53.42d → 52.42d | 8.0h → 12.0h | 0 |
| Balanced | 53s | 53s | 30.0m → 145s | 145s | 55.67d → 50.00d | 8.0h → 12.0h | 0 |

Airport upgrade = any hub expansion or HQ construction. Spending gaps include time to first and since last net purchase, not free decisions. Idle = return at 30m or later with no chosen action. These are cadence-sensitive, not mandatory waits.

| Day 90 | Fleet | Cities | Net/min, days 30–90 | Change | Cash | Net invested |
| --- | --- | --- | --- | --- | --- | --- |
| Casual | 300 | 140 → 138 | $51.39M → $72.97M | +42.0% | $1.28T → $2.726T | $3.661T → $4.137T |
| Optimizer | 300 | 154 → 151 | $58.67M → $111.7M | +90.4% | $12.57B → $3.056T | $5.933T → $7.861T |
| Regional | 300 | 72 → 83 | $7.434M → $13.44M | +80.8% | $55.78B → $229.1B | $757.9B → $1.199T |
| Long-haul | 300 | 140 | $55.85M → $85.03M | +52.2% | $283.1B → $1.928T | $5.204T → $6.269T |
| Cargo | 300 | 125 → 99 | $33.87M → $70.78M | +109.0% | $2.004T → $5.606T | $1.554T → $1.673T |
| Developer | 300 | 141 → 140 | $53.31M → $87.53M | +64.2% | $630.1B → $2.401T | $4.545T → $5.934T |
| Explorer | 300 | 210 → 209 | $27.94M → $48.51M | +73.6% | $414.8B → $1.456T | $2.395T → $3.246T |
| Balanced | 300 | 141 | $61.03M → $106.4M | +74.3% | $440.9B → $3.423T | $5.532T → $6.763T |

| After 90d | Fleet, catalog order | Museum types | Freight (t) | Crew | Stories | Postcards | Event wins | Takeovers | Transfer pax | Port sales |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Casual | 1 / 0 / 0 / 0 / 0 / 0 / 125 / 174 | 6 | 117.8M | 10 | 0 | 0 | 391 | 3 | 238.9M | $27.8B |
| Optimizer | 1 / 0 / 0 / 0 / 0 / 0 / 0 / 299 | 5 | 193.2M | 10 | 0 | 0 | 347 | 2 | 448.2M | $39.57B |
| Regional | 1 / 0 / 299 / 0 / 0 / 0 / 0 / 0 | 3 | 241.6M | 10 | 0 | 0 | 356 | 4 | 978.2M | $65.52B |
| Long-haul | 1 / 0 / 0 / 0 / 0 / 0 / 45 / 254 | 6 | 110.8M | 10 | 0 | 0 | 366 | 3 | 236M | $23.48B |
| Cargo | 1 / 0 / 0 / 0 / 299 / 0 / 0 / 0 | 4 | 1.596B | 10 | 0 | 0 | 115 | 2 | 722.7K | $9.804B |
| Developer | 1 / 0 / 0 / 0 / 0 / 0 / 109 / 190 | 6 | 142.8M | 10 | 0 | 0 | 353 | 2 | 460M | $33.82B |
| Explorer | 14 / 16 / 6 / 69 / 0 / 112 / 60 / 23 | 7 | 131.8M | 10 | 30 | 6 | 416 | 4 | 426.7M | $29.3B |
| Balanced | 1 / 0 / 0 / 0 / 0 / 0 / 0 / 299 | 6 | 142.7M | 10 | 0 | 0 | 366 | 2 | 425.6M | $38.88B |

## Matched budgets · 24 hours

Separate sandbox: full map and hangar unlocked, empty fleet, starter SFO hub only, $192M each, auto pricing, no kits or construction. Buy compatible pairs in descending opening rate. Compare per slot as well as total: 220 Swifts require Pioneer room, while a single wide-body does not. Lab net excludes festival prize checks (not demand boosts).

| Network | Slots | Paid | Net/day | Net/min per slot | New: transfers | New: link revenue |
| --- | --- | --- | --- | --- | --- | --- |
| Direct | 26 | $187.2M | $2.377B → $2.384B | $63.5K → $63.68K | 0 | $0 |
| Spokes | 26 | $187.2M | $2.361B → $2.433B | $63.05K → $64.99K | 190,323 | $63.94M |
| Regional | 220 | $191.4M | $8.497B → $8.541B | $26.82K → $26.96K | 220,850 | $25.03M |
| International | 1 | $185M | $164.8M → $179.4M | $114.4K → $124.6K | 0 | $0 |
| Cargo | 6 | $192M | $1.08B → $1.117B | $125K → $129.3K | 0 | $0 |
| Mixed | 55 | $191.9M | $3.045B → $3.07B | $38.45K → $38.76K | 63,140 | $8.382M |

Spokes vs direct: **-0.7% → +2.1%**. Both use 26 Merlins. Direct has disjoint endpoints; spokes uses SFO, LAX and SEA as centers (only SFO developed). Route quality differs; link revenue is already in net. Regional = Swift ≤1,600 km, international = Albatross ≥6,000 km, cargo = Osprey, mixed = 3 Ospreys + 8 Merlins + 44 regional Swifts.

## Marginal returns · 24-hour controls

One service each, from SFO, auto fares, list price and no other upgrades. Kit savings compare clones of that same route. Payback extrapolates a full day, excluding financing, resale and opportunity cost.

Tuning: the original Albatross on SFO–HKG earned $163.4M per day against $161.2M for a much cheaper Osprey on SFO–MIA. With +10% Albatross passenger fares, SFO–HKG earns $177.9M (+8.9%). These are useful per-slot comparisons, not identical markets.

| Type | To | Net/min | Plane payback | Kit saves/day | Kit payback |
| --- | --- | --- | --- | --- | --- |
| Pipit 24 | SAN | $4.506K | 8.0m | $188.1K | 45.9m |
| Kestrel 68 | DEN | $15.14K | 8.4m | $451.6K | 1.2h |
| Swift 100 | ORD | $29.57K | 29.4m | $1.274M | 1.8h |
| Merlin 210 | JFK | $64.29K | 1.9h | $2.051M | 4.2h |
| Osprey FX | MIA | $111.9K | 4.8h | $2.687M | 10.7h |
| Albatross 330 | HKG | $113.5K → $123.6K | 1.13d → 1.04d | $4.554M | 20.0h |
| Condor 580 | DXB | $160.2K | 5.42d | $7.428M | 1.48d |
| Halo X | SYD | $341.3K | 35.60d | $18.92M | 2.38d |

One new building at a time on the eight services above together, LAS replacing SAN. Each row compares with the previous tier; includes changes in throughput, shops and connections. Mature traffic is not the opening café’s customer base. The museum also unlocks exhibits; utility buildings and land are not priced here.

Tuning: the first transfer model shifted bookings enough that the first international hall **lost $17.38M/day** in this test. The third tier added just $160/day. The follow-up pass added nine percentage points of SFO transfer yield per tier. This is a regression scenario, not a guarantee that every route mix benefits.

| Project | Tier | Cost | Increment/day | Simple payback |
| --- | --- | --- | --- | --- |
| Fog Bell Café | 1 | $4K | $1.242M | 278s |
| Fog Bell Café | 2 | $26K | $827.9K | 45.2m |
| Fog Bell Café | 3 | $145K | $1.035M | 3.4h |
| Gift shop | 1 | $14K | $1.758M | 11.5m |
| Gift shop | 2 | $64K | $1.074M | 1.4h |
| Gift shop | 3 | $370K | $1.27M | 7.0h |
| VIP lounge | 1 | $110K | $9.265M | 17.1m |
| VIP lounge | 2 | $750K | $4.941M | 3.6h |
| VIP lounge | 3 | $5M | $6.794M | 17.7h |
| Airport hotel | 1 | $130K | $7.66M | 24.4m |
| Airport hotel | 2 | $1M | $4.469M | 5.4h |
| Airport hotel | 3 | $8M | $5.745M | 1.39d |
| Sky deck | 1 | $2M | $8.363M | 5.7h |
| Sky deck | 2 | $16M | $646.1K | 24.76d |
| Sky deck | 3 | $72M | $849.3K | 84.78d |
| Baggage belts | 1 | $32K | $14.32M | 193s |
| Baggage belts | 2 | $240K | $19.29M | 17.9m |
| Baggage belts | 3 | $2M | $10.87M | 4.4h |
| Service hangar | 1 | $175K | $3.898M | 1.1h |
| Service hangar | 2 | $1.35M | $3.902M | 8.3h |
| Service hangar | 3 | $11M | $3.898M | 2.82d |
| Intl. terminal | 1 | $4M | $41.08M | 2.3h |
| Intl. terminal | 2 | $45M | $41.14M | 1.09d |
| Intl. terminal | 3 | $360M | $41.16M | 8.75d |
| Cargo depot | 1 | $90M | $48.99M | 1.84d |
| Cargo depot | 2 | $550M | $56.13M | 9.80d |
| Cargo depot | 3 | $2.9B | $41.8M | 69.38d |
| Air museum | 1 | $1B | $2.32M | 431.03d |
| Air museum | 2 | $12B | $2.32M | 5172.32d |
| Air museum | 3 | $85B | $2.32M | 36637.30d |

## Offline control

One saved 31-minute airline with SFO–LAX and SFO–LAS, a café, a booked journey and a manager order for LAX–SAN. Each independent resume matched 137-second increments after import, excluding the sampled chart. The pre-return snapshot, dispatch spending and cash reconciliation are asserted. Net excludes purchases; the 7-day manager term begins immediately before departure.

| Away | Flights | Net | Transfers | Event wins | Tickets | Orders filled | Manager on return |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 5.0m | 28 | $118.8K | 63 | 0 | 1 | 1 | active |
| 1.0h | 354 | $1.544M | 774 | 0 | 1 | 1 | active |
| 8.0h | 2,854 | $12.57M | 6,174 | 2 | 1 | 1 | active |
| 1.00d | 8,569 | $34.99M | 18,522 | 3 | 1 | 1 | active |
| 7.00d | 59,997 | $283.8M | 129,600 | 17 | 1 | 1 | expired |

## Checkpoint ledger

Post-visit. Level = unlocked geographic band; cities = ever connected. Hubs = total levels including inherited SFO. HQ = building levels after only. Actions are cumulative. Net/min = actual change in (gross − cost) per elapsed minute since previous row, including passive sales and event payouts, not goal/contract claims. At every stop, opening cash + net + claims − purchases net of resale must equal the balance. Checkpoints also validate saves, hangar limits, gates and unique pairs.

### Casual

| Age | License | Fleet | Level | Cities | Hubs | HQ | Actions | Net/min | Cash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5m | Regional | 2 | 6 | 3 | 1 | 2 | 5 | $7.62K → $7.641K | $40.6K → $34.71K |
| 30m | National | 2 | 9 | 3 | 1 | 2 | 5 | $9.507K → $9.796K | $278.3K → $279.6K |
| 2h | National | 2 | 12 | 3 | 1 | 2 | 5 | $9.448K → $11.66K | $1.129M → $1.329M |
| 1d | International | 8 | 17 | 9 | 2 | 2 | 13 | $64.72K → $73.62K | $62.86M → $74.82M |
| 7d | Transoceanic | 55 → 53 | 24 | 39 → 30 | 17 → 12 | 12 | 61 | $1.808M → $2.293M | $11.62B → $13.95B |
| 30d | Global | 150 | 27 | 67 → 71 | 51 → 15 | 37 | 245 | $14.06M → $15.61M | $249.6B → $267.3B |
| 90d | Pioneer | 300 | 27 | 140 → 138 | 137 → 63 | 38 | 725 | $51.39M → $72.97M | $1.28T → $2.726T |

### Optimizer

| Age | License | Fleet | Level | Cities | Hubs | HQ | Actions | Net/min | Cash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5m | Regional | 2 → 3 | 6 | 3 | 1 | 1 | 5 | $7.62K → $8.573K | $40.6K → $17.37K |
| 30m | National | 5 | 10 | 5 | 2 | 1 | 13 | $18.15K → $20.02K | $431.4K → $378.8K |
| 2h | National | 10 → 9 | 13 | 9 → 8 | 2 | 1 | 25 | $79.96K → $76.91K | $6.259M → $6.194M |
| 1d | Continental | 44 → 48 | 20 | 30 | 13 → 7 | 6 | 61 | $1.724M → $1.848M | $1.7B → $1.654B |
| 7d | Transoceanic | 85 | 26 | 96 → 82 | 33 → 15 | 35 | 349 | $8.031M → $8.993M | $14.62B → $33.26B |
| 30d | Global | 150 | 27 | 113 → 90 | 496 → 417 | 37 | 1453 → 1450 | $22.76M → $33.93M | $3.119B → $1.496B |
| 90d | Pioneer | 300 | 27 | 154 → 151 | 770 → 755 | 38 | 2825 → 3174 | $58.67M → $111.7M | $12.57B → $3.056T |

### Regional

| Age | License | Fleet | Level | Cities | Hubs | HQ | Actions | Net/min | Cash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5m | Regional | 2 | 6 | 3 | 1 | 2 | 5 | $7.62K → $7.641K | $40.6K → $34.71K |
| 30m | National | 5 | 10 | 5 | 2 | 2 | 13 | $18.15K → $19.23K | $431.4K → $452.5K |
| 2h | National | 5 | 13 | 5 | 2 | 2 | 13 | $36.79K → $42.13K | $3.743M → $4.244M |
| 1d | Continental → International | 12 → 8 | 17 | 11 → 6 | 4 → 2 | 6 | 33 | $86.17K → $75.27K | $105.7M → $101.2M |
| 7d | Transoceanic | 74 | 24 | 59 → 56 | 35 → 15 | 21 | 153 | $957.4K → $1.146M | $5.208B → $7.426B |
| 30d | Pioneer | 176 → 223 | 27 | 71 | 191 → 82 | 35 | 613 | $3.443M → $6.185M | $994.7M → $23.49B |
| 90d | Pioneer | 300 | 27 | 72 → 83 | 360 → 415 | 37 | 1143 → 1325 | $7.434M → $13.44M | $55.78B → $229.1B |

### Long-haul

| Age | License | Fleet | Level | Cities | Hubs | HQ | Actions | Net/min | Cash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5m | Regional | 2 | 6 | 3 | 1 | 2 | 5 | $7.62K → $7.641K | $40.6K → $34.71K |
| 30m | National | 5 | 10 | 6 | 2 | 2 | 13 | $17.47K → $18.45K | $414.4K → $432.9K |
| 2h | National | 5 | 13 | 6 | 2 | 2 | 13 | $35.45K → $39.92K | $3.605M → $4.025M |
| 1d | International | 17 → 18 | 18 → 17 | 17 | 7 → 2 | 5 | 33 | $196K → $143.3K | $175.8M → $102.4M |
| 7d | Transoceanic | 85 | 25 | 64 → 63 | 42 → 15 | 31 | 153 | $4.252M → $4.144M | $10.18B → $9.836B |
| 30d | Global | 150 | 27 | 100 → 91 | 107 → 69 | 37 | 613 | $17.94M → $23.44M | $208.6B → $276.6B |
| 90d | Pioneer | 300 | 27 | 140 | 457 → 385 | 38 | 1813 | $55.85M → $85.03M | $283.1B → $1.928T |

### Cargo

| Age | License | Fleet | Level | Cities | Hubs | HQ | Actions | Net/min | Cash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5m | Regional | 2 | 6 | 3 | 1 | 2 | 5 | $7.62K → $7.641K | $40.6K → $34.71K |
| 30m | National | 5 | 10 | 5 | 2 | 2 | 13 | $18.15K → $19.23K | $431.4K → $452.5K |
| 2h | National | 5 | 13 | 5 | 2 | 2 | 13 | $36.79K → $42.13K | $3.743M → $4.244M |
| 1d | Continental | 20 → 14 | 18 | 15 → 12 | 6 → 2 | 6 | 33 | $360K → $209.8K | $255.3M → $5.833M |
| 7d | Transoceanic | 85 | 25 | 64 → 47 | 45 → 15 | 35 | 153 | $6.806M → $8.026M | $13.47B → $33.38B |
| 30d | Global | 150 | 27 | 90 → 59 | 292 → 244 | 37 | 613 | $16.27M → $31.8M | $7.672B → $246.2B |
| 90d | Pioneer | 300 | 27 | 125 → 99 | 625 → 495 | 37 | 1222 → 1157 | $33.87M → $70.78M | $2.004T → $5.606T |

### Developer

| Age | License | Fleet | Level | Cities | Hubs | HQ | Actions | Net/min | Cash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5m | Regional | 2 | 6 | 3 | 1 | 2 | 5 | $7.62K → $7.641K | $40.6K → $34.71K |
| 30m | National | 3 → 2 | 9 | 4 → 3 | 3 → 1 | 4 | 11 → 12 | $9.507K → $9.993K | $16.27K → $8.54K |
| 2h | National | 3 → 2 | 12 | 4 → 3 | 3 → 1 | 4 | 11 → 12 | $26.84K → $13.39K | $2.432M → $1.214M |
| 1d | International | 12 | 18 | 12 | 6 → 2 | 9 | 31 → 32 | $280.2K → $197.9K | $308.9M → $98.2M |
| 7d | Transoceanic | 76 → 85 | 25 | 52 → 49 | 62 → 15 | 34 | 151 → 152 | $3.061M → $4.081M | $12.6B → $9.023B |
| 30d | Global | 150 | 27 | 80 → 76 | 321 → 254 | 35 | 611 → 612 | $15.17M → $20.99M | $20.08B → $8.935B |
| 90d | Pioneer | 300 | 27 | 141 → 140 | 705 → 700 | 38 | 1811 → 1812 | $53.31M → $87.53M | $630.1B → $2.401T |

### Explorer

| Age | License | Fleet | Level | Cities | Hubs | HQ | Actions | Net/min | Cash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5m | Regional | 2 → 3 | 6 | 3 | 1 | 0 | 5 | $7.62K → $8.51K | $40.6K → $21.05K |
| 30m | National | 5 → 4 | 10 | 5 → 4 | 2 → 1 | 1 | 13 | $14.07K → $15.24K | $97.43K → $290.1K |
| 2h | National | 5 → 4 | 13 | 5 → 4 | 2 → 1 | 1 | 13 | $48.32K → $35.32K | $4.447M → $3.469M |
| 1d | Continental → International | 13 → 12 | 18 | 13 → 11 | 6 → 2 | 1 | 33 | $219.7K → $218K | $235.2M → $263.4M |
| 7d | Transoceanic | 78 → 59 | 24 | 75 → 56 | 36 → 15 | 14 | 153 | $2.267M → $1.752M | $9.464B → $8.662B |
| 30d | Global | 150 | 27 | 146 | 219 → 126 | 36 | 613 | $9.744M → $12.99M | $6.507B → $3.457B |
| 90d | Pioneer | 300 | 27 | 210 → 209 | 1025 → 878 | 38 | 1813 | $27.94M → $48.51M | $414.8B → $1.456T |

### Balanced

| Age | License | Fleet | Level | Cities | Hubs | HQ | Actions | Net/min | Cash |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5m | Regional | 2 | 6 | 3 | 1 | 2 | 5 | $7.62K → $7.641K | $40.6K → $34.71K |
| 30m | National | 5 | 10 | 5 | 2 | 2 | 13 | $18.15K → $19.23K | $431.4K → $452.5K |
| 2h | National | 5 | 13 | 5 | 2 | 2 | 13 | $36.79K → $42.13K | $3.743M → $4.244M |
| 1d | Continental | 20 → 16 | 18 | 17 → 13 | 6 → 2 | 6 | 33 | $360K → $209.8K | $379.4M → $65.83M |
| 7d | Transoceanic | 85 | 26 → 25 | 59 → 61 | 34 → 15 | 25 | 153 | $4.966M → $5.616M | $2.799B → $23.9B |
| 30d | Global | 150 | 27 | 86 → 79 | 105 → 55 | 37 | 613 | $18.95M → $27.42M | $234.6B → $433.3B |
| 90d | Pioneer | 300 | 27 | 141 | 428 → 284 | 38 | 1813 | $61.03M → $106.4M | $440.9B → $3.423T |

## Reproduce

- Run `./node_modules/.bin/node --import tsx scripts/gauntlet.ts` from the current checkout. `--probe` runs only the lab and absence checks without writing evidence.
- To refresh the historical fixture, check out `84eea05` in a separate worktree with dependencies. Copy the current script there, run the same command there with `--baseline`, and copy `evidence/gauntlet-before.json` back. Do not run the old policies against a new engine.
- Eight independent `fresh()` saves, seed 20261231 per policy for economic decisions. No unlock override outside the labs. Intro decisions at 35, 53, 92, 145, 225, 310, 420, 545 seconds (casual stops after five); then a 30m visit except casual. Casual returns at daily hour 0/10 with 4 decisions; optimizer 0/1/2/4/7/10/13/16 with 6; others 0/4/10/16 with 5. Day zero’s first visit replaces hour zero. Batch = one action, swap = two, no extra visits at checkpoints.
- All claim, use smart pricing from National, keep the starter, and may sign contracts, fit kits and invest in hubs. New opportunities compete for those same actions: development, crew and eventually partner acquisitions. Developer weights SFO and prioritizes construction on 60% of discretionary rolls vs 10% optimizer and 22% others. Optimizer compares sampled menus across affordable types, discounting rate by price^0.15 with spare slots; not a global solver.
- Regional buys only the first three types on ≤1,600 km routes. Cargo buys only freighters from Continental. Long-haul weights rates by route length, doubled from 6,000 km. Explorer favors new cities, attempts the six circuits, books stories and avoids substitutions and batches. Balanced favors the strongest affordable passenger type with occasional development and retrofits.
- Only the new 90-day replays suppress optional chart sampling; the settlement engine still splits at markets and feature unlocks. The labs and offline control run with the chart sampler enabled.
- These are heuristic paths, not optimal networks or tests of retention. A changed purchase can alter all later choices. A high bank balance may reflect finite fleet slots, missed opportunities, or lack of a suitable sink. The simulation does not estimate time spent navigating or account for every optional activity.
