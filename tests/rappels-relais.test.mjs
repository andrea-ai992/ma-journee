// Relais des rappels avec une fausse base et de faux services de notification. Lancer : node tests/rappels-relais.test.mjs
import crypto from 'node:crypto';
const E={SUPABASE_URL:'https://sb.test',SUPABASE_SECRET_KEYS:'{"default":"sb_secret_x"}'};globalThis.Deno={env:{get:k=>E[k]},serve(){}};
const U={a:'11111111-1111-4111-8111-111111111111',s:'22222222-2222-4222-8222-222222222222'},cle={id:1,pub:null,priv:null,tic:'mot-du-minuteur'};let app=[],rap=[],recus=[];const etat={};
const filtre=(l,p)=>l.filter(r=>[...p].every(([k,v])=>['on_conflict','order'].includes(k)||(v==='is.null'?r[k]===null:String(r[k])===v.slice(3))));
globalThis.fetch=async(u,o={})=>{u=new URL(u);const h=new Headers(o.headers),R=(s,b)=>new Response(b===undefined?null:JSON.stringify(b),{status:s});
 if(u.host!=='sb.test'){recus.push({hote:u.host,h,corps:Buffer.from(o.body)});return R(etat[u.href]||201)}
 if(u.pathname==='/auth/v1/user'){const t=h.get('authorization').slice(7);return U[t]?R(200,{id:U[t]}):R(401,{})}
 if(h.get('apikey')!=='sb_secret_x')return R(401,{});const b=o.body?JSON.parse(o.body):null,T=u.pathname.replace('/rest/v1/','');
 if(T==='ma_journee_rappels_cle'){if(o.method==='PATCH'){if(cle.pub===null)Object.assign(cle,b);return R(204)}return R(200,[{...cle}])}
 if(T==='ma_journee_appareils'){if(o.method==='POST'){app=app.filter(x=>x.adresse!==b.adresse);app.unshift(b);return R(201)}const l=filtre(app,u.searchParams);if(o.method==='DELETE'){app=app.filter(x=>!l.includes(x));return R(204)}return R(200,l)}
 if(T==='rpc/ma_journee_rappels_pose'){rap=rap.filter(x=>x.user_id!==b.p_user);for(const x of b.p_liste)rap.push({...x,user_id:b.p_user,envoye:null});return R(200,b.p_liste.length)}
 if(T==='rpc/ma_journee_rappels_dus'){const l=rap.filter(x=>!x.envoye&&Date.parse(x.quand)<=Date.now()+1000);l.forEach(x=>x.envoye='1');return R(200,l.map(x=>({...x,appareils:app.filter(a=>a.user_id===x.user_id)})))}
 if(T==='ma_journee_rappels'){const l=filtre(rap,u.searchParams);if(o.method==='DELETE')rap=rap.filter(x=>!l.includes(x));else l.forEach(x=>Object.assign(x,b));return R(204)}
 throw Error(T)};
console.error=()=>{};
const{repond}=await import('../serveur/ma-journee-rappels/index.ts');
let ko=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ko++};
const va=async(a,qui,x={})=>{const r=await repond(new Request('https://sb.test/f',{method:'POST',headers:qui?{authorization:'Bearer '+qui}:{},body:JSON.stringify({a,...x})}));return[r.status,await r.json()]};
const mk=n=>{const e=crypto.createECDH('prime256v1');e.generateKeys();const auth=crypto.randomBytes(16);return{e,auth,a:{adresse:'https://web.push.apple.com/'+n,p256dh:e.getPublicKey('base64url'),auth:auth.toString('base64url'),nom:'iPhone'}}};
// Ce que fait l'iPhone à la réception (RFC 8291), écrit à part.
const lit=(d,c)=>{const sel=c.subarray(0,16),n=c[20],as=c.subarray(21,21+n),x=c.subarray(21+n),H=(s,k,i,l)=>Buffer.from(crypto.hkdfSync('sha256',k,s,i,l));
 const ikm=H(d.auth,d.e.computeSecret(as),Buffer.concat([Buffer.from('WebPush: info\0'),d.e.getPublicKey(),as]),32),k=H(sel,ikm,'Content-Encoding: aes128gcm\0',16),iv=H(sel,ikm,'Content-Encoding: nonce\0',12),z=crypto.createDecipheriv('aes-128-gcm',k,iv);z.setAuthTag(x.subarray(-16));const t=Buffer.concat([z.update(x.subarray(0,-16)),z.final()]);return JSON.parse(t.subarray(0,t.lastIndexOf(2)).toString())};
