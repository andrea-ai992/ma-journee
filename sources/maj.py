# Mise à jour automatique : l'appli compare sa version à celle en ligne et se recharge quand rien n'est en cours.
r("COL.forEach(c=>S[c]=o[c]||{})}catch{}SY.start();go()}","COL.forEach(c=>S[c]=o[c]||{})}catch{}SY.start();go();MAJ.start()}")
r("// ---- synchronisation par un dépôt GitHub privé","""// ---- mise à jour automatique
const VER='@@VER@@';
const MAJ=(()=>{const K='ma-journee-maj',born=Date.now();let next='',last=0,busy=false;
  const mem=()=>{try{return JSON.parse(sessionStorage.getItem(K))||{}}catch{return{}}};
  const free=()=>!typing()&&!$('dlg').open&&!U.draft&&!U.pre&&!U.prop&&!U.busy&&!U.rv&&!U.run&&(S.prefs.main?.begun||Date.now()-born<4000);
  function use(){if(!next||!free())return;const m=mem(),seen=m.seen||[];
    // Une même version n'est tentée qu'une fois par ouverture, pour ne jamais recharger en boucle.
    if(seen.includes(next)){next='';return}
    try{sessionStorage.setItem(K,JSON.stringify({seen:[...seen,next],tab:U.tab,done:1}))}catch{return}location.reload()}
  async function look(){if(next)return use();if(busy||!navigator.onLine||Date.now()-last<15000)return;busy=true;last=Date.now();
    try{const q=await fetch('./',{cache:'no-cache'});if(q.ok){const v=(await q.text()).match(/const VER='([0-9a-f]{12})'/)?.[1];if(v&&v!==VER&&!(mem().seen||[]).includes(v))next=v}}catch{}finally{busy=false}use()}
  return{start(){const m=mem();if(m.done){try{sessionStorage.setItem(K,JSON.stringify({seen:m.seen}))}catch{}if(m.seen?.at(-1)===VER){const t='Appli mise à jour.';say(t);setTimeout(()=>{if($('msg').textContent===t)say('')},4000)}}
      look();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')look()});addEventListener('pageshow',e=>{if(e.persisted)look()});addEventListener('online',look);
      setInterval(()=>{if(document.visibilityState==='visible'&&(next||Date.now()-last>600000))look()},5000)},
    tab:()=>mem().done?mem().tab:null}})();
// ---- synchronisation par un dépôt GitHub privé""")
r("SY.start();go();MAJ.start()","SY.start();U.tab=MAJ.tab()||U.tab;go();MAJ.start()")

# Prête sans connexion : l'appli vérifie elle-même que sa copie est bien sur l'appareil, et la refait sinon.
r("// ---- mise à jour automatique\n","""// ---- prête sans connexion
const HL=(()=>{const K='ma-journee-hl',C='ma-journee-2';let ok=null,busy=false;
  const has=async()=>!!(await(await caches.open(C)).match(new URL('./',location.href).href));
  async function see(){if(busy||!('serviceWorker'in navigator)||!window.caches)return;busy=true;const w=ok;
    try{if(navigator.onLine)await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
      const g=await Promise.race([navigator.serviceWorker.ready,new Promise(f=>setTimeout(f,20000))]);
      if(g&&!await has()&&navigator.onLine)await(await caches.open(C)).add(new Request('./',{cache:'reload'}));
      ok=!!g&&await has();if(ok&&!localStorage.getItem(K)){localStorage.setItem(K,'1');const t='Prête : l’appli marche maintenant sans connexion.';say(t);setTimeout(()=>{if($('msg').textContent===t)say('')},5000)}
    }catch{ok=ok||false}finally{busy=false;if(w!==ok&&U.tab==='reg'&&!$('dlg').open)render()}}
  return{start(){see();addEventListener('online',see);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!ok)see()})},
    html:()=>`<p class="dim sm">${ok?'Prête sans connexion : tout ce que tu ajoutes hors ligne est gardé sur cet appareil.':ok===null?'Vérification du mode sans connexion…':'Pas encore prête sans connexion. Laisse l’appli ouverte un moment avec Internet.'}</p>`}})();
// ---- mise à jour automatique
""")
r("<h1>Réglages</h1></div>","<h1>Réglages</h1>${HL.html()}</div>")
