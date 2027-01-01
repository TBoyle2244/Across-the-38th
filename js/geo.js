// The look of the Army map: relief, rivers, neighbors and labels. Nothing here is read by the rules or catches a tap.
(function(g){const M=g.MAP;
// Must match P in tools/build-map.cjs, fisheye and all, or rivers and ranges drift off the coast and towns.
const P=([lon,lat])=>{let x=lon*.79-126.95*.79,y=lat-37.7,r=Math.hypot(x,y);if(r&&r<2.3){const k=(2.15*r/(1+1.15*r/2.3))/r;x*=k;y*=k}return[(x+2.35)*100,(5.45-y)*100]};
const d=pts=>'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L');
// A fixed table, not Math.sin per call: the relief asks millions of times and a phone would stall.
const TABLE=Float32Array.from({length:65536},(_,i)=>{const n=Math.sin(i*127.1)*43758.5453;return n-Math.floor(n)}),hash=(x,y)=>TABLE[(y&255)<<8|x&255];
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b};
// A smooth curve with small bends through surveyed points, worked in lon/lat so the fisheye applies to every step.
const course=pts=>{const out=[];for(let i=0;i<pts.length-1;i++){const a=pts[i-1]||pts[i],b=pts[i],c=pts[i+1],e=pts[i+2]||c;
 for(let k=0;k<8;k++){const t=k/8,q=[0,1].map(n=>.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-e[n])*t*t+(3*b[n]-a[n]-3*c[n]+e[n])*t*t*t)+(k?(noise(i*9+k*.7,n*5+b[0])-.5)*.035:0));out.push(P(q))}}
 out.push(P(pts[pts.length-1]));return out};
const pairs=s=>s.split(' ').map(p=>p.split(',').map(Number));
// The Yalu and Tumen are the northern edge of the coastline outline, between their two mouths.
const ring=M.coast.match(/-?[\d.]+ -?[\d.]+/g).map(p=>p.split(' ').map(Number));
const nearest=q=>{const[x,y]=P(q);return ring.reduce((b,p,i)=>Math.hypot(p[0]-x,p[1]-y)<Math.hypot(ring[b][0]-x,ring[b][1]-y)?i:b,0)};
const from=nearest([124.35,39.95]),to=nearest([130.7,42.29]),cut=(a,b)=>a<=b?ring.slice(a,b+1):ring.slice(a).concat(ring.slice(0,b+1));
const one=cut(from,to),two=cut(to,from).reverse(),south=r=>Math.max(...r.map(p=>p[1])),border=south(one)<south(two)?one:two;
const china=d(border.concat(pairs('130.9,42.55 131.9,43.1 134,42.8 137,46 115,46 115,39 121.2,38.75 122.2,39.35 123.3,39.7 124.1,39.85').map(P)))+'Z';
const RIVERS=[
 [2.4,'128.75,37.28 128.66,37.4 128.46,37.18 128.36,36.99 128.1,37.02 127.9,36.98 127.78,37.14 127.64,37.3 127.48,37.48 127.3,37.53 127.1,37.54 126.98,37.51 126.86,37.58 126.74,37.68 126.66,37.76 126.5,37.76 126.3,37.7'], // Han
 [1.8,'128.05,38.4 127.9,38.15 127.76,38.08 127.7,37.9 127.66,37.76 127.5,37.66 127.34,37.54'], // North Han
 [2,'127.18,38.8 127.08,38.5 127.08,38.28 126.94,38.1 126.93,37.99 126.78,37.9 126.66,37.76'], // Imjin
 [2.4,'127.55,35.75 127.68,36.08 127.76,36.28 127.54,36.38 127.4,36.47 127.14,36.47 126.95,36.38 126.92,36.24 126.88,36.1 126.72,36.01 126.45,35.97'], // Kum
 [2.6,'129.02,37.05 128.92,36.75 128.72,36.56 128.45,36.55 128.26,36.42 128.34,36.22 128.4,36.0 128.44,35.83 128.37,35.66 128.46,35.44 128.62,35.38 128.82,35.4 128.96,35.28 128.94,35.0'], // Naktong
 [1.4,'127.85,35.5 127.95,35.25 128.1,35.18 128.3,35.33 128.46,35.44'], // Nam
 [2.6,'126.75,39.95 126.45,39.8 126.25,39.72 126.1,39.52 125.92,39.4 125.94,39.2 125.76,39.02 125.64,38.9 125.55,38.74 125.35,38.69 125.0,38.62'], // Taedong
 [2.4,'126.7,40.45 126.32,40.2 126.14,40.0 126.02,39.84 125.84,39.74 125.66,39.65 125.46,39.6 125.3,39.5 125.1,39.42']] // Chongchon
 .map(([w,s])=>[w,course(pairs(s))]);
