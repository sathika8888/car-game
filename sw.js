const CACHE='race-night-coast-v3.3';
const required=['./','./index.html','./race-night-3d.html','./race-night-realistic.html','./manifest.json','./icon.svg','./icon192.png','./icon512.png','./car-model-data.js','./vendor/three.min.js','./vendor/RGBELoader-umd.js','./vendor/GLTFLoader-umd.js','./src/drive.js','./src/render.js','./src/controls.js','./src/coast.js','./src/app.js','./src/style.css'];
required.push('./src/wheels.js');
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(required.map(p=>new Request(p,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('race-night-')&&k!==CACHE)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
  const c=await caches.open(CACHE);
  const cached=await c.match(r,{ignoreSearch:true});
  if(cached)return cached;
  try{return await fetch(r)}catch{return r.mode==='navigate'?await c.match('./index.html'):Response.error()}
 })());
});
