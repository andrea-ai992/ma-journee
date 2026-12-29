// Relais des agents avec un faux Supabase, un faux site TRACKR et un faux robot. Lancer : node tests/agents-relais.test.mjs
import{createHash,generateKeyPairSync,randomUUID,sign}from'node:crypto';
const E={SUPABASE_URL:'https://sb.test',SUPABASE_SECRET_KEYS:'{"default":"sb_secret_x"}'};globalThis.Deno={env:{get:k=>E[k]},serve(){}};
const ID={a:'11111111-1111-4111-8111-111111111111',b:'22222222-2222-4222-8222-222222222222',c:'33333333-3333-4333-8333-333333333333'};
const K=generateKeyPairSync('ed25519'),AUTRE=generateKeyPairSync('ed25519');let pub=K.publicKey,cles=0,vu=null,file=new Map();
const dits=[];for(const k of['error','warn'])console[k]=(...x)=>dits.push(x.join(' '));
const dort=ms=>new Promise(f=>setTimeout(f,ms));
globalThis.fetch=async(u,o={})=>{u=new URL(u);const h=new Headers(o.headers),R=(s,b)=>new Response(b===undefined?null:JSON.stringify(b),{status:s}),b=typeof o.body==='string'?JSON.parse(o.body):null;
 if(u.host==='trackr-app-nu.vercel.app'){cles++;return R(200,{cle:pub.export({format:'jwk'}).x})}
 if(u.host!=='sb.test')throw new Error('hôte imprévu '+u.host);
 if(u.pathname==='/auth/v1/user'){const t=h.get('authorization').slice(7);return ID[t]?R(200,{id:ID[t]}):R(401,{})}
 if(h.get('apikey')!=='sb_secret_x')return R(401,{});const p=u.pathname.replace('/rest/v1/','');
 if(p==='ma_journee_robot'){if(o.method==='POST'){vu=b.vu;return R(201)}return R(200,vu?[{vu}]:[])}
 if(p==='rpc/ma_journee_prends'){for(let i=0;i<5;i++){for(const[id,l]of file)if(!l.pris){l.pris=1;return R(200,{...l.demande,id})}await dort(5)}return R(200,null)}
 if(p==='rpc/ma_journee_attends'){for(let i=0;i<5;i++){const l=file.get(b.p_id);if(l?.reponse){file.delete(b.p_id);return R(200,l.reponse)}await dort(5)}return R(200,null)}
 if(p==='ma_journee_file'){if(o.method==='POST'){file.set(b.id,{demande:b.demande});return R(201)}const id=u.searchParams.get('id').slice(3);if(o.method==='DELETE'){file.delete(id);return R(204)}const l=file.get(id);if(l&&!l.reponse)Object.assign(l,b);return R(204)}
 throw new Error('chemin imprévu '+p)};