// Ridge lines: [height, half-width on the map, points]
const RANGES=[
 [.95,30,'127.35,39.05 127.8,38.8 128.1,38.55 128.35,38.22 128.47,38.0 128.62,37.75 128.85,37.42 128.98,37.1'], // Taebaek
 [.55,19,'128.98,37.1 129.15,36.65 129.18,36.15 129.08,35.6'],
 [.9,26,'128.95,37.08 128.5,36.93 128.08,36.74 127.9,36.4 127.86,36.0 127.68,35.68 127.72,35.34'], // Sobaek
 [.5,16,'127.86,36.05 127.35,36.0 127.08,35.6 126.85,35.35'],
 [.48,19,'128.5,37.75 128.05,37.45 127.55,37.1 127.15,36.75 126.72,36.45'],
 [.6,17,'128.15,38.45 127.65,38.08 127.32,37.85 127.1,37.68'],
 [.6,20,'127.4,39.1 126.95,38.8 126.65,38.3'],
 [.32,16,'125.2,38.15 125.75,38.3 126.3,38.5'],
 [1,44,'127.1,41.45 126.95,40.75 126.9,40.2 127.0,39.7 127.3,39.2'], // Nangnim
 [.75,26,'126.95,40.45 126.35,40.02 125.9,39.75'],
 [.65,28,'126.85,41.15 126.0,40.72 125.15,40.3'],
 [.9,42,'127.2,40.35 128.0,40.65 128.6,41.1 129.15,41.55 129.5,42.05'], // Hamgyong
 [.95,32,'128.08,42.0 128.45,41.35 128.9,40.85'],
 [.65,26,'126.95,40.5 127.8,40.35']];
const text=(c,x,y,t,rot)=>`<text class="${c}" x="${x.toFixed(1)}" y="${y.toFixed(1)}"${rot?` transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})"`:''}>${t}</text>`;
const at=(c,lon,lat,t,rot)=>text(c,...P([lon,lat]),t,rot);

