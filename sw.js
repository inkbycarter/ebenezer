const CACHE='ebenezer-shell-v54';
const FILES=['./','./index.html','./styles.css','./stitch.css','./app.js','./enhancements.js','./cloud.js','./lock.js','./logo.png','./mark-light.png','./mark-dark.png','./favicon.png','./config.js','./version.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./badge.png'];
// Outside libraries and fonts, saved so the app still opens with no internet.
const LIB_HOSTS=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
const LIBS=['https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&display=swap','https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined&icon_names=add,arrow_back,auto_awesome,auto_stories,book_2,check_circle,cloud_off,coffee,delete,delete_forever,delete_sweep,directions_run,download,edit,edit_note,error,fitness_center,key,lock_reset,mail,menu_book,nights_stay,pause,play_arrow,push_pin,schedule,sync_problem,timer,visibility,visibility_off,warning,wifi_off','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0','https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js'];
const saveLib=(cache,url)=>fetch(url,{mode:'no-cors'}).then(res=>cache.put(url,res)).catch(()=>{});
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(async cache=>{await cache.addAll(FILES);await Promise.all(LIBS.map(url=>saveLib(cache,url)))}).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key!==CACHE)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method==='GET'&&LIB_HOSTS.includes(url.hostname)){
  event.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(CACHE).then(cache=>cache.put(req,copy))}return res})));
  return;
 }
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 event.respondWith(fetch(req).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(req,copy))}return response}).catch(()=>caches.match(req,{ignoreSearch:true}).then(hit=>hit||(req.mode==='navigate'?caches.match('./'):Response.error()))));
});