const{repond}=await import('../serveur/ma-journee-agents/index.ts');
let ko=0;const ok=(c,t,x='')=>{console.log((c?'ok   ':'FAIL ')+t,c?'':JSON.stringify(x));if(!c)ko++};
const lis=async r=>({s:r.status,j:await r.json()});
const va=async(b,qui='a',h={})=>lis(await repond(new Request('https://f.test/',{method:'POST',headers:{...(qui?{authorization:'Bearer '+qui}:{}),'content-type':'application/json',...h},body:typeof b==='string'||b instanceof Uint8Array?b:JSON.stringify(b)})));
const tete=(b,{k=K,t=Date.now(),n=randomUUID()}={})=>`${t}.${n}.${sign(null,Buffer.from(`ma-journee-agents.${t}.${n}.${createHash('sha256').update(b).digest('hex')}`),k.privateKey).toString('base64url')}`;
const bot=async(o,s={},corps)=>{const b=JSON.stringify(o);return lis(await repond(new Request('https://f.test/',{method:'POST',headers:{'content-type':'application/json','x-robot':s.brut||tete(b,s)},body:corps||b})))};
let r=await repond(new Request('https://f.test/',{method:'OPTIONS'}));ok(r.status===204&&r.headers.get('access-control-allow-origin')==='https://andrea-ai992.github.io','seule l’appli est autorisée');
ok((await va({a:'etat'},'')).s===401&&(await va({a:'etat'},'zz')).s===401,'sans compte : refusé');
ok((await va({a:'etat'})).j.pret===false,'robot jamais venu : pas prêt');r=await va({a:'pense',quoi:'voix',u:'bonjour'});ok(r.s===503&&/robot TRACKR/.test(r.j.erreur)&&!file.size,'robot arrêté : dit tout de suite, rien déposé',r);
// Le robot
r=await bot({a:'attends'});ok(r.s===200&&r.j.demande===null&&vu,'le robot passe, rien à faire',r);ok((await va({a:'etat'})).j.pret===true,'prêt');
const b0=JSON.stringify({a:'attends'}),n0=tete(b0);ok((await bot({a:'attends'},{brut:n0})).s===200&&(await bot({a:'attends'},{brut:n0})).s===401,'envoi recopié : refusé');
ok((await bot({a:'attends'},{k:AUTRE})).s===401,'autre clé : refusé');ok((await bot({a:'attends'},{t:Date.now()-3e5})).s===401,'trop vieux : refusé');ok((await bot({a:'attends'},{},'{"a":"rend"}')).s===401,'contenu changé : refusé');ok((await bot({a:'attends'},{brut:'abc'})).s===401,'en-tête illisible : refusé');ok(cles===1,'clé lue une seule fois, même attaqué',cles);
// Aller et retour
const tour=async f=>{let d=null;for(let i=0;i<20&&!d;i++)d=(await bot({a:'attends'})).j.demande;if(d)await bot({a:'rend',id:d.id,r:f(d)});return d};
let[p,d]=await Promise.all([va({a:'pense',quoi:'voix',u:'bonjour'}),tour(()=>({j:{reponse:'ok',actions:[]}}))]);ok(p.s===200&&p.j.j.reponse==='ok'&&d.quoi==='voix'&&d.u==='bonjour','demande et réponse',[p,d]);ok(!file.size,'effacé après la réponse');
[p,d]=await Promise.all([va(new Uint8Array(70000).fill(7),'a',{'content-type':'audio/mp4;codecs=mp4a'}),tour(()=>({texte:' Demain dentiste. '}))]);ok(p.s===200&&p.j.texte==='Demain dentiste.'&&d.type==='m4a'&&Buffer.from(d.son,'base64').equals(Buffer.alloc(70000,7)),'voix transcrite, son intact',p);
[p]=await Promise.all([va({a:'pense',quoi:'plan',u:'x'}),tour(()=>({souci:429}))]);ok(p.s===429&&/limite gratuite/.test(p.j.erreur),'quota fini : dit clairement');[p]=await Promise.all([va({a:'pense',quoi:'bilan',u:'x'}),tour(()=>({souci:502}))]);ok(p.s===502&&!file.size,'panne de l’IA');
const deux=Promise.all([va({a:'pense',quoi:'voix',u:'A'},'a'),va({a:'pense',quoi:'voix',u:'B'},'b')]);const f=d=>({j:{reponse:d.u}});await tour(f);await tour(f);const[x,y]=await deux;ok(x.j.j.reponse==='A'&&y.j.j.reponse==='B','deux personnes : chacune sa réponse',[x,y]);
for(const id of['x','1&id=neq.0',null])ok((await bot({a:'rend',id,r:{}})).s===400,'réponse à un numéro bizarre : refusée');
ok((await va(new Uint8Array(5_000_001),'b',{'content-type':'audio/webm'})).s===413,'voix trop longue');ok((await va(new Uint8Array(100),'b',{'content-type':'audio/webm'})).j.texte==='','silence');ok((await va({a:'pense',quoi:'voix',u:'x'.repeat(16001)},'b')).s===413,'texte trop long');
for(const b of[{a:'pense',quoi:'__proto__',u:'x'},{a:'pense',quoi:'ecoute',u:'x'},{a:'attends'},{a:'rend',id:ID.a,r:{}},{a:'zz'},'pas du json','null'])ok((await va(b,'b')).s===400,'refusé à une personne : '+JSON.stringify(b).slice(0,40));
let n=0,fini=false;const sert=(async()=>{while(!fini)await tour(()=>({j:{}}))})();for(let i=0;i<12;i++)if((await va({a:'pense',quoi:'voix',u:'x'},'c')).s===429)n++;fini=true;await sert;ok(n===4,'une personne ne vide pas le quota',n);
vu=new Date(Date.now()-2e5).toISOString();ok((await va({a:'etat'})).j.pret===false,'robot parti depuis 3 minutes : pas prêt');
ok(!dits.some(x=>/bonjour|dentiste|sb_secret/i.test(x)),'rien de personnel dans les journaux',dits);
console.log(ko?ko+' échec(s)':'tout passe');process.exit(ko?1:0);
