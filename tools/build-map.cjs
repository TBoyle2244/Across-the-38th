// Turns public-domain Natural Earth coastlines plus 42 town locations into js/map.js.
// Run: NODE_PATH=<folder with node_modules> node tools/build-map.cjs
const fs=require('fs'),path=require('path');
const topo=require('topojson-client'),pc=require('polygon-clipping');
const w=JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-10m.json')));
// Positions are nudged a little where towns crowd together, so every area can be tapped.
// id: [label, lat, lon, terrain, {port, beach, airfield}]
const T={
pusan:['Pusan',35.25,129.2,'hills','PA'],masan:['Masan',35.25,128.5,'hills','P'],taegu:['Taegu',35.8,128.68,'open','A'],
pohang:['Pohang',36.03,129.3,'hills','PBA'],andong:['Andong',36.57,128.73,'mountain',''],chinju:['Chinju',35.2,127.8,'hills',''],
namwon:['Namwon',35.4,127.3,'mountain',''],kwangju:['Kwangju',35.12,126.85,'open',''],chonju:['Chonju',35.8,126.98,'open',''],
taejon:['Taejon',36.3,127.3,'hills','A'],kumchon:['Kumchon',36.22,127.98,'hills',''],chongju:['Chongju',36.7,127.45,'open',''],
chungju:['Chungju',36.95,128.0,'mountain',''],wonju:['Wonju',37.38,127.98,'mountain',''],kunsan:['Kunsan',36.1,126.55,'open','PB'],
seoul:['Seoul',37.55,127.02,'hills','A'],inchon:['Inchon',37.45,126.62,'open','PB'],suwon:['Suwon',37.22,127.02,'open','A'],
kaesong:['Kaesong',37.97,126.55,'open',''],uijongbu:['Uijongbu',37.82,127.08,'hills',''],chunchon:['Chunchon',37.83,127.75,'mountain',''],
kangnung:['Kangnung',37.78,128.75,'mountain',''],samchok:['Samchok',37.3,129.0,'mountain',''],chorwon:['Chorwon',38.25,127.1,'open',''],
kumhwa:['Kumhwa',38.42,127.55,'mountain',''],hwachon:['Hwachon',38.17,127.9,'mountain',''],kansong:['Kansong',38.4,128.35,'mountain',''],
haeju:['Haeju',38.08,125.6,'open',''],sariwon:['Sariwon',38.5,125.85,'open',''],pyongyang:['Pyongyang',39.03,125.8,'open','A'],
chinnampo:['Chinnampo',38.72,125.3,'open','PB'],anju:['Anju',39.62,125.6,'open',''],wonsan:['Wonsan',39.12,127.3,'hills','PBA'],
hungnam:['Hungnam',39.83,127.6,'hills','P'],chosin:['Chosin',40.4,127.25,'mountain',''],tokchon:['Tokchon',39.72,126.35,'mountain',''],
huichon:['Huichon',40.2,126.35,'mountain',''],unsan:['Unsan',40.05,125.75,'mountain',''],sinuiju:['Sinuiju',40.05,124.65,'open',''],
kanggye:['Kanggye',40.95,126.6,'mountain',''],hyesanjin:['Hyesanjin',41.2,128.2,'mountain',''],chongjin:['Chongjin',41.7,129.5,'mountain','P']};
// real transport net, simplified: R rail+road, r road
const RAIL='pusan-masan pusan-taegu masan-chinju taegu-pohang taegu-kumchon taegu-andong kumchon-taejon taejon-chongju taejon-chonju chonju-kunsan chonju-namwon chonju-kwangju chongju-suwon chongju-chungju suwon-seoul seoul-inchon seoul-uijongbu seoul-kaesong uijongbu-chorwon chorwon-kumhwa chorwon-wonsan andong-chungju chungju-wonju kaesong-sariwon sariwon-haeju sariwon-pyongyang pyongyang-chinnampo pyongyang-anju anju-sinuiju anju-huichon huichon-kanggye wonsan-hungnam hungnam-chongjin pyongyang-wonsan pohang-pusan'.split(' ');
const ROAD='chinju-namwon namwon-kwangju kumchon-andong pohang-andong pohang-samchok suwon-inchon suwon-wonju wonju-chunchon wonju-kangnung kangnung-samchok kangnung-kansong uijongbu-kaesong seoul-chunchon chunchon-hwachon hwachon-kumhwa kaesong-haeju anju-unsan unsan-sinuiju hungnam-chosin wonsan-kansong haeju-chinnampo anju-tokchon kunsan-taejon uijongbu-chunchon chungju-kumchon masan-taegu unsan-huichon chosin-hyesanjin'.split(' ');
// Fisheye around Seoul so the crowded middle is big enough to tap.
const C=[126.95*0.79,37.7],R=2.3,D=1.15;
const P=([lon,lat])=>{let x=lon*0.79-C[0],y=lat-C[1],r=Math.hypot(x,y);if(r&&r<R){const k=((1+D)*r/(1+D*r/R))/r;x*=k;y*=k}return[(x+2.35)*100,(5.45-y)*100]};
const nk=w.objects.countries.geometries.find(g=>g.properties.name==='North Korea'),sk=w.objects.countries.geometries.find(g=>g.properties.name==='South Korea');
const g=topo.merge(w,[nk,sk]);const area=r=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
const main=g.coordinates.map(p=>p[0]).sort((a,b)=>area(b)-area(a))[0].map(P);
const land=[[main]];
const ids=Object.keys(T),pts=ids.map(i=>P([T[i][2],T[i][1]]));
const {Delaunay}=require('./d3-delaunay.cjs');const vor=Delaunay.from(pts).voronoi([-200,-200,800,1200]);
const inside=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const cells=ids.map((id,i)=>{const mp=pc.intersection([vor.cellPolygon(i)],land[0]);return mp.map(p=>p[0]).filter(r=>area(r)>40)});
const adj={};const key=(a,b)=>[a,b].sort().join('-');
ids.forEach((a,i)=>{for(const j of vor.neighbors(i)){if(j<i)continue;const A=vor.cellPolygon(i),B=vor.cellPolygon(j);
 const sh=A.slice(0,-1).filter(p=>B.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-6));if(sh.length<2)continue;let n=0;const L=Math.hypot(sh[0][0]-sh[1][0],sh[0][1]-sh[1][1]);
 for(let k=0;k<=100;k++){const t=k/100;if(inside([sh[0][0]+(sh[1][0]-sh[0][0])*t,sh[0][1]+(sh[1][1]-sh[0][1])*t],main))n++}
 if(L*n/100>14)adj[key(a,ids[j])]='track'}});
