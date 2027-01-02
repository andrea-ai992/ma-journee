// L'appli s'ouvre tout de suite avec la copie gardée sur l'appareil, réseau ou pas. La version en ligne la remplace ensuite.
const C='ma-journee-2',F=['manifest.webmanifest','icon-180.png','icon-512.png',...['lever','aurore','dunes','mer','brume','fonds'].map(x=>x+'.jpg')],neuf=u=>new Request(u,{cache:'reload'});
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(async c=>{await c.add(neuf('./'));await Promise.all(F.map(u=>c.add(neuf(u)).catch(()=>{})))}).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>/^ma-journee-[0-9]+$/.test(k)&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const vide=()=>new Response('<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ma journée</title><body style="font:18px/1.5 -apple-system,sans-serif;padding:80px 24px;background:#ebeaef;color:#16161a"><h1 style="font-size:26px">Pas encore prête sans connexion</h1><p>Ouvre l’appli une fois avec Internet. Ensuite, elle marchera partout. Tes données sont toujours là.</p>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url),base=new URL('./',location);if(q.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname))return;
  // Page à part : ce n'est pas l'appli.
  if(/[/]confidentialite[.]html$/.test(u.pathname))return;
  const nav=q.mode==='navigate',page=nav||u.pathname===base.pathname,k=page?base.href:base.origin+u.pathname,old=caches.open(C).then(c=>c.match(k)).catch(()=>{});
  // Rappels : fichier préparé par la page, sur l'appareil seulement.
  if(/[/]rappels[.]ics$/.test(u.pathname)){e.respondWith(caches.open('ma-journee-rappels').then(c=>c.match(base.origin+u.pathname)).then(r=>r||fetch(q)));return}
  const net=()=>fetch(page?base.href:q.url,{cache:'no-cache'}).then(async r=>{if(r.ok){const x=r.clone();try{await(await caches.open(C)).put(k,x)}catch{}}return r});
  // La recherche de mise à jour veut la vraie réponse du réseau, pas la copie.
  if(page&&!nav){e.respondWith(net());return}
  // Hors ligne, aucune demande au réseau : l'iPhone n'affiche pas son alerte de mode avion.
  e.waitUntil(old.then(o=>o&&navigator.onLine?net().then(()=>{},()=>{}):0));
  e.respondWith(old.then(o=>o||net().catch(x=>{if(nav)return vide();throw x})))});
// Rappels envoyés par serveur/ma-journee-rappels. L'iPhone sait aussi les afficher sans passer par ici.
self.addEventListener('push',e=>{let n={};try{n=e.data.json().notification||{}}catch{}e.waitUntil(self.registration.showNotification(n.title||'Ma journée',{body:n.body||'',tag:n.tag||undefined,lang:'fr',icon:'icon-512.png'}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL('./',location).href;e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(c=>c.url.startsWith(u));return w?w.focus():self.clients.openWindow(u)}))});
