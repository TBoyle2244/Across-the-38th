// Game rules only: no screen code. State is plain JSON, luck is seeded.
(function(g){
const node=typeof module!=='undefined';
const MAP=node?require('./map.js'):g.MAP, UNITS=node?require('./units.js'):g.UNITS, DEC=node?require('./decisions.js'):g.DECISIONS;
const VERSION=1, LAST=25, STACK=4, MAXFAT=4;
const TURNS=['June 25-30, 1950','July 1-15, 1950','July 16-31, 1950','August 1-15, 1950','August 16-31, 1950','September 1-15, 1950','September 16-30, 1950','October 1-15, 1950','October 16-31, 1950','November 1-15, 1950','November 16-30, 1950','December 1-15, 1950','December 16-31, 1950','January 1-15, 1951','January 16-31, 1951','February 1-14, 1951','February 15-28, 1951','March 1-15, 1951','March 16-31, 1951','April 1-15, 1951','April 16-30, 1951','May 1-15, 1951','May 16-31, 1951','June 1-15, 1951','June 16-30, 1951'];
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
const INCOME={UN:[7,8,9,11,13,14,16,16,16,16,16],KP:[14,13,11,10,9,8,6,5,5,5,5]};
const DIFF={easy:{name:'Easy',kp:.88,wild:3},normal:{name:'Normal',kp:1,wild:2},hard:{name:'Hard',kp:1.06,wild:1}};
// Air missions. Planes weaken, help or reveal; only troops take ground.
const AIRMAX=[3,3,4,4,5,5,6,6,6,6,5], SKY={open:1,hills:.7,mountain:.45}, CUT=1.15, HELP=1.3, COVER=1.4;
const AIR={
 strike:{name:'Strike the troops'},support:{name:'Support your attack'},cover:{name:'Cover the defenders'},cut:{name:'Cut roads and rail'},scout:{name:'Scout'}};
const MATCH=17;
const HIST=['pusan','masan','taegu','pohang'];
// The North stays closed to your ground troops until Washington lets you cross, or you go without asking.
const NORTH=['chongjin','hyesanjin','kanggye','sinuiju','unsan','huichon','tokchon','chosin','hungnam','wonsan','anju','pyongyang','chinnampo','sariwon','haeju','chorwon','kumhwa','hwachon','kansong'];
const SOUTH=Object.keys(MAP.areas).filter(a=>!NORTH.includes(a));
const shut=(s,side,a)=>side==='UN'&&!s.cross&&NORTH.includes(a)||barred(s,side,a);
// After you choose to give up Seoul, your army may not go back in until February.
const barred=(s,side,a)=>side==='UN'&&a==='seoul'&&s.owner.seoul!=='UN'&&on(s,'gave');
// Areas on the Chinese and Soviet border. Orders of September 27, 1950 kept all but South Korean troops away from them.
const BORDER=['sinuiju','kanggye','hyesanjin','chongjin'];
// Cables to Washington. need: standing it wants. tension: what saying yes adds. Two a turn.
const WAR=10,CALM=7,PER=2,DEFY={standing:20,tension:2},EDGE={normal:4,promise:12,lifted:0};
const CABLES={cross:{need:40,tension:1,from:7},third:{need:50,tension:1,from:9},nationalist:{need:80,tension:2,from:8},bridges:{need:55,tension:2,from:9},atomic:{need:0,tension:0,from:7,cost:10}};
// Landings. need: standing Washington wants before it says yes. tide: how much of the first wave gets ashore in time.
const LAND={first:4,force:6,prep:2,wave:.5,surprise:1.25,leak:.4,cost:5,win:12,fail:20,
 beaches:{inchon:{need:45,tide:.85,luck:.32},kunsan:{need:30,tide:1,luck:.22},pohang:{need:20,tide:1,luck:.22},wonsan:{need:40,tide:.85,luck:.28},chinnampo:{need:40,tide:.85,luck:.28}}};
const FORCE=['um1','u7'];

const late=(list,turn)=>list[Math.min(turn,list.length)-1];
// Winter, late November to February: slow roads, weak flanks, and cut-off troops freeze.
const winter=s=>s.turn>=11&&s.turn<=17;
const COLD={move:.3,flank:.85,cut:.2};
// What grounds the planes, in words: the summer rains are June to August.
const sky=s=>winter(s)?'Winter weather':s.turn<=5||s.turn>=24?'Heavy rain':'Bad weather';
// China. mood is picked in secret at the start. at: the worry that makes it act.
const CHINA={eager:1.6,historical:5.2,cautious:8.5,supply:10,wave:1.15,waste:1.35,tired:.75,haul:2,wake:15,honest:5};
// Areas that worry China when UN troops hold them, from a little to a lot.
const DEEP=['pyongyang','wonsan','chinnampo'],NEAR=['anju','unsan','huichon','tokchon','chosin','hungnam'];
const MIG=['sinuiju','unsan','anju','huichon','kanggye'];
const chinaIn=s=>!!(s.china&&s.china.state==='in');
const resting=s=>chinaIn(s)&&!s.china.on;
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
 const src=side==='UN'?Object.keys(MAP.areas).filter(a=>MAP.areas[a].port):chinaIn(s)?[...BORDER,...NEAR]:['pyongyang','wonsan','sinuiju','kanggye','chongjin'];
 const d={},q=[];for(const a of src)if(s.owner[a]===side){d[a]=side==='KP'&&NEAR.includes(a)&&chinaIn(s)?1:0;q.push(a)}
 while(q.length){q.sort((a,b)=>d[a]-d[b]);const x=q.shift();for(const[n,t]of NB[x]){if(s.owner[n]!==side)continue;const c=d[x]+{rail:.5,road:1,track:2}[t]+(side==='KP'?s.phase==='enemy'&&s.fx.cut[n]?CUT:0:NORTH.includes(n)?HAUL:0);if(!(n in d)||c<d[n]){d[n]=c;q.push(n)}}}
 return d}
function supply(s,side,area,sm,nat){let c=(sm||supplyMap(s,side))[area];if(c!==undefined&&nat==='CCF')c=c*CHINA.haul+(s.sent.bridges?1.5:0);if(c===undefined)return .5;return side==='UN'?(c<=4?1:clamp(.95-.05*(c-4),.6,1)):clamp(1.04-.085*(c+(lifeline(s,area)?LIFELINE:0)),.4,1)}
// After a landing, holding Seoul takes away the main railway feeding the enemy army further south.
const LIFELINE=2.5;
function lifeline(s,area){return !!(s.ashore&&s.owner.seoul==='UN'&&SOUTH.includes(area)&&MAP.areas[area].y>MAP.areas.seoul.y)}

// Wrecked roads and rail make every northern area harder for your supplies to reach. Northern ports fix that.
const HAUL=1;
const noFx=()=>({strike:{},support:{},cover:{},cut:{}});
// A side roll that never touches the war's own luck, so nothing on screen gives China's mood away.
const hash=(n,k)=>{let h=Math.imul(n^k*2654435761,1597334677);h=Math.imul(h^h>>>15,2246822519);return((h^h>>>13)>>>0)/4294967296};
function newChina(s){const x=hash(s.seed,38),y=hash(s.seed,50);const mood=x<.25?'eager':x<.75?'historical':'cautious';return{mood,at:CHINA[mood]*(.92+y*.16),worry:0,state:'out',strike:0,on:0,off:0,since:0,found:false,intel:[],news:''}}
// Lasting effects of decisions: s.eff holds the last turn each one applies.
const on=(s,k)=>!!(s.eff&&s.eff[k]>=s.turn);
const spring=(s,k)=>s.turn>=21&&on(s,k);
const LATER=()=>({eff:{},tension:1,cross:'',limit:'normal',border:{},asked:0,sent:{},china:null,all:0,ashore:false,shook:false,edge:''});
function newGame(seed,diff){
 const s={v:VERSION,rng:seed|0,seed:seed|0,diff:DIFF[diff]?diff:'normal',turn:1,units:{},owner:{},stance:{},dug:{},sp:{UN:7,KP:14},seen:{},reports:[],over:null,lost:{UN:0,KP:0},done:{},standing:60,decided:{},air:AIRMAX[0],rain:0,fx:noFx(),landing:null,promise:false,...LATER()};
 s.china=newChina(s);
 for(const a in MAP.areas){s.owner[a]=NORTH.includes(a)?'KP':'UN';s.stance[a]='hold';s.dug[a]=0}
 for(const u of UNITS)if(u[8])addUnit(s,u,u[8]);
 s.phase='opening';s.surprise=true;aiPhase(s,'KP');s.surprise=false;s.phase='orders';
 freshen(s,'UN');return s}
function addUnit(s,u,area){const[id,name,short,side,nat,str,q,arm]=u;const k=side==='KP'?DIFF[s.diff].kp:1;
 s.units[id]={id,name,short,side,nat,str,max:Math.min(10,str+1),q:q*k,arm:!!arm,area,fat:0,acted:false,pinned:false};if(u[11])s.units[id].fixed=true}
function freshen(s,side){for(const u of Object.values(s.units))if(u.side===side){u.acted=u.pinned;u.pinned=false}}

function reach(s,uid){ // {area: cost}
 const u=s.units[uid],out={};if(!u||u.acted||u.fixed||s.over)return out;
 const ccf=u.nat==='CCF',cold=winter(s),max=ccf?2.7:u.nat==='US'||u.arm?4.5:4,d={[u.area]:0},q=[u.area];
 while(q.length){q.sort((a,b)=>d[a]-d[b]);const x=q.shift();if(x!==u.area&&s.owner[x]!==u.side)continue;
  for(const[n,t]of NB[x]){if(at(s,n,other(u.side)).length||shut(s,u.side,n)&&s.owner[n]!==u.side)continue;const c=d[x]+(ccf?1:{rail:.8,road:1,track:1.8}[t])+(s.owner[n]!==u.side?ccf?.3:1:0)+(cold&&(NORTH.includes(n)||MAP.areas[n].terrain==='mountain')?COLD.move:0)+(u.side==='KP'&&s.phase==='enemy'&&(s.fx.cut[n]||s.fx.cut[x])?1:0);if(c<=max&&(!(n in d)||c<d[n])){d[n]=c;q.push(n)}}}
 for(const a in d)if(a!==u.area&&at(s,a,u.side).length<STACK)out[a]=d[a];
 // Once China is in, the Navy can lift a division from any port you hold to any other.
 if(u.side==='UN'&&chinaIn(s)&&MAP.areas[u.area].port&&s.owner[u.area]==='UN')for(const a in MAP.areas)if(a!==u.area&&!(a in out)&&MAP.areas[a].port&&s.owner[a]==='UN'&&at(s,a).length<STACK)out[a]=9;
 return out}
// Record-keeping for the turn briefing. s.rec only exists while End turn runs, and nothing here touches the war.
const why=(s,a,how)=>{if(s.rec)s.rec.how[a]=how};
function stood(s,was,reason){const n=Math.round(s.standing-was);if(s.rec&&n)s.rec.st.push([reason,n])}
function take(s,a,side,how='walk'){if(s.owner[a]!==side){why(s,a,how);if(a==='seoul'&&s.turn>=6){const was=s.standing;s.standing=clamp(s.standing+(side==='UN'?8:-8),0,100);stood(s,was,side==='UN'?'Seoul taken back':'Seoul lost')}s.owner[a]=side;s.dug[a]=0;s.stance[a]='hold'}checkEnd(s)}
const tense=(s,n)=>{s.tension=clamp(s.tension+n,0,WAR);if(n>0)s.calm=0};
// Two quiet turns in a row let the world breathe again.
function soothe(s){s.calm=(s.calm||0)+1;const low=chinaIn(s)?3:1;if(s.calm>=3){s.calm=1;if(s.tension>low)s.tension--}}
// American and other UN troops reaching the border alarm China and break orders. South Koreans don't.
const alarms=(s,u,a)=>u.side==='UN'&&u.nat!=='ROK'&&BORDER.includes(a)&&!s.border[a];
function edge(s,u){if(!alarms(s,u,u.area))return;s.border[u.area]=1;const n=EDGE[s.limit];tense(s,1);s.standing=clamp(s.standing-n,0,100);s.edge=u.name+' has reached '+MAP.areas[u.area].name+', on the border. Tension rises 1.'+(n?' Standing falls '+n+'.':'');checkEnd(s)}
function move(s,uid,to){if(!(to in reach(s,uid)))return false;const u=s.units[uid];u.area=to;u.acted=true;take(s,to,u.side);edge(s,u);return true}
function dig(s,a,side){const us=at(s,a,side||'UN').filter(u=>!u.acted);if(!us.length||s.dug[a]>=2||s.over)return false;s.dug[a]++;us[0].acted=true;return true}
function setStance(s,a,k){if(!STANCES[k]||s.owner[a]!=='UN'||s.over)return false;s.stance[a]=k;return true}

// What a side believes is in an area. Exact when scouted this turn, otherwise off by up to 30%.
function estimate(s,a,viewer){const us=at(s,a,other(viewer));const n=us.reduce((t,u)=>t+u.str,0);
 if(s.seen[a]===viewer+s.turn)return{n:us.length,str:n,exact:true};
 let h=s.seed^(s.turn*7919);for(const c of a+viewer)h=Math.imul(h^c.charCodeAt(0),16777619);return{n:us.length,str:n*(1+(((h>>>0)%1000)/1000-.5)*.6),exact:false}}

function eligible(s,side,target){return Object.values(s.units).filter(u=>u.side===side&&!u.acted&&!u.fixed&&!(u.nat==='CCF'&&resting(s))&&u.fat<MAXFAT&&link(u.area,target)&&!shut(s,side,target))}
function options(s,side,target,ids){
 let us=eligible(s,side,target);if(ids)us=us.filter(u=>ids.includes(u.id));
 us.sort((a,b)=>b.str*b.q-a.str*a.q);us=us.slice(0,6);
 const from=new Set(us.map(u=>u.area)),T=MAP.areas[target],roads=us.some(u=>u.arm&&link(u.area,target)!=='track');
 const open=NB[target].filter(n=>s.owner[n[0]]!==side).map(n=>MAP.areas[n[0]].name);
 const why={frontal:'',flank:from.size<2?'Attack from two different areas':'',
  encircle:from.size<2?'Attack from two different areas':T.port&&side==='KP'?'They can escape by sea':open.length?'Still open: '+open.slice(0,3).join(', '):'',
  armor:!us.some(u=>u.arm)?'Needs a tank unit':T.terrain==='mountain'?'Mountains stop tanks':!roads?'Tanks need a road':'',prep:'',probe:''};
 return Object.keys(TYPES).map(type=>{const units=(type==='probe'?us.slice(-1):us).map(u=>u.id),cost=type==='probe'?0:units.length*TYPES[type].cost;
  let w=!us.length?barred(s,side,target)?'Your army may not go back into Seoul before February':'No fresh divisions next to it':why[type]||(cost>s.sp[side]?'Needs '+cost+' supply':'');return{type,ok:!w,why:w,cost,units}})}

// By September the invaders are worn out, and a landing behind them shakes every division still in the South.
// Once you cross, what is left of it is falling apart, new divisions included.
const WORN=.88,SHAKEN=.75,BROKEN=.8;
const nerve=(s,u)=>u.side!=='KP'?1:u.nat==='CCF'?(resting(s)?CHINA.tired:1)*(on(s,'stretch')?.8:1)*(on(s,'beaten')?.85:1)*(on(s,'momentum')?1.12:1):chinaIn(s)?WORN:(s.cross?BROKEN:1)*(u.fixed||!s.cross&&!SOUTH.includes(u.area)?1:(s.turn>=6?WORN:1)*(shaken(s)?SHAKEN:1));
const shaken=s=>s.shook;
function power(s,ids,target,type){const side=s.units[ids[0]].side,sm=supplyMap(s,side);let p=0;
 for(const id of ids){const u=s.units[id];p+=u.str*u.q*nerve(s,u)*(1-.12*u.fat)*supply(s,side,u.area,sm,u.nat)*(u.nat==='CCF'?CHINA.wave:link(u.area,target)==='track'?.85:1)}
 const ccf=ids.every(i=>s.units[i].nat==='CCF');
 if(type==='flank'&&!ccf&&MAP.areas[target].terrain==='mountain')p*=.8;
 if(type==='flank'&&winter(s))p*=COLD.flank;
 if(type==='armor'&&MAP.areas[target].terrain==='hills')p*=.88;
 if(side==='UN'&&s.fx.support[target])p*=HELP;
 if(side==='UN'){const up=NORTH.includes(target);p*=(on(s,'bold')?1.15:1)*(up&&on(s,'drive')?1.15:1)*(up&&on(s,'halt')?.8:1)*(on(s,'press')?1.2:1)*(on(s,'dugin')?.85:1)}
 if(s.surprise)p*=1.45;return p}
// How much more or less your own attacks cost you because of a decision.
const bleed=(s,side)=>side!=='UN'?1:(on(s,'shells')?.7:1)*(on(s,'press')?1.2:1);
function guard(s,target,stance,q){const us=at(s,target);if(!us.length)return .1;const side=us[0].side,sm=supplyMap(s,side);
 let p=0;for(const u of us){const sup=supply(s,side,target,sm,u.nat);p+=u.str*(q||u.q)*nerve(s,u)*(1-.1*u.fat)*sup}
 let gr=GROUND[MAP.areas[target].terrain]*(1+.15*s.dug[target]);if(stance==='counter')gr=1+(gr-1)*.5;
 if(side==='UN')gr*=(NORTH.includes(target)&&spring(s,'exposed')?.9:1)*(spring(s,'braced')?1.15:1)*(on(s,'dugin')?1.15:1);
 return p*gr*{hold:1,delay:.92,counter:1.15,fall:1}[stance]}
const NEED={hold:1.12,delay:1,counter:1.08},SIG=.2;
function odds(s,side,target,type,ids){ // chance to take the area, using only what this side can know
 if(!ids.length)return 0;const e=estimate(s,target,side),real=at(s,target).reduce((t,u)=>t+u.str,0)||1;
 const A=power(s,ids,target,type)*(real/Math.max(.5,e.str));let p=0;
 for(const k in PRIOR){if(k==='fall'){p+=PRIOR[k];continue}const r=A*TYPES[type][k]/guard(s,target,k);p+=PRIOR[k]*cdf(Math.log(r/NEED[k])/SIG)}return p}

// Roughly what an attack costs you if the enemy stands and fights. Like odds(), it uses only what this side can know, and no luck.
function price(s,side,target,type,ids){
 if(!ids.length)return 0;const e=estimate(s,target,side),real=at(s,target).reduce((t,u)=>t+u.str,0)||1,T=TYPES[type];
 const A=power(s,ids,target,type)*(real/Math.max(.5,e.str));let f=0,n=0;
 for(const k in PRIOR){if(k==='fall')continue;const r=A*T[k]/guard(s,target,k);f+=PRIOR[k]*clamp(type==='probe'?.05/Math.max(.4,r):.13*T.own*Math.pow(1/r,.7)*(k==='counter'?1.3:1)*(k==='delay'?.8:1),.02,.6);n+=PRIOR[k]}
 return ids.reduce((t,i)=>t+s.units[i].str,0)*f/n*bleed(s,side)}

function hurt(s,u,f){const l=Math.min(u.str,u.str*clamp(f,.02,.6));u.str-=l;s.lost[u.side]+=l;return l}
function kill(s,u){s.lost[u.side]+=u.str;delete s.units[u.id]}
function retreat(s,us,target,by){ // returns number destroyed
 let gone=0;const side=other(by);for(const u of us){
  const sm=supplyMap(s,side),ways=NB[target].map(n=>n[0]).filter(a=>s.owner[a]===side&&at(s,a,side).length<STACK);
  const home=side==='UN'?'pusan':s.owner.pyongyang==='KP'?'pyongyang':'kanggye';ways.sort((a,b)=>((a in sm)?0:9)+far(a,home)-((b in sm)?0:9)-far(b,home));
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
 us.forEach(u=>{u.acted=true;if(type!=='probe')u.fat=Math.min(MAXFAT,u.fat+(side==='UN'&&on(s,'bold')?1.5:1))});
 if(type==='probe'){us.forEach(u=>hurt(s,u,.05/Math.max(.4,r)));def.forEach(u=>hurt(s,u,.03));rep.outcome='probe'}
 else if(stance==='fall'){us.forEach(u=>hurt(s,u,.03*T.own/T.fall));def.forEach(u=>hurt(s,u,.06*T.fall));rep.outcome='yielded'}
 else{const la=.13*T.own*Math.pow(1/r,.7)*(stance==='counter'?1.3:1)*(stance==='delay'?.8:1),ld=.13*Math.pow(r,.7)*{hold:1,delay:.6,counter:1.3}[stance];
  const win=r>NEED[stance],broke=win&&stance!=='delay'&&r>1.9;
  us.forEach(u=>hurt(s,u,la*(u.nat==='CCF'?CHINA.waste:1)*bleed(s,side)));def.forEach(u=>{hurt(s,u,ld*(broke?1.6:1));u.fat=Math.min(MAXFAT,u.fat+1)});rep.outcome=broke?'broke':win?'took':'held'}
 for(const u of [...us,...def])if(s.units[u.id]&&u.str<1){kill(s,u);rep.gone+=u.side!==side?1:0}
 if(rep.outcome!=='held'&&rep.outcome!=='probe'){
  const left=def.filter(u=>s.units[u.id]);rep.gone+=retreat(s,left,target,side);rep.took=true;take(s,target,side,'attack');
  const alive=us.filter(u=>s.units[u.id]).sort((a,b)=>(type==='armor'?b.arm-a.arm:0)||b.str*b.q-a.str*a.q);alive.slice(0,2).forEach(u=>{u.area=target;edge(s,u)});
  if(type==='armor'&&!s.over){const tk=alive.find(u=>u.arm&&u.area===target);const go=tk&&NB[target].filter(([n,t])=>t!=='track'&&s.owner[n]!==side&&!shut(s,side,n)&&!at(s,n).length).map(n=>n[0]).sort((a,b)=>far(a,side==='KP'?'pusan':'pyongyang')-far(b,side==='KP'?'pusan':'pyongyang'))[0];
   if(go){tk.area=go;take(s,go,side,'attack');edge(s,tk);rep.push=go}}
 }else if(type==='frontal')def.forEach(u=>{if(s.units[u.id])u.pinned=true});
 rep.lossA=before.A-us.reduce((t,u)=>t+(s.units[u.id]?u.str:0),0);rep.lossD=before.D-def.reduce((t,u)=>t+(s.units[u.id]?u.str:0),0);
 s.reports.push(rep);if(s.reports.length>60)s.reports.shift();checkEnd(s);return rep}

function strikeHit(s,a){return 1.15*(chinaIn(s)&&MIG.includes(a)?.5:1)*SKY[MAP.areas[a].terrain]*(1-.2*s.dug[a])}
const hunting=(s,a)=>NORTH.includes(a)&&s.turn>=8&&!!s.china&&!chinaIn(s);
function airOptions(s,a){const foe=at(s,a,'KP').length,mine=at(s,a,'UN').length,low=s.over?'The war is over':s.air<1?'No missions left this turn':'';
 const why={strike:!foe?'No enemy troops here':(s.fx.strike[a]||0)>=2?'Already hit twice this turn':'',
  support:!foe?'No enemy troops here':s.fx.support[a]?'Already supported':barred(s,'UN',a)?'Your army may not go back into Seoul before February':!eligible(s,'UN',a).length&&!(landingReady(s)&&s.landing.beach===a)?'None of your ready divisions are next to it':'',
  cover:!mine?'None of your troops are here':s.fx.cover[a]?'Already covered':'',cut:s.owner[a]!=='KP'?'You hold this area':s.fx.cut[a]?'Already cut':'',
  scout:!foe&&hunting(s,a)?s.china.looked===s.turn+a?'Already searched':'':!foe?'No enemy troops here':s.seen[a]==='UN'+s.turn?'Already scouted':''};
 return(s.owner[a]==='UN'?['cover']:['strike','support','cut','scout']).map(type=>({type,ok:!(low||why[type]),why:why[type]||low}))}
function fly(s,a,type){const o=MAP.areas[a]&&airOptions(s,a).find(x=>x.type===type);if(!o||!o.ok)return null;s.air--;const n=MAP.areas[a].name;
 if(type==='scout'&&!at(s,a,'KP').length){const c=s.china;c.looked=s.turn+a;const hit=c.state==='slipping'&&rnd(s)<(NEAR.includes(a)||BORDER.includes(a)?.65:.3);if(hit)c.found=true;return{text:hit?'Pilots saw camp smoke and fresh tracks near '+n+'. A large force is hiding in the hills.':'Pilots saw nothing at '+n+'. The Chinese move at night, so that is not proof.'}}
 if(type==='scout'){s.seen[a]='UN'+s.turn;return{text:'Pilots report the exact strength at '+n+'.'}}
 if(type==='strike'){s.fx.strike[a]=(s.fx.strike[a]||0)+1;const us=at(s,a,'KP'),t=us.reduce((x,u)=>x+u.str,0),f=Math.min(.6,strikeHit(s,a)*(.75+rnd(s)*.5)/t);let hit=0,gone=0;for(const u of us){hit+=hurt(s,u,f);if(u.str<1){kill(s,u);gone++}}return{text:'The strike on '+n+' cost them about '+hit.toFixed(1)+' strength.'+(gone?' A division was wiped out.':''),hit}}
 s.fx[type][a]=1;return{text:{support:'Planes will support your attack on '+n+' this turn.',cover:'Planes will cover '+n+' if it is attacked.',cut:'The roads and rail through '+n+' are cut for the coming enemy turn.'}[type]}}
function weather(s){s.fx=noFx();s.rain=rnd(s)<.3?2:0;s.air=late(AIRMAX,s.turn)-s.rain-(chinaIn(s)?1:0)}
function upkeep(s,side){const sm=supplyMap(s,side);for(const u of Object.values(s.units))if(u.side===side){
  if(!(u.area in sm)){hurt(s,u,winter(s)?COLD.cut:.12);if(u.str<1)kill(s,u);continue}
  const near=NB[u.area].some(n=>at(s,n[0],other(side)).length);
  if(!u.acted){u.fat=Math.max(0,u.fat-2)}else u.fat=Math.max(0,u.fat-.5);
  u.str=Math.min(u.max,u.str+(side==='UN'?.65:u.nat==='CCF'?(resting(s)?1.3:.6):s.turn<6||chinaIn(s)?.25:0)*(near?.6:1))}}
function arrive(s,side){const got=[];for(const u of UNITS)if(u[3]===side&&u[9]&&u[9]<=s.turn&&!s.done[u[0]]&&!(u[11]&&(s.owner[u[10]]!==side||at(s,u[10]).length>=STACK))&&!(FORCE.includes(u[0])&&s.landing)&&!(u[12]&&!s.sent[u[12]])){
  const spots=side==='UN'?[u[10],'pusan','masan','pohang']:[u[10],'pyongyang','wonsan','sariwon'];const a=spots.find(x=>s.owner[x]===side&&at(s,x).length<STACK);if(a){addUnit(s,u,a);s.done[u[0]]=1;if(u[0]==='g1'||u[0]==='g2')garrison(s,u[0]);got.push({name:u[1],area:a})}}return got}

const freed=s=>SOUTH.filter(a=>s.owner[a]==='UN').length;
const north=s=>NORTH.filter(a=>s.owner[a]==='UN').length;
// If China comes in, the yardstick is the real front of June 1951: Seoul held, Kaesong lost, the Iron Triangle's edge taken.
const LINE={south:19,north:8};
// If it stays out, it is the real UN army of late November 1950, which held Pyongyang, Wonsan and most of the North.
const NMATCH=9,NBETTER=16,COOL=6;
function verdict(s){if(s.owner.pusan!=='UN')return'defeat';const n=freed(s),u=north(s);if(chinaIn(s))return s.owner.seoul!=='UN'||n<LINE.south?'worse':n===SOUTH.length&&u>=LINE.north&&s.tension<=COOL?'better':'matched';
 if(s.owner.seoul!=='UN'||n<MATCH)return'worse';
 if(!s.cross)return n===SOUTH.length?'stopped':'worse';if(s.owner.pyongyang!=='UN'||u<NMATCH)return'short';return u>=NBETTER&&n===SOUTH.length&&s.tension<=COOL?'better':'matched'}
// ---------- cables to Washington ----------
function cables(s){const left=PER-s.asked;return Object.entries(CABLES).map(([id,c])=>{
 const why=s.over?'The war is over':s.turn<c.from?'Too early to ask':id==='cross'&&s.cross?'Your troops are already allowed across':s.sent[id]&&id!=='atomic'?'Washington has already agreed':left<1?'You have sent two cables this turn':
  id==='cross'&&s.owner.seoul!=='UN'?'Take back Seoul first':id!=='atomic'&&s.tension>=CALM?'Washington says no. Tension is too high':s.standing<c.need?'Washington says no. It wants standing of '+c.need:'';
 return{id,ok:!why,why,need:c.need,tension:c.tension}})}
function cable(s,id){const o=cables(s).find(x=>x.id===id);if(!o||!o.ok)return null;s.asked++;
 if(id==='atomic'){s.standing=clamp(s.standing-CABLES.atomic.cost,0,100);checkEnd(s);return{yes:false}}
 s.sent[id]=s.turn;tense(s,o.tension);if(id==='cross')s.cross='approved';if(id==='nationalist'&&s.china.state==='out')s.china.worry+=3;checkEnd(s);return{yes:true}}
function defy(s){if(s.over||s.cross||s.turn<CABLES.cross.from)return false;s.cross='defied';s.standing=clamp(s.standing-DEFY.standing,0,100);tense(s,DEFY.tension);checkEnd(s);return true}
const canStop=s=>!s.over&&!s.cross&&!chinaIn(s)&&s.turn>=CABLES.cross.from&&freed(s)===SOUTH.length;
function stopHere(s){if(!canStop(s))return false;s.over='stopped';return true}
function land(s,id){const u=UNITS.find(x=>x[0]===id);const a=[u[10],'pusan','masan','pohang'].find(x=>s.owner[x]==='UN'&&at(s,x).length<STACK);if(!a||s.done[id])return false;addUnit(s,u,a);s.done[id]=1;return true}
// ---------- landings ----------
// How strongly the enemy guards each beach is settled by luck in every game. The real Inchon garrison was about 2,000 men.
function garrison(s,id){const u=s.units[id],x=rnd(s);u.str=x<.55?2:x<.82?3.5:5;u.max=u.str;s.dug[u.area]=Math.max(s.dug[u.area],1)}
function beaches(s){return Object.entries(LAND.beaches).map(([beach,b])=>{const l=s.landing;
 const again=l&&l.done,back=again&&boarding(s),up=NORTH.includes(beach);
 const why=up&&!s.cross?'Washington will not allow a landing north of the 38th yet':s.turn<LAND.first?'Planning can start in August':
  l&&!l.done&&l.beach===beach?'Already planned':s.turn+LAND.prep>LAST?'Too late to plan a landing':!l&&FORCE.some(id=>s.done[id])||again&&!back.length?'The Marines or the 7th Division must be ready in a port to board ship':
  s.owner[beach]==='UN'?'You already hold this port':s.standing<b.need?'Washington says no. It wants standing of '+b.need:'';
 return{beach,ok:!why&&!s.over,why,need:b.need}})}
function planLanding(s,beach){const o=beaches(s).find(x=>x.beach===beach);if(!o||!o.ok)return false;const l=s.landing,extra=l&&!l.done?l.extra:0;let force=l&&!l.done?l.force:null;
 if(l&&l.done){force=boarding(s).map(u=>({id:u.id,str:u.str}));for(const f of force)delete s.units[f.id]}
 s.landing={beach,ready:Math.max(LAND.force,s.turn+LAND.prep),leak:false,extra,done:'',force};return true}
// Divisions from the first landing can board ship again from any port you hold.
const boarding=s=>FORCE.map(id=>s.units[id]).filter(u=>u&&!u.acted&&u.str>=2&&MAP.areas[u.area].port);
function cancelLanding(s){const l=s.landing;if(!l||l.done||s.over)return false;
 if(l.force){for(const f of l.force)ashore(s,f,['inchon',...HOME]);s.landing={...l,force:null,done:'off'}}else s.landing=null;return true}
const landingReady=s=>!!(s.landing&&!s.landing.done&&s.turn>=s.landing.ready);
const HOME=['pusan','masan','pohang','taegu'];
function ashore(s,f,spots){const a=spots.find(x=>s.owner[x]==='UN'&&at(s,x).length<STACK);s.done[f.id]=1;if(!a){s.lost.UN+=f.str;return null}
 addUnit(s,UNITS.find(x=>x[0]===f.id),a);const u=s.units[f.id];u.str=f.str;u.max=Math.min(10,Math.max(u.max,u.str+1));u.acted=true;u.fat=1;return u}
function landingForce(s){const go=s.landing&&s.landing.force;return FORCE.filter(id=>!go||go.some(f=>f.id===id)).map(id=>{if(go)return{...go.find(f=>f.id===id),name:UNITS.find(x=>x[0]===id)[1],q:UNITS.find(x=>x[0]===id)[6]};const u=UNITS.find(x=>x[0]===id);return{id,name:u[1],str:Math.min(10,u[5]+(id==='um1'&&s.landing?s.landing.extra:0)),q:u[6]}})}
// Only the Marines go in on the first tide. The 7th Division follows once the beach is safe.
function wave(s){const l=s.landing,b=LAND.beaches[l.beach],m=landingForce(s)[0];return m.str*m.q*LAND.wave*b.tide*(l.leak?1:LAND.surprise)*(s.fx.support[l.beach]?HELP:1)}
function landingWhy(s){const l=s.landing;return s.over?'The war is over':!l||l.done?'No landing is planned':s.turn<l.ready?'Not ready yet':s.sp.UN<LAND.cost?'Needs '+LAND.cost+' supply':at(s,l.beach,'UN').length>STACK-landingForce(s).length?'No room ashore':''}
function landingOdds(s){const l=s.landing;if(!l||l.done)return 0;if(!at(s,l.beach,'KP').length)return 1;
 const e=estimate(s,l.beach,'UN'),real=at(s,l.beach).reduce((t,u)=>t+u.str,0),A=wave(s)*real/Math.max(.5,e.str);let p=0;
 for(const k in PRIOR)p+=PRIOR[k]*(k==='fall'?1:cdf(Math.log(A*TYPES.frontal[k]/guard(s,l.beach,k)/NEED[k])/LAND.beaches[l.beach].luck));return p}
function launch(s){if(landingWhy(s))return null;const l=s.landing,b=l.beach,def=at(s,b,'KP'),stance=s.stance[b],force=landingForce(s);
 const owned=s.owner[b]==='UN',sum=()=>def.reduce((t,u)=>t+(s.units[u.id]?u.str:0),0),before=sum();s.sp.UN-=LAND.cost;
 const r=def.length?wave(s)*TYPES.frontal[stance]*Math.exp(gauss(s)*LAND.beaches[b].luck)/guard(s,b,stance):9,won=!def.length||stance==='fall'||r>NEED[stance];
 const rep={turn:s.turn,side:'UN',target:b,type:'landing',stance,from:[],ids:force.map(f=>f.id),names:force.map(f=>f.name),defs:def.map(u=>u.name),outcome:won?'ashore':'repulsed',gone:0,took:won,push:null,air:!!s.fx.support[b],empty:!def.length,leak:l.leak};
 if(won){def.forEach(u=>hurt(s,u,.3));for(const u of def)if(u.str<1){kill(s,u);rep.gone++}rep.gone+=retreat(s,def.filter(u=>s.units[u.id]),b,'UN');take(s,b,'UN')}
 else def.forEach(u=>hurt(s,u,.12));
 const lose=won?[def.length?clamp(.12*Math.pow(1/r,.7),.02,.3):0,0]:[.45,.1];
 const spots=won?[b]:HOME;let lossA=0;
 force.forEach((f,i)=>{const u=ashore(s,f,spots);if(!u)lossA+=f.str;else if(lose[i])lossA+=hurt(s,u,lose[i])});
 l.done=won?'ashore':'failed';l.turn=s.turn;if(won){s.ashore=true;if(['inchon','kunsan'].includes(b)&&!(owned&&!def.length))s.shook=true}s.standing=clamp(s.standing+(won?LAND.win:-LAND.fail),0,100);
 rep.lossA=lossA;rep.lossD=before-sum();s.reports.push(rep);checkEnd(s);return rep}
// Decisions waiting this turn, and the act of making one.
function pending(s){return s.over?[]:Object.keys(DEC).filter(k=>DEC[k].turn===s.turn&&!s.decided[k]&&(!DEC[k].when||DEC[k].when(s,R)))}
function decide(s,id,n){const d=DEC[id];if(!pending(s).includes(id)||!d.choices[n])return null;s.eff=s.eff||{};const text=d.choices[n].run(s,R);s.decided[id]=n+1;checkEnd(s);return{text,real:d.real}}
function checkEnd(s){if(!s.over&&s.standing<=0)s.over='relieved';if(!s.over&&s.owner.pusan==='KP')s.over='defeat';if(!s.over&&s.tension>=WAR)s.over='worldwar';}
const ALL=3;const whole=s=>freed(s)+north(s)===Object.keys(MAP.areas).length;
// An empty area with nothing but the other side's ground around it changes hands. Pusan has to be taken by troops.
function sweep(s,side){for(const a in MAP.areas)if(a!=='pusan'&&s.owner[a]!==side&&!barred(s,side,a)&&!at(s,a).length&&NB[a].every(n=>s.owner[n[0]]===side)){why(s,a,'cut');s.owner[a]=side;s.dug[a]=0;s.stance[a]='hold'}checkEnd(s)}
// ---------- China ----------
// How much the UN advance frightens Beijing right now. American and other UN troops count for more than South Koreans.
function alarm(s){let top=0;for(const u of Object.values(s.units))if(u.side==='UN'&&NORTH.includes(u.area)){const k=BORDER.includes(u.area)?3:NEAR.includes(u.area)?2:DEEP.includes(u.area)?1:0;top=Math.max(top,(u.nat==='ROK'?[1,1.5,3,5]:[2,5,8,11])[k])}
 return top+(s.tension-1)*.6+(s.sent.bridges?2:0)}
function watch(s){const c=s.china;if(c.state==='out'&&s.turn>=8){c.worry+=clamp(alarm(s)-c.worry,-.7,3);
  if(c.worry>=c.at){c.state='slipping';c.since=s.turn;c.strike=s.turn+1+(rnd(s)<.5?1:0)}}
 c.intel=c.state==='in'||s.turn<8?[]:intel(s)}
// Reports. Some are wrong. Your own staff always plays China down.
const MOODS=['calm','uneasy','alarmed','moving'];
function intel(s){const c=s.china,f=c.worry/c.at,real=c.state==='slipping'?3:f<.35?0:f<.7?1:2,x=hash(s.seed,s.turn*7+1),y=hash(s.seed,s.turn*7+2),z=hash(s.seed,s.turn*7+3);
 const said=x<.72?real:clamp(real+(y<.5?-1:1),0,3),out=[{from:'diplomats',level:MOODS[said]},{from:'staff'}];
 if(z<(real===3?.6:.08))out.push({from:'prisoners'});if(c.found)out.push({from:'pilots'});return out}
const armies=k=>UNITS.filter(u=>u[12]===k);
// Areas the Chinese can reach over the hills without bumping into your troops.
function trails(s){const free=a=>!at(s,a,'UN').length&&Math.min(...BORDER.map(b=>far(a,b)))<=3.8,seen=new Set(BORDER.filter(free)),q=[...seen];while(q.length)for(const[n]of NB[q.shift()])if(!seen.has(n)&&free(n)&&NORTH.includes(n)){seen.add(n);q.push(n)}
 return seen.size>4?[...seen]:NORTH.filter(free)}
function place(s,u,spots,close){const front=a=>{const f=NB[a].map(n=>at(s,n[0],'UN').reduce((t,x)=>t+x.str*x.q,0)).filter(Boolean);return f.length?2+4/Math.min(...f):0};
 const best=spots.filter(a=>at(s,a).length<STACK).map(a=>[a,(close?front(a):0)-at(s,a,'KP').length*.35-(close?Math.min(...Object.values(s.units).filter(x=>x.side==='UN').map(x=>far(a,x.area)))*.3:0)+rnd(s)*.6]).sort((a,b)=>b[1]-a[1])[0];
 if(!best)return false;take(s,best[0],'KP');addUnit(s,u,best[0]);s.done[u[0]]=1;return true}
function strike(s){const c=s.china,spots=trails(s);c.state='in';c.on=2;c.entered=s.turn;for(const u of armies('first'))place(s,u,spots,true);
 const was=s.standing;
 if(s.wake){s.standing=clamp(s.standing-CHINA.wake,0,100);stood(s,was,'your Wake Island answer');c.news='You told Truman there was very little chance of this. Standing falls '+CHINA.wake+'.'}
 else if(s.decided.wake){s.standing=clamp(s.standing+CHINA.honest,0,100);stood(s,was,'your Wake Island warning');c.news='You had warned Truman you could not be sure. Standing rises '+CHINA.honest+'.'}
 else c.news='';if(s.tension<WAR-1)tense(s,1);s.sp.KP=20;checkEnd(s)}
// Two turns of attacks, then one or two to bring up food and shells.
function rhythm(s){const c=s.china;if(c.state!=='in')return;if(c.on){c.on--;if(!c.on)c.off=1+(rnd(s)<.6?1:0)}else if(--c.off<=0)c.on=2}
function reinforce(s){if(!chinaIn(s))return;
 // Armies that found no way through keep trying.
 for(const u of armies('first'))if(!s.done[u[0]])place(s,u,trails(s),true);
 const due=Math.max(16,s.china.entered+4)+(s.sent.bridges?2:0);const left=armies('second').filter(u=>!s.done[u[0]]);if(s.turn<due||!left.length)return;
 const spots=BORDER.concat(NEAR).filter(a=>!at(s,a,'UN').length);for(const u of left.slice(0,2))place(s,u,spots,false)}
// ---------- what decisions set in motion ----------
const note=(s,t)=>{s.note=s.note?s.note+' '+t:t};
const front=s=>Object.keys(MAP.areas).filter(a=>at(s,a,'UN').length&&NB[a].some(n=>at(s,n[0],'KP').length));
function digFront(s){for(const a of front(s))s.dug[a]=Math.min(2,s.dug[a]+1)}
// Where the Chipyong-ni question is asked: the first of these, from the middle outwards, where you face the Chinese.
const SIEGE=['wonju','chungju','chunchon','chongju','suwon','andong','uijongbu','taejon'];
const siegeSite=s=>SIEGE.find(a=>at(s,a,'UN').length&&NB[a].some(n=>at(s,n[0],'KP').some(u=>u.nat==='CCF')));
// Marches your divisions out to safer ground you hold. Any with no room to go stay put. Returns how many left.
function fallBack(s,area){let out=0;const threat=a=>NB[a].filter(n=>at(s,n[0],'KP').length).length;
 for(const u of at(s,area,'UN')){const to=NB[area].map(n=>n[0]).filter(a=>s.owner[a]==='UN'&&at(s,a,'UN').length<STACK).sort((a,b)=>threat(a)-threat(b)||far(a,'pusan')-far(b,'pusan'))[0];if(to){u.area=to;u.acted=true;out++}}
 if(!at(s,area).length)take(s,area,'KP');return out}
// Is there an enemy within two road steps?
const foeClose=(s,a)=>[a,...NB[a].flatMap(([b])=>[b,...NB[b].map(n=>n[0])])].some(x=>at(s,x,'KP').length);
function falls(s,why,n){const was=s.standing;s.standing=clamp(s.standing+n,0,100);stood(s,was,why)}
const ENDS={gave:'',stretch:'The Chinese have brought their supplies up. They fight normally again.',shells:'The slow advance behind the guns is over. Shells no longer use extra supply.',bold:'The fast attacks are over. Your attacks are back to normal.',momentum:'The Chinese have lost the push your withdrawal gave them.',drive:'The drive north has lost its edge. Attacks there are normal again.',halt:'The order to stop and wait has ended. Attacks north are normal again.',exposed:'',braced:'',press:'The big push is over.',dugin:'The order to stay on your strong line has ended.'};
function comeDue(s){const e=s.eff;if(!e)return;
 if(e.hold){if(s.owner.seoul!=='UN'){delete e.hold;falls(s,'Seoul lost after you chose to hold it',-10);note(s,'You chose to hold Seoul and lost it. Standing falls 10 more.')}else if(s.turn>e.hold){delete e.hold;note(s,'Seoul held through the winter. The risk of your promise has passed.')}}
 if(e.siege){const a=e.siege,n=MAP.areas[a].name;delete e.siege;if(s.owner[a]==='UN'&&at(s,a,'UN').length){e.beaten=s.turn+1;e.beatenAt=n;falls(s,n+' held while surrounded',5);for(const[x]of NB[a])for(const u of at(s,x,'KP'))if(u.nat==='CCF')hurt(s,u,.15);note(s,n+' held. The Chinese around it are worn down: they lose strength and fight 15% worse for two turns.')}else{falls(s,n+' lost while surrounded',-4);note(s,n+' was lost. Standing falls 4.')}}
 if(on(s,'shells')){s.sp.UN=Math.max(0,s.sp.UN-3);note(s,'The heavy shelling used 3 supply.')}
 if(on(s,'press')){s.sp.UN=Math.max(0,s.sp.UN-3);note(s,'The big push used 3 supply.')}
 if(e.spring){if(s.turn===21){e.held=Object.keys(MAP.areas).filter(a=>s.owner[a]==='UN');note(s,e.spring===1?'Late April. Your drive north has left the army stretched: in the North it defends 10% worse until mid-May.':'Late April. Your army has had time to build its line: it defends 15% better until mid-May.')}
  else if(s.turn>22){const lost=(e.held||[]).filter(a=>s.owner[a]!=='UN').map(a=>MAP.areas[a].name);delete e.spring;delete e.held;note(s,(lost.length?'Since late April you have lost '+lost.join(', ')+'.':'Since late April you have lost no ground.')+' Your spring choice no longer affects the fighting.')}}
 if(e.beaten&&s.turn>e.beaten){note(s,'The Chinese have recovered from their losses around '+e.beatenAt+'.');delete e.beaten;delete e.beatenAt}
 for(const k in ENDS)if(e[k]&&s.turn>e[k]){delete e[k];if(ENDS[k])note(s,ENDS[k])}
 if(e.bill&&s.turn>=25){if(e.bill===1){for(const a of front(s))for(const u of at(s,a,'UN'))u.fat=Math.min(MAXFAT,u.fat+1.5);note(s,'The long push has worn out your front line divisions.')}else{falls(s,'your strong line saved lives',4);note(s,'Washington sees that your line saved lives. Standing rises 4.')}delete e.bill}
 checkEnd(s)}
// Keeps a note of what End turn changed, for the briefing. Ground that changed and changed back is left out.
function endTurn(s){
 if(s.over)return s;const was={...s.owner},sp=s.sp.UN,turn=s.turn;s.rec={how:{},st:[]};
 runTurn(s);
 s.ground={areas:Object.keys(was).filter(a=>s.owner[a]!==was[a]).map(a=>[a,s.owner[a],s.rec.how[a]||'walk']),sp:s.turn>turn?s.sp.UN-sp:null,total:s.sp.UN,standing:s.rec.st};
 delete s.rec;return s}
function runTurn(s){ // your orders are in: enemy moves, then the calendar turns
 const mark=s.reports.length?s.reports[s.reports.length-1]:null;
 sweep(s,'UN');if(s.over)return s;upkeep(s,'UN');freshen(s,'KP');arrive(s,'KP');s.phase='enemy';if(s.china.state==='slipping'&&s.turn>=s.china.strike){strike(s);s.surprise=true}aiPhase(s,'KP');s.surprise=false;rhythm(s);sweep(s,'KP');upkeep(s,'KP');
 s.lastEnemy=s.reports.slice(mark?s.reports.indexOf(mark)+1:0);
 if(s.over)return s;if(s.turn>=LAST){s.over=verdict(s);return s}
 return nextTurn(s)}
function nextTurn(s){s.note='';
 if(s.promise){s.promise=false;const ok=s.owner.seoul==='UN',was=s.standing;s.standing=clamp(s.standing+(ok?6:-14),0,100);stood(s,was,'your Seoul announcement');s.note=ok?'Seoul is yours, as you promised. Standing rises 6.':'You announced that Seoul was free. It is not. Standing falls 14.';checkEnd(s);if(s.over)return s}
 s.all=whole(s)?s.all+1:0;if(s.all>=ALL){s.over='unified';return s}
 s.turn++;s.asked=0;s.edge='';for(const k of['UN','KP'])s.sp[k]=Math.min(20,s.sp[k]+late(INCOME[k],s.turn)+(k==='KP'&&chinaIn(s)?CHINA.supply:0)+(k==='UN'?(s.standing>=70?2:s.standing<40?-2:0):0));
 comeDue(s);if(s.over)return s;soothe(s);watch(s);reinforce(s);weather(s);const l=s.landing;if(l&&!l.done&&s.turn>l.ready&&!l.leak&&rnd(s)<LAND.leak){l.leak=true;const g=at(s,l.beach,'KP')[0];if(g){g.str=Math.min(10,g.str+2.5);g.max=Math.max(g.max,g.str)}note(s,'Word of the landing has leaked. Expect more troops at '+MAP.areas[l.beach].name+', and no surprise.')}
 s.news=arrive(s,'UN');freshen(s,'UN');for(const u of Object.values(s.units))if(s.news.some(n=>n.name===u.name))u.acted=false;s.phase='orders';return s}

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
 while(!s.over&&guardn++<14){const c=best(s,side,side==='KP'?.55:s.turn>5?.58:.72);if(!c.length)break;
  const seen=new Set(),top=c.filter(x=>{const k=x.t+x.o.type;if(seen.has(k)||x.score<c[0].score-Math.abs(c[0].score)*.2)return false;seen.add(k);return true}).slice(0,wild+1);
  const x=top[Math.floor(rnd(s)*top.length)];if(!attack(s,side,x.t,x.o.type,x.o.units))break}
 if(s.over)return;side==='KP'?advance(s):s.turn>5&&!(chinaIn(s)&&s.china.on)?push(s):cover(s,chinaIn(s)?'seoul':'pusan');
 for(const a in MAP.areas)if(s.owner[a]===side&&at(s,a,side).length){
  if(at(s,a,side).some(u=>!u.acted)&&s.dug[a]<2)dig(s,a,side);
  const mine=at(s,a,side).reduce((t,u)=>t+u.str*u.q,0),foe=NB[a].reduce((t,n)=>t+(at(s,n[0],other(side)).length?estimate(s,n[0],side).str:0),0),r=foe/mine,x=rnd(s);
  s.stance[a]=a==='pusan'?'hold':side==='KP'&&chinaIn(s)?(x<.7?'hold':x<.9?'counter':'delay'):r>2.6?(x<.6?'fall':'delay'):r>1.7?(x<.5?'delay':x<.85?'hold':'fall'):x<.55?'hold':x<.8?'counter':'delay'}}
function advance(s){const goals=['taegu','pusan','masan','pohang'];
 const us=Object.values(s.units).filter(u=>u.side==='KP'&&!u.acted).sort((a,b)=>far(a.area,'pusan')-far(b.area,'pusan'));
 const saved=s.ashore,lost=(saved||s.cross)&&s.owner.seoul==='UN';
 for(const u of us){if(!s.units[u.id])continue;let g=goals[(u.id.charCodeAt(1)+u.id.length)%4];if(s.owner[g]==='KP')g='pusan';if(resting(s)&&u.nat==='CCF')continue;
  // Cut off from home, the army heads north. Before that, whoever is closer to Seoul than to Pusan goes to save it.
  if(chinaIn(s))g=s.owner.seoul==='UN'?'seoul':'taejon';else if(lost&&SOUTH.includes(u.area))g='chorwon';else if(s.cross)g=s.owner.pyongyang==='KP'?'pyongyang':'kanggye';else if(saved&&far(u.area,'seoul')<=far(u.area,'pusan'))g='seoul';
  const val=a=>{const n=at(s,a,'KP').filter(x=>x!==u).length;const hot=NB[a].reduce((t,x)=>t+at(s,x[0],'UN').length,0);return -far(a,g)-n*.45+(s.owner[a]!=='KP'?1.1:0)+(hot&&!n?.7:0)+(hot>0?.4:0)};
  if(u.fat>=3&&NB[u.area].some(x=>at(s,x[0],'UN').length))continue;
  let b=u.area,bv=val(u.area)+.2;const r=reach(s,u.id);for(const a in r){const v=val(a)+rnd(s)*.3;if(v>bv){b=a;bv=v}}if(b!==u.area)move(s,u.id,b);if(s.over)return}}
function push(s){ // stand-in commander going north: walk into open ground, close up to the enemy, keep Pusan held
 for(const u of Object.values(s.units).filter(u=>u.side==='UN'&&!u.acted)){if(s.over)return;if(u.area==='pusan'&&at(s,'pusan','UN').length<2)continue;
  const hot=a=>NB[a].filter(n=>at(s,n[0],'KP').length&&!shut(s,'UN',n[0])).length;if(u.fat>=2&&hot(u.area))continue;
  const foes=Object.keys(MAP.areas).filter(a=>s.owner[a]==='KP'&&!shut(s,'UN',a)&&!alarms(s,u,a));if(!foes.length)return;
  const val=a=>-Math.min(...foes.map(f=>far(a,f)))+(s.owner[a]==='KP'?1.6:0)+(hot(a)?.4:0)-at(s,a,'UN').filter(x=>x!==u).length*.2;
  let b=u.area,bv=val(b)+.3;const r=reach(s,u.id);for(const a in r){if(alarms(s,u,a))continue;const v=val(a);if(v>bv){b=a;bv=v}}if(b!==u.area)move(s,u.id,b)}}
function cableBot(s){for(const id of['cross','third',...(chinaIn(s)?['bridges']:[])])cable(s,id)}
function landBot(s,beach='inchon',min=.5){const l=s.landing;if(!l||l.done)return !l&&planLanding(s,beach);if(!landingReady(s))return;
 for(const m of['scout','support','strike'])if(s.owner[beach]==='KP')fly(s,beach,m);if(landingOdds(s)>=min)launch(s)}
function cover(s,home='pusan'){ // stand-in commander for test games
 const us=Object.values(s.units).filter(u=>u.side==='UN'&&!u.acted);
 for(const u of us){const val=a=>{const foe=NB[a].reduce((t,x)=>t+(at(s,x[0],'KP').length?estimate(s,x[0],'UN').str:0),0),own=at(s,a,'UN').filter(x=>x!==u).reduce((t,x)=>t+x.str*x.q,0);
   const key=1/(1+far(a,home)*.3)+(HIST.includes(a)?.5:0);const lone=foe>2.5*(own+u.str*u.q);return key*(1+Math.min(2,foe/(own+4)))+(GROUND[MAP.areas[a].terrain]-1)*.6-(lone?.35:0)-(foe===0?.4:0)-(own&&foe===0?.3:0)};
  let b=u.area,bv=val(u.area)+.1;const r=reach(s,u.id);for(const a in r){if(s.owner[a]!=='UN')continue;const v=val(a);if(v>bv){b=a;bv=v}}if(b!==u.area)move(s,u.id,b)}}

function load(txt){try{const s=typeof txt==='string'?JSON.parse(txt):txt;if(!s||s.v!==VERSION||!s.units||!s.owner||typeof s.rng!=='number'||!(s.turn>=1&&s.turn<=LAST))return null;
  for(const a in MAP.areas)if(!s.owner[a]||!s.stance[a])return null;for(const u of Object.values(s.units))if(!MAP.areas[u.area]||!(u.str>0))return null;if(typeof s.standing!=='number')s.standing=60;s.decided=s.decided||{};s.eff=s.eff||{};s.done=s.done||{};if(!s.fx||typeof s.air!=='number'){s.fx=noFx();s.rain=0;s.air=late(AIRMAX,s.turn)}
  if(s.landing===undefined){ // from before 0.4: a promised Inchon force is ready, and a war that ended in mid-September goes on
   s.landing=s.inchon&&s.turn>=6?{beach:'inchon',ready:6,leak:false,extra:3,done:''}:null;s.promise=false;if(['better','matched','worse'].includes(s.over)){Object.assign(s,LATER());s.china=newChina(s);s.over=null;nextTurn(s)}}
  if(s.cross===undefined){ // from before 0.5: the war now goes on past October 15
   const l=s.landing,won=!!(l&&l.done==='ashore');Object.assign(s,LATER(),{ashore:won,shook:won&&l.beach!=='pohang'&&!l.quiet});if(['better','matched','worse'].includes(s.over)){s.china=newChina(s);s.over=null;nextTurn(s)}}
  if(!s.china){ // from before 0.6: the war now runs to June 1951, with China in it
   s.china=newChina(s);s.all=0;if(['better','matched','short','worse'].includes(s.over)&&s.turn<LAST){s.over=null;nextTurn(s)}}
  return s}catch(e){return null}}
const R={barred,foeClose,siegeSite,fallBack,digFront,CHINA,DEEP,NEAR,LINE,ALL,COLD,winter,sky,chinaIn,resting,alarm,watch,strike,trails,whole,hunting,armies,PER,BORDER,WAR,CALM,DEFY,EDGE,CABLES,NMATCH,NBETTER,COOL,north,alarms,tense,cables,cable,defy,canStop,stopHere,cableBot,boarding,LAND,NORTH,SOUTH,MATCH,freed,beaches,planLanding,cancelLanding,landingReady,landingForce,landingWhy,landingOdds,launch,landBot,lifeline,shaken,nextTurn,VERSION,LAST,STACK,TURNS,TYPES,STANCES,DIFF,HIST,NB,GROUND,MAP,newGame,reach,move,dig,setStance,options,eligible,odds,price,estimate,attack,endTurn,supply,supplyMap,at,link,aiPhase,verdict,load,far,land,pending,decide,DEC,freshen,AIR,AIRMAX,airOptions,fly,airBot,strikeHit};
if(node)module.exports=R;else g.Rules=R;
})(this);
