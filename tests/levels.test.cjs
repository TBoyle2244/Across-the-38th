// Whole wars on each difficulty.
const test=require('node:test'),A=require('node:assert');const R=require('../js/rules.js');
test('computer player survives poor options on every difficulty',()=>{for(const d of ['easy','normal','hard'])for(let g=1;g<=40;g++){const s=R.newGame(g*7717,d);let i=0;while(!s.over&&i++<26){R.cableBot(s);R.aiPhase(s,'UN');R.endTurn(s)}A.ok(s.over)}});
