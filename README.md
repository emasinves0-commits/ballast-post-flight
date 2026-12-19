# BALLAST POST — every parcel you deliver makes the next climb heavier

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/emasinves0-commits/ballast-post-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/emasinves0-commits/ballast-post-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

**12 fjord deliveries · 5 cargo kinds · 3 weather bands · 1 rival courier.**

Fly the Kestrel K-9 mail plane up Skardvik Fjord for dispatcher Ingrid Voss.
Thread the **gold ring** to collect a parcel, the **green ring** to deliver it.
Every signed delivery raises your reputation — and Ingrid answers reputation
with heavier cargo: a higher stall speed, a thirstier engine and a slower climb.
Success literally weighs the plane down. Race Petra Hale, “the Ledger Hawk”,
ride the thermals off the sun-warmed slopes, mind the fuel and the hull, and
land back at Skardvik Strip to close the ledger.

## Play

Open `game/index.html` in a desktop browser — static files, no network, no build step.

| Keys | Action |
|---|---|
| W / S or Shift / Ctrl (or mouse wheel) | throttle |
| ← → or A / D | roll into the turn |
| ↑ ↓ or mouse | pitch |
| Q / E | rudder |
| F / V | flaps out / in |
| G | landing gear |
| B | wheel brake |
| C | chase / cockpit camera |
| P | pause |
| R | restart the sortie |

## The system in one screenshot

Altitude, airspeed, heading, vertical speed, stall speed at the current cargo
weight, G load and thermal lift on the left; the objective, the parcel queue
with kilograms and kroner, the rival race bars and the transaction ledger on
the right; throttle, fuel burn, hull and cargo ballast below; compass strip
and fjord minimap across the top and corner. Fragile cargo (medicine, lamp
oil, a wedding cake) spoils under rough flying; katabatic gusts arrive for
the last deliveries, exactly when the parcels are heaviest.

## Source layout

- `game/src/world.js` — Skardvik Fjord heightfield, thermals, villages, boats
- `game/src/physics.js` — throttle, banked turns, stall, fuel, hull, landings
- `game/src/missions.js` — the 12-delivery ledger and the ballast schedule
- `game/src/render.js` — chase-view terrain, runway, target rings, sky
- `game/src/aircraft.js` — the Kestrel K-9 and her lit cockpit gauges
- `game/src/hud.js` — instruments, objective panel, ledger, minimap, debrief
- `game/src/input.js`, `game/src/audio.js`, `game/src/shots.js`, `game/src/main.js`

Hand-in: `main.ts` copies `game/` and `screenshots/` to `/output` and writes
the dossier with `vendor/makefun-game.ts`. MIT licensed.
