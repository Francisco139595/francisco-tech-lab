// Service worker mínimo: red primero; la copia guardada solo se usa sin internet.
const CACHE='tech-lab-v4';
// Solo archivos propios de la página, resueltos contra la carpeta del sitio (en GitHub Pages es /francisco-tech-lab/).
const STATIC_PATHS=new Set(['./','index.html','orden.html','p.html','pruebas.html','app.css','app.js','config.js','nube.js','qr.js','device-art.js','manifest.webmanifest','iconos/icon-192.png','iconos/icon-512.png'].map(p=>new URL(p,self.location).pathname));
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin||!STATIC_PATHS.has(url.pathname))return;
  e.respondWith(fetch(req).then(res=>{
    if(res&&res.ok&&res.type==='basic'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})}
    return res;
  }).catch(()=>caches.match(req).then(hit=>hit||(req.mode==='navigate'?caches.match('./'):undefined)).then(r=>r||Response.error())));
});
