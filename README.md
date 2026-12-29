# Across the 38th
A Korean War strategy game for phones. You are MacArthur. Version 0.5 covers the invasion, the Pusan Perimeter, the Inchon landing, the retaking of Seoul and the march north, June 25 to November 24, 1950.

Open `index.html`, or turn on GitHub Pages for this repo. No build step.

- `js/rules.js` rules and computer player, `js/units.js` forces, `js/map.js` generated map, `js/app.js` screens
- `js/decisions.js` the command decisions and their effects
- Tests: `node --test tests/*.cjs`
- Balance check: `node tools/simulate.cjs 150 normal strike,support,cover,cut inchon` (last word: landing beach, or `none`)

Unit strengths are game ratings. Coastline from Natural Earth (public domain).
