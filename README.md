# Airline Manager

Your first plane is already in the air, flying from San Francisco to Los Angeles. Where will the second one fly? Meet your passengers, connect a network of hubs, and watch your fleet earn miles toward new markets, even while you're away.

![Airline Manager: the network, the terminal and a returning passenger](evidence/living/journey.jpg)

## Getting started

You'll need **Git, Node.js 22.18+ and npm**. The game runs in your browser. No account, database, API keys, or map downloads to configure.

```sh
git clone https://github.com/Ryanb58/airline-manager.git
cd airline-manager
npm ci
npm run dev
```

Open the **Local** URL printed by Vite (usually `http://localhost:5173`). Name your airline or tap **Skip**. The first flight is already running. The optional install offer is in **Airline** after you expand.

### Your first challenge: open a second route

1. **Meet Bluebell.** You’re flying a Highplain Sparrow 4 with three guests. Tap **Gates** on the flight card to meet them at LAX. Stage the fuel truck, clean the cabin, escort guests aboard and request taxi clearance. Collect your $6,000 grant after turnaround.
2. **Put the grant to work.** Tap **New route**, then a blue airport or its label. Try LAS. Tap **From** to pick a different departure airport. Compare the flight path and projected income, then choose **Review** to set fares and launch. Nothing is purchased by tapping the map.
3. **Race to Nevada.** Tap the miles counter on the map. At 300 fleet miles, Nevada opens automatically. Check the **Control tower** to see how your new route affected profit.
4. **Enter My airport.** Tap a traveler, a plane or the blue sign above a vacant lot. Fog Bell Café costs $4,000 after you open two routes. Putting it at SFO means it depends on actual traffic there.
5. **Watch for a red violin case.** Fly four legs with two linked passenger routes. With SFO–LAS as the second service, book Mira from LAX to LAS via SFO. Follow her flight or let her travel while away. Open her keepsake and choose **Make a postcard** to save an image.

### Choose your next project

- **Ground operations:** Larger planes add catering, baggage and boarding groups. Start jobs to earn a bonus at departure, or leave them to airport staff. Under **Gates → Teams**, hire permanent staff to shorten stops and cut crew costs, including offline. Compare fuel delays in **Flights** before sending the one shared backup truck. Once you hire a ramp lead, assign rapid service rigs to the fleet you want to speed up.
- **Fleet buyer:** Compare Highplain’s economical charters, Nimbus’s premium single and Redwood’s commuter props in **Market**. Grow into Aravento regional jets, Rainier transports and freighters, Aérovance wide-bodies and Valmont supersonic service. Existing airlines keep their aircraft, names and progress.
- **[Route planner](evidence/route-planner.jpg):** Pinch to separate crowded airports or use **Airport list** to compare returns by name and dispatch groups of aircraft. From an airport, **Plan route from** starts there. Gray pins show why a flight is unavailable. **Edit on map** lets you adjust a proposal before you commit.
- **Collector:** Open **Airline → Route patches**. Pin one to your map. The six original tours are still under **Airline → World passport → Postcard tours**. Close the LAX–LAS side of the triangle for your first one.
- **Network builder:** At National, open **Routes → Connecting flights**. A teal ring marks passengers waiting at a hub. Build Operations to preview alternative seat priorities. Try comparing the same hub before and after adding a regional feeder.
- **Airport builder:** Switch between Concourse, Airfield and Campus in **My airport → Build**. Recruit specialists under **Crew**. Leave assignments on network auto, or focus a specialist on one city.
- **Explorer:** Tap the colored event code on the map. Existing routes qualify automatically. From Continental, **Airline → Rival airlines** compares four real schedules. Win races to ally with or acquire rivals at Global.
- **Veteran:** Fly each model after opening the museum. See **Airline → Air parade** for permanent flying displays, each with a different flight, coverage or cargo requirement.

Watch [Mira's 20-second transfer](evidence/living/mira.mp4), read the [playtest notes and release guide](docs/LIVING_AIRPORTS.md), or compare [eight simulated strategies](evidence/gauntlet.md).

## Play offline and keep your save

The dev server skips offline caching. For the installable build, run:

```sh
npm run build
npm start
```

Open `http://localhost:8000/` (or set `PORT`). To install on a phone, deploy over HTTPS and follow **Airline → Settings & saves → Install Airline Manager**. Launch once online and check for **Offline files ready** before disconnecting.

**Saves stay on your device.** Different ports, browsers, and home-screen apps may have separate saves. Export from **Settings & saves** before switching or clearing browser data, then import in the new location.

To start over, choose **Airline → Settings & saves → Reset game** and confirm **Start over**. Your current airline replaces the manual backup. Use **Restore backup** in the same menu to bring it back.

## Deploy to a static host

Copy the entire contents of `dist/` to the **root** of an HTTPS origin. Serve JS, WOFF2, WebP and `application/manifest+json` with normal MIME types. Keep `sw.js` and HTML revalidating. Avoid HTML rewriting, image optimizers or redirects on asset paths: the offline cache checks file integrity. Publish as one release. Close all existing windows to pick up a waiting update.

The included [production server](scripts/server.mjs) needs no external dependencies. The [map tiles](public/atlas) are already built; see [atlas generation](scripts/atlas.md) to regenerate them.

## Verification and tools

```sh
npm test
npm run sim
npm run gauntlet
npx playwright install chromium
# Start production server in a separate terminal, then:
npm run living
npm run campus
node --import tsx tests/airport-clarity.mjs
npm run qa
npm run session
node tests/gates.mjs
node tests/workflows.mjs
node tests/route-map.mjs
node tests/tower.mjs
node scripts/atlas-check.mjs
npm run perf
```

QA creates viewport captures in `/tmp/airline-manager-audit`; run `node scripts/contact.mjs 160` for boards. Tests use separate browser contexts, not your regular save. `evidence/` contains actual simulation tables, test outputs and selected screenshots. Preset screenshots are examples, not months of human play.

In a separate profile, append `#lab` to the URL and reload, or tap **Airline Manager · 1.0.0** seven times in Settings. Flight lab can advance, pause, accelerate, inspect routes, set funds, change markets, unlock range classes, spawn, export diagnostics or replace saves. Overrides affect your actual save. Export a file before using. Test preset loading creates a restore point but overwrites the previous manual backup.

Map sources are listed in [the atlas notes](scripts/atlas.md); locations rounded from OurAirports public-domain coordinates. DM Sans is distributed under the included SIL Open Font License.

To retest the postcard route chain, valid and invalid import, bulk automation, touch input and focus at scale, run `node tests/workflows.mjs`. See [third-party notices](THIRD-PARTY-NOTICES.txt) for dependencies. Source is provided for editing; no external infrastructure is needed after installation.

## Planning

- **Design:** [Game design](docs/planning/GAME_DESIGN.md), [economy](docs/planning/ECONOMY.md), and [decisions](docs/planning/DECISIONS.md)
- **Roadmaps:** [Gameplay progression](docs/planning/FUN_ROADMAP.md) and [prioritized follow-up](docs/planning/ROADMAP.md)
- **Testing:** [Playtest log](docs/planning/PLAYTEST.md), [airport stories checklist](docs/planning/GAUNTLET.md) and [airport clarity gauntlet](docs/planning/AIRPORT_CLARITY.md)

## License

Airline Manager is available under the [O'Saasy License](LICENSE.md). You can modify and self-host the game, but the license restricts offering it as a directly competing hosted service.

Third-party materials retain their own terms. See the [font license](FONT-LICENSE.txt), [dependency notices](THIRD-PARTY-NOTICES.txt), and [map credits](scripts/atlas.md).
