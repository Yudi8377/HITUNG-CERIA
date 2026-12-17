/* Only the small core is precached. Optional packs live atomically in IndexedDB. */
const CACHE='hc-lite-core-103-v1';
self.addEventListener('install',event=>event.waitUntil((async()=>{const response=await fetch('core-files.json',{cache:'no-store'}),files=await response.json(),cache=await caches.open(CACHE);await cache.addAll(['./','core-files.json',...files.map(f=>f.path)]);await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('hc-lite-core-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin||url.pathname.includes('/packs/'))return;event.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(event.request,{ignoreSearch:true});return hit||fetch(event.request);})());});
