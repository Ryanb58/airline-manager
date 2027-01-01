# Airline Manager

Your first plane is already in the air, halfway from San Francisco to Los Angeles. Where will the second one fly? Compare fares, grow a network of hubs, and watch your fleet earn miles toward new markets, even while you're away.

![Airline Manager: follow the SFO–LAX flight, unlock new regions, and track profit in the Control tower](evidence/flight-deck.jpg)

## Getting started

You'll need **Git, Node.js 22.18+ and npm**. The game runs in your browser. No account, database, API keys, or map downloads to configure.

```sh
git clone https://github.com/Ryanb58/airline-manager.git
cd airline-manager
npm ci
npm run dev
```

Open the **Local** URL printed by Vite (usually `http://localhost:5173`). Choose **Not now** if prompted to install, then name your airline or tap **Skip** to start flying.

### Your first challenge: open a second route

1. **Follow the Pipit.** Watch your first flight land at LAX. After turnaround, tap the trophy to collect your $6,000 grant.
2. **Put the grant to work.** Tap **New route** and pick a destination. Compare projected net income at Value and Premium fares before buying the second plane. A higher ticket price can mean more empty seats.
3. **Race to Nevada.** Tap the miles counter on the map. At 300 fleet miles, Nevada opens automatically. Check the **Control tower** to see how your new route affected profit.

From there, try connecting San Francisco, Las Vegas and Los Angeles in a triangle for a postcard reward under **Airline → World passport → Postcard tours**.

## Play offline and keep your save

The dev server skips offline caching. For the installable build, run:

```sh
npm run build
npm start
```

Open `http://localhost:8000/` (or set `PORT`). To install on a phone, deploy over HTTPS and follow **Airline → Settings & saves → Install Airline Manager**. Launch once online and check for **Offline files ready** before disconnecting.

**Saves stay on your device.** Different ports, browsers, and home-screen apps may have separate saves. Export from **Settings & saves** before switching or clearing browser data, then import in the new location.

## Deploy to a static host

Copy the entire contents of `dist/` to the **root** of an HTTPS origin. Serve JS, WOFF2, WebP and `application/manifest+json` with normal MIME types. Keep `sw.js` and HTML revalidating. Avoid HTML rewriting, image optimizers or redirects on asset paths: the offline cache checks file integrity. Publish as one release. Close all existing windows to pick up a waiting update.

The included [production server](scripts/server.mjs) needs no external dependencies. The [map tiles](public/atlas) are already built; see [atlas generation](scripts/atlas.md) to regenerate them.

## Verification and tools

```sh
npm test
npm run sim
npx playwright install chromium
# Start production server in a separate terminal, then:
npm run qa
npm run session
node tests/workflows.mjs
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
- **Testing:** [Playtest log](docs/planning/PLAYTEST.md) and [airport stories checklist](docs/planning/GAUNTLET.md)

## License

Airline Manager is available under the [O'Saasy License](LICENSE.md). You can modify and self-host the game, but the license restricts offering it as a directly competing hosted service.

Third-party materials retain their own terms. See the [font license](FONT-LICENSE.txt), [dependency notices](THIRD-PARTY-NOTICES.txt), and [map credits](scripts/atlas.md).
