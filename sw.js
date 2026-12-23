const V='offgardi-v15',IMG='offgardi-img',SHELL=['./','./index.html','./style.css?v=15','./app.js?v=15','./config.js?v=15','./manifest.json','./icon-192.png','./icon-512.png'];
const trim=async(c,max)=>{const k=await c.keys();if(k.length>max)await Promise.all(k.slice(0,k.length-max).map(x=>c.delete(x)))};
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==IMG).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const storage=u.hostname.endsWith('supabase.co')&&u.pathname.includes('/storage/v1/object/public/');
 if((u.hostname.endsWith('supabase.co')&&!storage)||u.hostname.includes('tile.openstreetmap'))return; // API + map tiles: network only
 e.respondWith((async()=>{
  if(storage){ // uploaded images have unique file names -> immutable: cache-first, capped at 200 files
   const c=await caches.open(IMG),hit=await c.match(r);if(hit)return hit;
   const res=await fetch(r);if(res&&(res.ok||res.type==='opaque')){c.put(r,res.clone());trim(c,200)}return res}
  const c=await caches.open(V);
  if(u.origin===location.origin&&u.searchParams.has('v')&&/\.(js|css)$/.test(u.pathname)){ // versioned app files: cache-first (instant repeat loads)
   const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res&&res.ok)c.put(r,res.clone());return res}
  if(u.origin===location.origin){ // html/manifest/icons: network-first so a new deploy applies at once; cache is the offline fallback
   try{const res=await fetch(r,{cache:'no-store'});if(res&&res.ok)c.put(r,res.clone());return res}
   catch(_){const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;if(r.mode==='navigate'){const f=await c.match('./index.html');if(f)return f}return new Response('',{status:504})}}
  const hit=await c.match(r);const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}const res=await net;return res||new Response('',{status:504})})())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus()}return self.clients.openWindow('./')}))});
