# Direction log

Considered dark ATC radar (clean at night, little sense of destination); flat vintage printed timetable (charming but fragile at changing scales); and a sunlit physical atlas with white enamel instruments. Chose the third. Cobalt for things you own; emerald for money earned; warm gold for milestones. A bird in flight ties the fin and launcher together. Mobile bottom sheets, desktop floating instruments; the map is the home screen, not a separate mode.

Use React for instruments, imperative canvas for geography and flights, plain deterministic TypeScript for the airline. Real time is sampled rather than counted in callbacks. Local-first; no map server, login or live data dependency.

## Implementation choices

- Procedurally generated and pre-rendered offline terrain (~9.15 MB), original SVG aircraft and postcards. Canvas uses a cached static terrain/routes layer and redrawn aircraft; map wrapping uses the nearest antimeridian, marker collision tests and an aircraft occupancy grid. Reduced motion slows map updates and skips camera tweens. The night layer is an aesthetic option, not an astronomical terminator.
- A modelled leg includes a turn, not a baggage minigame. Maintenance is included in every settlement. Instant upgrades avoid idle build queues; no leases, punitive debt or unscheduled breakdowns. Market windows are deterministic, not an external feed. Real cities, approximate airport coordinates and fictional economics.
- `src/engine.ts` has no browser imports. Wall time advances at load/resume. Online time uses a monotonic clock; backwards timestamps are not repaid. Elapsed work is grouped by settlement window, not per animation frame. `src/tours.ts` derives circuit progress from completed legs since assignment. Claimed grades are persisted separately.
- Local-only saves trade cross-device sync for privacy. Stable IndexedDB records mirrored into rotating localStorage slots, explicit restore point, v1 migration and guarded imports. Web Locks prevent simultaneous writers on supporting browsers. Updates install to a content-versioned cache, wait for old tabs to close, and never delete the save database. Closed-app settlement is capped at 366 days per absence.
- Default audio is brief synthesized feedback after a gesture. Ambient chords are original and opt-in. Vibration depends on platform support. No advertising or analytics.