// Relief is painted once into a picture: shaded ridges, brown height tint and contour lines.
function relief(){
 const S=1.6,xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),W=Math.ceil((Math.max(...xs)-x0)*S),H=Math.ceil((Math.max(...ys)-y0)*S);
 const canvas=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},c=canvas(),x=c.getContext('2d',{willReadFrequently:true});
 // The areas the rules call mountain or hills stay rough even away from a named range.
 x.setTransform(S,0,0,S,-x0*S,-y0*S);x.fillStyle='#000';x.fillRect(x0,y0,W/S,H/S);
 for(const a in M.areas){const t=M.areas[a].terrain;x.fillStyle=t==='mountain'?'#fff':t==='hills'?'#777':'#000';x.fill(new Path2D(M.areas[a].d))}
 const px=x.getImageData(0,0,W,H).data,base=new Float32Array(W*H),tmp=new Float32Array(W*H);
 for(let i=0;i<W*H;i++)base[i]=px[i*4]/255;
 const blur=(a,b,n,len,step,line)=>{for(let l=0;l<n;l++){const o=l*line;let t=0;for(let k=-12;k<=12;k++)t+=a[o+Math.max(0,Math.min(len-1,k))*step];for(let k=0;k<len;k++){b[o+k*step]=t/25;t+=a[o+Math.min(len-1,k+13)*step]-a[o+Math.max(0,k-12)*step]}}};
 blur(base,tmp,H,W,1,W);blur(tmp,base,W,H,W,1);
 const ridge=new Float32Array(W*H);
 for(const[h,w,s]of RANGES){const p=course(pairs(s)).map(q=>[(q[0]-x0)*S,(q[1]-y0)*S]),r=w*S;
  for(let i=1;i<p.length;i++){const[ax,ay]=p[i-1],[bx,by]=p[i],vx=bx-ax,vy=by-ay,L=vx*vx+vy*vy||1;
   for(let y=Math.max(0,Math.floor(Math.min(ay,by)-r));y<Math.min(H,Math.max(ay,by)+r);y++)for(let X=Math.max(0,Math.floor(Math.min(ax,bx)-r));X<Math.min(W,Math.max(ax,bx)+r);X++){
    const t=Math.max(0,Math.min(1,((X-ax)*vx+(y-ay)*vy)/L)),v=h*(1-Math.hypot(X-ax-t*vx,y-ay-t*vy)/r);if(v>ridge[y*W+X])ridge[y*W+X]=v}}}
 // River valleys are cut into the high ground, so water never runs over a summit.
 const valley=new Float32Array(W*H).fill(1),r=9*S;
 for(const[,p]of RIVERS.concat([[3,border]]))for(const q of p){const cx=(q[0]-x0)*S,cy=(q[1]-y0)*S;
  for(let y=Math.max(0,Math.floor(cy-r));y<Math.min(H,cy+r);y++)for(let X=Math.max(0,Math.floor(cx-r));X<Math.min(W,cx+r);X++){const v=.3+.7*Math.hypot(X-cx,y-cy)/r;if(v<valley[y*W+X])valley[y*W+X]=v}}
 const z=new Float32Array(W*H),crest=(a,b)=>1-Math.abs(2*noise(a,b)-1);
 for(let y=0;y<H;y++)for(let X=0;X<W;X++){const i=y*W+X,u=x0+X/S,v=y0+y/S,wu=u+16*(noise(u/23,v/23)-.5),wv=v+16*(noise(u/23+40,v/23)-.5);
  const rg=ridge[Math.max(0,Math.min(H-1,Math.round((wv-y0)*S)))*W+Math.max(0,Math.min(W-1,Math.round((wu-x0)*S)))];
  z[i]=(Math.max(rg,base[i]*.5)*(.35+.5*crest(wu/17,wv/17)+.3*crest(wu/7.5,wv/7.5)+.1*crest(wu/3.5,wv/3.5))+.035*noise(u/14,v/14))*valley[i]}
 const img=x.createImageData(W,H),o=img.data;
 for(let y=1;y<H-1;y++)for(let X=1;X<W-1;X++){const i=y*W+X,h=z[i],gx=(z[i+1]-z[i-1])*S*3.5,gy=(z[i+W]-z[i-W])*S*3.5;
  const light=(.6*gx+.6*gy+.53)/Math.hypot(gx,gy,1)-.53;
  let R=133,G=92,B=45,A=Math.min(.36,h*.38);
  const over=(r,g,b,a)=>{const n=a+A*(1-a);if(!n)return;R=(r*a+R*A*(1-a))/n;G=(g*a+G*A*(1-a))/n;B=(b*a+B*A*(1-a))/n;A=n};
  if(light<0)over(72,48,28,Math.min(.5,-light*.75));else over(255,250,222,Math.min(.55,light*.9));
  const band=Math.floor(h/.14);
  if(h>.13&&(band!==Math.floor(z[i+1]/.14)||band!==Math.floor(z[i+W]/.14)))over(128,78,34,.5);
  o.set([R,G,B,A*255],i*4)}
 x.setTransform(1,0,0,1,0,0);x.putImageData(img,0,0);
 const done=canvas(),y=done.getContext('2d');y.setTransform(S,0,0,S,-x0*S,-y0*S);y.clip(new Path2D(M.coast));y.setTransform(1,0,0,1,0,0);y.drawImage(c,0,0);
 const im=document.createElementNS('http://www.w3.org/2000/svg','image');
 for(const[k,v]of Object.entries({x:x0,y:y0,width:W/S,height:H/S,href:done.toDataURL(),'pointer-events':'none',preserveAspectRatio:'none'}))im.setAttribute(k,v);
 return im}

// Under the areas: grid, shallow water along the shore, and the neighbors.
let grid='';for(let lo=122;lo<=133;lo++)grid+=d([34,36,38,40,42,44].map(la=>P([lo,la])));
for(let la=34;la<=44;la++){const p=[];for(let lo=120;lo<=134;lo+=.5)p.push(P([lo,la]));grid+=d(p)}
const under=`<g pointer-events="none"><path class="grid" d="${grid}"/><path d="${M.coast}${china}" fill="none" stroke="#b9d4d3" stroke-width="16"/><path d="${M.coast}${china}" fill="none" stroke="#cfe2da" stroke-width="7"/><path d="${china}" fill="#d3cab0" stroke="#5c6f78" stroke-width="1"/><path class="frontier" d="${d(course(pairs('130.6,42.45 131.15,42.9 131.1,43.6 131.3,44.6 131.2,46')))}"/></g>`;

