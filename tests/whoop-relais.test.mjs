// Relais Whoop avec un faux Supabase et un faux WHOOP. Lancer : node tests/whoop-relais.test.mjs
const E={SUPABASE_URL:'https://sb.test',SUPABASE_SECRET_KEYS:'{"default":"sb_secret_x"}'};
globalThis.Deno={env:{get:k=>E[k]},serve(){}};
const U={a:'11111111-1111-4111-8111-111111111111',s:'22222222-2222-4222-8222-222222222222'},rows={};let n=0,refr=0,revoq=0,panne=0,lent=0;const vivants=new Set(),renouv=new Map(),vus=[];
const donne=qui=>{const a='acc-'+qui+'-'+ ++n,r='ref-'+qui+'-'+n;vivants.add(a);renouv.set(r,[qui,a]);return{access_token:a,refresh_token:r,expires_in:3600}};
const NUM={a:101,s:202};let vide=0;const D={rec:[{cycle_id:9,sleep_id:'s9',score_state:'SCORED',score:{recovery_score:67,resting_heart_rate:52,hrv_rmssd_milli:71.6,spo2_percentage:97.25,skin_temp_celsius:33.4,user_calibrating:false}},{cycle_id:8,sleep_id:'s8',score_state:'PENDING_SCORE'}],
 som:[{id:'s9',cycle_id:9,start:'2026-12-27T22:40:00.000Z',end:'2026-12-28T06:30:00.000Z',timezone_offset:'+01:00',nap:false,score_state:'SCORED',score:{stage_summary:{total_light_sleep_time_milli:14400000,total_slow_wave_sleep_time_milli:5400000,total_rem_sleep_time_milli:6000000,total_awake_time_milli:1800000},sleep_needed:{baseline_milli:28800000,need_from_recent_nap_milli:-600000},respiratory_rate:14.23,sleep_performance_percentage:89}},{id:'n1',cycle_id:9,end:'2026-12-28T13:30:00.000Z',timezone_offset:'+01:00',nap:true,score_state:'SCORED',score:{stage_summary:{total_light_sleep_time_milli:1200000}}}],
 cyc:[{id:9,start:'2026-12-27T22:40:00.000Z',timezone_offset:'+01:00',score_state:'SCORED',score:{strain:12.345,kilojoule:8368,average_heart_rate:70,max_heart_rate:171}},{id:10,start:'2026-12-28T22:50:00.000Z',end:null,timezone_offset:'+01:00',score_state:'SCORED',score:{strain:3,kilojoule:2000}}],
 sea:[{id:'w1',start:'2026-12-28T17:00:00.000Z',end:'2026-12-28T17:45:30.000Z',timezone_offset:'+01:00',sport_name:'running',score_state:'SCORED',score:{strain:10.2,distance_meter:8123.4,altitude_gain_meter:42.4,kilojoule:2092}}]};