for(const [list,t] of [[ROAD,'road'],[RAIL,'rail']])for(const l of list){const [a,b]=l.split('-');if(!T[a]||!T[b])throw l;if(!adj[key(a,b)])console.log('link not touching:',l);adj[key(a,b)]=t}
for(const k of ['inchon-kunsan','inchon-kaesong','kunsan-suwon'])delete adj[k]; // water between them
const f=r=>r.map(p=>p.map(v=>+v.toFixed(1)));const d=rs=>rs.map(r=>'M'+f(r).map(p=>p.join(' ')).join('L')+'Z').join('');
const par=[];for(let lo=124.8;lo<=128.62;lo+=.1)par.push(P([lo,38]));
const out={areas:Object.fromEntries(ids.map((id,i)=>[id,{name:T[id][0],terrain:T[id][3],port:T[id][4].includes('P'),beach:T[id][4].includes('B'),air:T[id][4].includes('A'),x:+pts[i][0].toFixed(1),y:+pts[i][1].toFixed(1),d:d(cells[i])}])),links:adj,coast:d([main]),parallel:'M'+f(par).map(p=>p.join(' ')).join('L')};
fs.writeFileSync(path.join(__dirname,'../js/map.js'),'// Generated by tools/build-map.cjs. Coastline: Natural Earth (public domain).\n(function(g){const MAP='+JSON.stringify(out)+';if(typeof module!=="undefined")module.exports=MAP;else g.MAP=MAP})(this);\n');
console.log(ids.length,'areas',Object.keys(adj).length,'links');const ext=main.reduce((e,p)=>[Math.min(e[0],p[0]),Math.min(e[1],p[1]),Math.max(e[2],p[0]),Math.max(e[3],p[1])],[1e9,1e9,-1e9,-1e9]);console.log('extent',ext);
console.log('tracks',Object.keys(adj).filter(k=>adj[k]==='track').join(' '));
