// Network first so updates arrive, saved copy when offline.
const C='a38-0.6.6',F=['./','index.html','style.css','manifest.json','icon.png','js/map.js','js/geo.js','js/units.js','js/decisions.js','js/rules.js','js/app.js','js/sound/kit.js','js/sound/sounds.js','js/sound/index.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('a38-')&&x!==C).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(fetch(e.request).then(r=>{const c=r.clone();if(r.ok)caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
