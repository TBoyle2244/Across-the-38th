# Invasion to Pusan: build plan (design steps 1 and 2)

**Goal:** a playable phone game covering June 25 to mid-September 1950.
**Architecture:** `js/rules.js` is pure rules (no screen code, seeded luck, plain-JSON state). `js/app.js` only draws state and sends orders. Map and units are data files.
**Stack:** plain HTML/JS, no libraries. Tests: `node --test tests/`.
**Design:** Claude doc "Korean War game design".

## Constraints
- 42 areas, up to 4 divisions a side in each. One order per division per turn.
- Attack x answer multipliers exactly as in the design's table; tune only from test games.
- The computer player uses the same estimates a player sees, never true hidden strength.
- Works offline, saves on the device, 44px tap targets.

## Most likely ways to bite a player (each has a test)
1. A surrounded division with nowhere to go. Destroyed, or evacuated at half strength from a port.
2. Every attacker already used. The attack is refused with a reason, state unchanged.
3. A damaged or old save. The game starts clean instead of crashing.
4. Area full. Retreats and moves never put a fifth division in an area.
5. Pusan falls mid-turn. The game ends at once and takes no more orders.

## Tasks
- [x] Map data: `tools/build-map.cjs` -> `js/map.js` {areas, links, coast, parallel}
- [x] Units: `js/units.js` (historical start and arrival; strengths are our ratings)
- [x] Rules: `newGame, reach, move, dig, setStance, options, odds, attack, endTurn, supply`
- [x] Computer players: `aiPhase(state, side)`; the UN one exists for test games
- [x] Screens: map, area panel, attack sheet, reports, how to play
- [x] Balance run: `node tools/simulate.cjs 1000`

## Later plans
3 landings (done in 0.4) and air (0.3), winter (0.6); 4 Washington, crossing the 38th and tension (done in 0.5); 5 China and intelligence (done in 0.6); 6 truce talks and verdicts.
