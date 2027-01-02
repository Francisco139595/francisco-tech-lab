// Archivos con versión (?v=): se abren al instante desde la copia y se revisan por detrás.
// Páginas: primero la red, pero si tarda más de 2 segundos se abre la copia. Sin internet también se usa la copia.
const CACHE='tech-lab-v5';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin||url.pathname.includes('/api/'))return;
  const copia=()=>caches.match(req).then(hit=>hit||(req.mode==='navigate'&&!url.search?caches.match('./'):undefined));
  const red=fetch(req).then(res=>{
    if(res&&res.ok&&res.type==='basic'){const copy=res.clone();e.waitUntil(caches.open(CACHE).then(async c=>{
      // Al llegar una versión nueva de un archivo se quita la anterior.
      if(url.searchParams.has('v'))for(const k of await c.keys()){const u=new URL(k.url);if(u.pathname===url.pathname&&u.search!==url.search)await c.delete(k)}
      await c.put(req,copy)}).catch(()=>{}))}
    return res;
  });
  red.catch(()=>{});
  if(url.searchParams.has('v'))return e.respondWith(copia().then(hit=>hit||red));
  e.respondWith((async()=>{
    const espera=req.mode==='navigate'&&!url.search?new Promise(ok=>setTimeout(ok,2000)).then(copia):new Promise(()=>{});
    try{return await Promise.race([red,espera.then(hit=>hit||red)])}catch{return await copia()||Response.error()}
  })());
});
