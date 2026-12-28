const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const SITE=''+require('path').resolve(__dirname,'../sources/site')+'',SB='https://ocbhzpcnegfhrhdwkget.supabase.co';
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/json'};
http.createServer((q,r)=>{let p=q.url.split('?')[0];if(p.endsWith('/'))p+='index.html';const f=SITE+p;if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(8123);
// Faux serveur : comptes, jetons, table avec « chacun sa ligne »
const users={},tok={},ref={},rows={};let n=0,down=false,log=[];
const mk=u=>{const a='a'+ ++n,r='r'+n;tok[a]=u.id;ref[r]=u;return{access_token:a,refresh_token:r,expires_in:3600,user:{id:u.id,email:u.email,user_metadata:u.data}}};
async function api(route){const q=route.request(),u=new URL(q.url()),h=q.headers(),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
  if(down)return route.abort();const R=(s,b)=>route.fulfill({status:s,headers:{...cors,'content-type':'application/json'},body:b===undefined?'':JSON.stringify(b)});
  if(q.method()==='OPTIONS')return R(200);const b=q.postData()?JSON.parse(q.postData()):{};
  log.push(q.method()+' '+u.pathname+u.search);
  if(u.pathname==='/auth/v1/signup'){if(users[b.email])return R(422,{error_code:'user_already_exists'});return R(200,mk(users[b.email]={id:'u'+ ++n,email:b.email,pw:b.password,data:b.data}))}
  if(u.pathname==='/auth/v1/token'){if(b.refresh_token){const x=ref[b.refresh_token];return x?(delete ref[b.refresh_token],R(200,mk(x))):R(400,{error_code:'refresh_token_not_found'})}const x=users[b.email];return x&&x.pw===b.password?R(200,mk(x)):R(400,{error_code:'invalid_credentials'})}
  if(u.pathname==='/auth/v1/logout')return R(204);
  const id=tok[(h.authorization||'').slice(7)];if(!id)return R(401,{});
  if(u.pathname==='/auth/v1/user'){Object.values(users).find(x=>x.id===id).pw=b.password;return R(200,{})}
  const w=rows[id],v=u.searchParams.get('version');
  if(q.method()==='GET')return R(200,w&&!(v&&v==='neq.'+w.version)?[w]:[]);
  if(q.method()==='POST'){if(w)return R(409,{});rows[id]=b;return R(201,[{version:1}])}
  if(q.method()==='PATCH'){if(!w||v!=='eq.'+w.version)return R(200,[]);rows[id]=b;return R(200,[{version:b.version}])}}
let ko=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ko++};
(async()=>{const br=await chromium.launch();const errs=[];
 const dev=async(o=devices['iPhone 14'])=>{const c=await br.newContext({...o,serviceWorkers:'block'});await c.route(SB+'/**',api);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/Content Security|SyntaxError/.test(m.text())&&errs.push(m.text()));await p.goto('http://localhost:8123/');await p.waitForTimeout(300);return p};
 const txt=p=>p.innerText('body'),st=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('ma-journee-v1')||'{}'));
 const names=async p=>Object.values((await st(p)).habits||{}).map(h=>h.name);
 const act=(p,a)=>p.locator(`[data-a="${a}"]:visible`).first().click();
 const compte=async(p,up,mail,pw,nom,add)=>{if(up)await p.fill('[name=prenom]',nom);await p.fill('[name=email]',mail);await p.fill('#pw',pw);if(add===false)await p.uncheck('[name=add]');await p.click('dialog form button.go');await p.waitForTimeout(1500)};
 // 1. Andrea, iPhone, nouveau
 const A=await dev();await A.screenshot({path:'/tmp/1-accueil.png'});ok(/Créer mon compte/.test(await txt(A)),'accueil propose un compte');
 await act(A,'cpt:up');await A.waitForTimeout(400);await A.screenshot({path:'/tmp/2-creer.png'});
 await compte(A,1,'a@test.fr','motdepasse1','Andrea');ok(/Bienvenue Andrea/.test(await txt(A)),'bienvenue');await A.screenshot({path:'/tmp/3-bienvenue.png'});
 await act(A,'begin');await A.waitForTimeout(4500);ok(rows[users['a@test.fr'].id]&&Object.keys(rows[users['a@test.fr'].id].data.items).filter(k=>k.startsWith('habits/')).length===4,'habitudes en ligne');
 // 2. Mac
 const M=await dev({viewport:{width:1280,height:800}});await M.screenshot({path:'/tmp/4-mac.png'});await act(M,'cpt:in');
 await M.fill('[name=email]','a@test.fr');await M.fill('#pw','faux12345');await M.click('dialog form button.go');await M.waitForTimeout(500);ok(/incorrect/.test(await txt(M)),'mauvais mot de passe');
 await compte(M,0,'a@test.fr','motdepasse1');ok((await names(M)).length===4,'le Mac retrouve les habitudes');
 // 3. la soeur, sur le Mac, après déconnexion
 await act(M,'data');await M.waitForTimeout(300);await M.screenshot({path:'/tmp/5-moncompte.png'});await act(M,'sortir');await M.waitForTimeout(1500);
 ok(/Créer mon compte/.test(await txt(M))&&!(await names(M)).length,'déconnexion : plus rien à l’écran');
 await act(M,'cpt:up');ok(!await M.locator('[name=add]').count(),'pas de case sans données');await compte(M,1,'s@test.fr','motdepasse2','Soeur');
 ok(/Bienvenue Soeur/.test(await txt(M))&&!(await names(M)).length,'la soeur part de zéro');await act(M,'pick:1');await act(M,'begin');await M.waitForTimeout(4500);
 const sN=(await names(M)).length;ok(sN===5||sN===3,'habitudes soeur '+sN);
 await act(M,'data');await act(M,'sortir');await M.waitForTimeout(1500);await act(M,'cpt:in');await compte(M,0,'a@test.fr','motdepasse1');ok((await names(M)).length===4,'Andrea revient : ses 4 habitudes');
 ok(rows[users['s@test.fr'].id].data.items&&Object.keys(rows[users['s@test.fr'].id].data.items).filter(k=>k.startsWith('habits/')).length===sN,'données soeur intactes');
 // 4. hors ligne des deux côtés
 const hid=Object.keys((await st(A)).habits)[0];
 // 5. iPhone avec données sans compte, dates anciennes, puis compte existant
 const B=await dev();await B.evaluate(()=>{localStorage.setItem('ma-journee-v1',JSON.stringify({habits:{old1:{name:'Ancienne',kind:'count',per:'day',target:8,step:1,unit:'verres',time:null,icon:'verre',created:'2026-12-01',at:1}},days:{'2026-12-27':{v:{old1:5},note:'hier'}},prefs:{main:{begun:true}}}));localStorage.setItem('ma-journee-cle',JSON.stringify({key:'',owner:''}))});await B.reload();await B.waitForTimeout(400);
 ok(/Créer ton compte/.test(await txt(B)),'invitation sur l’accueil');await B.screenshot({path:'/tmp/6-invitation.png'});
 await act(B,'cpt:up');await act(B,'cpt:in');await B.waitForTimeout(300);await B.screenshot({path:'/tmp/7-connexion.png'});await compte(B,0,'a@test.fr','motdepasse1');await B.waitForTimeout(1500);
 ok((await names(B)).length===5,'fusion : 4 + 1 habitudes');ok((await st(B)).days['2026-12-27'].v.old1===5,'compteur gardé');
 await A.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await A.waitForTimeout(1500);ok((await names(A)).length===5&&(await st(A)).days['2026-12-27'].v.old1===5,'iPhone reçoit la fusion, compteur non doublé');
 // 6. jeton expiré + hors ligne
 for(const k in tok)delete tok[k];await A.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await A.waitForTimeout(1200);await act(A,'tab:reg');await act(A,'data');await A.waitForTimeout(200);ok(/Synchronisé à/.test(await txt(A)),'jeton renouvelé');
 down=true;await A.context().setOffline(true);await A.evaluate(()=>{const s=JSON.parse(localStorage.getItem('ma-journee-v1'));});await act(A,'close').catch(()=>{});await A.keyboard.press('Escape');await act(A,'tab:home');
 const before=log.length;await A.locator('[data-a^="log:"],[data-a^="plus:"]').first().click();await A.waitForTimeout(500);await A.screenshot({path:'/tmp/8-horsligne.png'});
 down=false;await A.context().setOffline(false);await A.waitForTimeout(4000);ok(log.length>before,'reprise au retour du réseau');
 // 7. session révoquée : données gardées
 for(const k in tok)delete tok[k];for(const k in ref)delete ref[k];await B.reload();await B.waitForTimeout(1200);ok((await names(B)).length===5,'session perdue : données gardées');await act(B,'tab:reg');await B.waitForTimeout(200);await B.screenshot({path:'/tmp/9-perdu.png'});ok(/Reconnecte-toi/.test(await txt(B)),'message reconnexion');
 await act(B,'data');await act(B,'cpt:in');await compte(B,0,'a@test.fr','motdepasse1');ok((await names(B)).length===5,'reconnecté');
 // 8. décocher la case
 const C=await dev();await act(C,'sans');await act(C,'begin');await C.waitForTimeout(300);await act(C,'cpt:up');await compte(C,1,'c@test.fr','motdepasse3','C',false);ok(!(await names(C)).length,'case décochée : rien versé');await act(C,'begin');await C.waitForTimeout(3500);await act(C,'tab:reg');await act(C,'data');await act(C,'sortir');await C.waitForTimeout(1500);ok((await names(C)).length===4,'les données sans compte reviennent');
 // 9. inscription en double
 const D=await dev();await act(D,'cpt:up');await compte(D,1,'a@test.fr','motdepasse1','X');ok(/a déjà un compte/.test(await txt(D)),'e-mail déjà pris');
 // 10. deux onglets : changer de compte dans l'un ne mélange rien
 const A2=await B.context().newPage();await A2.goto('http://localhost:8123/');await A2.waitForTimeout(1200);await act(A2,'tab:reg');await act(A2,'data');await act(A2,'sortir');await A2.waitForTimeout(1800);ok(/Créer mon compte/.test(await txt(B)),'autre onglet déconnecté aussi');
 await act(B,'cpt:in');await compte(B,0,'s@test.fr','motdepasse2');await B.waitForTimeout(3500);ok((await names(B)).length===sN,'onglets : la soeur ne voit que les siennes');
 ok(Object.keys(rows[users['s@test.fr'].id].data.items).filter(k=>k.startsWith('habits/')).length===sN,'en ligne aussi');
 ok(!errs.length,'aucune erreur '+errs.join('|'));console.log(ko?ko+' échec(s)':'tout passe');await br.close();process.exit(ko?1:0)})().catch(e=>{console.log(e);process.exit(1)});
