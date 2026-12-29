// Une même personne sur l'appli Mac, l'iPhone et le site : chaque changement se retrouve partout. Faux serveur, données inventées.
// Lancer : node tests/mac-sync.test.js
const {chromium,devices}=require('playwright'),fs=require('fs'),path=require('path');
const R=path.resolve(__dirname,'..'),U='https://andrea-ai992.github.io/ma-journee/';
const css=fs.readFileSync(R+'/mac/verre.css','utf8'),pont='window.webkit={messageHandlers:{mac:{postMessage(){}}}};'+fs.readFileSync(R+'/mac/pont.js','utf8').replace('__VERRE__',()=>JSON.stringify(css));
let row=null,coupe=null,ko=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ko++};
(async()=>{const br=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),errs=[];
 const app=async(nom,o,mac)=>{const c=await br.newContext({...o,serviceWorkers:'block',locale:'fr-FR',timezoneId:'Europe/Paris'});if(mac)await c.addInitScript(pont);
  await c.route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(u.href.startsWith(U))return r.fulfill({path:R+'/'+(u.pathname.slice(12)||'index.html')}).catch(()=>r.abort());if(!u.host.endsWith('.supabase.co')||coupe===nom)return r.abort();
   const J=(s,b)=>r.fulfill({status:s,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*','content-type':'application/json'},body:JSON.stringify(b)});if(q.method()==='OPTIONS')return J(200,{});
   if(u.pathname==='/auth/v1/token')return J(200,{access_token:'a',refresh_token:'r',expires_in:3600,user:{id:'a',email:'a@test.fr',user_metadata:{prenom:'Test'}}});if(u.pathname.startsWith('/functions/'))return J(200,{relie:false});if(u.pathname.startsWith('/auth/'))return J(200,{});
   const v=u.searchParams.get('version');if(q.method()==='GET')return J(200,row&&v!=='neq.'+row.version?[row]:[]);const b=JSON.parse(q.postData()||'{}');if(q.method()==='POST'){if(row)return J(409,{});row={version:1,...b};return J(201,[{version:row.version}])}if(!row||v!=='eq.'+row.version)return J(200,[]);row={...row,...b};return J(200,[{version:row.version}])});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(nom+' : '+e.message));await p.goto(U);await p.waitForTimeout(400);
  await p.locator('[data-a="cpt:in"]:visible').first().click();await p.fill('[name=email]','a@test.fr');await p.fill('#pw','motdepasse');await p.click('dialog form button.go');await p.waitForTimeout(1200);return p};
 const maj=async p=>{await p.evaluate(()=>dispatchEvent(new Event('online')));await p.waitForTimeout(900)},a=async(p,n)=>(await p.evaluate(()=>localStorage.getItem('ma-journee-v1')||'')).includes(n);
 const note=async(p,t)=>{await p.evaluate(()=>{const b=document.querySelector('#nav [data-a=vite]')||document.querySelector('[data-a=vite]');b.click()});await p.waitForTimeout(250);await p.fill('#vq',t);await p.locator('dialog form button.go').click();await p.waitForTimeout(3900)};
 const tel=await app('iPhone',devices['iPhone 14']);await tel.locator('[data-a=begin]:visible').click();await tel.waitForTimeout(3800);
 const mac=await app('Mac',{viewport:{width:1280,height:840}},1),web=await app('site',{viewport:{width:1280,height:840}});
 ok(await a(mac,'Boire de l’eau')&&await a(web,'Boire de l’eau'),'les habitudes de l’iPhone arrivent sur le Mac et le site');
 await note(mac,'Dentiste demain 15h');await maj(tel);await maj(web);ok(await a(tel,'Dentiste')&&await a(web,'Dentiste'),'ajout sur le Mac : sur l’iPhone et le site');
 await note(tel,'Coiffeur demain 17h');await maj(mac);ok(await a(mac,'Coiffeur'),'ajout sur l’iPhone : sur le Mac');
 await note(web,'Banque demain 11h');await maj(mac);ok(await a(mac,'Banque'),'ajout sur le site : sur le Mac');
 coupe='Mac';await note(mac,'Garage demain 9h');await note(tel,'Pharmacie demain 10h');ok(await a(mac,'Garage')&&!await a(tel,'Garage'),'sans réseau : gardé sur le Mac');
 coupe=null;await maj(mac);await maj(mac);await maj(tel);ok(await a(mac,'Pharmacie')&&await a(tel,'Garage'),'retour du réseau : les deux ajouts sont partout');
 ok(!errs.length,'aucune erreur '+errs.join(' | '));console.log(ko?ko+' échec(s)':'tout est bon');await br.close();process.exit(ko?1:0)})();
