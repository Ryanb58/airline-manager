# Airline Manager · What do I do next?

Visual walkthrough of `588d291` in Chromium at 1280×800 and 390×844. I tried helping at the gate and letting the first flight run unattended, then claimed the grant and launched SFO–Santa Rosa. I used the 18-aircraft preset to review a busy network. These are walkthrough findings, not player research. Times and earnings below are examples from those runs.

## 1. Teach the difference between progress and bonus play

![Desktop first arrival: terminal on the left, gate on the right](1280start.webp)

The terminal is worth keeping. It makes the airline feel alive. But on desktop the same plane seems to be landing twice, and the left side says LAX and 29s while the right says SFO and 5s. Those are the next departure and the current arrival. A new player has to work that out while the clock runs.

**Try this first:** keep the wide terminal as the scene. Use the right panel for the selected flight’s controls, with a compact aircraft portrait instead of another runway. Label the terminal board “Next departure · to LAX” and the panel “Arriving at SFO · from LAX”. Highlight the matching gate in both. On phones retain the gate illustration.

| First arrival | No input for 30 seconds | Grant collected |
|---|---|---|
| ![First gate](390start.webp) | ![Automatic departure and grant](390land.webp) | ![Two prompts for a route and a prompt to meet the plane](390claim.webp) |

The welcome message asks me to meet the plane, send fuel, board guests and hire a team. I have about five seconds before landing. “Unload” is already highlighted. The most important reassurance, that staff handle unattended jobs, is in small text just above the navigation. Without tapping anything I still earned $562 and qualified for the $6,000 grant.

**Replace the changing stack of prompts with one stable goal and one optional action.** Example first gate:

> **First departure · $6,000 grant**  
> Bluebell lands at SFO in 5s. Staff handle every step automatically.  
> **[Meet Bluebell · +$24 at departure]**  
> Next: unload passengers → service → board → depart

During automatic work use plain status text (“Unloading · 1 guest left”), not a button-shaped progress message. When input is possible, show the action, payoff and cutoff together. If a window closes, say “Staff handled unloading” and advance. No failure treatment. Keep the first opportunity open until the player acts or chooses “Let staff handle it” on the first guided run.

At departure, let the player see the result before the next arrival becomes the focus: **“First flight complete · $562 earned · [Collect $6,000 grant]”**. Break out any hands-on bonus. Reserve this space so the gate controls don't move when a reward appears.

## 2. Give the first purchase a purpose

| Teams before departure | Route review | Delivery |
|---|---|---|
| ![Repeated Fly once labels](390hire.webp) | ![Review before buying](390review.webp) | ![New plane and reward behind the sheet](390launch.webp) |

The welcome screen suggests hiring, but the grant suggests a route. After claiming I had $8,562. Hiring the $1,800 fuel team would put the $8,000 starter plane out of reach for now. The $400 arrivals team would still fit. Make this a deliberate choice:

- Recommend **“Open route 2 · unlock $12,000”** once. Replace the duplicate “+ New route” gate tile with the next available gate. Keep the next flight running with a quiet “Staff on duty” status.
- Bring the route planner’s existing best-return suggestion forward: **“Santa Rosa · $8,000 plane · +$1,119/min estimated · $562 left”**. Offer “Review route” and a quieter “Explore map”. Keep the review screen’s cost, payback and explicit buy button.
- Give the delivery screen the payoff: **“Two routes flying · Collect $12,000”**. In the capture the reward is behind the sheet, while three unrelated actions are in front. Offer to watch or name the plane as secondary options.
- Introduce permanent hires by explaining what changes compared with free cover. Use “Staff finish jobs for free. A dedicated team starts automatically and cuts time and costs.” Show one unlock message above the list instead of six “Fly once” buttons. Separate role and name: “Arrivals · Sofia Ramirez”.

## 3. When the fleet grows, help me decide where to look

| World | Gates | Flights |
|---|---|---|
| ![Map overlays](390map.webp) | ![SFO terminal and PHX gate](390airport.webp) | ![Time-sensitive flights list](390flights.webp) |

- **Make location explicit.** I see “SFO Terminal” while servicing PHX → LAS. Label the selector “Viewing: All airports” or “Viewing: SFO” on Gates as well as Flights. Keep “SFO terminal” as a destination link. Show “Gate A9 · Phoenix” above the selected plane.
- **Turn the delay list into a choice.** Three delays, one backup, and only seconds to choose. Separate “3 bonus opportunities” from normal departures. Show “Best payout · A4 LAS · +$3,717 · staff cover in 6s” with a direct “Send backup” action. Keep earliest deadline as an alternative sort. Once dispatched, show the 45s cooldown. Never imply a stranded flight when staff are already coming.
- **Let the map breathe.** Keep money, current goal, map controls and route creation. Put stories, festivals and collectibles in a single expandable activity tray. Show the flight card on selection. Prevent event pins from covering city names as LAS does over San Francisco here.
- **Use consistent labels.** Use “Ground crew” for the gate Teams tab and its shortcut. Use “Build” for the same development destination everywhere. Separate route, status and timer into distinct lines or columns; “PHX → LASFuel delay” and “Cover in4s” are hard to scan. Keep the active action above the phone navigation when the reward banner is present.

## How to test the first revision

Give new players a fresh save without explaining the rules. At the first gate ask “What happens if you do nothing?” After departure ask “What did you earn, and what could you buy next?” Observe whether they can launch route two without visiting Market or asking for help. Then load the busy airport and ask which flight they would help, where it is, and what happens if they wait. Capture the first wrong turn and time to decision. Prioritize the first gate and reward handoff before changing the main navigation.
