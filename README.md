# Across the 38th
A Korean War strategy game for phones. You are MacArthur. Version 0.6 covers the war from the invasion through China's entry, June 25, 1950 to June 30, 1951. Truce talks are still to come.

Open `index.html`, or turn on GitHub Pages for this repo. No build step.

- `js/rules.js` rules and computer player, `js/units.js` forces, `js/map.js` generated map, `js/geo.js` how the map looks (relief, rivers, labels), `js/app.js` screens
- `js/sound/` music and sound effects, all made in code: `kit.js` instruments (shared with Tanner's other games), `sounds.js` this game's tunes and effects
- `js/decisions.js` the command decisions and their effects
- Tests: `node --test tests/*.cjs tests/*.mjs`
- Balance check: `node tools/simulate.cjs 150 normal strike,support,cover,cut inchon` (last word: landing beach, or `none`)

Unit strengths are game ratings. Coastline from Natural Earth (public domain).
