// Command decisions: the general's choices between turns. Effects are plain changes to the game state.
(function(g){
const units=(s,side)=>Object.values(s.units).filter(u=>u.side===side);
const lose=(s,u,n)=>{const l=Math.min(u.str-1,n);if(l>0){u.str-=l;s.lost[u.side]+=l}};
const stand=(s,n)=>{s.standing=Math.max(0,Math.min(100,s.standing+n))};
const marines=(s)=>s.units.um||units(s,'UN').filter(u=>u.nat==='US').sort((a,b)=>b.str*b.q-a.str*a.q)[0];
const bombers=turn=>({turn,title:'Where do the bombers go?',text:'You have one big bombing effort this turn. Everyone wants it.',
 real:'The air force split its effort. Hitting supply lines slowly starved the North Korean drive.',
 choices:[
 {name:'Bomb their supply lines',effect:'Enemy loses 5 supply, so fewer attacks next turn',run(s){s.sp.KP=Math.max(0,s.sp.KP-5);return'Bridges and rail yards burn behind their lines.'}},
 {name:'Hit the troops at the front',effect:'Every enemy division next to yours loses some strength',run(s,R){let n=0;for(const u of units(s,'KP'))if(R.NB[u.area].some(x=>R.at(s,x[0],'UN').length)){lose(s,u,.7);n++}return n?n+' enemy division'+(n>1?'s':'')+' took losses.':'There was nobody close enough to hit.'}},
 {name:'Fly scouting missions',effect:'See exact enemy strength everywhere this turn',run(s,R){for(const a in R.MAP.areas)if(R.at(s,a,'KP').length)s.seen[a]='UN'+s.turn;return'Every red counter now shows its true strength.'}}]});
const D={
han:{turn:1,title:'The Han River bridges',text:'Seoul is about to fall. The South Koreans want to blow the bridges south of the city, but thousands of their own soldiers are still on the wrong side.',
 real:'The bridges were blown early on June 28 with troops and refugees still crossing. Much of the South Korean army was trapped.',
 choices:[
 {name:'Blow them now',effect:'Enemy loses 5 supply. Your two divisions nearest Seoul lose strength',run(s,R){s.sp.KP=Math.max(0,s.sp.KP-5);const h=units(s,'UN').sort((a,b)=>R.far(a.area,'seoul')-R.far(b.area,'seoul')).slice(0,2);h.forEach(u=>lose(s,u,1.6));return'The enemy tanks must wait, but '+h.map(u=>u.name).join(' and ')+' left men behind.'}},
 {name:'Wait for the troops',effect:'Your divisions stay whole. Enemy gains 3 supply',run(s){s.sp.KP=Math.min(20,s.sp.KP+3);return'Your men get across. So do the first enemy tanks.'}}]},
smith:{turn:2,title:'The first Americans land',text:'The US 24th Division is coming ashore at Pusan in pieces. The front is collapsing. Do you throw them in now, or let them form up first?',
 when:s=>!!s.units.u24,real:'MacArthur rushed them in. Task Force Smith, a few hundred men, met North Korean tanks on July 5 and was overrun in hours. It did buy time.',
 choices:[
 {name:'Rush them to the front',effect:'24th Division starts far forward, but loses strength',run(s,R){const u=s.units.u24;const a=['taejon','kumchon','chonju','taegu'].find(x=>s.owner[x]==='UN'&&R.at(s,x).length<R.STACK);lose(s,u,1.2);if(a)u.area=a;return a?'The 24th is at '+R.MAP.areas[a].name+', tired and short of men.':'There was no safe place to send them. They stay at Pusan.'}},
 {name:'Form up at Pusan',effect:'24th Division gains strength but starts at Pusan',run(s){const u=s.units.u24;u.str=Math.min(10,u.str+1);u.max=Math.max(u.max,u.str);return'The 24th will fight as a full division, if there is still a front to join.'}}]},
bomb2:bombers(2),
more:{turn:3,title:'Ask Washington for more?',text:'The US 2nd Division is due in August. You could demand it now. Washington is worried about sending too much to Korea.',
 when:s=>!s.done.u2,real:'MacArthur asked for more and more divisions through July, and Washington mostly said yes.',
 choices:[
 {name:'Demand it now',effect:'2nd Division lands this turn. Standing falls 10',run(s,R){stand(s,-10);return R.land(s,'u2')?'The 2nd Division is ashore. Washington is not pleased.':'Every port is full or lost. The division waits offshore.'}},
 {name:'Wait your turn',effect:'It comes in August as planned. Standing rises 5',run(s){stand(s,5);return'Washington likes a patient general.'}}]},
stand:{turn:4,title:'Stand or die?',text:'Your army has been falling back for a month. General Walker wants to order it to stop, here, with no more retreats.',
 real:'On July 29 Walker told his men there would be no more retreating. The press called it his "stand or die" order.',
 choices:[
 {name:'No more retreat',effect:'All front-line areas dig in one level. Every division gets more tired',run(s,R){let n=0;for(const a in R.MAP.areas)if(R.at(s,a,'UN').length&&R.NB[a].some(x=>R.at(s,x[0],'KP').length)&&s.dug[a]<2){s.dug[a]++;n++}for(const u of units(s,'UN'))u.fat=Math.min(4,u.fat+.7);return n+' area'+(n===1?'':'s')+' dug in along the front.'}},
 {name:'Let them rest and pull back',effect:'Every division recovers. Standing falls 6',run(s){stand(s,-6);for(const u of units(s,'UN'))u.fat=Math.max(0,u.fat-1.5);return'The men get their first sleep in weeks.'}}]},
bomb4:bombers(4),
formosa:{turn:5,title:'A letter for the newspapers',text:'You have written a message saying America must defend Formosa. It goes against the President\'s policy. It would also play very well at home.',
 real:'MacArthur sent it to a veterans\' group in August 1950. Truman was furious and ordered him to withdraw it. It was a step toward his firing.',
 choices:[
 {name:'Send it',effect:'Public support brings 6 supply. Standing falls 18',run(s){stand(s,-18);s.sp.UN=Math.min(24,s.sp.UN+6);return'The papers love it. The President does not.'}},
 {name:'Tear it up',effect:'Standing rises 5',run(s){stand(s,5);return'Nobody outside this room will ever know.'}}]},
inchon:{turn:6,title:'Give up the Marines?',text:'Your staff wants to pull your best American troops off the line to land at Inchon, far behind the enemy. The defenders say they can\'t spare them.',
 when:s=>!!marines(s),real:'MacArthur pulled the Marine brigade out in early September. It landed at Inchon on September 15.',
 choices:[
 {name:'Pull them out for Inchon',effect:'You lose that unit now. Standing rises 12, and Inchon is on',run(s){const u=marines(s);s.inchon=true;stand(s,12);delete s.units[u.id];return u.name+' boards ship. Hold without them.'}},
 {name:'Keep them on the line',effect:'They stay and fight. Standing falls 8',run(s){stand(s,-8);return'The line stays strong. Inchon will have to wait.'}}]},
bomb6:bombers(6)};
if(typeof module!=='undefined')module.exports=D;else g.DECISIONS=D})(this);
