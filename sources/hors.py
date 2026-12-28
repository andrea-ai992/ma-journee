# Hors ligne : copies automatiques sur l'appareil et repères quand il n'y a pas de réseau.
r("// ---- calculs","""// ---- copies automatiques, dans un autre rangement du même appareil (IndexedDB)
const CO=(()=>{const NB=7;let db=null,timer,l=new Map(),txt='';
  const open=()=>db||=new Promise((ok,ko)=>{const q=indexedDB.open('ma-journee-copies',1);q.onupgradeneeded=()=>q.result.createObjectStore('c');q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)}).catch(e=>{db=null;throw e});
  const tx=async(m,f)=>{const d=await open();return new Promise((ok,ko)=>{const t=d.transaction('c',m),q=f(t.objectStore('c'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>ko(t.error)})};
  const some=()=>['habits','events','tasks','goals','sessions'].some(c=>Object.keys(S[c]).length);
  // Une copie par jour, tenue à jour jusqu'au soir. Une appli vide n'écrase jamais une copie.
  async function save(){clearTimeout(timer);timer=0;if(!ready||!some())return;const data=JSON.stringify(S);if(data===txt)return;const c={at:Date.now(),data,dates:localStorage.getItem('ma-journee-dates')||''},k=today();
    try{await tx('readwrite',s=>s.put(c,k));txt=data;l.set(k,c);for(const o of[...l.keys()].sort().slice(0,-NB)){l.delete(o);await tx('readwrite',s=>s.delete(o))}}catch{}}
  const wait=(p,n)=>Promise.race([p,new Promise(f=>setTimeout(f,n))]);
  async function load(){try{const[k,v]=await Promise.all([tx('readonly',s=>s.getAllKeys()),tx('readonly',s=>s.getAll())]);l=new Map(k.map((x,i)=>[x,v[i]]).filter(([x,c])=>/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(x)&&typeof c?.data==='string'))}catch{}}
  const read=k=>{try{const o=JSON.parse(l.get(k).data);return o&&typeof o==='object'?o:null}catch{return null}};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&timer)save()});addEventListener('pagehide',()=>{if(timer)save()});
  return{load:()=>wait(load(),2000),read,days:()=>[...l.keys()].sort().reverse(),at:k=>l.get(k).at,later(){clearTimeout(timer);timer=setTimeout(save,1500)},
    // Données absentes ou illisibles : la dernière copie lisible les remplace.
    last(){for(const k of this.days()){const o=read(k);if(o)return[o,l.get(k).dates,k]}return null},
    html(){const d=this.days();return d.length?`<section style="margin-bottom:26px"><h2>Copies automatiques</h2><p class="dim">L’appli garde seule une copie par jour sur cet appareil, même sans connexion. Reprendre une copie remet ce qu’elle contient et garde ce que tu as ajouté depuis.</p><div class="lst">${d.map(k=>`<div class="row" style="min-height:52px"><span class="f">${k===today()?'Aujourd’hui':esc(cap(fmt(k,{weekday:'long',day:'numeric',month:'long'})))}<br><span class="dim sm">à ${new Date(this.at(k)).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</span></span>${b('reco:'+k,'Reprendre','lk')}</div>`).join('')}</div></section>`:''}}})();
const net=()=>{if(ready&&!typing()&&!$('dlg').open)render()};addEventListener('online',net);addEventListener('offline',net);
// ---- calculs""")
r("if(local)SY.changed();","if(local){SY.changed();CO.later()}")
r("function useLocal(){local=true;try{const o=JSON.parse(localStorage.getItem(LS)||'{}');COL.forEach(c=>S[c]=o[c]||{})}catch{}SY.start();U.tab=MAJ.tab()||U.tab;go();MAJ.start()}",
"""async function useLocal(){local=true;let o=null,k='',raw=null;try{raw=localStorage.getItem(LS);o=JSON.parse(raw)}catch{}
  const ok=o&&typeof o==='object'&&!Array.isArray(o),cp=CO.load();
  if(!ok){await cp;const c=CO.last();
    // Les dates suivent toujours les données, sinon la synchronisation croirait à des suppressions.
    try{if(raw)localStorage.setItem(LS+'-abime',raw);localStorage.removeItem('ma-journee-attente');if(c?.[1])localStorage.setItem('ma-journee-dates',c[1]);else localStorage.removeItem('ma-journee-dates');if(c)localStorage.setItem(LS,JSON.stringify(c[0]))}catch{}
    o=c?c[0]:{};k=c?.[2]||''}
  COL.forEach(c=>S[c]=o[c]&&typeof o[c]==='object'?o[c]:{});SY.start();U.tab=MAJ.tab()||U.tab;go();MAJ.start();CO.later();
  if(k){const t='Tes données ont été reprises de la copie du '+fmt(k,{day:'numeric',month:'long'})+'.';say(t);setTimeout(()=>{if($('msg').textContent===t)say('')},8000)}}""")
r("sync(){SY.go()},","sync(){SY.go()},reco(k){const o=CO.read(k);if(!o)return;for(const c of COL)for(const[i,x]of Object.entries(o[c]||{}))if(x&&typeof x==='object'&&JSON.stringify(x)!==JSON.stringify(S[c][i]))put(c,i,x);close()},")
r("const SAY={","const SAY={reco:()=>'Copie reprise',")
r("return SY.html()+`<form","return SY.html()+CO.html()+`<form")
r("reg30()):'Journée passée'}</p>","reg30()):'Journée passée'}${navigator.onLine?'':'. Hors ligne, tout est gardé ici'}</p>")
