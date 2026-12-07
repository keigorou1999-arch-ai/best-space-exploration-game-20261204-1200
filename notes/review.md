# Long Sounding: self-review against the judge's criteria

Scored harshly, out of 10, by looking at the four screenshots in `screenshots/` (the judge sees them
as one contact sheet: the cover large, the other three small) and the source outline.

## Round 0: the submitted version (36ad52c)

| # | Criterion | Score | What the screenshots show, and what is wrong |
|---|-----------|------:|----------------------------------------------|
| 1 | Complete game: ship on a map, sites, resource figure, discovery log | 8 | All four parts are on the cover: tug *Tern-4*, Ruvemme c and its moons, fuel 87/140 and 65 cr, a survey log of 5 entries. No screen shows the start or the end of a contract, so a full run is only implied. |
| 2 | Fun and depth: fuel and time make a route a decision | 7 | The target card prices cruise vs fast legs (24 fuel/0.3 d vs 59 fuel). The chart shows bearings crossing at the signal source. The trade-off is visible but small on the contact sheet. |
| 3 | Feel and polish | 6 | Labels bleed through panels: "Ruvemme b OCEAN WORLD" shows through the survey log, "Ruvemme e I ICE MOON" sits on the key strip, "Tallow Station" shows through the station ledger, and on the chart "SIGNAL SOURCE · FIX" is cut by the side panel. These read as unfinished. |
| 4 | Look and originality | 7 | Own palette (ink blue, cream, amber, teal), lit noise planets, serif names. The tug is small on the cover (about 60 px). |
| 5 | Structure | 8 | 34 files with one job each (`flight.js`, `scanner.js`, `render/planet-painter.js` ...). |

Lowest: **3, polish** (overlapping labels).

## Round 1: fix polish (labels through panels)

Changes: HUD panels drawn at 95% opacity instead of 82% (`config.js` `COLORS.panel`), a backing strip
under the key line (`render/hud.js` `drawKeyStrip`), and on the chart the "signal source · fixed"
label moved under the rings and right-aligned near the chart's edge (`render/chart.js` `drawBearings`).

| # | Criterion | Before | After | Note |
|---|-----------|------:|------:|------|
| 1 | Complete game | 8 | 8 | unchanged |
| 2 | Fun and depth | 7 | 7 | unchanged |
| 3 | Feel and polish | 6 | 7 | No label prints on a panel or the key line; the chart's fix label reads whole. |
| 4 | Look and originality | 7 | 7 | The tug is still small on the cover. |
| 5 | Structure | 8 | 8 | unchanged |

Lowest: 2, 3 and 4 tie at 7. Look comes first because the cover is most of what the judge sees.

## Round 2: fix look (cover too far out)

Change: the cover scene's camera zooms from 0.92 to 1.25 (`shots.js` `stageFlight`). The tug's
silhouette (orange band, twin engines, exhaust trails) is now about 90 px long, Ruvemme c is a 200 px
lit sphere with its scan ring, and the blue-white star still sits at the top edge.

| # | Criterion | Before | After | Note |
|---|-----------|------:|------:|------|
| 1 | Complete game | 8 | 8 | |
| 2 | Fun and depth | 7 | 7 | |
| 3 | Feel and polish | 7 | 7 | |
| 4 | Look and originality | 7 | 8 | The ship reads as a ship at contact-sheet size. |
| 5 | Structure | 8 | 8 | |

Lowest: 2 and 3 at 7. Depth first: it is the higher criterion.

## Round 3: fix depth (show that a leg is a decision)

Change: the chart's planned-leg block adds a **home leg** row: fuel for a cruise back from the
waypoint to the nearest station and the fuel to spare (or "short" in rose) after going there and back
(`route.js` `legHome`, `render/chart.js` `drawChartSidebar`). The legend adds what a nebula does:
60% scan reach, finds worth 1.5×. On the chart shot: The Choir, 3.3k km, cruise 24 fuel / 1.6 days
or fast 59 fuel / 0.9 days, home leg 24 fuel, 48 spare.

| # | Criterion | Before | After | Note |
|---|-----------|------:|------:|------|
| 1 | Complete game | 8 | 8 | |
| 2 | Fun and depth | 7 | 8 | Fuel out, fuel back and time are on one screen: the route choice is visible. |
| 3 | Feel and polish | 7 | 7 | Still polish to find: the station ledger has empty space under row 6. |
| 4 | Look and originality | 8 | 8 | |
| 5 | Structure | 8 | 8 | |

Total: 36 → 39 of 50 (8, 8, 7, 8, 8).

## Playtest in the browser

`tools/autoplay.mjs` drives headless Chrome with real key and mouse events: title (Enter), dock at
Tallow Station and buy, thrust, turn, boost, retro, click-to-target and scan, chart (plot and clear a
leg), pause, wheel zoom, skim, tow, then flies on until the fifty-day contract closes, reads the
report, and signs a new contract (Enter, back to day 0.2, fuel 100).

- First run: 2 errors, both a 404 for `/favicon.ico`. Fixed with `<link rel="icon" href="data:,">`
  in `game/index.html`.
- Second run: **0 errors** (console errors and warnings, uncaught exceptions, failed or 4xx requests).
