// The briefing's record of what End turn changed.
const test=require('node:test'),A=require('node:assert');const R=require('../js/rules.js');
// All yours, with one enemy division far away in the north so End turn has something to do.
const blank=()=>{const s=R.newGame(5,'normal');s.units={};s.reports=[];for(const a in R.MAP.areas){s.owner[a]='UN';s.stance[a]='hold';s.dug[a]=0}s.sp={UN:5,KP:20};return s};
let n=0;const put=(s,side,area,str=8,x={})=>{const id='g'+n++;s.units[id]={id,name:id,short:'1',side,nat:side==='UN'?'US':'KPA',str,max:10,q:1,arm:false,area,fat:0,acted:false,pinned:false,...x};if(side==='KP')s.owner[area]='KP';return id};
const change=(s,a)=>s.ground.areas.find(x=>x[0]===a);
const block=s=>{for(const a of['pyongyang','sariwon','kaesong','haeju'])s.owner[a]='KP'};

test('ground record: an empty area the enemy walks into',()=>{const s=blank();block(s);put(s,'KP','kaesong');R.endTurn(s);const got=s.ground.areas.filter(x=>x[1]==='KP'&&x[2]==='walk');A.ok(got.length,JSON.stringify(s.ground));A.equal(s.reports.length,0)});
test('ground record: an area taken in an attack',()=>{let found=false;for(let seed=1;seed<40&&!found;seed++){const s=blank();s.rng=seed;block(s);for(let i=0;i<3;i++)put(s,'KP','kaesong',10);put(s,'UN','seoul',1.5);R.endTurn(s);const r=s.lastEnemy.find(r=>r.target==='seoul'&&r.took);if(r&&s.owner.seoul==='KP'){A.deepEqual(change(s,'seoul'),['seoul','KP','attack']);found=true}}A.ok(found)});
test('ground record: an empty area surrounded by the other side',()=>{const s=blank();s.owner.kwangju='KP';put(s,'KP','pyongyang',8,{fixed:true});R.endTurn(s);A.deepEqual(change(s,'kwangju'),['kwangju','UN','cut'])});
test('ground record: ground that changes and changes back is left out',()=>{const s=blank();s.turn=7;put(s,'KP','pyongyang',8,{fixed:true});s.owner.pyongyang='KP';const was=s.owner.kwangju;R.endTurn(s);A.equal(s.owner.kwangju,was);A.equal(change(s,'kwangju'),undefined);A.equal(s.rec,undefined)});
test('ground record: supply received and the new total',()=>{const s=blank();put(s,'KP','pyongyang',8,{fixed:true});R.endTurn(s);A.equal(s.ground.total,s.sp.UN);A.equal(s.ground.sp,s.sp.UN-5)});
test('ground record: survives a save, and old saves without it load',()=>{const s=R.newGame(3,'normal');R.endTurn(s);A.deepEqual(R.load(JSON.stringify(s)).ground,s.ground);delete s.ground;const l=R.load(JSON.stringify(s));A.ok(l);R.endTurn(l);A.ok(l.ground)});
test('attack price: uses no luck and does not move with the true strength behind the same estimate',()=>{const s=blank();const k=put(s,'KP','taejon',9);const u=put(s,'UN','kumchon',9);const before=JSON.stringify(s),p=R.price(s,'UN','taejon','frontal',[u]);A.ok(p>0&&p<9);A.equal(JSON.stringify(s),before);const est=R.estimate(s,'taejon','UN').str;s.units[k].str=4.5;const q=R.price(s,'UN','taejon','frontal',[u]);A.ok(Math.abs(R.estimate(s,'taejon','UN').str-est/2)<1e-9);A.ok(q<p)});
