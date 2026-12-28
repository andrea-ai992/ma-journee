# Comptes : e-mail et mot de passe (Supabase, même base que l'appli cuisine). Remplace la clé GitHub.
# La clé ci-dessous est la clé publique : la table n'est lisible que par son propriétaire (voir comptes.sql).
SB='https://ocbhzpcnegfhrhdwkget.supabase.co'
PK='sb_publishable_oLjGqDexx2vEpXn5zIHqKA_4PprP5vW'
r("connect-src 'self' ","connect-src 'self' "+SB+" ")
r("// ---- synchronisation par un dépôt GitHub privé","""// ---- comptes
const CPT=(()=>{const K='ma-journee-compte',URL='@@SB@@',PK='@@PK@@',RG='ma-journee-range-',LOC=['ma-journee-v1','ma-journee-dates','ma-journee-attente','ma-journee-ia','ma-journee-copie','ma-journee-minuteur','ma-journee-cle'];
  const rd=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},cur=()=>{const x=rd(K);return x?.id?x:null};
  const moi=cur()?.id||'';let sans=false,occ=false;
  // Un autre onglet a pu changer de compte : celui-ci ne doit plus rien écrire.
  const mine=()=>{if((cur()?.id||'')===moi)return true;if(ready){ready=false;location.reload()}return false};
  addEventListener('storage',e=>{if(e.key===K||e.key===null)mine()});
  const call=(p,o={},t='')=>fetch(URL+p,{...o,cache:'no-store',credentials:'omit',signal:AbortSignal.timeout?.(30000),headers:{apikey:PK,'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{}),...o.headers}});
  const ses=(j,p)=>({...p,id:j.user.id,email:j.user.email||p?.email||'',nom:j.user.user_metadata?.prenom||p?.nom||'',at:j.access_token,rt:j.refresh_token,exp:Date.now()+num(j.expires_in,3600)*1000,perdu:0});
  const keep=x=>localStorage.setItem(K,JSON.stringify(x)),dit=t=>{const e=new Error(t);e.known=1;return e};
  const lock=f=>navigator.locks?navigator.locks.request('ma-journee-session',f):f();
  // Jeton court, renouvelé tout seul. Sans réseau, la personne reste connectée.
  const jeton=old=>lock(async()=>{const c=cur();if(!c||c.id!==moi)throw dit('Compte déconnecté.');if(c.perdu)throw dit('Reconnecte-toi pour reprendre la synchronisation.');
    if(c.at!==old&&c.exp-60000>Date.now())return c.at;
    const q=await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:c.rt})});
    if(q.ok){const n=ses(await q.json(),c);if(cur()?.id!==moi)throw dit('Compte déconnecté.');keep(n);return n.at}
    if([400,401,403].includes(q.status)){if(cur()?.id===moi)keep({...c,perdu:1});throw dit('Reconnecte-toi pour reprendre la synchronisation.')}
    throw dit('Le service des comptes ne répond pas bien ('+q.status+'). Nouvel essai plus tard.')});
  async function rest(p,o){let t=await jeton(),q=await call('/rest/v1/ma_journee_donnees'+p,o,t);if(q.status===401){t=await jeton(t);q=await call('/rest/v1/ma_journee_donnees'+p,o,t)}return q}
  const ERR={invalid_credentials:'E-mail ou mot de passe incorrect.',user_already_exists:'Cet e-mail a déjà un compte. Touche « J’ai déjà un compte ».',email_exists:'Cet e-mail a déjà un compte. Touche « J’ai déjà un compte ».',weak_password:'Mot de passe trop facile à deviner. Choisis-en un plus long.',email_address_invalid:'Cette adresse e-mail n’est pas acceptée.',validation_failed:'Vérifie l’adresse e-mail.',signup_disabled:'Les nouvelles inscriptions sont fermées pour le moment.',over_request_rate_limit:'Trop d’essais. Attends quelques minutes.',same_password:'C’est déjà ton mot de passe.',reauthentication_needed:'Déconnecte-toi, reconnecte-toi, puis réessaie.',user_banned:'Ce compte est bloqué.'};
  const mal=async q=>{let j={};try{j=await q.json()}catch{}return ERR[j.error_code]||(q.status===429?ERR.over_request_rate_limit:'Ça n’a pas marché ('+q.status+'). Réessaie dans un moment.')};
  const plein=()=>COL.some(c=>c!=='prefs'&&Object.keys(S[c]).length>0)||!!S.prefs.main?.begun;
  // Chaque compte a ses propres données sur l'appareil. Celles qui ne sont pas à l'écran attendent dans RG.
  function range(vers,add){const de=moi||'local',a={};for(const k of LOC){const v=localStorage.getItem(k);if(v!==null)a[k]=v}
    const t=rd(RG+vers)||{};
    if(add){const x=SY.pour(rd(LOC[0])||{},rd(LOC[1])||[],t[LOC[0]]?rd2(t):null);t[LOC[0]]=JSON.stringify(x.data);t[LOC[1]]=JSON.stringify(x.dates);t[LOC[2]]=JSON.stringify(x.att);for(const k of['ma-journee-ia','ma-journee-minuteur'])if(!t[k]&&a[k])t[k]=a[k]}
    else if(plein()||moi)localStorage.setItem(RG+de,JSON.stringify(a));
    return()=>{for(const k of LOC)k in t?localStorage.setItem(k,t[k]):localStorage.removeItem(k);if(!(LOC[0]in t))localStorage.setItem(LOC[0],'{}');if(vers!==de)localStorage.removeItem(RG+vers)}}
  const rd2=t=>{const p=k=>{try{return JSON.parse(t[k])}catch{return null}};return{data:p(LOC[0])||{},dates:p(LOC[1])||[],att:p(LOC[2])}};
  async function passe(n,add){ready=false;await SY.stop();try{const vers=n?.id||'local';if(vers===(moi||'local'))keep(n);else{const fin=range(vers,add&&!moi);if(n)keep(n);else localStorage.removeItem(K);fin()}}catch{ready=true;throw dit('Il n’y a plus assez de place sur cet appareil.')}location.reload()}
  const essai=async(m,f)=>{if(occ)return;occ=true;m.textContent='Un instant…';try{m.textContent=await f()||''}catch(e){m.textContent=e.known?e.message:navigator.onLine?'Connexion impossible. Vérifie ton réseau et réessaie.':'Il faut Internet pour cette étape.'}finally{occ=false}};
  return{on:()=>!!moi,mine,rest,plein,moi:()=>cur()||{},base:'ma-journee-copies'+(moi?'-'+moi:''),
    sans(){sans=true},
    entre:(up,f,m)=>essai(m,async()=>{const v=n=>f.elements[n]?.value||'',email=v('email').trim(),password=v('pw');
      if(up&&password.length<8)return'Il faut au moins 8 caractères.';
      const q=await call(up?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify(up?{email,password,data:{prenom:v('prenom').trim()}}:{email,password})});
      if(!q.ok)return mal(q);const j=await q.json();if(!j.access_token)return'Compte créé. Ouvre l’e-mail de confirmation, puis connecte-toi.';
      await passe(ses(j),!!f.elements.add?.checked)}),
    mdp:(f,m)=>essai(m,async()=>{const password=f.elements.pw.value;if(password.length<8)return'Il faut au moins 8 caractères.';const q=await call('/auth/v1/user',{method:'PUT',body:JSON.stringify({password})},await jeton());if(!q.ok)return mal(q);f.reset();return'Mot de passe changé.'}),
    async sortir(m){if(occ)return;occ=true;m.textContent='Un instant…';await SY.go();const c=cur();
      if(SY.reste()&&!U.sure){U.sure=1;occ=false;m.textContent='Des changements ne sont pas encore partis en ligne. Ils resteront sur cet appareil et partiront quand tu te reconnecteras ici. Touche encore « Me déconnecter » pour confirmer.';return}
      if(c?.at)call('/auth/v1/logout?scope=local',{method:'POST',keepalive:true},c.at).catch(()=>{});try{await passe(null)}catch(e){m.textContent=e.message}occ=false},
    accueil(){if(moi){const w=SY.att();return w?`<h1>Un instant</h1><p class="dim" role="status">${w===1?'Je récupère tes données…':esc(w)}</p>${w===1?'':b('sync','Réessayer','go')+(cur()?.perdu?b('cpt:in','Me reconnecter'):b('sans','Continuer sans attendre'))}`:''}
      return sans||SY.on()?'':`<h1>Ma journée</h1><p class="dim">Tes habitudes, ton agenda et tes objectifs au même endroit. Avec un compte, tu les retrouves sur ton téléphone et ton ordinateur. Les autres comptes n’y ont pas accès.</p>${b('cpt:up','Créer mon compte','go')}${b('cpt:in','J’ai déjà un compte')}${b('sans','Continuer sans compte','txt dim','style="min-height:44px;text-align:center"')}`},
    form(k){const up=k==='up',c=cur();return`<form data-f="compte">${head(up?'Créer mon compte':c?'Me reconnecter':'Me connecter')}
      ${up?'<label>Prénom<input name="prenom" maxlength="40" autocomplete="given-name" required></label>':''}
      <label>E-mail<input name="email" type="email" maxlength="200" required autocomplete="${up?'email':'username'}" autocapitalize="off" spellcheck="false" value="${esc(c?.email||'')}"></label>
      <label>Mot de passe${up?' (8 caractères au moins)':''}<input name="pw" id="pw" type="password" required ${up?'minlength="8"':''} maxlength="72" autocomplete="${up?'new-password':'current-password'}" autocapitalize="off" spellcheck="false"></label>
      <label class="chk"><input type="checkbox" id="oeil"><span>Afficher le mot de passe</span></label>
      ${!moi&&plein()?`<label class="chk"><input type="checkbox" name="add" checked><span>Mettre dans ce compte ce qui est déjà sur cet appareil. Décoche si ces données sont à quelqu’un d’autre.</span></label>`:''}
      <p class="bad" id="err" role="alert"></p><button class="go">${up?'Créer mon compte':'Me connecter'}</button>
      ${c?'':b(up?'cpt:in':'cpt:up',up?'J’ai déjà un compte':'Créer un compte','','type="button"')}
      ${up?'<p class="dim sm">Note bien ton mot de passe : il n’y a pas encore d’e-mail pour le retrouver.</p>':`<details class="fold"><summary><span class="f">Mot de passe oublié</span></summary><p class="dim">Sur un appareil où tu es encore connecté, va dans Réglages, « Mon compte », puis « Changer mon mot de passe ». Sinon, demande à la personne qui t’a donné l’appli.</p></details>`}</form>`},
    html(){const c=cur();return`<section style="margin-bottom:26px">${head('Mon compte')}<p style="margin-top:8px">${c.nom?`<b>${esc(c.nom)}</b><br>`:''}<span class="dim" style="overflow-wrap:anywhere">${esc(c.email)}</span></p><p class="dim" id="syn" role="status">${esc(SY.etat())}</p>
      <div class="row">${c.perdu?b('cpt:in','Me reconnecter','go f'):b('sync','Synchroniser','f')}${b('sortir','Me déconnecter','f')}</div>
      <details class="fold" style="margin-top:12px"><summary><span class="f">Changer mon mot de passe</span></summary><form data-f="mdp"><input type="email" autocomplete="username" value="${esc(c.email)}" hidden><label>Nouveau mot de passe (8 caractères au moins)<input name="pw" type="password" required minlength="8" maxlength="72" autocomplete="new-password"></label><p class="dim" id="mdpm" role="status"></p><button>Changer</button></form></details></section>`},
    invite:()=>SY.on()||!plein()||localStorage.getItem('ma-journee-invite')?'':`<div class="row">${go1('cpt:up','Créer ton compte','Retrouve tes données sur tous tes appareils','f')}${b('noinv','×','sq rd','aria-label="Ne plus proposer"')}</div>`}})();
// ---- synchronisation""".replace('@@SB@@',SB).replace('@@PK@@',PK))

