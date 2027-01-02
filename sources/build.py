s=open('index.html').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
# version à installer
import os
os.makedirs('site',exist_ok=True)
r('<meta name="viewport" content="width=device-width, initial-scale=1">','''<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#ebeaef">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Ma journée">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-512.png">''')
r("#msg:empty{display:none}","#msg:empty{display:none}\n/* iOS 26 et suivants floutent le haut des applis installées, sauf si une barre fixe, opaque et pleine largeur (#top) touche le bord. */#app{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}nav{margin-bottom:max(10px,calc(env(safe-area-inset-bottom) - 12px))}dialog{--pb:max(20px,env(safe-area-inset-bottom))}@media(min-width:900px){nav{margin-bottom:0}}.sa #app{position:fixed;inset:0;height:auto}/* Icônes ajoutées avec l'ancien réglage : iOS ouvre la page trop courte de la hauteur de la barre d'état, et la fait grandir si la racine demande tout l'écran. Le flou du haut descend à 1,7 fois cette barre. Avec une icône récente la marge vaut 0 et rien ne change. */.sa{height:min(100vh,calc(100dvh + env(safe-area-inset-top)))}.sa body{height:100%}@media(max-width:899px) and (orientation:portrait){.sa #app{padding-top:max(14px,calc(env(safe-area-inset-top)*1.7))}.sa #top{height:max(14px,calc(env(safe-area-inset-top)*1.7))}.sa dialog{max-height:calc(100dvh - 8px - env(safe-area-inset-top)*1.7)}}")
r("say(local?'Tes données restent seulement dans ce navigateur.':'')","say('')")
r("window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);","navigator.storage?.persist?.().catch(()=>{});HL.start();\nboot();")
r("// ---- calculs","const R=document.documentElement;if(navigator.standalone===true||matchMedia('(display-mode:standalone)').matches)R.classList.add('sa');\n// La marge du haut peut arriver après l'ouverture : on la relit plusieurs fois.\nconst anc=()=>{if(!navigator.standalone)return;const x=document.createElement('i');x.style.cssText='position:fixed;height:env(safe-area-inset-top)';document.body.append(x);const o=x.offsetHeight>20;x.remove();if(o!==R.classList.contains('anc')){R.classList.toggle('anc',o);dispatchEvent(new Event('anc'))}if(o&&innerHeight<screen.height-8&&innerWidth<innerHeight){R.style.height='calc(100vh + 1px)';requestAnimationFrame(()=>requestAnimationFrame(()=>R.style.height=''))}};anc();for(const e of['resize','pageshow','orientationchange'])addEventListener(e,anc);document.addEventListener('visibilitychange',anc);for(const m of[150,600,1500])setTimeout(anc,m);\n// ---- calculs")
exec(open('sync.py').read())
exec(open('maj.py').read())
exec(open('hors.py').read())
exec(open('comptes.py').read())
exec(open('whoop.py').read())
exec(open('voix.py').read())
exec(open('rappels.py').read())
exec(open('ordi.py').read())
exec(open('lever.py').read())
exec(open('perso.py').read())
import hashlib
s=s.replace('@@VER@@',hashlib.sha256(s.encode()).hexdigest()[:12])
open('site/index.html','w').write(s)
open('site/manifest.webmanifest','w').write('{"name":"Ma journée","short_name":"Ma journée","lang":"fr","start_url":"./","scope":"./","display":"standalone","background_color":"#556485","theme_color":"#556485","icons":[{"src":"icon-512.png","sizes":"512x512","type":"image/png"}]}')
open('site/sw.js','w').write('''// L'appli s'ouvre tout de suite avec la copie gardée sur l'appareil, réseau ou pas. La version en ligne la remplace ensuite.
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
''')
# Logo choisi par l'utilisateur : fichiers prêts, à ne pas redessiner.
import shutil
shutil.copyfile('confidentialite.html','site/confidentialite.html')
shutil.copyfile('villes.txt','site/villes.txt')
for f in('lever','aurore','dunes','mer','brume','fonds'):shutil.copyfile(f+'.jpg','site/'+f+'.jpg')
for n in(180,512):shutil.copyfile(f'icones/icon-{n}.png',f'site/icon-{n}.png')