// Over the area colors: relief, area limits, water and the map's lettering.
const peaks=[[128.08,41.99,'2744'],[128.95,41.75,'2541'],[128.47,38.12,'1708'],[127.73,35.47,'1915']].map(([lo,la,m])=>{const[x,y]=P([lo,la]);return`<path d="M${x-4} ${y+3}l4-7 4 7z" fill="#3d2c17"/>`+text('spot',x,y+12,m)}).join('');
const water=RIVERS.map(([w,p])=>`<path class="river" stroke-width="${w}" d="${d(p)}"/>`).join('');
const over=`<g pointer-events="none"><g id="relief"></g><path class="bd" d="${Object.values(M.areas).map(a=>a.d).join('')}"/><path class="shore" d="${M.coast}"/><clipPath id="land"><path d="${M.coast}"/></clipPath><g clip-path="url(#land)">${water}</g><path class="river" stroke-width="3.6" d="${d(border)}"/><path d="M${P([127.22,40.62])}Q${P([127.34,40.5])} ${P([127.24,40.36])}Q${P([127.2,40.5])} ${P([127.22,40.62])}" class="lake"/>${peaks}`
 +at('water',124.9,40.33,'Yalu',-38)+at('water',129.75,42.38,'Tumen',-25)+text('water',203,272,'Chongchon',-30)+at('water',126.3,39.4,'Taedong',50)+at('water',126.86,38.24,'Imjin',-70)+at('water',127.52,37.24,'Han',-45)+at('water',126.98,36.57,'Kum')+text('water',366,778,'Naktong',12)
 +text('range',405,645,'TAEBAEK',68)+text('range',319,743,'SOBAEK',-62)+text('range',243,246,'NANGNIM MTS',78)+at('range',128.75,40.98,'HAMGYONG MTS',-36)
 +text('sea',130,628,'YELLOW')+text('sea',130,648,'SEA')+text('sea',30,418,'KOREA BAY')+text('sea',515,345,'SEA OF')+text('sea',515,365,'JAPAN')+text('sea',515,640,'SEA OF')+text('sea',515,660,'JAPAN')+text('sea',390,878,'KOREA STRAIT')
 +text('land',165,120,'MANCHURIA')+text('land',165,142,'(CHINA)')+text('land',590,55,'U.S.S.R.')+'</g>';

// Roads and railways wander a little between the same two towns.
let links='';
for(const k in M.links){const[a,b]=k.split('-').map(i=>M.areas[i]),t=M.links[k],vx=b.x-a.x,vy=b.y-a.y,bend=n=>(hash(a.x+n,b.y)-.5)*.22,q=(f,n)=>`${(a.x+vx*f-vy*bend(n)).toFixed(1)} ${(a.y+vy*f+vx*bend(n)).toFixed(1)}`,line=`M${a.x} ${a.y}C${q(.33,1)} ${q(.67,2)} ${b.x} ${b.y}`;
 links+=`<path class="lnk ${t}" d="${line}"/>`+(t==='rail'?`<path class="lnk ties" d="${line}"/>`:'')}
const[ex,ey]=P([129.25,38]);
links+=`<g pointer-events="none"><path d="${M.parallel}" fill="none" stroke="#f6f0d8" stroke-width="5"/><path d="${M.parallel}" fill="none" stroke="#17170f" stroke-width="2.2" stroke-dasharray="10 5"/>${text('par',108,525,'38th PARALLEL')}${text('par',ex,ey+4,'38°')}</g>`;

// Towns: capitals get a star, big cities a built-up block, the rest a dot. Bigger ones get capitals in their names.
const CAPITAL=['seoul','pyongyang'],CITY=['pusan','taegu','inchon','taejon','kwangju','hungnam','wonsan'];
const size=a=>CAPITAL.includes(a)?2:CITY.includes(a)?1:0;
const town=(a,x,y)=>size(a)===2?`<circle cx="${x}" cy="${y}" r="7" fill="#f6f0d8" stroke="#17170f" stroke-width="1.6"/><path transform="translate(${x} ${y})" d="M0-5.5L1.3-1.7H5.3L2.1.7 3.3 4.6 0 2.2-3.3 4.6-2.1.7-5.3-1.7H-1.3Z" fill="#17170f"/>`:size(a)?`<path d="M${x-5} ${y-4}h10v8h-10zM${x} ${y-4}v8M${x-5} ${y}h10" fill="#e8b23c" stroke="#3a2a12" stroke-width="1.2"/>`:`<circle cx="${x}" cy="${y}" r="2.8" fill="#f6f0d8" stroke="#23231a" stroke-width="1.5"/>`;

let picture=null;
g.Geo={under,over,links,size,town,relief:()=>picture||(picture=relief())}})(this);
