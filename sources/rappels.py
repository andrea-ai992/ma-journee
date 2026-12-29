# Notifications : la liste des rappels à venir est calculée ici, puis envoyée par serveur/ma-journee-rappels, appli fermée ou non.
r("  return{on:()=>!!moi,mine,rest,relais,agents,plein,","""  async function rappels(o){const p='/functions/v1/ma-journee-rappels',f={method:'POST',body:JSON.stringify(o)};let t=await jeton(),q=await call(p,f,t);if(q.status===401){t=await jeton(t);q=await call(p,f,t)}
    let j=null;try{j=await q.json()}catch{}if(q.ok&&j)return j;const e=dit(q.status===404?'Les notifications ne sont pas encore installées.':j?.erreur||'Les notifications ne répondent pas. Réessaie dans un moment.');e.code=q.status;throw e}
  return{on:()=>!!moi,mine,rest,relais,agents,rappels,plein,""")
r("// ---- IA : les agents de TRACKR","""// ---- notifications
const NT=(()=>{const K='ma-journee-notif',rd=()=>{try{return JSON.parse(localStorage.getItem(K))}catch{return null}},sait=()=>'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
  let occ=false,fait='',tm,vu=false;
  const ici=()=>{const x=rd();return!!x&&CPT.on()&&x.id===CPT.moi().id&&sait()&&Notification.permission==='granted'},push=()=>!!S.prefs.rappels?.push;
  const at=(d,s,al)=>{const[y,m,j]=d.split('-').map(Number);return al>0&&al<1440?new Date(y,m-1,j,0,s).getTime()-al*60000:new Date(y,m-1,j,0,s-al).getTime()};
  const jl=d=>fmt(d,{weekday:'long',day:'numeric',month:'long'});
  // Rappels à venir : 60 jours pour l'agenda, 14 pour les habitudes. La liste est refaite à chaque ouverture.
  function liste(){const n=Date.now(),t0=today(),p=RP.o(),m=new Map(),mets=(k,q,titre,texte)=>{if(q>n+5000&&q<n+60*864e5)m.set(k+'/'+q/60000,{cle:k+'/'+q/60000,quand:q,titre,texte})};
    const heure=(k,x,d,s)=>{for(const al of alE(x))mets(k,at(d,s,al),x.name,al===0?'C’est l’heure : '+T(s)+'.':al<1440?'Dans '+D(al)+', à '+T(s)+'.':al===1440?'Demain à '+T(s)+'.':cap(jl(d))+' à '+T(s)+'.')};
    for(let i=0;i<=91;i++){const d=add(t0,i);for(const e of evOn(d))heure('e/'+e.id,e,d,num(e.s));
      for(const e of adOn(d))if(e.st===d)for(const al of alE(e))mets('e/'+e.id,at(d,0,al),e.name,al<0?'C’est aujourd’hui.':al<1440?'C’est demain.':'C’est le '+jl(d)+'.');
      if(i>13)continue;
      if(p.ha)for(const h of habits())if(h.kind!=='limit'&&h.per!=='week'&&hT(h)!==null&&onD(h,d)&&!(d===t0&&val(h,d)>=tgt(h)))mets('h/'+h.id,at(d,hT(h),0),h.name,'C’est l’heure de ton habitude.');
      const so=fromT(p.soir);if(so!==null&&!(d===t0&&Number.isInteger(S.days[d]?.mood)))mets('soir',at(d,so,0),'Mon bilan du soir','Une minute pour noter ta journée.')}
    for(const t of L('tasks'))if(!t.done&&t.date&&t.date>=t0&&hasH(t))heure('t/'+t.id,t,t.date,t.start);
    return[...m.values()].sort((a,c)=>a.quand-c.quand).slice(0,500)}
  // Après chaque synchronisation réussie : tous les appareils ont alors la même liste.
  async function pose(){if(!ready||!CPT.on()||!CPT.mine()||!push()||!navigator.onLine)return;const l=liste(),h=JSON.stringify(l);if(h===fait)return;
    try{const j=await CPT.rappels({a:'poser',rappels:l});fait=h;if(!j.appareils){if(ici()){fait='';await inscrit()}else put('prefs','rappels',{...RP.o(),push:false})}}catch{}}
  const apres=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(!vu){vu=true;verif().then(pose)}else pose()},1200)};
  const oct=x=>Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const nom=()=>/iPhone/.test(navigator.userAgent)?'iPhone':/iPad/.test(navigator.userAgent)?'iPad':/Android/.test(navigator.userAgent)?'Android':'Ordinateur';
  // Demande une adresse à l'appareil et la donne au relais.
  async function inscrit(){const g=await navigator.serviceWorker.ready;let s=await g.pushManager.getSubscription();
    if(!s){const k={userVisibleOnly:true,applicationServerKey:oct((await CPT.rappels({a:'cle'})).cle)};s=await g.pushManager.subscribe(k)}
    const j=s.toJSON(),z=x=>String(x||'').replace(/\\+/g,'-').replace(/[/]/g,'_').replace(/=+$/,'');await CPT.rappels({a:'abonner',appareil:{adresse:j.endpoint,p256dh:z(j.keys?.p256dh),auth:z(j.keys?.auth),nom:nom()}});
    localStorage.setItem(K,JSON.stringify({id:CPT.moi().id,adresse:j.endpoint,at:Date.now()}));if(!push())put('prefs','rappels',{...RP.o(),push:true})}
  // À l'ouverture : l'iPhone peut changer l'adresse d'un appareil, ou la personne retirer son accord.
  async function verif(){const x=rd();if(!x||!sait())return;try{if(x.id!==CPT.moi().id){await oublie();return}if(Notification.permission!=='granted'){await CPT.rappels({a:'retirer',adresse:x.adresse});localStorage.removeItem(K);return}
      const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();if(s&&s.endpoint===x.adresse&&Date.now()-x.at<864e5)return;await inscrit();if(!s||s.endpoint!==x.adresse)CPT.rappels({a:'retirer',adresse:x.adresse}).catch(()=>{})}catch{}}
  const oublie=async()=>{localStorage.removeItem(K);try{await(await(await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.unsubscribe()}catch{}};
  const dis=t=>{const m=$('ntm');if(m)m.textContent=t},page=()=>{if(U.dlg?.kind==='rap'){const y=$('dlg').scrollTop;open('rap','1');$('dlg').scrollTop=y;RP.prep()}else if(!$('dlg').open)render()};
  const essaie=async f=>{if(occ)return;occ=true;dis('Un instant…');try{const t=await f();page();dis(t||'')}catch(e){page();dis(e.known?e.message:navigator.onLine?'Ça n’a pas marché. Réessaie dans un moment.':'Il faut Internet pour cette étape.')}finally{occ=false}};
  const essai=async()=>{await CPT.rappels({a:'essai',adresse:rd()?.adresse||''});return'Essai envoyé. Il arrive dans quelques secondes.'};
  return{liste,apres,pret:push,
    etat:()=>ici()?'Activées sur cet appareil. Choisis combien de temps avant':push()?'Activées sur un autre appareil. Choisis combien de temps avant':'Être prévenu avant tes rendez-vous',
    // L'accord se demande tout de suite après le toucher, sinon l'iPhone le refuse.
    active:()=>{if(occ||!sait())return;const q=Notification.requestPermission();return essaie(async()=>{if(await q!=='granted')return'';await inscrit();fait='';await pose();return essai()})},
    essai:()=>essaie(essai),
    coupe:()=>essaie(async()=>{const x=rd(),j=await CPT.rappels({a:'retirer',adresse:x?.adresse||''});await oublie();if(!j.appareils)put('prefs','rappels',{...RP.o(),push:false});return'Notifications coupées sur cet appareil.'}),
    async quitte(){const x=rd();if(!x)return;try{await CPT.rappels({a:'retirer',adresse:x.adresse})}catch{}await oublie()},
    html(){const ios=/iPhone|iPad/.test(navigator.userAgent),m='<p class="dim sm" id="ntm" role="status"></p>',c=(t,u,x='')=>`<div class="card" style="display:flex;flex-direction:column;gap:10px"><p><b>${t}</b><br><span class="dim">${u}</span></p>${x}${m}</div>`;
      if(!CPT.on())return c('Il te faut un compte','C’est lui qui permet de te prévenir quand l’appli est fermée.',b('cpt:up','Créer mon compte','go','type="button"')+b('cpt:in','J’ai déjà un compte','','type="button"'));
      if(!sait())return ios?c('Ouvre l’appli depuis son icône','L’iPhone n’accepte les notifications que depuis l’icône Ma journée de l’écran d’accueil. Pas d’icône ? Dans Safari, touche Partager, puis « Sur l’écran d’accueil ».'):c(push()?'Activées sur ton téléphone':'À activer sur ton téléphone',push()?'Tes choix ci-dessous valent pour tous tes appareils.':'Cette fenêtre ne peut pas en recevoir. Ouvre Ma journée sur ton téléphone, puis Réglages, Notifications.');
      if(Notification.permission==='denied')return c('Notifications bloquées',ios?'Ouvre les Réglages de l’iPhone, Notifications, Ma journée, puis « Autoriser les notifications ».':'Autorise les notifications de ce site dans les réglages du navigateur, puis reviens ici.');
      return ici()?c('Activées sur cet appareil','Tu es prévenu même quand l’appli est fermée.',`<div class="row">${b('ntes','Faire un essai','f','type="button"')}${b('ntof','Désactiver','f','type="button"')}</div>`):c('Être prévenu sur cet appareil','Même quand l’appli est fermée. Ton appareil va te demander ton accord.',b('nton','Activer les notifications','go','type="button"'))}}})();
// ---- IA : les agents de TRACKR""")
r("last=Date.now();if(err&&","last=Date.now();NT.apres();if(err&&")
r("if(c?.at)call('/auth/v1/logout","await NT.quitte();if(c?.at)call('/auth/v1/logout")