globalThis.fetch=async(u,o={})=>{u=new URL(u);const h=new Headers(o.headers),R=(s,b)=>new Response(b===undefined?null:JSON.stringify(b),{status:s});
 if(u.host==='sb.test'){if(u.pathname==='/auth/v1/user'){const t=h.get('authorization').slice(7);return U[t]?R(200,{id:U[t],email:t+'ndrea@test.fr',user_metadata:{prenom:t==='a'?'Andrea':'Soeur'}}):R(401,{})}
  if(h.get('apikey')!=='sb_secret_x')return R(401,{});
  const b=o.body?JSON.parse(o.body):null,p=u.searchParams,m=Object.values(rows).filter(r=>{for(const[k,v]of p){if(k==='on_conflict')continue;if(k==='or'){const lim=v.match(/verrou\.lt\.([^)]+)/)[1];if(r.verrou&&!(r.verrou<lim))return false;continue}const i=v.indexOf('.'),op=v.slice(0,i),x=v.slice(i+1);if(op==='eq'&&String(r[k])!==x||op==='neq'&&String(r[k])===x||op==='gt'&&!(r[k]>x))return false}return true});
  if(o.method==='POST'){rows[b.user_id]={acces:null,renouv:null,expire:null,tour:0,verrou:null,perdu:false,...rows[b.user_id],...b};return new Response('',{status:201})}
  if(o.method==='PATCH'){if(b.whoop_id&&Object.values(rows).some(r=>r.whoop_id===b.whoop_id&&!m.includes(r)))return R(409,{});m.forEach(r=>Object.assign(r,b));return R(200,m.map(r=>({...r})))}if(o.method==='DELETE'){m.forEach(r=>delete rows[r.user_id]);return new Response(null,{status:204})}return R(200,m.map(r=>({...r})))}
 if(u.host!=='api.prod.whoop.com')throw Error('hôte '+u.host);
 if(u.pathname.endsWith('/token')){const p=new URLSearchParams(o.body);if(p.get('client_secret')!=='sec')return R(401,{error:'invalid_client'});if(p.get('grant_type')==='authorization_code')return p.get('code')==='bon-a'?R(200,donne('a')):p.get('code')==='bon-s'?R(200,donne('s')):R(400,{error:'invalid_grant'});
  refr++;if(lent)await new Promise(f=>setTimeout(f,300));if(panne)return R(500,{});const x=renouv.get(p.get('refresh_token'));if(!x)return R(400,{error:'invalid_grant'});renouv.delete(p.get('refresh_token'));vivants.delete(x[1]);return R(200,donne(x[0]))}
 const t=(h.get('authorization')||'').slice(7);if(!vivants.has(t))return R(401,{});vus.push(t.split('-')[1]);const P=u.pathname.replace('/developer/v2','');
 if(P==='/user/access'){revoq++;return new Response(null,{status:204})}if(P==='/user/measurement/body')return R(200,{height_meter:1.8,weight_kilogram:78.44,max_heart_rate:195});
 const l={'/recovery':D.rec,'/activity/sleep':D.som,'/cycle':D.cyc,'/activity/workout':D.sea}[P];if(!l||+u.searchParams.get('limit')>25)return R(400,{});return R(200,{records:vide?[]:l.map(x=>({...x,user_id:NUM[t.split('-')[1]]}))})};