# --- moteur de synchronisation : même fusion, mais le contenu vit dans le compte
r("let cfg=null,dates=new Map()","let ver=0,cfg=null,dates=new Map()")
r("const save=()=>{try{","const save=()=>{if(!CPT.mine())return;try{")
r("  async function pull(){","""  async function pullC(){const q=await CPT.rest('?select=data,version'+(ver?'&version=neq.'+ver:''));if(!q.ok)throw badC(q.status);const l=await q.json();if(!l.length){if(!ver)remote=new Map();return}
    const o=l[0].data;if(o?.app!=='ma-journee-sync'||!o.items||typeof o.items!=='object'){const e=new Error('Les données du compte sont illisibles. Rien n’a été modifié.');e.known=1;throw e}
    ver=l[0].version;remote=new Map(Object.entries(o.items).filter(([,x])=>Array.isArray(x)&&Number.isFinite(x[0])))}
  // Écrit seulement si personne n'a écrit entre-temps. Faux : il faut relire d'abord.
  async function pushC(items){const n=ver+1,data={app:'ma-journee-sync',v:1,items},H={Prefer:'return=representation'};
    const w=ver?await CPT.rest('?select=version&version=eq.'+ver,{method:'PATCH',headers:H,body:J({data,version:n,updated_at:new Date().toISOString()})}):await CPT.rest('?select=version',{method:'POST',headers:H,body:J({data,version:1})});
    if(w.status===409){ver=0;return false}if(!w.ok)throw badC(w.status);if(!(await w.json()).length){ver=0;return false}ver=n;return true}
  const badC=s=>{const e=new Error('La sauvegarde en ligne ne répond pas bien ('+s+'). Tes données restent sur cet appareil.');e.known=1;return e};
  async function pull(){if(cfg.cpt)return pullC();""")
