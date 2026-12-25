{ // Screens. All rules live in rules.js.
// KEY keeps its first name so games saved before the rename still load.
const R=Rules,M=R.MAP,$=q=>document.getElementById(q),KEY='relieved-of-command',VER='0.1';
const VIEW={Pusan:[205,640,250,215],South:[118,470,360,415],'38th':[60,380,420,330],North:[20,5,520,460],All:[20,5,520,885]};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let s=null,view='South',sel=null,picked=[],kind=null,join=null,arrows=[];
const store=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const save=()=>store(KEY,JSON.stringify(s));
const nm=a=>M.areas[a].name,num=x=>Math.max(1,Math.round(x)),list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const word=p=>p>=.85?'Very good':p>=.65?'Good':p>=.45?'Even':p>=.25?'Poor':'Bad';
const near=a=>R.NB[a].some(n=>R.at(s,n[0],'UN').length);

function drawMap(){
 const v=VIEW[view],svg=$('map');svg.setAttribute('viewBox',v.join(' '));
 const can=picked.length?picked.map(id=>Object.keys(R.reach(s,id))).reduce((a,b)=>a.filter(x=>b.includes(x))).filter(a=>R.at(s,a,'UN').length+picked.length<=R.STACK):[];
 let h='<defs><pattern id="mt" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M2 10l4-7 4 7M10 5l2-3 3 4" fill="none" stroke="#5d5334" stroke-opacity=".42" stroke-width="1.2"/></pattern><pattern id="hi" width="18" height="12" patternUnits="userSpaceOnUse"><path d="M2 8q4-5 8 0" fill="none" stroke="#5d5334" stroke-opacity=".34" stroke-width="1.2"/></pattern><marker id="aK" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#a32018"/></marker><marker id="aU" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#1b4b9b"/></marker></defs>';
 h+=`<path d="${M.coast}" fill="none" stroke="#8fc0ae" stroke-opacity=".35" stroke-width="9"/>`;
 for(const a in M.areas){const A=M.areas[a];h+=`<path class="area ${s.owner[a]}a" d="${A.d}" data-a="${a}" tabindex="0" role="button" aria-label="${A.name}, ${s.owner[a]==='UN'?'yours':'enemy'}"/>`;if(A.terrain!=='open')h+=`<path d="${A.d}" fill="url(#${A.terrain==='mountain'?'mt':'hi'})" pointer-events="none"/>`}
 for(const k in M.links){const[a,b]=k.split('-').map(i=>M.areas[i]);h+=`<path class="lnk ${M.links[k]}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`}
 h+=`<path d="${M.parallel}" fill="none" stroke="#23231a" stroke-width="2" stroke-dasharray="10 6" pointer-events="none"/>`;
 for(const a of can)h+=`<path class="area hl" fill="#ffffff66" d="${M.areas[a].d}" data-a="${a}"/>`;
 if(sel)h+=`<path class="sel" fill="none" pointer-events="none" d="${M.areas[sel].d}"/>`;
 for(const[f,t,side]of arrows){const a=M.areas[f],b=M.areas[t],mx=(a.x+b.x)/2+(b.y-a.y)*.15,my=(a.y+b.y)/2-(b.x-a.x)*.15,ex=b.x+(mx-b.x)*.25,ey=b.y+(my-b.y)*.25;h+=`<path class="arrow" d="M${a.x} ${a.y}Q${mx} ${my} ${ex} ${ey}" stroke="${side==='UN'?'#1b4b9b':'#a32018'}" marker-end="url(#a${side[0]})"/>`}
 for(const a in M.areas){const A=M.areas[a],us=R.at(s,a);h+=`<text class="t" x="${A.x}" y="${A.y+(us.length?24:4)}">${A.name}</text>`;if(A.port){const w=A.x-A.name.length*3.1-9,y=A.y+(us.length?20:0);h+=`<path d="M${w} ${y-4}v9M${w-3} ${y-2}h6M${w-5} ${y+1}q1 5 5 5q4 0 5-5" fill="none" stroke="#0c3f8f" stroke-width="1.6" pointer-events="none"/>`}
  if(us.length){const side=us[0].side,e=side==='KP'?R.estimate(s,a,'UN'):null,t=side==='UN'?num(us.reduce((x,u)=>x+u.str,0)):near(a)?(e.exact?'':'~')+num(e.str):'?';
   const fresh=side==='UN'&&us.some(u=>!u.acted);
   h+=`<g class="chip" transform="translate(${A.x} ${A.y-2})">`+(side==='UN'?`<rect x="-18" y="-13" width="36" height="25" rx="3" fill="#1b4b9b" stroke="${fresh?'#fff':'#0c234c'}" stroke-width="2"/>`:'<path d="M-13-13H13L20-.5 13 12H-13L-20-.5Z" fill="#a32018" stroke="#4d0d09" stroke-width="2"/>')+`<text y="4">${t}</text>`;
   for(let i=0;i<us.length;i++)h+=`<circle cx="${(i-(us.length-1)/2)*6}" cy="8.3" r="1.7" fill="#fff"/>`;h+='</g>'}}
 svg.innerHTML=h;
 $('views').innerHTML=Object.keys(VIEW).map(k=>`<button data-v="${k}" aria-pressed="${k===view}">${k}</button>`).join('')}

function unitBtn(u,on,act){const st=u.acted?'Order used':u.fat>=3?'Exhausted':u.fat>=1.5?'Tired':'Ready';return`<button class="unit" ${act}="${u.id}" aria-pressed="${on}" ${u.acted||s.over?'disabled':''}><b>${esc(u.name)}</b><span>Strength ${num(u.str)}${u.arm?', tanks':''} · ${st}</span></button>`}
const TIP={hold:'Stand and fight. Best on good ground, but weak to flanks.',delay:'Trade ground for time and lives.',fall:'Pull out if attacked. Light losses, but you lose the area.',counter:'Hit back. Strong against a head-on attack, costly for both.'};
const RISK={frontal:'Heavy losses, but pins them in place',flank:'Hits from two sides. Wasted if they pull out',encircle:'No escape: they are destroyed if they break',armor:'A win can carry tanks one area further',prep:'Double supply, lighter losses',probe:'One division finds out how strong they are'};
function drawPanel(){const p=$('panel');let h='';
 if(!sel){const n=Object.values(s.units).filter(u=>u.side==='UN'&&!u.acted).length;
  h=`<h2>${s.turn<3?'Slow them down':'Hold the line'}</h2><p class="sub">${n} of your divisions ${n===1?'is':'are'} waiting for orders (white outline).</p><p>Tap a <b>blue</b> counter to move or dig in. Tap a <b>red</b> one next to you to attack it. Keep Pusan, Masan, Taegu and Pohang through September 15 to match history.</p>`}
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
    h+=ops.map(o=>{const p=o.ok&&o.type!=='probe'?R.odds(s,'UN',sel,o.type,o.units):null;return`<button class="atk" data-k="${o.type}" aria-pressed="${kind===o.type}" ${o.ok?'':'disabled'}><b>${R.TYPES[o.type].name}</b><small>${o.ok?RISK[o.type]+(o.cost?` · ${o.cost} supply`:' · free'):o.why}</small><span class="num">${p===null?(o.ok?'Scout':''):Math.round(p*100)+'%'}</span></button>`}).join('');
    h+=`<p class="lab">Who attacks (tap to leave one out)</p><div class="row">${el.map(u=>unitBtn(u,ids.includes(u.id),'data-j')).join('')}</div>`}}}
 p.innerHTML=h}
