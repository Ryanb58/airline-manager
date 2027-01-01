# Airline Manager: from one seat to a world network

Original proposal. For what actually shipped, follow the [Living Airports guide](../LIVING_AIRPORTS.md). North star: a player can point to a plane, explain who needs it, and tell a story about why they kept it.

## What is already working

- The map is the toy. A painted Pipit is already flying while you name the airline. SFO–LAX earns 337 miles, opening Nevada at 300. The $6,000 grant lets you act on that discovery. Keep the first win; move the install invitation until after the second route so the first decision is about the airline.
- Across 210 airports, 27 mileage bands open territory and eight licenses expand fleet capacity to 300. Range, runway, gates, fares, freight, market cycles and eco kits give real constraints. Piper, pricing automation, batch orders and station managers already reduce repetitive work.
- The game has individual voices, local rivals and keepsakes. But in `src/stations.ts` a guest's line doesn't change the task: any qualifying desk pays immediately, based on airport size. In `src/engine.ts`, `quote()` considers the two endpoints, not who flies in to meet the plane. A hub increases demand and capacity but isn't yet a place to change planes.
- `src/tours.ts` has six illustrated circuits. After the opening triangle, even the earliest other circuit by geography (Andes) needs the 4,000,000-mile band for Santiago. That's a long gap for a player motivated by collecting. In the existing casual simulation (`evidence/economy.md`), the fleet reaches 4.3M miles around the day-one checkpoint and holds $14.9B by day seven. These are simulations, not human retention data. Cash alone won't motivate every stage.

## Borrow the feeling, not the interface

Tiny Tower makes growing a building personal through residents, jobs and customization. Give recurring travelers recognizable luggage, a favorite destination and a memory of the player. RollerCoaster Tycoon makes a design legible through the guests using it. Let travelers reveal what the network does well or why a connection is missing. Use scenarios to change what counts as a good design.

## Reveal by doing, not by elapsed time

| Trigger | New toy and choice | What takes care of itself |
| --- | --- | --- |
| First flight | Tap the plane to peek at a window-seat traveler. No task yet. | Flight and grant work as now. |
| Five flights, three airports, two linked passenger routes | Book one traveler through a hub. Follow the bag between planes or leave. | Normal VIPs remain; itinerary advances offline. |
| First completed journey | Pin a souvenir to a luggage tag. Choose a local challenge: finish a triangle or reach a small field. | Counts existing routes retroactively. |
| First developed hub with three spokes | Pick one visible improvement: a transfer walkway for connecting traffic or an observation deck for sightseeing parties. Show the expected difference. | Staff operate it forever. Allow remodeling. |
| National license and one successful transfer | Choose which feeder meets a main departure. Preview connecting seats and added net income versus keeping the current service. | After one manual setup, let Piper repeat the pattern with approval. |
| International and beyond | Take regional commissions on the existing map. Decorate a flagship terminal and paint individual routes. | Regional policies replace per-plane chores. |

Show one next idea in the current flight card or Briefing, not a new tab or a stack of unlock popups. A returning airline may have crossed several milestones in its sleep.

## First playable experiment: The Red Violin Case

The touring violinist becomes a regular. “I'm playing in Vegas. Can you get me there from LA?” If the player opened SFO–LAS, highlight LAX → SFO → LAS. Generate the trip from the actual network, not a fixed tutorial. The red case moves onto the first flight, waits at the hub, then switches planes. Tap to follow; never tap to keep it moving. Finish with a signed ticket: “My violin got a window seat. I didn't.” Later she asks to take the quartet on tour.

- Start with one optional story attached to the existing lounge, independent of manager coverage. Pick two operating passenger legs with a shared airport and distinct outer cities. Fall back to ordinary hosting when none qualify.
- Treat the traveler as one of the already counted passengers. Use the next correctly directed trips in order; don't count simultaneous arrivals as a transfer. No new fares, capacity simulation or license credit. The souvenir is the prize. Rebooking after a reroute is free. Persist progress and award once, including across reloads and long absences.
- Show the same outcome on return: a ticket with the actual route, not ten notifications. Use a text status as well as color and animation. Limit the first art pass to one case, a portrait and a ticket; don't build an entire terminal yet.
- Next experiment: give players a real fork. Complete a direct route for a nonstop tour poster, or keep using a connection to earn a duet poster featuring the hub. Both remain attainable. Observe whether anyone changes a route for the story.

## Make the midgame and endgame different games

1. **Bridge the album gap.** Use simple luggage labels before commissioning new illustrated prints. Try a California short-field challenge, a two-state loop and a Pacific Northwest collector's ticket. Surface the missing leg in the route planner. Don't just increase flight counts.
2. **Make airports places.** A small side view inside the airport sheet shows a familiar gate, a baggage cart and passengers moving between gates. A new gate physically extends the concourse. Let one passenger thought explain a real opportunity, e.g. “I can reach San Francisco, but not Reno.” Tap for a legal route preview. Never fabricate a complaint to sell an upgrade.
3. **Reward network design.** Test only one hub and two services before simulating whole regions. Count spare seats on both services; cap additional demand by the tighter leg and ensure each seat is sold once. Compare a frequent small feeder with a large slow one. Show the change in total network profit, not just the weaker route's income. Verify that viable pairs have spare seats first; if most are full, test a through-ticket premium on existing occupied seats instead. No timetable editor required.
4. **Give veterans constraints money can't erase.** Island Lifeline: connect three island airports with a four-plane project fleet. Last Flight Home: bring fans from three cities to one venue through a single hub. Give the project its own eligible plane list, not a new save. Reward a commemorative tail or terminal landmark. No expiry, resets or damage to the main airline.

## How to decide whether to continue

Watch five new players without coaching. Can they tell where the case is going? Does anyone follow it when watching pays nothing? After a break, can they name a traveler or explain which route they want next? Separately, give experienced players a choice of feeders and ask why they'd keep a small plane. If players just press the highest dollar button, improve the visible consequences before adding more systems.

Baseline checked with the mobile browser session and station workflows (including simulated absences and 320/390px widths). The proposed experiences still need human playtests. Preserve offline progress; avoid expiring tasks, maintenance debt, staff rosters and mandatory collection taps.
