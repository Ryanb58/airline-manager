# Airport clarity · visual gauntlet prompt

Act as a player opening **My airport** for three seconds, then as an art director
and a skeptical touch tester. Judge actual game captures, not a mockup. Fix the
scene, not the airline simulation. Keep the character of a lively illustrated
cutaway; do not solve crowding by shrinking the game, blurring it, hiding all
traffic, or making the player switch modes.

1. **Squint.** What do you notice first? The aircraft and its activity should
   lead. Find the next departure, gate, shops and bags in that order. Fail if
   peripheral decoration, repeated signs, hard stripes or a row of identical
   objects competes with them. Look for open space on every level.
2. **Read once.** Each sign should earn its place. Check the destination,
   flight state, story passenger, event, connection count and build markers.
   Fail on duplicated wayfinding, stacked captions or scenery drawn through
   text. The bay, tower, recognizable shops and earned upgrades should survive.
3. **Watch a turn.** Inspect several moments, not just the best frame. Look
   for planes piled on each other, faces hidden behind faces, walkers covering
   signs, and traffic under controls. A big fleet should feel busier than
   one route without turning into a wall of sprites.
4. **Play it.** Tap the plane, board, traveler, story, transfers, vacant lot
   and developed shop. Check Build, Crew and return to Map. Open the airport
   and development sheets and a non-SFO airport. No displaced or invisible
   targets, dead ends, intrusive overlays, or changes to saves and flight times.
5. **Try to break it.** Compare the same busy turn at desktop and phone sizes.
   Also inspect a first flight and a fully developed 300-aircraft save, a
   320px phone, a rotated phone, tablet and reduced motion. Check a reload
   offline. Run the unit suite, production build, `npm run living` and
   `npm run campus`.

For a screenshot-only review, report the first read, the worst visible failure
and the smallest useful fix; don't infer motion or working interactions from
stills. For implementation, fix the worst failure and repeat with matched
captures. Report what changed, tests actually run and any remaining limitation.

## Replaying the busy turn

With the production server running, run `node --import tsx tests/airport-clarity.mjs`.
It loads an 18-plane fixture in isolated Chromium contexts, checks six real
canvas targets on each viewport and captures the same 22 seconds at five points
in `/tmp/airport-clarity`. Set `BASE` or `OUT` to change the server or directory.
Compare the [before and after captures](../../evidence/airport-clarity.jpg).

The first review found repeated airport signs, a connection count in the walking
lane and passengers sharing the same position. The next pass caught the story
label on top of the gate agent. On compact, fully built campuses a final pass
replaced the row of small building captions with architectural cues. These are
visual checks; passing the touch assertions alone does not establish legibility.
