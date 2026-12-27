{ // Screens. All rules live in rules.js.
// KEY keeps its first name so games saved before the rename still load.
const R=Rules,M=R.MAP,$=q=>document.getElementById(q),KEY='relieved-of-command',VER='0.3';
const VIEW={Pusan:[205,640,250,215],South:[118,470,360,415],'38th':[60,380,420,330],North:[20,5,520,460],All:[20,5,520,885]};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let s=null,view='South',sel=null,picked=[],kind=null,join=null,arrows=[],tut=null,mode='ground',flash='';
const store=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const save=()=>{if(!tut)store(KEY,JSON.stringify(s))};
const nm=a=>M.areas[a].name,num=x=>Math.max(1,Math.round(x)),list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const word=p=>p>=.85?'Very good':p>=.65?'Good':p>=.45?'Even':p>=.25?'Poor':'Bad';
const near=a=>R.NB[a].some(n=>R.at(s,n[0],'UN').length);

function drawMap(){
 const v=tut?[185,592,245,190]:VIEW[view],svg=$('map');svg.setAttribute('viewBox',v.join(' '));
 const can=picked.length?picked.map(id=>Object.keys(R.reach(s,id))).reduce((a,b)=>a.filter(x=>b.includes(x))).filter(a=>R.at(s,a,'UN').length+picked.length<=R.STACK):[];
 let h='<defs><pattern id="mt" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M2 10l4-7 4 7M10 5l2-3 3 4" fill="none" stroke="#5d5334" stroke-opacity=".42" stroke-width="1.2"/></pattern><pattern id="hi" width="18" height="12" patternUnits="userSpaceOnUse"><path d="M2 8q4-5 8 0" fill="none" stroke="#5d5334" stroke-opacity=".34" stroke-width="1.2"/></pattern><marker id="aK" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#a32018"/></marker><marker id="aU" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#1b4b9b"/></marker></defs>';
 h+=`<path d="${M.coast}" fill="none" stroke="#8fc0ae" stroke-opacity=".35" stroke-width="9"/>`;
 for(const a in M.areas){const A=M.areas[a];h+=`<path class="area ${s.owner[a]}a" d="${A.d}" data-a="${a}" tabindex="0" role="button" aria-label="${A.name}, ${s.owner[a]==='UN'?'yours':'enemy'}"/>`;if(A.terrain!=='open')h+=`<path d="${A.d}" fill="url(#${A.terrain==='mountain'?'mt':'hi'})" pointer-events="none"/>`}
 for(const k in M.links){const[a,b]=k.split('-').map(i=>M.areas[i]);h+=`<path class="lnk ${M.links[k]}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`}
 h+=`<path d="${M.parallel}" fill="none" stroke="#23231a" stroke-width="2" stroke-dasharray="10 6" pointer-events="none"/>`;
 for(const a of can)h+=`<path class="area hl" fill="#ffffff66" d="${M.areas[a].d}" data-a="${a}"/>`;
 if(tut&&step().area)h+=`<path class="ring" d="${M.areas[step().area].d}"/>`;
 if(sel)h+=`<path class="sel" fill="none" pointer-events="none" d="${M.areas[sel].d}"/>`;
 for(const[f,t,side]of arrows){const a=M.areas[f],b=M.areas[t],mx=(a.x+b.x)/2+(b.y-a.y)*.15,my=(a.y+b.y)/2-(b.x-a.x)*.15,ex=b.x+(mx-b.x)*.25,ey=b.y+(my-b.y)*.25;h+=`<path class="arrow" d="M${a.x} ${a.y}Q${mx} ${my} ${ex} ${ey}" stroke="${side==='UN'?'#1b4b9b':'#a32018'}" marker-end="url(#a${side[0]})"/>`}
 for(const a in M.areas){const A=M.areas[a],us=R.at(s,a);h+=`<text class="t" x="${A.x}" y="${A.y+(us.length?24:4)}">${A.name}</text>`;if(A.port){const w=A.x-A.name.length*3.1-9,y=A.y+(us.length?20:0);h+=`<path d="M${w} ${y-4}v9M${w-3} ${y-2}h6M${w-5} ${y+1}q1 5 5 5q4 0 5-5" fill="none" stroke="#0c3f8f" stroke-width="1.6" pointer-events="none"/>`}
  if(us.length){const side=us[0].side,e=side==='KP'?R.estimate(s,a,'UN'):null,t=side==='UN'?num(us.reduce((x,u)=>x+u.str,0)):near(a)?(e.exact?'':'~')+num(e.str):'?';
   const fresh=side==='UN'&&us.some(u=>!u.acted);
   h+=`<g class="chip" transform="translate(${A.x} ${A.y-2})">`+(side==='UN'?`<rect x="-18" y="-13" width="36" height="25" rx="3" fill="#1b4b9b" stroke="${fresh?'#fff':'#0c234c'}" stroke-width="2"/>`:'<path d="M-13-13H13L20-.5 13 12H-13L-20-.5Z" fill="#a32018" stroke="#4d0d09" stroke-width="2"/>')+`<text y="4">${t}</text>`;
   for(let i=0;i<us.length;i++)h+=`<circle cx="${(i-(us.length-1)/2)*6}" cy="8.3" r="1.7" fill="#fff"/>`;h+='</g>'}
  const k=s.fx.support[a]||s.fx.cover[a]?'plane':s.fx.cut[a]?'cut':'';if(k)h+=`<g pointer-events="none" transform="translate(${A.x+(us.length?25:0)} ${A.y-15})"><circle r="9" fill="#f3efdc" stroke="#23231a" stroke-width="1.5"/>`+(k==='plane'?'<path d="M0-7L1.6-2 7 1.5V3L1.6 1.6 1 5 3 6.6H-3L-1 5-1.6 1.6-7 3V1.5L-1.6-2Z" fill="#1b4b9b"/>':'<path d="M-4-4L4 4M4-4L-4 4" stroke="#a32018" stroke-width="2.6"/>')+'</g>'}
 svg.innerHTML=h;
 $('views').hidden=!!tut;$('views').innerHTML=Object.keys(VIEW).map(k=>`<button data-v="${k}" aria-pressed="${k===view}">${k}</button>`).join('')}

function unitBtn(u,on,act){const st=u.acted?'Order used':u.fat>=3?'Exhausted':u.fat>=1.5?'Tired':'Ready';return`<button class="unit" ${act}="${u.id}" aria-pressed="${on}" ${u.acted||s.over?'disabled':''}><b>${esc(u.name)}</b><span>Strength ${num(u.str)}${u.arm?', tanks':''} · ${st}</span></button>`}
const TIP={hold:'Stand and fight. Best on good ground, but weak to flanks.',delay:'Trade ground for time and lives.',fall:'Pull out if attacked. Light losses, but you lose the area.',counter:'Hit back. Strong against a head-on attack, costly for both.'};
const RISK={frontal:'Heavy losses, but pins them in place',flank:'Hits from two sides. Wasted if they pull out',encircle:'No escape: they are destroyed if they break',armor:'A win can carry tanks one area further',prep:'Double supply, lighter losses',probe:'One division finds out how strong they are'};
// The adviser: up to three things worth a look, most urgent first.
function advice(){const out=[],busy=a=>R.at(s,a,'UN').some(u=>!u.acted);
 if(!R.at(s,'pusan','UN').length&&s.turn>1)out.push(['pusan','Pusan is empty','If the enemy walks in, you lose. Send a division there.',99]);
 for(const a in M.areas){const us=R.at(s,a,'UN');if(!us.length)continue;const foes=R.NB[a].map(n=>n[0]).filter(n=>R.at(s,n,'KP').length);const foe=foes.reduce((t,n)=>t+R.estimate(s,n,'UN').str,0),me=us.reduce((t,u)=>t+u.str,0),k=s.stance[a];
  if(foe>me*1.8&&(k==='hold'||k==='counter'))out.push([a,`${nm(a)} is outnumbered`,`About ${num(foe)} next door against your ${num(me)}. Set it to Delay or Fall back, or move out.`,50+Math.min(30,foe/me*4)]);
  else if(foes.length&&s.dug[a]<2&&busy(a)&&foe>me*.8)out.push([a,`Dig in at ${nm(a)}`,'Enemy next door, and someone here still has an order to give.',20]);
  else if(!foes.length&&busy(a)&&s.turn>1&&a==='pusan'&&us.length>1)out.push([a,`${us.length} divisions waiting at Pusan`,'Move some up to the front. Keep at least one here.',40])}
 for(const t in M.areas)if(R.at(s,t,'KP').length){let b=null;for(const o of R.options(s,'UN',t))if(o.ok&&o.type!=='probe'){const p=R.odds(s,'UN',t,o.type,o.units);if(!b||p>b.p)b={p,o}}if(b&&b.p>=.6)out.push([t,`Chance to hit back at ${nm(t)}`,`${R.TYPES[b.o.type].name}: ${Math.min(99,Math.round(b.p*100))}% chance to take it.`,30+b.p*20])}
 if(s.air>0){let b=null;for(const t in M.areas)if(R.at(s,t,'KP').length&&near(t)&&!s.fx.strike[t]){const v=R.strikeHit(s,t)*20+Math.min(15,R.estimate(s,t,'UN').str)*.3;if(!b||v>b[1])b=[t,v]}
  if(b)out.push([b[0],`${s.air} air mission${s.air===1?'':'s'} to fly`,`The enemy at ${nm(b[0])} is a good target. Or cover your own troops instead.`,45,1])}
 out.sort((a,b)=>b[3]-a[3]);const fly=out.find(t=>t[4]),rest=out.filter(t=>!t[4]).slice(0,fly?2:3);if(fly)rest.splice(1,0,fly);return rest}
const AIRTIP={strike:a=>`Takes off about ${R.strikeHit(s,a).toFixed(1)} strength. Best on open ground`,support:()=>'Your ground attack here hits 30% harder this turn',cover:()=>'Your troops here defend 40% better. Wasted if nobody attacks',cut:()=>'Slows enemy moves and supply through here next turn',scout:()=>'See their exact strength'};
function airPanel(){return`<p class="lab">${flash?`<b>${esc(flash)}</b> `:''}${s.air} mission${s.air===1?'':'s'} left this turn.${s.rain?' Rain has grounded two.':''}</p>`+R.airOptions(s,sel).map(o=>`<button class="atk" data-air="${o.type}" ${o.ok?'':'disabled'}><b>${R.AIR[o.type].name}</b><small>${o.ok?AIRTIP[o.type](sel):o.why}</small><span class="num">${o.ok?'Fly':''}</span></button>`).join('')}
function drawPanel(){const p=$('panel');let h='';
 if(!sel){const n=Object.values(s.units).filter(u=>u.side==='UN'&&!u.acted).length;
  const tips=tut?[]:advice();h=`<h2>${tips.length?'Your staff suggests':s.turn<3?'Slow them down':'Hold the line'}</h2><p class="sub">${n} division${n===1?' has':'s have'} no orders yet. Hold Pusan, Masan, Taegu and Pohang through September 15.</p>`+(tips.length?tips.map(t=>`<button class="tip" data-t="${t[0]}" ${t[4]?'data-tm="1"':''}><b>${t[1]}</b>${t[2]}</button>`).join(''):tut?'<p>Follow the white outline.</p>':'<p>Nothing urgent. Move divisions, dig in, or end the turn.</p>')}
 else{const A=M.areas[sel],mine=s.owner[sel]==='UN',us=R.at(s,sel),ter={open:'Open ground',hills:'Hills',mountain:'Mountains'}[A.terrain];
  if(mine){const sm=R.supplyMap(s,'UN'),cut=!(sel in sm);
   h=`<h2>${A.name}</h2><p class="sub">${ter}${A.port?' · Port':''} · ${cut?'CUT OFF from supply':'In supply'}${s.dug[sel]?' · Dug in, level '+s.dug[sel]+' of 2':''}</p>`;
   if(us.length){h+=`<div class="row">${us.map(u=>unitBtn(u,picked.includes(u.id),'data-u')).join('')}</div>`;
    h+=picked.length?'<p class="lab">Tap an outlined area on the map to move there.</p>':'<p class="lab">Tap a division to move it.</p>';
    h+=`<p class="lab">If attacked here</p><div class="seg">${Object.entries(R.STANCES).map(([k,n])=>`<button data-s="${k}" aria-pressed="${s.stance[sel]===k}">${n}</button>`).join('')}</div><p class="lab">${TIP[s.stance[sel]]}</p><button data-dig ${us.some(u=>!u.acted)&&s.dug[sel]<2?'':'disabled'}>Dig in (uses one division's order)</button>`}
   else h+='<p>No troops here. The enemy can walk in.</p>'}
  else if(!us.length)h=`<h2>${A.name}</h2><p class="sub">${ter} · Enemy ground</p><p>No enemy troops seen. A division next to it can move in and take it.</p>`;
  else{const e=R.estimate(s,sel,'UN'),el=R.eligible(s,'UN',sel);const nx=near(sel);
   h=`<h2>Attack ${A.name}</h2><p class="sub">${ter}${s.dug[sel]?' · Dug in':''} · ${nx?`${e.n} enemy division${e.n>1?'s':''}, strength ${e.exact?'':'about '}${num(e.str)}`:'Enemy troops, strength unknown'}</p>`;
   if(!el.length)h+='<p>None of your ready divisions are next to this area.</p>';
   else{if(!join)join=el.map(u=>u.id);const ids=join.filter(i=>el.some(u=>u.id===i));const ops=R.options(s,'UN',sel,ids);
    h+=ops.map(o=>{const p=o.ok&&o.type!=='probe'?R.odds(s,'UN',sel,o.type,o.units):null;return`<button class="atk" data-k="${o.type}" aria-pressed="${kind===o.type}" ${o.ok?'':'disabled'}><b>${R.TYPES[o.type].name}</b><small>${o.ok?RISK[o.type]+(o.cost?` · ${o.cost} supply`:' · free'):o.why}</small><span class="num">${p===null?(o.ok?'Scout':''):Math.min(99,Math.round(p*100))+'%'}</span></button>`}).join('');
    h+=`<p class="lab">Who attacks (tap to leave one out)</p><div class="row">${el.map(u=>unitBtn(u,ids.includes(u.id),'data-j')).join('')}</div>`}}}
 if(sel){const e=h.indexOf('</p>')+4,tabs=`<div class="seg two"><button data-mode="ground" aria-pressed="${mode==='ground'}">Ground orders</button><button data-mode="air" aria-pressed="${mode==='air'}">Air missions (${s.air})</button></div>`;h=h.slice(0,e)+tabs+(mode==='air'?airPanel():h.slice(e))}
 p.innerHTML=h}
function drawFoot(){const o=kind&&sel&&R.options(s,'UN',sel,join||undefined).find(x=>x.type===kind&&x.ok);
 $('foot').innerHTML=s.over?'<button class="go" data-f="end">See the verdict</button>':o?`<button data-f="cancel">Cancel</button><button class="go" data-f="attack">${kind==='probe'?'Send the probe':'Order the attack'}</button>`:`${sel?'<button data-f="cancel">Back</button>':'<button data-f="reports">Reports</button>'}<button class="go" data-f="end">End turn</button>`}
function draw(){$('date').textContent=R.TURNS[s.turn-1];$('status').textContent=`Supply ${s.sp.UN} · Air ${s.air} · Standing ${Math.round(s.standing)} · Turn ${s.turn}/${R.LAST}`;drawMap();drawPanel();drawFoot();drawCoach()}
const clear=()=>{mode='ground';flash='';sel=null;picked=[];kind=null;join=null};

function tap(a){if(s.over)return;arrows=[];
 if(picked.length&&a!==sel){const ok=picked.every(id=>a in R.reach(s,id))&&R.at(s,a,'UN').length+picked.length<=R.STACK;if(ok){for(const id of picked)R.move(s,id,a);save();sel=a;picked=[];kind=join=null;return draw()}}
 sel=a===sel?null:a;picked=[];kind=join=null;$('panel').scrollTop=0;draw()}
function describe(r){const t=nm(r.target),w=R.TYPES[r.type].name,them=r.side==='KP';
 const end={held:them?'Your line held.':'The enemy held.',took:them?'You were pushed out.':'You took it.',broke:them?'Your line broke.':'The enemy line broke.',yielded:them?'Your troops fell back as ordered.':'They pulled out before the blow landed.',probe:'You know their exact strength for now.'}[r.outcome];
 return`<div class="rep ${r.side}"><b>${w} on ${t}</b>${end}${r.push?` Tanks drove on into ${nm(r.push)}.`:''}${r.gone?` ${r.gone} division${r.gone>1?'s':''} destroyed.`:''}${r.air?them?' Your planes covered the defenders.':' Your planes supported the attack.':''}<br><span>From ${list(r.from.map(nm))}. ${them?'You chose':'They chose'} to ${ {hold:'hold',delay:'delay',fall:'fall back',counter:'counterattack'}[r.stance]}. Losses: you ${(them?r.lossD:r.lossA).toFixed(1)}, them ${(them?r.lossA:r.lossD).toFixed(1)}.</span></div>`}
function modal(h){locked=false;$('card').innerHTML=h;$('modal').hidden=false;$('card').scrollTop=0;const b=$('card').querySelector('button');b&&b.focus({preventScroll:true})}
const shut=()=>{$('modal').hidden=true};
function brief(first){const rs=first?s.reports:s.lastEnemy||[];arrows=rs.flatMap(r=>r.from.map(f=>[f,r.target,r.side]));drawMap();
 modal(`<h2>${first?'The North attacks':R.TURNS[s.turn-1]}</h2>${first?'<p>Before dawn on June 25, 1950, North Korea crossed the 38th parallel. You command from Tokyo. American divisions are on the way, but the first one lands in July.</p>':''}${rs.length?rs.map(describe).join(''):'<p>The enemy made no attacks.</p>'}${!first&&s.news&&s.news.length?`<h3>Reinforcements</h3><ul>${s.news.map(n=>`<li>${esc(n.name)} at ${nm(n.area)}</li>`).join('')}</ul>`:''}${first?'':`<p><b>${s.air} air mission${s.air===1?'':'s'} this turn.</b>${s.rain?' Heavy rain has grounded two more.':''}</p>`}<div class="row"><button class="go" data-m="close">${first?'Take command':'Give orders'}</button></div>`)}
const V={better:['You did better than history','You kept Pusan, Masan, Taegu and Pohang, and more of the South than the real defenders held in mid-September 1950.'],matched:['You matched history','You held the Pusan Perimeter, much as the real defenders did in mid-September 1950.'],worse:['Pusan stands, barely','You kept Pusan but lost ground that the real defenders held: '],relieved:['You have been fired','Truman has relieved you of command. Someone else will finish this war.'],defeat:['Pusan has fallen','UN forces are driven from Korea. Washington relieves you of command.']};
function askNext(){if(tut)return;const id=R.pending(s)[0];if(!id){shut();draw();if(s.over)finish();return}
 const d=R.DEC[id];modal(`<p class="sub">Your decision, General</p><h2>${d.title}</h2><p>${d.text}</p>${d.choices.map((c,i)=>`<button class="choice" data-c="${id}:${i}"><b>${c.name}</b><span>${c.effect}</span></button>`).join('')}<p class="sub">Supply ${s.sp.UN} · Standing with Washington ${Math.round(s.standing)}</p>`);locked=true}
function answer(v){const[id,i]=v.split(':'),before=s.standing,r=R.decide(s,id,+i);if(!r)return askNext();save();draw();const ch=Math.round(s.standing-before);
 modal(`<h2>${R.DEC[id].choices[i].name}</h2><p>${esc(r.text)}</p>${ch?`<p><b>Standing ${ch>0?'up':'down'} ${Math.abs(ch)}, now ${Math.round(s.standing)}.</b></p>`:''}<h3>What really happened</h3><p>${r.real}</p><div class="row"><button class="go" data-m="next">Continue</button></div>`);locked=true}
let locked=false;
// ---------- the lesson: a tiny scripted battle, one tap at a time ----------
const LESSON=[
 {area:'taegu',say:'Blue is you, red is the enemy. The number is strength. Tap your troops at Taegu.',done:()=>sel==='taegu'},
 {q:'.unit',say:'This is one division. Each division gets one order a turn. Tap it.',done:()=>picked.length},
 {area:'kumchon',say:'The bright areas are where it can go. Tap Kumchon to move there.',done:()=>s.units.a.area==='kumchon'},
 {area:'chongju',say:'Good. Now attack. Tap the red counter at Chongju.',done:()=>sel==='chongju'},
 {q:'[data-k=flank]',say:'The percent is your chance to win. You have troops on two sides, so a flank beats a head-on attack. Tap Flank.',done:()=>kind==='flank'},
 {q:'[data-f=attack]',say:'Every attack costs supply and tires your troops. Give the order.',done:()=>s.owner.chongju==='UN'},
 {modal:1,say:'You took it. The report shows what the enemy chose and what it cost.',done:()=>$('modal').hidden},
 {area:'chongju',say:'Now defend. A big enemy force is at Suwon, about to hit you. Tap your troops at Chongju.',done:()=>sel==='chongju'},
 {q:'[data-s=delay]',say:'You are badly outnumbered. Tap Delay to give up ground slowly and save lives.',done:()=>s.stance.chongju==='delay'},
 {q:'[data-mode=air]',say:'You also have planes, a few missions each turn. Tap Air missions.',done:()=>mode==='air'},
 {q:'[data-air=cover]',say:'On enemy areas you can strike, scout or cut roads. Here, tap Cover the defenders.',done:()=>s.fx.cover.chongju},
 {q:'[data-f=end]',say:'Orders are done. End the turn and the enemy moves.',done:()=>s.turn===2}];
const step=()=>LESSON[tut.i]||{};
function lesson(){tut={i:0};clear();arrows=[];view='South';s=R.newGame(1,'normal');s.units={};s.reports=[];s.dug.chongju=2;for(const a in M.areas)s.owner[a]=['suwon','seoul','inchon','kaesong','uijongbu','chunchon','kangnung','wonju'].includes(a)||M.areas[a].y<570?'KP':'UN';
 const put=(id,name,side,nat,str,area)=>{s.units[id]={id,name,short:'',side,nat,str,max:9,q:1,arm:false,area,fat:0,acted:false,pinned:false}};
 put('a','ROK 2nd Division','UN','ROK',5,'taegu');put('b','US 24th Infantry Division','UN','US',6,'taejon');put('c','ROK 6th Division','UN','ROK',5,'chungju');
 put('x','KPA 15th Division','KP','KPA',9,'chongju');put('y','KPA 3rd Division','KP','KPA',9,'suwon');put('z','KPA 4th Division','KP','KPA',9,'suwon');s.owner.chongju='KP';s.stance.chongju='hold';s.sp.UN=9;s.air=1;shut();draw()}
function drawCoach(){const c=$('coach');c.hidden=!tut;document.querySelectorAll('.pulse').forEach(e=>e.classList.remove('pulse'));if(!tut)return;const t=step();
 c.innerHTML=`<p><small>Lesson, step ${tut.i+1} of ${LESSON.length}</small>${t.say||''}</p><button data-m="skip">Skip</button>`;const e=t.q&&document.querySelector(t.q);if(e){e.classList.add('pulse');e.scrollIntoView({block:'nearest'})}}
function lessonAttack(){for(let i=1;i<400;i++){const c=JSON.parse(JSON.stringify(s));c.rng=i;const r=R.attack(c,'UN','chongju','flank');if(r&&r.took&&!r.gone){s.rng=i;return}}}
function lessonEnd(){s.sp.KP=9;const r=R.attack(s,'KP','chongju','frontal');s.turn=2;arrows=[['suwon','chongju','KP']];clear();draw();
 modal(`<h2>That's the whole game</h2>${r?describe(r):''}<h3>Three rules of thumb</h3><ul><li><b>Outnumbered?</b> Delay or fall back. Troops you save now fight later.</li><li><b>Attacking?</b> Get on two sides first. Check the percent, but remember they might pull out.</li><li><b>Never leave Pusan empty.</b> Lose it and the war is over.</li></ul><p>In the real war you also face command decisions, and Washington is keeping score. If your standing hits 0, you're fired. Above 70 brings extra supply.</p><div class="row">${(o=>o&&!o.over)(R.load(store(KEY)))?'<button class="go" data-m="keep">Go to my saved game</button><button data-m="war">Start a new war</button>':'<button class="go" data-m="war">Start the war</button>'}</div>`);locked=true}
document.addEventListener('click',e=>{if(!tut||!$('modal').hidden)return;const t=step(),q=e.target;if(q.closest('#coach')||q.closest('#views'))return;
 const ok=t.area?q.closest(`[data-a=${t.area}]`):t.q&&q.closest(t.q);if(!ok){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('click',()=>{if(tut&&step().done&&step().done()){tut.i++;if(tut.i<LESSON.length)draw()}});
$('coach').addEventListener('click',e=>{if(e.target.closest('button'))leaveLesson()});
function leaveLesson(){tut=null;store(KEY+'-taught','1');clear();arrows=[];const old=R.load(store(KEY));if(old&&!old.over){s=old;shut();draw();askNext()}else start('normal')}
function welcome(has){modal(`<h2>Across the 38th</h2><p>June 1950. North Korea has invaded the South, and you are General MacArthur. Hold on to Pusan, the last port, until September.</p><div class="row"><button class="go" data-m="learn">Teach me to play</button></div><p class="sub">Twelve short steps, about two minutes.</p><div class="row"><button data-m="${has?'keep':'war'}">${has?'Go to my saved game':'Skip to the war'}</button></div>`);locked=true}
function finish(){const[t,b]=V[s.over];const lost=R.HIST.filter(a=>s.owner[a]!=='UN').map(nm);
 modal(`<h2>${t}</h2><p>${b}${s.over==='worse'?list(lost)+'.':''}</p><div class="big"><div><span class="num">${Object.values(s.owner).filter(x=>x==='UN').length}</span>areas held</div><div><span class="num">${Math.round(s.lost.UN)}</span>your losses</div><div><span class="num">${Math.round(s.lost.KP)}</span>enemy losses</div></div>${s.over==='defeat'||s.over==='relieved'?'':`<p>${s.inchon?'The landing force is ready for Inchon.':'You kept your best troops on the line, so there is no Inchon landing yet.'} Standing with Washington: ${Math.round(s.standing)}.</p>`}<p>Losses count strength points. This version ends here. Inchon comes next.</p>${pickNew()}<div class="row"><button data-m="close">Look at the map</button></div>`)}
const pickNew=()=>`<h3>New game</h3><div class="row">${Object.entries(R.DIFF).map(([k,d])=>`<button data-n="${k}" ${k==='normal'?'class="go"':''}>${d.name}</button>`).join('')}</div>`;
const HELP=`<h2>How to play</h2><div class="row"><button class="go" data-m="learn">Take the two-minute lesson</button></div><p>Hold Pusan. If it falls, you lose. Six turns, about two weeks each.</p><h3>Decisions and standing</h3><p>Most turns open with command decisions. Each choice shows what it does before you pick. Standing is how much Washington trusts you. At 0 you are fired. At 70 or more you get 2 extra supply a turn, and below 40 you get 2 less.</p>
<h3>Your turn</h3><ul><li><b>Move:</b> tap a blue counter, tap a division, then tap an outlined area. Rail is fastest, mountain tracks are slow.</li><li><b>Attack:</b> tap a red counter next to your troops, pick how, then give the order.</li><li><b>Dig in:</b> 15% stronger per level, up to two. Lost if the area changes hands.</li><li><b>Rest:</b> a division with no order recovers faster.</li></ul><p>Each division gets one order a turn. An area holds four divisions.</p>
<h3>Air missions</h3><p>You get 3 to 5 a turn, and rain can ground two. Tap any area, then <b>Air missions</b>. Unused missions don't carry over.</p><ul><li><b>Strike:</b> weakens troops. Strong on open ground, weak in mountains or against dug-in troops. Twice per area at most.</li><li><b>Support:</b> your attack there hits 30% harder this turn.</li><li><b>Cover:</b> your troops there defend 40% better. Wasted if nobody attacks.</li><li><b>Cut roads and rail:</b> slows enemy moves and supply through that area on their next turn.</li><li><b>Scout:</b> shows exact strength.</li></ul><p>Planes never take ground.</p><h3>How to attack</h3><ul><li><b>Frontal:</b> always possible, bloody, and pins them so they can't act next turn.</li><li><b>Flank:</b> from two areas. Great against troops that hold, poor if they fall back or sit in mountains.</li><li><b>Encirclement:</b> you must hold every area around them. If they break, they are gone.</li><li><b>Armored breakthrough:</b> tanks, with a road, not in mountains.</li><li><b>Prepared assault:</b> double supply for fewer losses. Wasted on troops that fall back.</li><li><b>Probe:</b> one division learns their exact strength.</li></ul>
<h3>How to defend</h3><ul><li><b>Hold</b> on good ground. Weak to flanks and encirclement.</li><li><b>Delay</b> to save lives when outnumbered.</li><li><b>Fall back</b> when you can't win. You lose the area but keep the division.</li><li><b>Counterattack</b> when you expect a head-on attack.</li></ul>
<h3>Reading the map</h3><p>Numbers are strength, dots are divisions. A ~ means an estimate that can be off by about 30%. A white outline means someone there can still take orders. The percentage on an attack is your chance to take the area, not knowing what the enemy has chosen.</p>
<h3>Questions</h3><p><b>Why did my division shrink?</b> If it can't trace a path through your land to a port you hold, it fights at half strength and withers.</p><p><b>Why is the enemy slowing down?</b> Their supply comes from Pyongyang and Wonsan. The further south they go, the weaker they fight.</p><p><b>Where are Inchon, crossing the 38th and China?</b> They come in the next versions.</p>`;
function menu(){modal(`<h2>Across the 38th</h2><p>Version ${VER}: Invasion to Pusan. Difficulty: ${R.DIFF[s.diff].name}. Your game saves by itself on this device.</p><div class="row"><button data-m="help">How to play</button><button data-m="save">Move a save</button></div>${pickNew()}<p class="sub">Starting a new game replaces this one. Unit strengths are game ratings, not history.</p><div class="row"><button class="go" data-m="close">Back to the war</button></div>`)}
function start(d){shut();s=R.newGame((Date.now()^(Math.random()*1e9))|0,d);clear();view='South';tut=null;save();draw();brief(true)}

$('map').addEventListener('click',e=>{const p=e.target.closest('[data-a]');if(p)tap(p.dataset.a);else if(sel){clear();draw()}});
$('map').addEventListener('keydown',e=>{const p=e.target.closest('[data-a]');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();tap(p.dataset.a)}});
$('views').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){view=b.dataset.v;drawMap()}});
$('menu').addEventListener('click',menu);
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.t){tap(d.t);if(d.tm){mode='air';draw()}return}if(d.mode){mode=d.mode;flash='';kind=null;picked=[];$('panel').scrollTop=0;return draw()}if(d.air){const f=R.fly(s,sel,d.air);if(f){flash=f.text;save();if(!R.at(s,sel).length)join=null}$('panel').scrollTop=0;return draw()}
 if(d.u)picked=picked.includes(d.u)?picked.filter(x=>x!==d.u):[...picked,d.u];
 else if(d.j){join=join.includes(d.j)?join.filter(x=>x!==d.j):[...join,d.j]}
 else if(d.s){R.setStance(s,sel,d.s);save()}else if('dig'in d){R.dig(s,sel);picked=[];save()}else if(d.k)kind=kind===d.k?null:d.k;
 const y=$('panel').scrollTop;draw();$('panel').scrollTop=y});
