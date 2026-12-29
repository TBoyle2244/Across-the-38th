// Command decisions: the general's choices between turns. Effects are plain changes to the game state.
(function(g){
const units=(s,side)=>Object.values(s.units).filter(u=>u.side===side);
const lose=(s,u,n)=>{const l=Math.min(u.str-1,n);if(l>0){u.str-=l;s.lost[u.side]+=l}};
const stand=(s,n)=>{s.standing=Math.max(0,Math.min(100,s.standing+n))};
const tense=(s,n)=>{s.tension=Math.max(0,Math.min(10,s.tension+n));if(n>0)s.calm=0};
const marines=(s)=>s.units.um||units(s,'UN').filter(u=>u.nat==='US').sort((a,b)=>b.str*b.q-a.str*a.q)[0];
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
more:{turn:3,title:'Ask Washington for more?',text:'The US 2nd Division is due in August. You could demand it now. Washington is worried about sending too much to Korea.',
 when:s=>!s.done.u2,real:'MacArthur asked for more and more divisions through July, and Washington mostly said yes.',
 choices:[
 {name:'Demand it now',effect:'2nd Division lands this turn. Standing falls 10',run(s,R){stand(s,-10);return R.land(s,'u2')?'The 2nd Division is ashore. Washington is not pleased.':'Every port is full or lost. The division waits offshore.'}},
 {name:'Wait your turn',effect:'It comes in August as planned. Standing rises 5',run(s){stand(s,5);return'Washington likes a patient general.'}}]},
stand:{turn:3,title:'Stand or die?',text:'Your army has been falling back for a month. General Walker wants to order it to stop, here, with no more retreats.',
 real:'On July 29 Walker told his men there would be no more retreating. The press called it his "stand or die" order.',
 choices:[
 {name:'No more retreat',effect:'All front-line areas dig in one level. Every division gets more tired',run(s,R){let n=0;for(const a in R.MAP.areas)if(R.at(s,a,'UN').length&&R.NB[a].some(x=>R.at(s,x[0],'KP').length)&&s.dug[a]<2){s.dug[a]++;n++}for(const u of units(s,'UN'))u.fat=Math.min(4,u.fat+.7);return n+' area'+(n===1?'':'s')+' dug in along the front.'}},
 {name:'Let them rest and pull back',effect:'Every division recovers. Standing falls 6',run(s){stand(s,-6);for(const u of units(s,'UN'))u.fat=Math.max(0,u.fat-1.5);return'The men get their first sleep in weeks.'}}]},
formosa:{turn:5,title:'A letter for the newspapers',text:'You have written a message saying America must defend Formosa. It goes against the President\'s policy. It would also play very well at home.',
 real:'MacArthur sent it to a veterans\' group in August 1950. Truman was furious and ordered him to withdraw it. It was a step toward his firing.',
 choices:[
 {name:'Send it',effect:'Public support brings 6 supply. Standing falls 18 and tension rises 1',run(s){stand(s,-18);tense(s,1);s.sp.UN=Math.min(24,s.sp.UN+6);return'The papers love it. The President does not.'}},
 {name:'Tear it up',effect:'Standing rises 5',run(s){stand(s,5);return'Nobody outside this room will ever know.'}}]},
inchon:{turn:6,title:'Give up your best troops?',text:'Your staff wants to pull your best American troops off the line to join the landing. The defenders say they can\'t spare them.',
 when:s=>!!(s.landing&&!s.landing.done&&marines(s)),real:'MacArthur pulled the Marine brigade out in early September. It rejoined the 1st Marine Division and landed at Inchon on September 15.',
 choices:[
 {name:'Pull them out for the landing',effect:'You lose your best American unit now. The Marines land half again as strong',run(s){const u=marines(s);s.landing.extra=3;delete s.units[u.id];return u.name+' boards ship. Hold without them.'}},
 {name:'Keep them on the line',effect:'They stay and fight. The Marines land without them',run(){return'The line stays strong. The landing goes in with fewer men.'}}]},
seoul:{turn:7,title:'Announce that Seoul is free?',text:'It is almost three months since the invasion. Your staff has a victory announcement ready. The enemy is still in the city.',
 when:s=>!!(s.landing&&s.landing.done==='ashore'&&s.owner.seoul==='KP'),real:'MacArthur\'s headquarters announced on September 26 that Seoul was free again. Street fighting went on for about two more days.',
 choices:[
 {name:'Announce it now',effect:'Standing rises 8 now. Hold Seoul when this turn ends and it rises 6 more. If not, it falls 14',run(s){stand(s,8);s.promise=true;return'The headlines are printed. Now make them true.'}},
 {name:'Wait until it is true',effect:'Nothing changes',run(){return'The announcement stays in the drawer.'}}]},
warning:{turn:8,title:'China sends a warning',text:'China has told the Indian ambassador that it will enter the war if American troops cross the 38th parallel. Washington is not sure it is serious.',
 real:'Premier Zhou Enlai gave the warning on October 3, 1950. Washington mostly took it for a bluff. American troops crossed in force on October 9.',
 choices:[
 {name:'Promise to stay off the border',effect:'Tension falls 1 and standing rises 4. If American or other UN troops reach the border later, standing falls 12 each time',run(s){tense(s,-1);stand(s,4);s.limit='promise';return'Washington passes your promise along. South Korean troops may still go all the way.'}},
 {name:'Call it a bluff',effect:'Tension rises 1. You keep a free hand',run(s){tense(s,1);return'The warning is filed and forgotten.'}}]},
wake:{turn:8,title:'The President asks about China',text:'Truman has flown to Wake Island to meet you. He asks one thing: will the Chinese come in?',
 real:'On October 15 MacArthur told Truman there was very little chance of it. Chinese troops began crossing the Yalu four days later.',
 choices:[
 {name:'"Very little chance"',effect:'Standing rises 8 now. If China comes into the war later, standing falls 15',run(s){stand(s,8);s.wake=true;return'The President goes home happy. He will remember what you said.'}},
 {name:'"I cannot be sure"',effect:'Tension falls 1. If China comes into the war later, standing rises 5',run(s){tense(s,-1);return'It is not what he hoped to hear, but he thanks you for it.'}}]},
yalu:{turn:9,title:'All the way to the Yalu?',text:'Your orders say only South Korean troops may go near the Chinese border. Your commanders want that limit gone.',
 when:s=>!!s.cross&&s.limit==='normal',real:'MacArthur dropped the limit on October 24 without asking. The Joint Chiefs questioned it, then let it stand.',
 choices:[
 {name:'Drop the limit',effect:'Reaching the border no longer costs standing. Tension rises 1 now, and still rises 1 for each border area American or other UN troops reach',run(s){tense(s,1);s.limit='lifted';return'Every division may drive for the river.'}},
 {name:'Keep the limit',effect:'Standing rises 3',run(s){stand(s,3);return'The South Koreans will lead the way north.'}}]},
ridgway:{turn:13,title:'A new man for the Eighth Army',text:'General Walker has died in a jeep accident. Matthew Ridgway is flying in to take over. He wants to run the ground war his own way.',
 when:s=>!!(s.china&&s.china.state==='in'),real:'Walker died on December 23, 1950. MacArthur told Ridgway, "The Eighth Army is yours." Within weeks it had stopped running and begun to push back.',
 choices:[
 {name:'"The army is yours"',effect:'Every division recovers from fatigue. Standing falls 4, as the credit goes to him',run(s){stand(s,-4);for(const u of units(s,'UN'))u.fat=Math.max(0,u.fat-2);return'Ridgway tours the front with a grenade on his chest. The men start to believe again.'}},
 {name:'Keep him on a short lead',effect:'You gain 6 supply for your own plans',run(s){s.sp.UN=Math.min(24,s.sp.UN+6);return'Ridgway salutes, and waits for orders from Tokyo.'}}]},
// Early 1951. Effects that last are kept in s.eff as the last turn they apply; rules.js ends them.
holdseoul:{turn:14,title:'Hold Seoul or give it up?',text:(s,R)=>R.foeClose(s,'seoul')?'The Chinese are closing on Seoul in bitter cold. Your army can dig in around the city, or give it up and fall back to fight another day.':'China is in the war and winter is here. Your staff asks what Seoul is worth. You can vow to hold the city, or give it up before the Chinese get close.',
 when:(s,R)=>R.chinaIn(s)&&s.owner.seoul==='UN',real:'Ridgway, who now led the ground war under MacArthur, gave up Seoul. The Chinese entered on January 4, 1951. The line settled roughly along the 37th parallel, where they ran short of supplies.',
 choices:[
 {name:'Hold Seoul',effect:'Seoul digs in and standing rises 8. Its divisions tire. Lose Seoul before March and standing falls 10 more',run(s,R){stand(s,8);s.dug.seoul=2;for(const u of R.at(s,'seoul','UN'))u.fat=Math.min(4,u.fat+1.5);s.eff.hold=17;return'The order goes out: Seoul will be held.'}},
 {name:'Fall back and regroup',effect:'Give up Seoul, with no going back in before February. Standing falls 8. Your army rests, and the Chinese fight 20% worse for three turns',run(s,R){
  const had=R.at(s,'seoul','UN').length,out=R.fallBack(s,'seoul'),gave=s.owner.seoul!=='UN';if(!gave){stand(s,-8);s.dug.seoul=0}
  for(const u of units(s,'UN')){u.fat=Math.max(0,u.fat-1.5);u.str=Math.min(u.max,u.str+.5)}s.eff.stretch=16;if(gave)s.eff.gave=15;
  return(gave?'Seoul is given up. ':'A division had no road out, so Seoul is still held, without its trenches. ')+(out?out+' division'+(out===1?'':'s')+' pulled back.':had?'':'There were no troops in the city to bring out.')}}]},
thunder:{turn:15,title:'How to go back on the attack',text:'Your army has stopped running. Ridgway wants to attack again. He can creep forward behind a wall of shellfire, or strike fast before the enemy is ready.',
 when:(s,R)=>R.chinaIn(s),real:'Ridgway began Operation Thunderbolt on January 25, 1951: a careful advance, units side by side, with heavy artillery and air support. Seoul was back in UN hands in mid-March.',
 choices:[
 {name:'Slow and tied together',effect:'For four turns you lose 30% fewer men attacking, but the shells cost 3 supply each turn',run(s){s.eff.shells=18;s.sp.UN=Math.max(0,s.sp.UN-3);return'The guns open up. The army moves forward in one line.'}},
 {name:'Fast and bold',effect:'Your attacks hit 15% harder until March, but each one tires its divisions half as much again',run(s){s.eff.bold=17;return'The columns race ahead.'}}]},
chipyong:{turn:16,title:'Surrounded: stand or slip away?',
 text:(s,R)=>`The Chinese are closing around your troops at ${R.MAP.areas[R.siegeSite(s)].name}, as they did at the village of Chipyong-ni. Your men can stand and be supplied from the air, or get out while they can.`,
 when:(s,R)=>R.chinaIn(s)&&!!R.siegeSite(s),real:'From February 13 to 15, 1951, the US 23rd Infantry Regiment and a French battalion held Chipyong-ni while surrounded, supplied by air. A relief column broke through and the Chinese pulled back.',
 choices:[
 {name:'Stand and fight',effect:'The divisions there lose men and cannot move. If they hold this turn, standing rises 5 and the Chinese fight 15% worse for two turns. If not, standing falls 4',run(s,R){const a=R.siegeSite(s);for(const u of R.at(s,a,'UN')){lose(s,u,1);u.acted=true}s.dug[a]=Math.min(2,s.dug[a]+1);s.stance[a]='hold';s.eff.siege=a;return'The ring closes around '+R.MAP.areas[a].name+'. Transport planes start dropping ammunition.'}},
 {name:'Pull them out',effect:'The men are saved but the ground is given up or left weak, and the Chinese fight 12% better this turn and next',run(s,R){const a=R.siegeSite(s),out=R.fallBack(s,a);s.dug[a]=0;s.eff.momentum=17;return s.owner[a]!=='UN'?'Your men got out of '+R.MAP.areas[a].name+'. The Chinese have it now.':out?out+' division'+(out===1?'':'s')+' got out. '+R.MAP.areas[a].name+' is weakly held.':'There was no way out. They stay, without their trenches.'}}]},
// With three or more northern areas held, the army is already across, and the words change to match.
cross38:{turn:19,title:(s,R)=>R.north(s)<3?'Cross the 38th again?':'Drive on, or stop here?',
 text:(s,R)=>(R.north(s)<3?'Your army is near the parallel once more.':'Your army is already north of the 38th parallel.')+' Washington is preparing a truce offer. You could drive '+(R.north(s)<3?'north':'on')+', and tell the enemy in public to give in, or stop '+(R.north(s)<3?'':'where you are ')+'and wait.',
 when:(s,R)=>R.chinaIn(s)&&[...R.NORTH,'kaesong','seoul','uijongbu','chunchon','kangnung'].some(a=>R.at(s,a,'UN').length),
 real:'UN troops crossed again from late March into April. On March 24 MacArthur publicly called on the enemy to give in, which wrecked the truce offer President Truman was preparing.',
 choices:[
 {name:'Drive north',effect:'You get 8 supply, and attacks in the North hit 15% harder for two turns. Standing falls 6. From late April your troops in the North defend 10% worse',run(s){stand(s,-6);s.cross=s.cross||'approved';s.sp.UN=Math.min(24,s.sp.UN+8);s.eff.drive=20;s.eff.exposed=22;s.eff.spring=1;return'Your words reach the enemy before Washington\'s offer can. The army is ordered north.'}},
 {name:'Stop and wait',effect:'Standing rises 6, the front digs in, and you defend 15% better from late April. Attacks in the North are 20% weaker for two turns, and the enemy gains 8 supply',run(s,R){stand(s,6);R.digFront(s);s.sp.KP=Math.min(20,s.sp.KP+8);s.eff.halt=20;s.eff.braced=22;s.eff.spring=2;return'The army builds its line while Washington drafts an offer.'}}]},
push38:{turn:23,title:'How hard to push before talks?',text:'The Chinese spring attacks are spent and there is talk of a truce. Ground won now may be ground kept. It will also be paid for.',
 when:(s,R)=>R.chinaIn(s),real:'MacArthur was gone by then: Ridgway commanded in Tokyo and James Van Fleet led the Eighth Army. After the Chinese May offensive failed they counterattacked, Ridgway turned down Van Fleet\'s plan to land on the east coast, and the army stopped a little north of the 38th in June. Talks began on July 10.',
 choices:[
 {name:'Push for ground',effect:'Attacks hit 20% harder for two turns, but cost 3 supply a turn and 20% more men. Tension rises 1, and in late June your front is worn out',run(s){tense(s,1);s.sp.UN=Math.max(0,s.sp.UN-3);s.eff.press=24;s.eff.bill=1;return'Every gun and truck goes forward.'}},
 {name:'Stop on a strong line',effect:'The front digs in and defends 15% better for two turns. Attacks are 15% weaker. Standing rises 4 now and 4 in late June',run(s,R){stand(s,4);R.digFront(s);s.eff.dugin=24;s.eff.bill=2;return'The army picks good ground and starts to dig.'}}]},
widen:{turn:14,title:'Carry the war to China?',text:'You want to blockade the Chinese coast and bomb its cities. Washington wants a limited war.',
 when:s=>!!(s.china&&s.china.state==='in'),real:'MacArthur asked for this on December 30, 1950. The Joint Chiefs turned him down.',
 choices:[
 {name:'Demand it',effect:'Supporters at home send 8 supply. Standing falls 12 and tension rises 2',run(s){stand(s,-12);tense(s,2);s.sp.UN=Math.min(24,s.sp.UN+8);return'The answer is no, but half the newspapers are on your side.'}},
 {name:'Accept a limited war',effect:'Standing rises 6',run(s){stand(s,6);return'You will fight in Korea, and only there.'}}]},
letter:{turn:20,title:'A letter to Congress',text:'A Republican leader has asked what you think of the President\'s policy. Your answer would be read aloud in the House.',
 real:'MacArthur wrote that there was "no substitute for victory." Joseph Martin read the letter out on April 5, 1951. Truman relieved MacArthur on April 11.',
 choices:[
 {name:'Say what you think',effect:'Supporters at home send 8 supply. Standing falls 30',run(s){stand(s,-30);s.sp.UN=Math.min(24,s.sp.UN+8);return'The letter is on every front page.'}},
 {name:'Decline politely',effect:'Standing rises 5',run(s){stand(s,5);return'The congressman is disappointed. The President is not.'}}]}};
if(typeof module!=='undefined')module.exports=D;else g.DECISIONS=D})(this);
