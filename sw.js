const C='diario-v6',F=['./','style.css','assets/images/capa.jpg','assets/images/biblioteca-fundo.webp','assets/images/diario-fundo.webp','assets/images/papel.jpg','script.js','pages/diary.js','pages/evidence.js','pages/people.js','pages/investigation.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('fetch',e=>{if(e.request.method!='GET')return;e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request)))});