r("sent.set(k,items[k])}save();\n","sent.set(k,items[k])}save();\n        if(cfg.cpt){if(!await pushC(items))continue}else{\n")
r("const j=await w.json();sha=j.content?.sha;etag='';remote=","const j=await w.json();sha=j.content?.sha;etag=''}\n        remote=")
# Première rencontre entre un appareil et un compte : pas de valeur commune connue (u). On ne double jamais un compteur.
r("const join=(k,b,m,o,me)=>{","const join=(k,b,m,o,me,u)=>{")
r("if(J(m)===J(o)||J(b)===J(m))return o;if(J(b)===J(o))return m;","if(J(m)===J(o)||J(b)===J(m))return o;if(!u&&J(b)===J(o))return m;")
r("add=(x,y,z)=>Math.max(","add=(x,y,z)=>u?Math.max(num(x),num(y)):Math.max(")
r("v=join(k,b[1],m,o,dt>t)","v=join(k,b[1],m,o,dt>t,b[2])")
r("finally{busy=false;const s=$('syn');","finally{busy=false;if(vu!==(vu=!!(last||err))&&ready&&!$('dlg').open)render();const s=$('syn');")
r("let ver=0,cfg=null","let vu=false,passer=false,ver=0,cfg=null")
r("const c=rd(CK);if(c?.key&&c?.owner){cfg=c;run()}}","if(CPT.on()){cfg={cpt:1};run();return}const c=rd(CK);if(c?.key&&c?.owner){cfg=c;run()}}")
r("  return{on:()=>!!cfg,court,","""  return{on:()=>!!cfg,court,etat:()=>status(),reste:()=>!!cfg&&(ahead()||!last),
    // Tant que le compte n'a pas répondu, un appareil vide ne propose pas de repartir de zéro.
    att:()=>!cfg?.cpt||passer||last||Object.keys(S.habits).length||S.prefs.main?.begun?'':err||(!busy&&!navigator.onLine?'Il faut Internet pour récupérer tes données la première fois.':1),passe(){passer=true},
    async stop(){cfg=null;clearTimeout(timer);for(let n=0;busy&&n<60;n++)await new Promise(f=>setTimeout(f,100))},
    // Données d'un appareil sans compte (d, dd) à verser dans un compte, avec ce que ce compte avait déjà ici (t).
    pour(d,dd,t){const data=t?.data||{},dates=new Map(t?.dates||[]),B=new Map(t?.att?.b||[]),src=new Map(dd),put=(k,v)=>{dates.set(k,Math.max(src.get(k)||0,2+Math.floor(Math.random()*1e6)));if(v!==null)B.set(k,[0,null,1])};
      for(const c of COL){const T=data[c]||={};for(const[i,x]of Object.entries(d[c]||{})){if(!x||typeof x!=='object')continue;
          if(c!=='days'){if(!(i in T)){T[i]=x;put(c+'/'+i,x)}continue}
          const y=T[i]||={};for(const[f,z]of Object.entries(x))if(f==='v'){const V=y.v||={};for(const[h,n]of Object.entries(z||{}))if(!(h in V)){V[h]=n;put('days/'+i+'/v/'+h,n)}}else if(!(f in y)){y[f]=z;put('days/'+i+'/'+f,z)}}}
      return{data,dates:[...dates],att:{b:[...B],s:t?.att?.s||[]}}},""")
