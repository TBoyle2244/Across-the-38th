// Plays the game against itself: node tools/simulate.cjs [games] [difficulty] [air missions allowed, e.g. strike,cut or none] [landing beach or none]
const R=require('../js/rules.js');const N=+process.argv[2]||300,diff=process.argv[3]||'normal',air=(process.argv[4]||'strike,support,cover,cut').split(',');
const beach=process.argv[5]||'inchon',lands={ashore:0,failed:0,none:0},free={8:0},cnt=[];const v={},ty={KP:{},UN:{}},win={},own={},taken={};const pick={},end={};let bad=0;
for(let g=1;g<=N;g++){const s=R.newGame(g*7717,diff);const seen=new Set();const tally=()=>{for(const r of s.reports)if(!seen.has(r)){seen.add(r);ty[r.side][r.type]=(ty[r.side][r.type]||0)+1;win[r.type]=win[r.type]||[0,0];win[r.type][0]+=r.took;win[r.type][1]++}
  for(const a of['seoul','suwon','taejon','kumchon','taegu','pusan'])if(s.owner[a]==='KP'&&!taken[g+a]){taken[g+a]=s.turn;}};tally();
 while(!s.over){for(const d of R.pending(s)){const n=Math.floor(Math.random()*R.DEC[d].choices.length);R.decide(s,d,n);(pick[d+n]=pick[d+n]||[]).push(g)}if(s.over)break;if(beach!=='none')R.landBot(s,beach);if(s.over)break;R.airBot(s,air);R.aiPhase(s,'UN');tally();R.endTurn(s);tally();for(const a in R.MAP.areas)if(R.at(s,a).length>4||(new Set(R.at(s,a).map(u=>u.side))).size>1)bad++}
 lands[s.landing&&s.landing.done||'none']++;cnt.push(R.freed(s));if(s.owner.seoul==='UN')free[8]++;
 v[s.over]=(v[s.over]||0)+1;end[g]=s.over;for(const a in s.owner)if(s.owner[a]==='UN')own[a]=(own[a]||0)+1}
const pc=o=>{const t=Object.values(o).reduce((a,b)=>a+b,0);return Object.entries(o).map(([k,x])=>k+' '+Math.round(100*x/t)+'%').join('  ')};
console.log(diff,'results:',pc(v));console.log('enemy attacks:',pc(ty.KP),'| UN attacks:',pc(ty.UN));console.log('took ground:',Object.entries(win).map(([k,[a,b]])=>k+' '+Math.round(100*a/b)+'%').join('  '));
for(const a of['seoul','suwon','taejon','kumchon','taegu','pusan']){const t=[];for(let g=1;g<=N;g++)if(taken[g+a])t.push(taken[g+a]);t.sort((x,y)=>x-y);console.log(' ',a,'falls in',Math.round(100*t.length/N)+'%, median turn',t[t.length>>1])}
if(bad)console.log('RULE BROKEN: bad stacks',bad);
console.log('good endings by choice:',Object.entries(pick).sort().map(([k,l])=>k+' '+Math.round(100*l.filter(g=>end[g]==='better'||end[g]==='matched').length/l.length)+'%').join('  '));
cnt.sort((a,b)=>a-b);console.log('landing at',beach+':',pc(lands),'| Seoul held at the end',Math.round(100*free[8]/N)+'%, southern areas held: median',cnt[N>>1],'of',R.SOUTH.length,'quartiles',cnt[N>>2],cnt[N*3>>2]);