const err=console.error;console.error=()=>{};
const{repond}=await import('../serveur/ma-journee-whoop/index.ts');
let ko=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ko++};
const va=async(a,qui,x={})=>{const r=await repond(new Request('https://sb.test/functions/v1/x',{method:'POST',headers:qui?{authorization:'Bearer '+qui}:{},body:JSON.stringify({a,...x})}));return[r.status,await r.json()]};
ok((await va('lien','a'))[0]===503,'sans secrets : pas encore activé');E.WHOOP_CLIENT_ID='cid\n';E.WHOOP_CLIENT_SECRET='sec\n';
for(const a of['lien','lire','couper'])ok((await va(a,''))[0]===401&&(await va(a,'faux'))[0]===401,a+' refusé sans compte');
ok((await va('constructor','a'))[0]===400,'action inconnue');
let[,l]=await va('lien','a');const q=new URL(l.url).searchParams;ok(/^[A-Za-z0-9]{8}$/.test(l.etat)&&q.get('state')===l.etat&&q.get('redirect_uri')==='https://andrea-ai992.github.io/ma-journee/'&&q.get('scope').includes('offline'),'adresse d’accord');ok(q.get('client_id')==='cid','retour à la ligne retiré du code');ok(!JSON.stringify(l).includes('sec"')&&!l.url.includes('client_secret'),'secret jamais envoyé');
ok((await va('qui','',{etat:l.etat}))[1].qui==='Andrea, a•••@test.fr','nom du compte, e-mail masqué');
ok((await va('fin','',{etat:'ZZZZZZZZ',code:'bon-a'}))[0]===410,'état inventé refusé');ok((await va('fin','',{etat:'x&or=(1)',code:'bon-a'}))[0]===410,'état malformé refusé');
ok((await va('fin','',{etat:l.etat,code:'bon-a'}))[1].ok===true,'relié');ok((await va('fin','',{etat:l.etat,code:'bon-a'}))[0]===410,'état à usage unique');
let[,d]=await va('lire','a');const j=d.jours['2026-12-28'];ok(d.relie&&j.rec===67&&j.vfc===72&&j.dort===430&&j.besoin===470&&j.sieste===20&&j.effort===12.3&&j.kcal===2000&&j.coucher==='23:40'&&j.lever==='07:30','journée du 28 rangée');ok(d.jours['2026-12-29'].effort===3&&!d.jours['2026-12-27'],'cycle commencé hier soir compté aujourd’hui');
ok(d.seances[0].d==='2026-12-28'&&d.seances[0].h==='18:00'&&d.seances[0].t===2730&&d.seances[0].m===8123&&d.corps.poids===78.4,'séance et mensurations');ok(!/acc-|ref-/.test(JSON.stringify(d)),'aucun jeton renvoyé');
ok((await va('lire','s'))[1].relie===false,'la soeur ne voit rien');let[,ls]=await va('lien','s');await va('fin','',{etat:ls.etat,code:'bon-s'});vus.length=0;await va('lire','s');ok(vus.length===5&&vus.every(x=>x==='s'),'la soeur lit seulement son Whoop');vus.length=0;await va('lire','a');ok(vus.every(x=>x==='a'),'Andrea lit seulement le sien');
{const avant=JSON.stringify({...rows[U.s],etat:0,etat_fin:0,qui:0}),[,x]=await va('lien','s'),r=await va('fin','',{etat:x.etat,code:'bon-a'});ok(r[0]===423&&/déjà relié/.test(r[1].erreur)&&JSON.stringify({...rows[U.s],etat:0,etat_fin:0,qui:0})===avant,'Whoop d’Andrea refusé sur le compte de la soeur, son lien reste le sien');
await va('couper','s');revoq=0;const[,y]=await va('lien','s');ok((await va('fin','',{etat:y.etat,code:'bon-a'}))[0]===423&&!rows[U.s].renouv&&(await va('lire','s'))[1].relie===false,'refusé aussi au premier lien, rien n’est lu');ok(revoq===0&&(await va('lire','a'))[1].relie,'le lien d’Andrea marche toujours');
vide=1;const[,z]=await va('lien','s');await va('fin','',{etat:z.etat,code:'bon-a'});vide=0;ok((await va('lire','s'))[0]===423&&!rows[U.s],'bracelet vide au départ : refusé aux premières mesures');
const[,w]=await va('lien','s');ok((await va('fin','',{etat:w.etat,code:'bon-s'}))[1].ok&&rows[U.s].whoop_id==='202','la soeur relie son propre Whoop');const[,v]=await va('lien','a');ok((await va('fin','',{etat:v.etat,code:'bon-a'}))[1].ok,'Andrea peut relier de nouveau le sien')}
rows[U.s].etat='EXPIRE00';rows[U.s].etat_fin='2020-01-01T00:00:00.000Z';ok((await va('fin','',{etat:'EXPIRE00',code:'bon-a'}))[0]===410,'état expiré refusé');
rows[U.a].expire='2020-01-01T00:00:00Z';refr=0;lent=1;const deux=await Promise.all([va('lire','a'),va('lire','a'),va('lire','a')]);ok(deux.every(x=>x[1].relie)&&refr===1,'trois lectures ensemble, un seul renouvellement');lent=0;
vivants.delete(rows[U.a].acces);refr=0;ok((await va('lire','a'))[1].relie&&refr===1,'jeton refusé : renouvelé une fois');
rows[U.a].expire='2020-01-01T00:00:00Z';panne=1;ok((await va('lire','a'))[0]===502&&rows[U.a].renouv&&!rows[U.a].verrou,'panne Whoop : le lien est gardé');panne=0;
E.WHOOP_CLIENT_SECRET='autre';ok((await va('lire','a'))[0]===502&&rows[U.a].renouv,'mauvais secret : le lien est gardé');E.WHOOP_CLIENT_SECRET='sec';ok((await va('lire','a'))[1].relie,'reprise');
rows[U.a].expire='2020-01-01T00:00:00Z';renouv.clear();ok((await va('lire','a'))[1].perdu===true&&!rows[U.a].renouv,'accès retiré : à relier de nouveau');
await va('couper','s');ok(revoq===1&&!rows[U.s]&&rows[U.a],'couper : accès retiré chez Whoop, ligne effacée, l’autre compte intact');
console.log(ko?ko+' échec(s)':'tout passe');process.exit(ko?1:0);