i=s.index("    html:()=>cfg?`<section");j=s.index("}})();",i)
s=s[:i]+"""    html:()=>cfg?.cpt?CPT.html():`<section style="margin-bottom:26px">${head('Mon compte')}<p class="dim" style="margin:8px 0 14px">${cfg?'Cet appareil se synchronise encore avec ta clé GitHub. Avec un compte, tu n’en as plus besoin.':'Crée un compte pour retrouver tes données sur ton téléphone et ton ordinateur. Les autres comptes n’y ont pas accès.'}</p>${cfg?`<p class="dim sm" id="syn" role="status">${esc(status())}</p>`:''}<div class="row">${b('cpt:up','Créer mon compte','go f')}${b('cpt:in','J’ai déjà un compte','f')}</div></section>`"""+s[j:]
i=s.index("    async connect(key){");j=s.index("    html:()=>cfg?.cpt",i);s=s[:i]+s[j:]
r("if(k==='key'){SY.connect(g('key'));return}","if(k==='compte'){CPT.entre(id==='up',f,$('err'));return}if(k==='mdp'){CPT.mdp(f,$('mdpm'));return}")
r("function put(c,id,o){if(!ready)return;","function put(c,id,o){if(!ready||local&&!CPT.mine())return;")
r("indexedDB.open('ma-journee-copies',1)","indexedDB.open(CPT.base,1)")
# --- écrans
r("async unsync(){SY.off();open('data','1')},","cpt(k){open('compte',k)},sans(){CPT.on()?SY.passe():CPT.sans();top0()},sortir(){CPT.sortir($('syn'))},noinv(){try{localStorage.setItem('ma-journee-invite','1')}catch{}},")
r("const F={","const F={\ncompte(k){return CPT.form(k)},")
r("start(){return`<h1>Choisis tes premières habitudes</h1>","start(){const a=CPT.accueil(),n=CPT.moi().nom,t='Choisis tes premières habitudes';if(a)return a;return`${n?`<h1>Bienvenue ${esc(n)}</h1><h2>${t}</h2>`:`<h1>${t}</h1>`}")
r("const synL=()=>SY.on()?['Synchronisation','Active sur cet appareil. Copie de secours aussi ici']:['Synchroniser mes appareils','Et garder ou reprendre une copie de secours'];","const synL=()=>CPT.on()?['Mon compte',CPT.moi().perdu?'<span class=\"bad\">Reconnecte-toi pour synchroniser</span>':esc(CPT.moi().email)]:SY.on()?['Mon compte','Créer un compte pour remplacer la clé GitHub']:['Créer un compte ou me connecter','Pour retrouver tes données sur tous tes appareils'];")
r(":'Synchroniser avec le téléphone';",":'Créer mon compte';")
r("${adL(d)}${document","${CPT.invite()}${adL(d)}${document")
r("document.addEventListener('submit',e=>{","document.addEventListener('change',e=>{if(e.target.id==='oeil')$('pw').type=e.target.checked?'text':'password'});\ndocument.addEventListener('submit',e=>{")
r(".chk input{width:24px;",".chk input{flex:none;width:24px;")
r("${b('data','J’utilise déjà l’appli ailleurs')}","${b('data','J’ai une copie de secours à reprendre')}")
r("touche « J’utilise déjà l’appli ailleurs », colle le texte sous « Copie de secours », puis « Reprendre ».","touche « J’ai déjà un compte » et connecte-toi. Sans compte : « Continuer sans compte », puis « J’ai une copie de secours à reprendre », colle le texte et touche « Reprendre ».")
# La page du compte ne montre que le compte. Les copies ont leur propre page, rangée dans Réglages > Aide.
r("data(){return SY.html()+CO.html()+`<form","data(){return SY.html()},\nsecours(){return`<div style=\"margin-bottom:18px\">${head('Mes sauvegardes')}<p class=\"dim\" style=\"margin-top:8px\">Tu n’as rien à faire ici en temps normal. Cette page sert seulement si tu perds des données.</p></div>`+CO.html()+`<form")
r("data(){open('data','1')},","data(){open('data','1')},secours(){open('secours','1')},")
r("${b('data','J’ai une copie de secours à reprendre')}","${CPT.on()?'':b('secours','J’ai une copie de secours à reprendre')}")
r("<summary><span class=\"f\">Aide</span></summary>","<summary><span class=\"f\">Aide</span></summary>${b('secours','Récupérer des données perdues','txt dim','style=\"line-height:1.4;min-height:44px\"')}")
r("${cpD()?'Dernière copie le '+esc(fmt(cpD(),{day:'numeric',month:'long'})):'Aucune copie pour l’instant'}. Tes données sont seulement ici.","Tes données sont seulement sur cet appareil.")
i=s.index("`<section style=\"margin-bottom:26px\">${head('Mon compte')}<p class=\"dim\" style=\"margin:8px 0 14px\">${cfg?");j=s.index("</section>`",i)
s=s[:i]+"""`<section style="display:flex;flex-direction:column;gap:12px">${head('Mon compte')}<p class="dim">Avec un compte, tu retrouves tes données sur ton téléphone et ton ordinateur.</p>${b('cpt:up','Créer mon compte','go')}${b('cpt:in','J’ai déjà un compte')}"""+s[j:]