const chez=d=>recus.map(r=>{try{return lit(d,r.corps)}catch{return null}}).filter(Boolean);
const I=mk('andrea'),M=mk('mac'),S=mk('soeur');
for(const a of['cle','abonner','retirer','poser','essai'])ok((await va(a,''))[0]===401&&(await va(a,'faux'))[0]===401,a+' refusé sans compte');
const[k1,k2]=await Promise.all([va('cle','a'),va('cle','s')]);ok(k1[1].cle.length===87&&k1[1].cle===k2[1].cle&&!/"d"/.test(JSON.stringify(k1)),'une seule clé publique, jamais la clé privée');
ok((await va('abonner','a',{appareil:{...I.a,adresse:'https://exemple.com/x'}}))[0]===400&&(await va('abonner','a',{appareil:{...I.a,adresse:'https://web.push.apple.com.exemple.com/x'}}))[0]===400&&(await va('abonner','a',{appareil:{...I.a,p256dh:'x'}}))[0]===400,'adresse ou clé inconnue refusée');
ok((await va('poser','a',{rappels:[{cle:'x',quand:Date.now()+9e5,titre:'X'}]}))[1].appareils===0&&!rap.length,'sans appareil, rien n’est gardé');
for(const[d,q]of[[I,'a'],[M,'a'],[S,'s']])await va('abonner',q,{appareil:d.a});
ok((await va('essai','a',{adresse:I.a.adresse}))[1].ok&&recus.length===1,'essai parti sur un seul appareil');ok((await va('essai','a',{adresse:S.a.adresse}))[0]===410,'pas d’essai chez quelqu’un d’autre');
{const r=recus[0],m=lit(I,r.corps),[,t,k]=/^vapid t=(.+), k=(.+)$/.exec(r.h.get('authorization')),p=t.split('.'),c=JSON.parse(Buffer.from(p[1],'base64url')),pub=Buffer.from(k,'base64url'),j=crypto.createPublicKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:pub.subarray(1,33).toString('base64url'),y:pub.subarray(33).toString('base64url')}});
 ok(m.web_push===8030&&m.notification.title==='🔔 Exemple de rappel'&&/^https:/.test(m.notification.navigate),'message lisible par l’appareil');ok(crypto.verify('sha256',Buffer.from(p[0]+'.'+p[1]),{key:j,dsaEncoding:'ieee-p1363'},Buffer.from(p[2],'base64url'))&&c.aud==='https://web.push.apple.com'&&c.exp-Date.now()/1000<86400&&k===k1[1].cle,'signature valable')}
recus=[];const L=[{cle:'e/1/1',quand:Date.now(),titre:'Dentiste',texte:'Dans 1 h, à 15:00.'},{cle:'e/2/1',quand:Date.now()+36e5,titre:'Plus tard'}];
ok((await va('poser','a',{rappels:L}))[1].rappels===2,'liste posée');ok((await va('poser','a',{rappels:Array(501).fill(L[0])}))[0]===400,'liste trop longue refusée');
ok((await va('tic','',{}))[0]===401&&(await va('tic','a',{tic:'mot-du-minuteuX'}))[0]===401&&!recus.length,'minuteur protégé');
const T={tic:'mot-du-minuteur'};ok((await va('tic','',T))[1].partis===2&&chez(I)[0]?.notification.body==='Dans 1 h, à 15:00.'&&chez(M).length===1&&!chez(S).length&&recus.length===2,'le rappel à l’heure part sur l’iPhone et le Mac, pas chez la soeur');
ok((await va('tic','',T))[1].partis===0,'jamais deux fois');
await va('poser','a',{rappels:[{...L[0],cle:'b'}]});etat[I.a.adresse]=410;etat[M.a.adresse]=500;await va('tic','',T);ok(app.length===2&&rap.find(x=>x.cle==='b').envoye===null,'appareil supprimé oublié, panne : nouvel essai prévu');
etat[M.a.adresse]=201;ok((await va('tic','',T))[1].partis===1,'nouvel essai réussi');
await va('abonner','s',{appareil:M.a});ok(app.find(x=>x.adresse===M.a.adresse).user_id===U.s,'un appareil suit le compte ouvert dessus');
await va('retirer','a',{adresse:S.a.adresse});ok(app.length===2,'on ne retire pas l’appareil d’un autre');await va('poser','s',{rappels:[L[1]]});ok((await va('retirer','s',{adresse:S.a.adresse}))[1].appareils===1&&(await va('retirer','s',{adresse:M.a.adresse}))[1].appareils===0&&!rap.some(x=>x.user_id===U.s),'dernier appareil retiré : liste effacée');
ok((await va('constructor','a'))[0]===400,'action inconnue');
console.log(ko?ko+' échec(s)':'tout passe');process.exit(ko?1:0);
