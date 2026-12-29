// Relais des agents avec un faux Supabase et un faux Groq. Lancer : node tests/agents-relais.test.mjs
const E={SUPABASE_URL:'https://sb.test',SUPABASE_SECRET_KEYS:'{"default":"sb_secret_x"}',GROQ_API_KEY:'gsk_test\n'};
globalThis.Deno={env:{get:k=>E[k]},serve(){}};
const ID={a:'11111111-1111-4111-8111-111111111111',b:'22222222-2222-4222-8222-222222222222',c:'33333333-3333-4333-8333-333333333333'};let vus=[],suite=[];const dits=[];for(const k of['log','error','warn']){const f=console[k];if(k!=='log')console[k]=(...x)=>dits.push(x.join(' '))}
globalThis.fetch=async(u,o={})=>{u=new URL(u);const h=new Headers(o.headers),R=(s,b)=>new Response(JSON.stringify(b),{status:s});
 if(u.host==='sb.test'){const t=h.get('authorization').slice(7);return ID[t]?R(200,{id:ID[t]}):R(401,{})}
 if(u.host!=='api.groq.com')throw new Error('hôte imprévu '+u.host);if(h.get('authorization')!=='Bearer gsk_test')return R(401,{});
 if(u.pathname.endsWith('/audio/transcriptions')){vus.push({son:o.body.get('file').name,l:o.body.get('language'),m:o.body.get('model')});return R(200,{text:' Demain dentiste. '})}
 const b=JSON.parse(o.body);vus.push(b);const x=suite.shift()??200;if(x!==200&&typeof x==='number')return R(x,{error:{message:'secret interne'}});return R(200,{choices:[{finish_reason:x==='coupe'?'length':'stop',message:{content:x==='coupe'?'{"a":':'{"reponse":"ok","actions":[]}'}}]})};
const {repond}=await import('../serveur/ma-journee-agents/index.ts');
let ko=0;const ok=(c,t,x='')=>{console.log((c?'ok   ':'FAIL ')+t,c?'':JSON.stringify(x));if(!c)ko++};
const va=async(b,qui='a',h={})=>{const r=await repond(new Request('https://f.test/',{method:'POST',headers:{...(qui?{authorization:'Bearer '+qui}:{}),'content-type':'application/json',...h},body:typeof b==='string'||b instanceof Uint8Array?b:JSON.stringify(b)}));return{s:r.status,h:r.headers,j:await r.json()}};
let r=await repond(new Request('https://f.test/',{method:'OPTIONS'}));ok(r.status===204&&r.headers.get('access-control-allow-origin')==='https://andrea-ai992.github.io','seule l’appli est autorisée');
ok((await va({a:'etat'},'')).s===401&&(await va({a:'etat'},'zz')).s===401,'sans compte : refusé');ok((await va({a:'etat'})).j.pret===true,'prêt');
r=await va({a:'pense',quoi:'voix',u:'bonjour'});ok(r.s===200&&r.j.j.reponse==='ok','réponse des agents');const m=vus[0];ok(m.model==='openai/gpt-oss-120b'&&m.response_format.json_schema.strict===true&&/DataMiner/.test(m.messages[0].content)&&m.messages[1].content==='bonjour','consignes côté serveur');
const verif=s=>s.type!=='object'||(s.additionalProperties===false&&JSON.stringify(s.required)===JSON.stringify(Object.keys(s.properties))&&Object.values(s.properties).every(p=>verif(p.type==='array'?p.items:p)));ok(verif(m.response_format.json_schema.schema),'format strict complet');
vus=[];suite=[429,200];r=await va({a:'pense',quoi:'plan',u:'x'});ok(r.s===200&&vus[1].model==='openai/gpt-oss-20b','quota du premier modèle : le second répond');suite=['coupe',200];ok((await va({a:'pense',quoi:'bilan',u:'x'})).s===200,'réponse coupée : second essai');
suite=[429,429];r=await va({a:'pense',quoi:'voix',u:'x'});ok(r.s===429&&/limite gratuite/.test(r.j.erreur),'quota fini : dit clairement');suite=[500,500];r=await va({a:'pense',quoi:'voix',u:'x'});ok(r.s===502&&!/secret/.test(JSON.stringify(r.j)),'panne : aucun détail interne');
vus=[];r=await va(new Uint8Array(3000),'a',{'content-type':'audio/mp4;codecs=mp4a'});ok(r.s===200&&r.j.texte==='Demain dentiste.'&&vus[0].son==='voix.m4a'&&vus[0].l==='fr','voix transcrite');
ok((await va(new Uint8Array(5_000_001),'b',{'content-type':'audio/webm'})).s===413,'voix trop longue');ok((await va({a:'pense',quoi:'voix',u:'x'.repeat(16001)},'b')).s===413,'texte trop long');
for(const b of[{a:'pense',quoi:'__proto__',u:'x'},{a:'pense',quoi:'autre',u:'x'},{a:'zz'},'pas du json','null'])ok((await va(b,'b')).s===400,'refusé : '+JSON.stringify(b).slice(0,40));
let n=0;for(let i=0;i<12;i++)if((await va({a:'pense',quoi:'voix',u:'x'},'c')).s===429)n++;ok(n===4,'une personne ne vide pas le quota',n);
E.GROQ_API_KEY='';ok((await va({a:'etat'})).j.pret===false&&(await va({a:'pense',quoi:'voix',u:'x'},'b')).s===503,'sans clé : pas encore branchés');ok(!dits.some(x=>/bonjour|gsk_|dentiste/i.test(x)),'rien de personnel dans les journaux',dits);
console.log(ko?ko+' échec(s)':'tout passe');process.exit(ko?1:0);