$('foot').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const f=b.dataset.f;
 if(f==='cancel'){if(kind)kind=null;else clear();draw()}
 else if(f==='reports')brief(s.turn===1&&!s.lastEnemy);
 else if(f==='attack'){if(tut)lessonAttack();const r=R.attack(s,'UN',sel,kind,join||undefined);if(!r)return draw();save();clear();arrows=r.from.map(x=>[x,r.target,'UN']);draw();modal(`<h2>${r.took?'Ground taken':r.outcome==='probe'?'Probe report':'Attack stopped'}</h2>${describe(r)}<div class="row"><button class="go" data-m="close">Continue</button></div>`)}
 else if(f==='end'){if(tut)return lessonEnd();if(s.over)return finish();R.endTurn(s);save();clear();if(s.over){arrows=(s.lastEnemy||[]).flatMap(r=>r.from.map(x=>[x,r.target,r.side]));draw();finish()}else{brief(false);draw()}}});
$('modal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target===$('modal')&&!s.over&&!locked&&!tut){shut();askNext()}return}const d=b.dataset;if(d.c)return answer(d.c);if(d.m==='next')return askNext();if(d.m==='learn')return lesson();if(d.m==='keep')return leaveLesson();if(d.m==='war'){store(KEY+'-taught','1');return start('normal')}
 if(d.n){shut();start(d.n)}else if(d.m==='close'){shut();if(!s.over)askNext()}else if(d.m==='help')modal(HELP+'<div class="row"><button class="go" data-m="close">Back to the war</button></div>');
 else if(d.m==='save'){modal('<h2>Move a save</h2><p>Copy this text to another device, or paste one here and load it.</p><textarea id="sv" aria-label="Save text"></textarea><p id="svmsg"></p><div class="row"><button data-m="load">Load pasted save</button><button class="go" data-m="close">Done</button></div>');$('sv').value=JSON.stringify(s)}
 else if(d.m==='load'){const n=R.load($('sv').value);if(n){s=n;clear();arrows=[];save();shut();draw()}else $('svmsg').textContent="That text isn't a save from this version. Your game is unchanged."}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').hidden&&!locked&&!tut){shut();askNext()}});

s=R.load(store(KEY));const has=!!s;if(!s)s=R.newGame(77,'normal');draw();if(!store(KEY+'-taught'))welcome(has&&!s.over);else if(s.over)finish();else if(has)askNext();else start('normal');
if(/github\.io$/.test(location.hostname)&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
