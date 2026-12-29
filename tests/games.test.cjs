// Whole computer-played wars. Slow, so they sit apart from the rule tests.
const test=require('node:test'),A=require('node:assert');const R=require('../js/rules.js');
test('50 full games finish legally',()=>{for(let g=1;g<=50;g++){const s=R.newGame(g,'normal');let i=0;while(!s.over&&i++<26){R.landBot(s,g%2?'inchon':'kunsan',.2);R.cableBot(s);if(g%3===0&&s.turn>=7)R.defy(s);R.aiPhase(s,'UN');R.endTurn(s);for(const a in R.MAP.areas){A.ok(R.at(s,a).length<=4);A.ok(new Set(R.at(s,a).map(u=>u.side)).size<2)}for(const u of Object.values(s.units))A.ok(u.str>=1&&u.str<=10,u.str)}A.ok(s.over)}});