function drawFoot(){const o=kind&&sel&&R.options(s,'UN',sel,join||undefined).find(x=>x.type===kind&&x.ok);
 $('foot').innerHTML=s.over?'<button class="go" data-f="end">See the verdict</button>':o?`<button data-f="cancel">Cancel</button><button class="go" data-f="attack">${kind==='probe'?'Send the probe':'Order the attack'}</button>`:`${sel?'<button data-f="cancel">Back</button>':'<button data-f="reports">Reports</button>'}<button class="go" data-f="end">End turn</button>`}
function draw(){$('date').textContent=R.TURNS[s.turn-1];$('status').textContent=`Supply ${s.sp.UN} · Turn ${s.turn} of ${R.LAST} · ${R.DIFF[s.diff].name}`;drawMap();drawPanel();drawFoot()}
const clear=()=>{sel=null;picked=[];kind=null;join=null};

function tap(a){if(s.over)return;arrows=[];
 if(picked.length&&a!==sel){const ok=picked.every(id=>a in R.reach(s,id))&&R.at(s,a,'UN').length+picked.length<=R.STACK;if(ok){for(const id of picked)R.move(s,id,a);save();sel=a;picked=[];kind=join=null;return draw()}}
 sel=a===sel?null:a;picked=[];kind=join=null;$('panel').scrollTop=0;draw()}
