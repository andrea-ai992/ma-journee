r('<meta name="robots" content="noindex">','''<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; manifest-src 'self'; worker-src 'self'; connect-src 'self' https://api.github.com https://api.anthropic.com; base-uri 'none'; form-action 'none'">''')
r("""if(local){try{localStorage.setItem(LS,JSON.stringify(S))}catch{say('Ce navigateur ne garde pas les données.')}}""","if(local)SY.changed();")
r("${b('data','J’ai déjà des données à reprendre')}","${b('data','J’utilise déjà l’appli ailleurs')}")
r("const synOn=()=>false,","const synOn=()=>SY.on(),")
r("const synL=()=>['Copie de secours','Garder ou reprendre tes données'];","const synL=()=>SY.on()?['Synchronisation','Active sur cet appareil. Copie de secours aussi ici']:['Synchroniser mes appareils','Et garder ou reprendre une copie de secours'];")
r("const synB=()=>'Pas synchronisé';","const synB=()=>SY.on()?SY.court():'Synchroniser avec le téléphone';")
r("return`<form data-f=\"data\"><h2>Mes données</h2>","return SY.html()+`<form data-f=\"data\"><h2>Copie de secours</h2>")
r("""const A={
data()""","""const A={
sync(){SY.go()},async unsync(){SY.off();open('data','1')},
data()""")
r("  if(k==='data'){let o;","  if(k==='key'){SY.connect(g('key'));return}\n  if(k==='data'){let o;")
r("// ---- calculs","""// ---- synchronisation par un dépôt GitHub privé
const SY=(()=>{const REPO='ma-journee-donnees',FILE='data.json',MK='ma-journee-dates',CK='ma-journee-cle',BK='ma-journee-attente',rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const okId=x=>typeof x==='string'&&/^[\\\\w.-]{1,80}$/.test(x)&&!/^\\\\.+$|^(__proto__|constructor|prototype)$/.test(x);
  let cfg=null,dates=new Map(),prev=new Map(),remote=new Map(),etag='',sha,bases=new Map(),sent=new Map(),busy=false,again=false,timer,last=0,err='';
  // Chaque valeur du jour a sa propre date : deux appareils peuvent remplir la même journée.
  const flat=()=>{const m=new Map();for(const c of COL)for(const[i,o]of Object.entries(S[c]))if(c!=='days')m.set(c+'/'+i,o);else for(const[f,x]of Object.entries(o))if(f==='v')for(const[h,n]of Object.entries(x||{}))m.set('days/'+i+'/v/'+h,n);else m.set('days/'+i+'/'+f,x);return m};
  const apply=(k,o)=>{const p=k.split('/');if(!COL.includes(p[0])||!p.slice(1).every(okId))return false;
    if(p[0]!=='days'){if(p.length!==2||o!==null&&(typeof o!=='object'||Array.isArray(o)))return false;if(o===null)delete S[p[0]][p[1]];else S[p[0]][p[1]]=o;return true}
    if(!/^\\\\d{4}-\\\\d\\\\d-\\\\d\\\\d$/.test(p[1])||!(p.length===3&&p[2]!=='v'||p.length===4&&p[2]==='v'))return false;
    const d=S.days[p[1]]={...S.days[p[1]]};if(p.length===4){d.v={...d.v};if(o===null)delete d.v[p[3]];else d.v[p[3]]=num(o)}else if(o===null)delete d[p[2]];else d[p[2]]=o;return true};
  const save=()=>{try{localStorage.setItem(LS,JSON.stringify(S));localStorage.setItem(BK,JSON.stringify({b:[...bases],s:[...sent]}));localStorage.setItem(MK,JSON.stringify([...dates]))}catch{say('Ce navigateur ne garde pas les données.')}};
  // Valeur d'avant le premier changement pas encore envoyé : elle sert à réunir deux appareils modifiés chacun de leur côté.
  const J=JSON.stringify,mark=()=>{const now=flat(),t=Date.now(),dt=k=>{if(cfg&&!bases.has(k))bases.set(k,[dates.get(k)||0,prev.has(k)?prev.get(k):null]);dates.set(k,Math.max(t,(dates.get(k)||0)+1))};for(const[k,o]of now)if(J(prev.get(k))!==J(o))dt(k);for(const k of prev.keys())if(!now.has(k))dt(k);prev=now};
  // b : valeur commune, m : la nôtre, o : celle de l'autre appareil, me : la nôtre est la plus récente.
  const join=(k,b,m,o,me)=>{if(J(m)===J(o)||J(b)===J(m))return o;if(J(b)===J(o))return m;const p=k.split('/'),win=me?m:o,add=(x,y,z)=>Math.max(0,Math.round((num(x)+num(y)-num(z))*100)/100);if(m===null||o===null)return win;
    if(p[0]==='days'){if(p[2]==='v'){const h=S.habits[p[3]];return h&&tgt(h)===1&&!h.unit?win:add(o,m,b)}
      if(p[2]==='note'&&typeof m==='string'&&typeof o==='string')return!m||o.includes(m)?o:!o||m.includes(o)?m:(o+String.fromCharCode(10)+m).slice(0,4000);return win}
    if(p[0]==='sessions'||k==='prefs/bilan')return win;
    const r={};b=b||{};for(const f of new Set([...Object.keys(o),...Object.keys(m)])){const x=J(b[f])===J(m[f])?o[f]:J(b[f])===J(o[f])?m[f]:p[0]==='goals'&&f==='val'?add(o[f],m[f],b[f]):win[f];if(x!==undefined)r[f]=x}
    return p[0]==='events'&&num(r.e)<=num(r.s)?win:r};
  const enc=x=>{const u=new TextEncoder().encode(x);let r='';for(let i=0;i<u.length;i+=8192)r+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(r)},dec=x=>new TextDecoder().decode(Uint8Array.from(atob(x.replace(/\\\\s/g,'')),c=>c.charCodeAt(0)));
  const api=(p,o={})=>fetch('https://api.github.com'+p,{...o,cache:'no-store',credentials:'omit',signal:AbortSignal.timeout?.(30000),headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+cfg.key,...o.headers}});
  const path=()=>'/repos/'+encodeURIComponent(cfg.owner)+'/'+REPO;
  const bad=(s,h)=>{const e=new Error(s===401?'La clé est refusée ou a expiré. Crée-en une nouvelle.':s===403&&h?.get('x-ratelimit-remaining')==='0'?'GitHub demande une pause. Nouvel essai plus tard.':s===403||s===404?'La clé n’a pas accès au dépôt privé '+REPO+'.':'GitHub ne répond pas bien ('+s+'). Nouvel essai plus tard.');e.known=1;return e};
  async function pull(){const q=await api(path()+'/contents/'+FILE,{headers:etag?{'If-None-Match':etag}:{}});if(q.status===304)return;
    if(q.status===404){const z=await api(path());if(!z.ok)throw bad(z.status,z.headers);const i=await z.json();if(!i.private){const e=new Error('Le dépôt '+REPO+' est public. Passe-le en privé avant de synchroniser.');e.known=1;throw e}sha=undefined;etag='';remote=new Map();return}
    if(!q.ok)throw bad(q.status,q.headers);const j=await q.json();let o;try{o=JSON.parse(dec(j.content))}catch{}
    if(o?.app!=='ma-journee-sync'||!o.items||typeof o.items!=='object'){const e=new Error('Le fichier de synchronisation est illisible. Rien n’a été modifié.');e.known=1;throw e}
    sha=j.sha;etag=q.headers.get('etag')||'';remote=new Map(Object.entries(o.items).filter(([,x])=>Array.isArray(x)&&Number.isFinite(x[0])))}
  function merge(){let ch=false;for(const[k,[t,o]]of remote){const dt=dates.get(k)||0,z=sent.get(k);if(t===dt){bases.delete(k);sent.delete(k);continue}
      // Un envoi arrivé sans réponse n'est pas un changement de l'autre appareil.
      if(z&&z[0]===t&&bases.has(k))bases.set(k,z);const b=bases.get(k);
      if(b&&t>b[0]){const m=prev.has(k)?prev.get(k):null,v=join(k,b[1],m,o,dt>t),same=J(v)===J(o);if(J(v)!==J(m)){if(!apply(k,v))continue;ch=true}dates.set(k,same?t:Math.max(t,dt,Date.now())+1);same?bases.delete(k):bases.set(k,[t,o]);sent.delete(k)}
      else if(t>dt&&apply(k,o)){dates.set(k,t);bases.delete(k);sent.delete(k);ch=true}}
    prev=flat();save();if(ch)CO.later();return ch}
  const ahead=()=>[...dates].some(([k,t])=>t>(remote.get(k)?.[0]||0));
  async function run(){if(!cfg)return;if(busy){again=true;return}busy=true;again=false;clearTimeout(timer);
    try{for(let n=0;n<4;n++){await pull();if(!cfg)return;const ch=merge();if(ch&&ready&&!typing()&&!$('dlg').open)render();if(!ahead())break;
        const items=Object.fromEntries(remote);for(const[k,t]of dates)if(t>(remote.get(k)?.[0]||0)){items[k]=[t,prev.has(k)?prev.get(k):null];sent.set(k,items[k])}save();
        const w=await api(path()+'/contents/'+FILE,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'Synchronisation',content:enc(JSON.stringify({app:'ma-journee-sync',v:1,items})),...(sha?{sha}:{})})});
        if(w.status===409||w.status===422){etag='';continue}if(!w.ok)throw bad(w.status,w.headers);const j=await w.json();sha=j.content?.sha;etag='';remote=new Map(Object.entries(items));for(const[k,z]of[...sent]){if(dates.get(k)===z[0])bases.delete(k);else bases.set(k,z);sent.delete(k)}save();if(!ahead())break}
      last=Date.now();if(err&&$('msg').textContent===err)say('');err=''}
    catch(e){err=e.known?e.message:navigator.onLine?'Synchronisation impossible pour le moment. Tes données restent sur cet appareil.':'';if(e.known)say(err)}
    finally{busy=false;const s=$('syn');if(s)s.textContent=status();puce();if(again)later(500)}}
  const court=()=>busy?'Synchronisation…':!navigator.onLine?'Hors ligne':err?'Synchronisation à vérifier':last?status().replace(/\\.$/,''):'Pas encore synchronisé',puce=()=>{const s=$('synb');if(s)s.textContent=synB()};
  const later=(n=3000)=>{if(!cfg)return;clearTimeout(timer);timer=setTimeout(run,n)};
  const status=()=>busy?'Synchronisation en cours…':err||(!navigator.onLine?'Hors ligne. '+(bases.size?(bases.size>1?bases.size+' changements gardés ici partiront':'1 changement gardé ici partira')+' au retour de la connexion.':'La synchronisation reprendra toute seule.'):last?'Synchronisé à '+new Date(last).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'.':'Pas encore synchronisé.');
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')run();else if(ready&&cfg&&ahead())run()});addEventListener('online',()=>run());setInterval(()=>{if(document.visibilityState==='visible'&&!busy)run()},60000);
  // Deux fenêtres ouvertes sur le même ordinateur : chacune suit ce que l'autre enregistre.
  addEventListener('storage',e=>{if(e.key!==MK||!e.newValue||!ready)return;const o=rd(LS);if(!o)return;COL.forEach(c=>S[c]=o[c]||{});dates=new Map(rd(MK)||[]);const w=rd(BK);bases=new Map(w?.b||[]);sent=new Map(w?.s||[]);prev=flat();if(!typing()&&!$('dlg').open)render()});
  return{on:()=>!!cfg,court,changed(){mark();save();later()},go:()=>{const p=run();const s=$('syn');if(s)s.textContent=status();return p},off(){cfg=null;bases=new Map();sent=new Map();etag='';sha=undefined;remote=new Map();err='';last=0;say('');try{localStorage.removeItem(CK);localStorage.removeItem(BK)}catch{}},
    start(){dates=new Map(rd(MK)||[]);const w=rd(BK);bases=new Map(w?.b||[]);sent=new Map(w?.s||[]);prev=flat();for(const k of prev.keys())if(!dates.has(k))dates.set(k,1);const c=rd(CK);if(c?.key&&c?.owner){cfg=c;run()}},
    async connect(key){const m=$('syn');if(!key)return;m.textContent='Connexion…';cfg={key,owner:''};let q;try{q=await api('/user');if(!q.ok)throw bad(q.status,q.headers);cfg.owner=(await q.json()).login}catch(e){cfg=null;m.textContent=e.known?e.message:'Connexion impossible. Vérifie ton réseau.';return}
      err='';await run();if(err||!last){const t=err||'Connexion impossible. Vérifie ton réseau.';cfg=null;err='';last=0;say('');m.textContent=t;return}
      try{localStorage.setItem(CK,JSON.stringify(cfg))}catch{}if(Object.keys(S.habits).length)put('prefs','main',{...S.prefs.main,begun:true});open('data','1')},
    html:()=>cfg?`<section style="margin-bottom:26px"><h2>Synchronisation</h2><p class="dim" id="syn" role="status">${esc(status())}</p><p class="dim sm">Compte GitHub ${esc(cfg.owner)}, dépôt privé ${REPO}.</p><div class="row">${b('unsync','Déconnecter','f')}${b('sync','Synchroniser','go f')}</div></section>`:
      `<form data-f="key" style="margin-bottom:26px"><h2>Synchroniser téléphone et ordinateur</h2><p class="dim">Une seule clé suffit pour tous tes appareils. Elle ouvre un dépôt privé de ton compte GitHub, où passent tes données.</p><p>1. Sur l’ordinateur, <a href="https://github.com/settings/personal-access-tokens/new?name=Ma+journ%C3%A9e&description=Synchronisation&expires_in=365&contents=write" target="_blank" rel="noopener" style="color:var(--sun)">crée la clé sur GitHub</a>. Sous «&nbsp;Repository access&nbsp;», choisis «&nbsp;Only select repositories&nbsp;» et coche ${REPO}. Puis «&nbsp;Generate token&nbsp;», et copie la clé.</p><p>2. Colle-la ci-dessous, puis colle la même clé ici, sur ton autre appareil. Ne l’envoie à personne.</p><label>Ta clé<input name="key" id="key" type="password" required autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></label><p id="syn" class="dim" role="status"></p><button class="go">Connecter cet appareil</button></form>`}})();
// ---- calculs""".replace('\\\\','\\'))
r("COL.forEach(c=>S[c]=o[c]||{})}catch{}go()}","COL.forEach(c=>S[c]=o[c]||{})}catch{}SY.start();go()}")
