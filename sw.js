// L'appli s'ouvre toujours, avec ou sans réseau : version en ligne si elle répond vite, copie gardée sur l'appareil sinon.
const C='ma-journee-2',F=['./','manifest.webmanifest','icon-180.png','icon-512.png','barlow-400.woff2','barlow-500.woff2','barlow-600.woff2','barlow-700.woff2','barlow-c-600.woff2','barlow-c-700.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>/^ma-journee-[0-9]+$/.test(k)&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url),base=new URL('./',location);if(q.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
  const page=q.mode==='navigate'||u.pathname===base.pathname,k=page?base.href:base.origin+u.pathname,old=caches.open(C).then(c=>c.match(k));
  // Rappels : fichier préparé par la page, sur l'appareil seulement.
  if(/[/]rappels[.]ics$/.test(u.pathname)){e.respondWith(caches.open('ma-journee-rappels').then(c=>c.match(base.origin+u.pathname)).then(r=>r||fetch(q)));return}
  // Rappels : fichier préparé par la page, sur l'appareil seulement.
  if(/[/]rappels[.]ics$/.test(u.pathname)){e.respondWith(caches.open('ma-journee-rappels').then(c=>c.match(base.origin+u.pathname)).then(r=>r||fetch(q)));return}
  // Rappels : fichier préparé par la page, sur l'appareil seulement.
  if(/[/]rappels[.]ics$/.test(u.pathname)){e.respondWith(caches.open('ma-journee-rappels').then(c=>c.match(base.origin+u.pathname)).then(r=>r||fetch(q)));return}
  // Rappels : fichier préparé par la page, sur l'appareil seulement.
  if(/[/]rappels[.]ics$/.test(u.pathname)){e.respondWith(caches.open('ma-journee-rappels').then(c=>c.match(base.origin+u.pathname)).then(r=>r||fetch(q)));return}
  // Rappels : fichier préparé par la page, sur l'appareil seulement.
  if(/[/]rappels[.]ics$/.test(u.pathname)){e.respondWith(caches.open('ma-journee-rappels').then(c=>c.match(base.origin+u.pathname)).then(r=>r||fetch(q)));return}
  // Les polices ne changent pas.
  if(/[.]woff2$/.test(u.pathname)){e.respondWith(old.then(r=>r||fetch(q)));return}
  const net=fetch(page?base.href:q.url,{cache:'no-cache'}).then(async r=>{if(r.ok){const x=r.clone();await(await caches.open(C)).put(k,x)}return r});e.waitUntil(net.catch(()=>{}));if(page)e.waitUntil(caches.delete('ma-journee-1'));
  // La recherche de mise à jour veut la vraie réponse du réseau, pas la copie.
  if(page&&q.mode!=='navigate'){e.respondWith(net);return}
  e.respondWith(old.then(o=>o?Promise.race([net.then(r=>r.ok?r:o,()=>o),new Promise(f=>setTimeout(f,3000,o))]):net))});