function describe(r){const t=nm(r.target),w=R.TYPES[r.type].name,them=r.side==='KP';
 const end={held:them?'Your line held.':'The enemy held.',took:them?'You were pushed out.':'You took it.',broke:them?'Your line broke.':'The enemy line broke.',yielded:them?'Your troops fell back as ordered.':'They pulled out before the blow landed.',probe:'You know their exact strength for now.'}[r.outcome];
 return`<div class="rep ${r.side}"><b>${w} on ${t}</b>${end}${r.push?` Tanks drove on into ${nm(r.push)}.`:''}${r.gone?` ${r.gone} division${r.gone>1?'s':''} destroyed.`:''}<br><span>From ${list(r.from.map(nm))}. ${them?'You chose':'They chose'} to ${ {hold:'hold',delay:'delay',fall:'fall back',counter:'counterattack'}[r.stance]}. Losses: you ${(them?r.lossD:r.lossA).toFixed(1)}, them ${(them?r.lossA:r.lossD).toFixed(1)}.</span></div>`}
function modal(h){$('card').innerHTML=h;$('modal').hidden=false;$('card').scrollTop=0;const b=$('card').querySelector('button');b&&b.focus({preventScroll:true})}
const shut=()=>{$('modal').hidden=true};
function brief(first){const rs=first?s.reports:s.lastEnemy||[];arrows=rs.flatMap(r=>r.from.map(f=>[f,r.target,r.side]));
 modal(`<h2>${first?'The North attacks':R.TURNS[s.turn-1]}</h2>${first?'<p>Before dawn on June 25, 1950, North Korea crossed the 38th parallel. You command from Tokyo. American divisions are on the way, but the first one lands in July.</p>':''}${rs.length?rs.map(describe).join(''):'<p>The enemy made no attacks.</p>'}${!first&&s.news&&s.news.length?`<h3>Reinforcements</h3><ul>${s.news.map(n=>`<li>${esc(n.name)} at ${nm(n.area)}</li>`).join('')}</ul>`:''}<div class="row"><button class="go" data-m="close">${first?'Take command':'Give orders'}</button></div>`)}
const V={better:['You did better than history','You kept Pusan, Masan, Taegu and Pohang, and more of the South than the real defenders held in mid-September 1950.'],matched:['You matched history','You held the Pusan Perimeter, much as the real defenders did in mid-September 1950.'],worse:['Pusan stands, barely','You kept Pusan but lost ground that the real defenders held: '],defeat:['Pusan has fallen','UN forces are driven from Korea. Washington relieves you of command.']};
function finish(){const[t,b]=V[s.over];const lost=R.HIST.filter(a=>s.owner[a]!=='UN').map(nm);
 modal(`<h2>${t}</h2><p>${b}${s.over==='worse'?list(lost)+'.':''}</p><div class="big"><div><span class="num">${Object.values(s.owner).filter(x=>x==='UN').length}</span>areas held</div><div><span class="num">${Math.round(s.lost.UN)}</span>your losses</div><div><span class="num">${Math.round(s.lost.KP)}</span>enemy losses</div></div><p>Losses count strength points. This version ends here. Inchon comes next.</p>${pickNew()}<div class="row"><button data-m="close">Look at the map</button></div>`)}
