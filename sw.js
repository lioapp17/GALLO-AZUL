/* Al actualizar archivos de la app, incrementar VERSION para renovar el caché. */
const PREFIX = 'gallo-azul-' + encodeURIComponent(self.registration.scope) + '-';
const VERSION = PREFIX + 'v1.0.1';
const FILES = ['./','index.html','styles.css','core.js','app.js','manifest.webmanifest','assets/logo.png','assets/rooster.png','assets/icon-192.png','assets/icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(FILES)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  const url=new URL(event.request.url);
  if(!FILES.some(file=>new URL(file,self.registration.scope).pathname===url.pathname)&&event.request.mode!=='navigate')return;
  event.respondWith(caches.open(VERSION).then(async cache=>{
    // Se mantiene una versión completa coherente. La siguiente visita activa actualizaciones.
    const saved=await cache.match(event.request,{ignoreSearch:true});
    if(saved)return saved;
    try{return await fetch(event.request);}catch(error){if(event.request.mode==='navigate')return cache.match('index.html');throw error;}
  }));
});
