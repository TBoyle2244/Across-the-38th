// Game rules only: no screen code. State is plain JSON, luck is seeded.
(function(g){
const node=typeof module!=='undefined';
const MAP=node?require('./map.js'):g.MAP, UNITS=node?require('./units.js'):g.UNITS, DEC=node?require('./decisions.js'):g.DECISIONS;
const VERSION=1, LAST=6, STACK=4, MAXFAT=4;
const TURNS=['June 25-30, 1950','July 1-15, 1950','July 16-31, 1950','August 1-15, 1950','August 16-31, 1950','September 1-15, 1950'];
const TYPES={
 frontal:{name:'Frontal assault',hold:1,delay:1.1,fall:1,counter:.9,own:1.3,cost:1},
 flank:{name:'Flank',hold:1.4,delay:1.2,fall:.8,counter:1.1,own:.95,cost:1},
 encircle:{name:'Encirclement',hold:1.5,delay:1.3,fall:.7,counter:.8,own:1,cost:1},
 armor:{name:'Armored breakthrough',hold:1.2,delay:1.4,fall:1.3,counter:.9,own:1,cost:1},
 prep:{name:'Prepared assault',hold:1.3,delay:.9,fall:.7,counter:1.2,own:.75,cost:2},
 probe:{name:'Probe',hold:.5,delay:.5,fall:.5,counter:.5,own:.5,cost:0}};
const STANCES={hold:'Hold',delay:'Delay',fall:'Fall back',counter:'Counterattack'};
const PRIOR={hold:.45,delay:.25,fall:.1,counter:.2};
const GROUND={open:1,hills:1.2,mountain:1.45};
const INCOME={UN:[7,8,9,11,13,14],KP:[14,13,11,10,9,8]};
const DIFF={easy:{name:'Easy',kp:.88,wild:3},normal:{name:'Normal',kp:1,wild:2},hard:{name:'Hard',kp:1.06,wild:1}};
// Air missions. Planes weaken, help or reveal; only troops take ground.
const AIRMAX=[3,3,4,4,5,5], SKY={open:1,hills:.7,mountain:.45}, CUT=1.15, HELP=1.3, COVER=1.4;
const AIR={
 strike:{name:'Strike the troops'},support:{name:'Support your attack'},cover:{name:'Cover the defenders'},cut:{name:'Cut roads and rail'},scout:{name:'Scout'}};
const HIST=['pusan','masan','taegu','pohang'];
const EXTRA=['andong','kumchon','chinju','taejon','namwon','chonju','kwangju','chongju','chungju','kunsan','wonju','samchok'];

const NB={};for(const id in MAP.areas)NB[id]=[];
for(const k in MAP.links){const[a,b]=k.split('-');NB[a].push([b,MAP.links[k]]);NB[b].push([a,MAP.links[k]])}
const link=(a,b)=>(NB[a].find(n=>n[0]===b)||[])[1];
const other=s=>s==='UN'?'KP':'UN';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rnd(s){s.rng=(s.rng+0x6D2B79F5)|0;let t=Math.imul(s.rng^s.rng>>>15,1|s.rng);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const gauss=s=>Math.sqrt(-2*Math.log(1-rnd(s)))*Math.cos(6.283185*rnd(s));
const cdf=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
const at=(s,a,side)=>Object.values(s.units).filter(u=>u.area===a&&(!side||u.side===side));

function dist(goal){ // plain road distance to a goal, ignoring who owns what
 const d={[goal]:0},q=[goal];while(q.length){q.sort((a,b)=>d[a]-d[b]);const x=q.shift();for(const[n,t]of NB[x]){const c=d[x]+(t==='track'?1.7:1);if(!(n in d)||c<d[n]){d[n]=c;q.push(n)}}}return d}
const DIST={};const far=(a,goal)=>(DIST[goal]=DIST[goal]||dist(goal))[a];

function supplyMap(s,side){ // cost from a source through land you hold; missing = cut off
 const src=side==='UN'?Object.keys(MAP.areas).filter(a=>MAP.areas[a].port):['pyongyang','wonsan'];
 const d={},q=[];for(const a of src)if(s.owner[a]===side){d[a]=0;q.push(a)}
 while(q.length){q.sort((a,b)=>d[a]-d[b]);const x=q.shift();for(const[n,t]of NB[x]){if(s.owner[n]!==side)continue;const c=d[x]+{rail:.5,road:1,track:2}[t]+(side==='KP'&&s.phase==='enemy'&&s.fx.cut[n]?CUT:0);if(!(n in d)||c<d[n]){d[n]=c;q.push(n)}}}
 return d}
function supply(s,side,area,sm){const c=(sm||supplyMap(s,side))[area];if(c===undefined)return .5;return side==='UN'?(c<=4?1:.85):clamp(1.04-.085*c,.55,1)}

const noFx=()=>({strike:{},support:{},cover:{},cut:{}});
function newGame(seed,diff){
 const s={v:VERSION,rng:seed|0,seed:seed|0,diff:DIFF[diff]?diff:'normal',turn:1,units:{},owner:{},stance:{},dug:{},sp:{UN:7,KP:14},seen:{},reports:[],over:null,lost:{UN:0,KP:0},done:{},standing:60,decided:{},air:AIRMAX[0],rain:0,fx:noFx()};
 const north=['chongjin','hyesanjin','kanggye','sinuiju','unsan','huichon','tokchon','chosin','hungnam','wonsan','anju','pyongyang','chinnampo','sariwon','haeju','chorwon','kumhwa','hwachon','kansong'];
 for(const a in MAP.areas){s.owner[a]=north.includes(a)?'KP':'UN';s.stance[a]='hold';s.dug[a]=0}
 for(const u of UNITS)if(u[8])addUnit(s,u,u[8]);
 s.phase='opening';s.surprise=true;aiPhase(s,'KP');s.surprise=false;s.phase='orders';
 freshen(s,'UN');return s}
function addUnit(s,u,area){const[id,name,short,side,nat,str,q,arm]=u;const k=side==='KP'?DIFF[s.diff].kp:1;
 s.units[id]={id,name,short,side,nat,str,max:Math.min(10,str+1),q:q*k,arm:!!arm,area,fat:0,acted:false,pinned:false}}
function freshen(s,side){for(const u of Object.values(s.units))if(u.side===side){u.acted=u.pinned;u.pinned=false}}

function reach(s,uid){ // {area: cost}
 const u=s.units[uid],out={};if(!u||u.acted||s.over)return out;
 const max=u.nat==='US'||u.arm?4.5:4,d={[u.area]:0},q=[u.area];
 while(q.length){q.sort((a,b)=>d[a]-d[b]);const x=q.shift();if(x!==u.area&&s.owner[x]!==u.side)continue;
  for(const[n,t]of NB[x]){if(at(s,n,other(u.side)).length)continue;const c=d[x]+{rail:.8,road:1,track:1.8}[t]+(s.owner[n]!==u.side?1:0)+(u.side==='KP'&&s.phase==='enemy'&&(s.fx.cut[n]||s.fx.cut[x])?1:0);if(c<=max&&(!(n in d)||c<d[n])){d[n]=c;q.push(n)}}}
 for(const a in d)if(a!==u.area&&at(s,a,u.side).length<STACK)out[a]=d[a];return out}
function take(s,a,side){if(s.owner[a]!==side){s.owner[a]=side;s.dug[a]=0;s.stance[a]='hold'}checkEnd(s)}
function move(s,uid,to){if(!(to in reach(s,uid)))return false;const u=s.units[uid];u.area=to;u.acted=true;take(s,to,u.side);return true}
function dig(s,a,side){const us=at(s,a,side||'UN').filter(u=>!u.acted);if(!us.length||s.dug[a]>=2||s.over)return false;s.dug[a]++;us[0].acted=true;return true}
function setStance(s,a,k){if(!STANCES[k]||s.owner[a]!=='UN'||s.over)return false;s.stance[a]=k;return true}

// What a side believes is in an area. Exact when scouted this turn, otherwise off by up to 30%.
function estimate(s,a,viewer){const us=at(s,a,other(viewer));const n=us.reduce((t,u)=>t+u.str,0);
 if(s.seen[a]===viewer+s.turn)return{n:us.length,str:n,exact:true};
 let h=s.seed^(s.turn*7919);for(const c of a+viewer)h=Math.imul(h^c.charCodeAt(0),16777619);return{n:us.length,str:n*(1+(((h>>>0)%1000)/1000-.5)*.6),exact:false}}

function eligible(s,side,target){return Object.values(s.units).filter(u=>u.side===side&&!u.acted&&u.fat<MAXFAT&&link(u.area,target))}
function options(s,side,target,ids){
 let us=eligible(s,side,target);if(ids)us=us.filter(u=>ids.includes(u.id));
 us.sort((a,b)=>b.str*b.q-a.str*a.q);us=us.slice(0,6);
 const from=new Set(us.map(u=>u.area)),T=MAP.areas[target],roads=us.some(u=>u.arm&&link(u.area,target)!=='track');
 const open=NB[target].filter(n=>s.owner[n[0]]!==side).map(n=>MAP.areas[n[0]].name);
 const why={frontal:'',flank:from.size<2?'Attack from two different areas':'',
  encircle:from.size<2?'Attack from two different areas':T.port&&side==='KP'?'They can escape by sea':open.length?'Still open: '+open.slice(0,3).join(', '):'',
  armor:!us.some(u=>u.arm)?'Needs a tank unit':T.terrain==='mountain'?'Mountains stop tanks':!roads?'Tanks need a road':'',prep:'',probe:''};
 return Object.keys(TYPES).map(type=>{const units=(type==='probe'?us.slice(-1):us).map(u=>u.id),cost=type==='probe'?0:units.length*TYPES[type].cost;
  let w=!us.length?'No fresh divisions next to it':why[type]||(cost>s.sp[side]?'Needs '+cost+' supply':'');return{type,ok:!w,why:w,cost,units}})}

function power(s,ids,target,type){const side=s.units[ids[0]].side,sm=supplyMap(s,side);let p=0;
 for(const id of ids){const u=s.units[id];p+=u.str*u.q*(1-.12*u.fat)*supply(s,side,u.area,sm)*(link(u.area,target)==='track'?.85:1)}
 if(type==='flank'&&MAP.areas[target].terrain==='mountain')p*=.8;
 if(type==='armor'&&MAP.areas[target].terrain==='hills')p*=.88;
 if(side==='UN'&&s.fx.support[target])p*=HELP;
 if(s.surprise)p*=1.45;return p}
function guard(s,target,stance,q){const us=at(s,target);if(!us.length)return .1;const side=us[0].side,sup=supply(s,side,target);
 let p=0;for(const u of us)p+=u.str*(q||u.q)*(1-.1*u.fat)*sup;
 let gr=GROUND[MAP.areas[target].terrain]*(1+.15*s.dug[target]);if(stance==='counter')gr=1+(gr-1)*.5;
 return p*gr*{hold:1,delay:.92,counter:1.15,fall:1}[stance]}
const NEED={hold:1.12,delay:1,counter:1.08},SIG=.2;
function odds(s,side,target,type,ids){ // chance to take the area, using only what this side can know
 if(!ids.length)return 0;const e=estimate(s,target,side),real=at(s,target).reduce((t,u)=>t+u.str,0)||1;
 const A=power(s,ids,target,type)*(real/Math.max(.5,e.str));let p=0;
 for(const k in PRIOR){if(k==='fall'){p+=PRIOR[k];continue}const r=A*TYPES[type][k]/guard(s,target,k);p+=PRIOR[k]*cdf(Math.log(r/NEED[k])/SIG)}return p}

function hurt(s,u,f){const l=Math.min(u.str,u.str*clamp(f,.02,.6));u.str-=l;s.lost[u.side]+=l;return l}
function kill(s,u){s.lost[u.side]+=u.str;delete s.units[u.id]}
function retreat(s,us,target,by){ // returns number destroyed
 let gone=0;const side=other(by);for(const u of us){
  const sm=supplyMap(s,side),ways=NB[target].map(n=>n[0]).filter(a=>s.owner[a]===side&&at(s,a,side).length<STACK);
  const home=side==='UN'?'pusan':'pyongyang';ways.sort((a,b)=>((a in sm)?0:9)+far(a,home)-((b in sm)?0:9)-far(b,home));
  if(ways.length)u.area=ways[0];
  else if(side==='UN'&&MAP.areas[target].port&&target!=='pusan'&&s.owner.pusan==='UN'&&at(s,'pusan','UN').length<STACK){hurt(s,u,.5);u.area='pusan';if(u.str<1){kill(s,u);gone++}}
  else{kill(s,u);gone++}}
 return gone}

function attack(s,side,target,type,ids){
 if(s.over||s.owner[target]===side||!at(s,target,other(side)).length)return null;
 const o=options(s,side,target,ids).find(x=>x.type===type);if(!o||!o.ok)return null;
 const us=o.units.map(i=>s.units[i]),def=at(s,target,other(side)),T=TYPES[type],stance=s.stance[target],from=[...new Set(us.map(u=>u.area))];
 s.sp[side]-=o.cost;s.seen[target]=side+s.turn;
 const before={A:us.reduce((t,u)=>t+u.str,0),D:def.reduce((t,u)=>t+u.str,0)};
 const A=power(s,o.units,target,type)*T[stance]*Math.exp(gauss(s)*SIG),D=guard(s,target,stance)*(side==='KP'&&s.fx.cover[target]?COVER:1),r=A/D;
 const rep={turn:s.turn,side,target,type,stance,from,ids:o.units,names:us.map(u=>u.name),defs:def.map(u=>u.name),outcome:'',gone:0,took:false,push:null,air:!!(side==='UN'?s.fx.support[target]:s.fx.cover[target])};
 us.forEach(u=>{u.acted=true;if(type!=='probe')u.fat=Math.min(MAXFAT,u.fat+1)});
 if(type==='probe'){us.forEach(u=>hurt(s,u,.05/Math.max(.4,r)));def.forEach(u=>hurt(s,u,.03));rep.outcome='probe'}
 else if(stance==='fall'){us.forEach(u=>hurt(s,u,.03*T.own/T.fall));def.forEach(u=>hurt(s,u,.06*T.fall));rep.outcome='yielded'}
 else{const la=.13*T.own*Math.pow(1/r,.7)*(stance==='counter'?1.3:1)*(stance==='delay'?.8:1),ld=.13*Math.pow(r,.7)*{hold:1,delay:.6,counter:1.3}[stance];
  const win=r>NEED[stance],broke=win&&stance!=='delay'&&r>1.9;
  us.forEach(u=>hurt(s,u,la));def.forEach(u=>{hurt(s,u,ld*(broke?1.6:1));u.fat=Math.min(MAXFAT,u.fat+1)});rep.outcome=broke?'broke':win?'took':'held'}
 for(const u of [...us,...def])if(s.units[u.id]&&u.str<1){kill(s,u);rep.gone+=u.side!==side?1:0}
 if(rep.outcome!=='held'&&rep.outcome!=='probe'){
  const left=def.filter(u=>s.units[u.id]);rep.gone+=retreat(s,left,target,side);rep.took=true;take(s,target,side);
  const alive=us.filter(u=>s.units[u.id]).sort((a,b)=>(type==='armor'?b.arm-a.arm:0)||b.str*b.q-a.str*a.q);alive.slice(0,2).forEach(u=>u.area=target);
  if(type==='armor'&&!s.over){const tk=alive.find(u=>u.arm&&u.area===target);const go=tk&&NB[target].filter(([n,t])=>t!=='track'&&s.owner[n]!==side&&!at(s,n).length).map(n=>n[0]).sort((a,b)=>far(a,side==='KP'?'pusan':'pyongyang')-far(b,side==='KP'?'pusan':'pyongyang'))[0];
   if(go){tk.area=go;take(s,go,side);rep.push=go}}
 }else if(type==='frontal')def.forEach(u=>{if(s.units[u.id])u.pinned=true});
 rep.lossA=before.A-us.reduce((t,u)=>t+(s.units[u.id]?u.str:0),0);rep.lossD=before.D-def.reduce((t,u)=>t+(s.units[u.id]?u.str:0),0);
 s.reports.push(rep);if(s.reports.length>60)s.reports.shift();checkEnd(s);return rep}

function strikeHit(s,a){return 1.15*SKY[MAP.areas[a].terrain]*(1-.2*s.dug[a])}
function airOptions(s,a){const foe=at(s,a,'KP').length,mine=at(s,a,'UN').length,low=s.over?'The war is over':s.air<1?'No missions left this turn':'';
 const why={strike:!foe?'No enemy troops here':(s.fx.strike[a]||0)>=2?'Already hit twice this turn':'',
  support:!foe?'No enemy troops here':s.fx.support[a]?'Already supported':!eligible(s,'UN',a).length?'None of your ready divisions are next to it':'',
  cover:!mine?'None of your troops are here':s.fx.cover[a]?'Already covered':'',cut:s.owner[a]!=='KP'?'You hold this area':s.fx.cut[a]?'Already cut':'',
  scout:!foe?'No enemy troops here':s.seen[a]==='UN'+s.turn?'Already scouted':''};
 return(s.owner[a]==='UN'?['cover']:['strike','support','cut','scout']).map(type=>({type,ok:!(low||why[type]),why:why[type]||low}))}
function fly(s,a,type){const o=MAP.areas[a]&&airOptions(s,a).find(x=>x.type===type);if(!o||!o.ok)return null;s.air--;const n=MAP.areas[a].name;
 if(type==='scout'){s.seen[a]='UN'+s.turn;return{text:'Pilots report the exact strength at '+n+'.'}}
 if(type==='strike'){s.fx.strike[a]=(s.fx.strike[a]||0)+1;const us=at(s,a,'KP'),t=us.reduce((x,u)=>x+u.str,0),f=Math.min(.6,strikeHit(s,a)*(.75+rnd(s)*.5)/t);let hit=0,gone=0;for(const u of us){hit+=hurt(s,u,f);if(u.str<1){kill(s,u);gone++}}return{text:'The strike on '+n+' cost them about '+hit.toFixed(1)+' strength.'+(gone?' A division was wiped out.':''),hit}}
 s.fx[type][a]=1;return{text:{support:'Planes will support your attack on '+n+' this turn.',cover:'Planes will cover '+n+' if it is attacked.',cut:'The roads and rail through '+n+' are cut for the coming enemy turn.'}[type]}}
function weather(s){s.fx=noFx();s.rain=rnd(s)<.3?2:0;s.air=AIRMAX[s.turn-1]-s.rain}
function upkeep(s,side){const sm=supplyMap(s,side);for(const u of Object.values(s.units))if(u.side===side){
  if(!(u.area in sm)){hurt(s,u,.12);if(u.str<1)kill(s,u);continue}
  const near=NB[u.area].some(n=>at(s,n[0],other(side)).length);
  if(!u.acted){u.fat=Math.max(0,u.fat-2)}else u.fat=Math.max(0,u.fat-.5);
  u.str=Math.min(u.max,u.str+(side==='UN'?.65:.25)*(near?.6:1))}}
function arrive(s,side){const got=[];for(const u of UNITS)if(u[3]===side&&u[9]&&u[9]<=s.turn&&!s.done[u[0]]){
  const spots=side==='UN'?[u[10],'pusan','masan','pohang']:[u[10],'pyongyang','wonsan','sariwon'];const a=spots.find(x=>s.owner[x]===side&&at(s,x).length<STACK);if(a){addUnit(s,u,a);s.done[u[0]]=1;got.push({name:u[1],area:a})}}return got}

function verdict(s){if(s.owner.pusan!=='UN')return'defeat';if(HIST.some(a=>s.owner[a]!=='UN'))return'worse';return EXTRA.filter(a=>s.owner[a]==='UN').length>=5?'better':'matched'}
function land(s,id){const u=UNITS.find(x=>x[0]===id);const a=[u[10],'pusan','masan','pohang'].find(x=>s.owner[x]==='UN'&&at(s,x).length<STACK);if(!a||s.done[id])return false;addUnit(s,u,a);s.done[id]=1;return true}
// Decisions waiting this turn, and the act of making one.
function pending(s){return s.over?[]:Object.keys(DEC).filter(k=>DEC[k].turn===s.turn&&!s.decided[k]&&(!DEC[k].when||DEC[k].when(s)))}
function decide(s,id,n){const d=DEC[id];if(!pending(s).includes(id)||!d.choices[n])return null;const text=d.choices[n].run(s,R);s.decided[id]=n+1;checkEnd(s);return{text,real:d.real}}
function checkEnd(s){if(!s.over&&s.standing<=0)s.over='relieved';if(!s.over&&s.owner.pusan==='KP')s.over='defeat'}
function endTurn(s){ // your orders are in: enemy moves, then the calendar turns
 if(s.over)return s;const mark=s.reports.length?s.reports[s.reports.length-1]:null;
 upkeep(s,'UN');freshen(s,'KP');arrive(s,'KP');s.phase='enemy';aiPhase(s,'KP');upkeep(s,'KP');
 s.lastEnemy=s.reports.slice(mark?s.reports.indexOf(mark)+1:0);
 if(s.over)return s;if(s.turn>=LAST){s.over=verdict(s);return s}
 s.turn++;for(const k of['UN','KP'])s.sp[k]=Math.min(20,s.sp[k]+INCOME[k][s.turn-1]+(k==='UN'?(s.standing>=70?2:s.standing<40?-2:0):0));
 weather(s);s.news=arrive(s,'UN');freshen(s,'UN');for(const u of Object.values(s.units))if(s.news.some(n=>n.name===u.name))u.acted=false;s.phase='orders';return s}

// ---------- computer players ----------
function best(s,side,minP){const out=[];const goal=side==='KP'?'pusan':'pyongyang';
 for(const t in MAP.areas){if(s.owner[t]===side||!at(s,t,other(side)).length)continue;
  const all=eligible(s,side,t).filter(u=>u.fat<3&&u.str>=2.5);if(!all.length)continue;all.sort((a,b)=>b.str*b.q-a.str*a.q);
  for(let n=1;n<=Math.min(6,all.length);n++){const ids=all.slice(0,n).map(u=>u.id);
   for(const o of options(s,side,t,ids)){if(!o.ok||o.type==='probe')continue;const p=odds(s,side,t,o.type,o.units);if(p<minP)continue;
    const val=1.2+1.6/(1+far(t,goal)*.35)+(o.type==='encircle'?.5:0)+(o.type==='armor'?.15:0)+(HIST.includes(t)||t==='seoul'?.35:0);
    out.push({t,o,p,score:p*val-o.cost*.07-(1-p)*.6-TYPES[o.type].own*.12})}}}
 return out.sort((a,b)=>b.score-a.score)}
// Stand-in air commander for test games. plan: which missions it is allowed to fly.
function airBot(s,plan){let n=0;while(s.air>0&&n++<12){const c=[];
  for(const a in MAP.areas)for(const o of airOptions(s,a))if(o.ok&&plan.includes(o.type)){const near=NB[a].some(x=>at(s,x[0],other(s.owner[a])).length);if(o.type==='scout'||(o.type!=='cut'&&!near))continue;
   const foe=NB[a].reduce((t,x)=>t+at(s,x[0],'KP').length,0);
   c.push([a,o.type,o.type==='strike'?strikeHit(s,a):o.type==='cover'?.5+foe*.25:o.type==='support'?1.1:Object.keys(supplyMap(s,'KP')).includes(a)?1.4-far(a,'taejon')*.12:0])}
  if(!c.length)break;c.sort((x,y)=>y[2]*(.8+rnd(s)*.4)-x[2]*(.8+rnd(s)*.4));fly(s,c[0][0],c[0][1])}}
function aiPhase(s,side){let guardn=0;const wild=DIFF[s.diff].wild;
 while(!s.over&&guardn++<14){const c=best(s,side,side==='KP'?.55:.72);if(!c.length)break;
  const seen=new Set(),top=c.filter(x=>{const k=x.t+x.o.type;if(seen.has(k)||x.score<c[0].score-Math.abs(c[0].score)*.2)return false;seen.add(k);return true}).slice(0,wild+1);
  const x=top[Math.floor(rnd(s)*top.length)];if(!attack(s,side,x.t,x.o.type,x.o.units))break}
 if(s.over)return;side==='KP'?advance(s):cover(s);
 for(const a in MAP.areas)if(s.owner[a]===side&&at(s,a,side).length){
  if(at(s,a,side).some(u=>!u.acted)&&s.dug[a]<2)dig(s,a,side);
  const mine=at(s,a,side).reduce((t,u)=>t+u.str*u.q,0),foe=NB[a].reduce((t,n)=>t+(at(s,n[0],other(side)).length?estimate(s,n[0],side).str:0),0),r=foe/mine,x=rnd(s);
  s.stance[a]=a==='pusan'?'hold':r>2.6?(x<.6?'fall':'delay'):r>1.7?(x<.5?'delay':x<.85?'hold':'fall'):x<.55?'hold':x<.8?'counter':'delay'}}
function advance(s){const goals=['taegu','pusan','masan','pohang'];
 const us=Object.values(s.units).filter(u=>u.side==='KP'&&!u.acted).sort((a,b)=>far(a.area,'pusan')-far(b.area,'pusan'));
 for(const u of us){if(!s.units[u.id])continue;let g=goals[(u.id.charCodeAt(1)+u.id.length)%4];if(s.owner[g]==='KP')g='pusan';
  const val=a=>{const n=at(s,a,'KP').filter(x=>x!==u).length;const hot=NB[a].reduce((t,x)=>t+at(s,x[0],'UN').length,0);return -far(a,g)-n*.45+(s.owner[a]!=='KP'?1.1:0)+(hot&&!n?.7:0)+(hot>0?.4:0)};
  if(u.fat>=3&&NB[u.area].some(x=>at(s,x[0],'UN').length))continue;
  let b=u.area,bv=val(u.area)+.2;const r=reach(s,u.id);for(const a in r){const v=val(a)+rnd(s)*.3;if(v>bv){b=a;bv=v}}if(b!==u.area)move(s,u.id,b);if(s.over)return}}
function cover(s){ // stand-in commander for test games
 const us=Object.values(s.units).filter(u=>u.side==='UN'&&!u.acted);
 for(const u of us){const val=a=>{const foe=NB[a].reduce((t,x)=>t+(at(s,x[0],'KP').length?estimate(s,x[0],'UN').str:0),0),own=at(s,a,'UN').filter(x=>x!==u).reduce((t,x)=>t+x.str*x.q,0);
   const key=1/(1+far(a,'pusan')*.3)+(HIST.includes(a)?.5:0);const lone=foe>2.5*(own+u.str*u.q);return key*(1+Math.min(2,foe/(own+4)))+(GROUND[MAP.areas[a].terrain]-1)*.6-(lone?.35:0)-(foe===0?.4:0)-(own&&foe===0?.3:0)};
  let b=u.area,bv=val(u.area)+.1;const r=reach(s,u.id);for(const a in r){if(s.owner[a]!=='UN')continue;const v=val(a);if(v>bv){b=a;bv=v}}if(b!==u.area)move(s,u.id,b)}}

function load(txt){try{const s=typeof txt==='string'?JSON.parse(txt):txt;if(!s||s.v!==VERSION||!s.units||!s.owner||typeof s.rng!=='number'||!(s.turn>=1&&s.turn<=LAST))return null;
  for(const a in MAP.areas)if(!s.owner[a]||!s.stance[a])return null;for(const u of Object.values(s.units))if(!MAP.areas[u.area]||!(u.str>0))return null;if(typeof s.standing!=='number')s.standing=60;s.decided=s.decided||{};s.done=s.done||{};if(!s.fx||typeof s.air!=='number'){s.fx=noFx();s.rain=0;s.air=AIRMAX[s.turn-1]}return s}catch(e){return null}}
const R={VERSION,LAST,STACK,TURNS,TYPES,STANCES,DIFF,HIST,EXTRA,NB,GROUND,MAP,newGame,reach,move,dig,setStance,options,eligible,odds,estimate,attack,endTurn,supply,supplyMap,at,link,aiPhase,verdict,load,far,land,pending,decide,DEC,freshen,AIR,AIRMAX,airOptions,fly,airBot,strikeHit};
if(node)module.exports=R;else g.Rules=R;
})(this);