const pickNew=()=>`<h3>New game</h3><div class="row">${Object.entries(R.DIFF).map(([k,d])=>`<button data-n="${k}" ${k==='normal'?'class="go"':''}>${d.name}</button>`).join('')}</div>`;
const HELP=`<h2>How to play</h2><p>Hold Pusan. If it falls, you lose. Six turns, about two weeks each.</p>
<h3>Your turn</h3><ul><li><b>Move:</b> tap a blue counter, tap a division, then tap an outlined area. Rail is fastest, mountain tracks are slow.</li><li><b>Attack:</b> tap a red counter next to your troops, pick how, then give the order.</li><li><b>Dig in:</b> 15% stronger per level, up to two. Lost if the area changes hands.</li><li><b>Rest:</b> a division with no order recovers faster.</li></ul><p>Each division gets one order a turn. An area holds four divisions.</p>
<h3>How to attack</h3><ul><li><b>Frontal:</b> always possible, bloody, and pins them so they can't act next turn.</li><li><b>Flank:</b> from two areas. Great against troops that hold, poor if they fall back or sit in mountains.</li><li><b>Encirclement:</b> you must hold every area around them. If they break, they are gone.</li><li><b>Armored breakthrough:</b> tanks, with a road, not in mountains.</li><li><b>Prepared assault:</b> double supply for fewer losses. Wasted on troops that fall back.</li><li><b>Probe:</b> one division learns their exact strength.</li></ul>
<h3>How to defend</h3><ul><li><b>Hold</b> on good ground. Weak to flanks and encirclement.</li><li><b>Delay</b> to save lives when outnumbered.</li><li><b>Fall back</b> when you can't win. You lose the area but keep the division.</li><li><b>Counterattack</b> when you expect a head-on attack.</li></ul>
<h3>Reading the map</h3><p>Numbers are strength, dots are divisions. A ~ means an estimate that can be off by about 30%. A white outline means someone there can still take orders. The percentage on an attack is your chance to take the area, not knowing what the enemy has chosen.</p>
<h3>Questions</h3><p><b>Why did my division shrink?</b> If it can't trace a path through your land to a port you hold, it fights at half strength and withers.</p><p><b>Why is the enemy slowing down?</b> Their supply comes from Pyongyang and Wonsan. The further south they go, the weaker they fight.</p><p><b>Where are Inchon, air power, Washington and China?</b> They come in the next versions.</p>`;
function menu(){modal(`<h2>Across the 38th</h2><p>Version ${VER}: Invasion to Pusan. Your game saves by itself on this device.</p><div class="row"><button data-m="help">How to play</button><button data-m="save">Move a save</button></div>${pickNew()}<p class="sub">Starting a new game replaces this one. Unit strengths are game ratings, not history.</p><div class="row"><button class="go" data-m="close">Back to the war</button></div>`)}
function start(d){s=R.newGame((Date.now()^(Math.random()*1e9))|0,d);clear();view='South';save();draw();brief(true)}

$('map').addEventListener('click',e=>{const p=e.target.closest('[data-a]');if(p)tap(p.dataset.a);else if(sel){clear();draw()}});
$('map').addEventListener('keydown',e=>{const p=e.target.closest('[data-a]');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();tap(p.dataset.a)}});
$('views').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b){view=b.dataset.v;drawMap()}});
$('menu').addEventListener('click',menu);
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.u)picked=picked.includes(d.u)?picked.filter(x=>x!==d.u):[...picked,d.u];
 else if(d.j){join=join.includes(d.j)?join.filter(x=>x!==d.j):[...join,d.j]}
 else if(d.s){R.setStance(s,sel,d.s);save()}else if('dig'in d){R.dig(s,sel);picked=[];save()}else if(d.k)kind=kind===d.k?null:d.k;
 const y=$('panel').scrollTop;draw();$('panel').scrollTop=y});
$('foot').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const f=b.dataset.f;
 if(f==='cancel'){if(kind)kind=null;else clear();draw()}
 else if(f==='reports')brief(s.turn===1&&!s.lastEnemy);
 else if(f==='attack'){const r=R.attack(s,'UN',sel,kind,join||undefined);if(!r)return draw();save();clear();arrows=r.from.map(x=>[x,r.target,'UN']);draw();modal(`<h2>${r.took?'Ground taken':r.outcome==='probe'?'Probe report':'Attack stopped'}</h2>${describe(r)}<div class="row"><button class="go" data-m="close">Continue</button></div>`)}
 else if(f==='end'){if(s.over)return finish();R.endTurn(s);save();clear();if(s.over){arrows=(s.lastEnemy||[]).flatMap(r=>r.from.map(x=>[x,r.target,r.side]));draw();finish()}else{brief(false);draw()}}});
$('modal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target===$('modal')&&!s.over)shut();return}const d=b.dataset;
 if(d.n){shut();start(d.n)}else if(d.m==='close')shut();else if(d.m==='help')modal(HELP+'<div class="row"><button class="go" data-m="close">Back to the war</button></div>');
 else if(d.m==='save'){modal('<h2>Move a save</h2><p>Copy this text to another device, or paste one here and load it.</p><textarea id="sv" aria-label="Save text"></textarea><p id="svmsg"></p><div class="row"><button data-m="load">Load pasted save</button><button class="go" data-m="close">Done</button></div>');$('sv').value=JSON.stringify(s)}
 else if(d.m==='load'){const n=R.load($('sv').value);if(n){s=n;clear();arrows=[];save();shut();draw()}else $('svmsg').textContent="That text isn't a save from this version. Your game is unchanged."}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').hidden)shut()});

s=R.load(store(KEY));if(s){draw();if(s.over)finish()}else start('normal');
if(/github\.io$/.test(location.hostname)&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
