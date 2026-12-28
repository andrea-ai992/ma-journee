// Ajout rapide d'une activité déjà faite : le sport est reconnu et va dans le carnet, l'habitude et les objectifs.
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const SITE=path.resolve(__dirname,'../sources/site'),T={'.html':'text/html','.js':'text/javascript','.png':'image/png'};
const srv=http.createServer((q,r)=>{let p=q.url.split('?')[0];if(p.endsWith('/'))p+='index.html';const f=SITE+p;if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});let b=fs.readFileSync(f);
 // Le code est dans un module : le test l'ouvre pour pouvoir l'interroger.
 if(f.endsWith('index.html')){b=b.toString();const i=b.lastIndexOf('}\n</script>');b=b.slice(0,i)+';Object.assign(window,{spQ,S,A,gv,goals});'+b.slice(i)}r.end(b)}).listen(8124);
let ko=0;const ok=(c,t,x='')=>{console.log((c?'ok   ':'FAIL ')+t,c?'':x);if(!c)ko++};
const H=(name,unit,target)=>({name,kind:'goal',per:'week',target,step:1,unit,time:null,icon:'velo',created:'2026-12-01',at:1});
const base={habits:{v:H('Vélo','séances',3),n:H('Natation','min',60)},goals:{g:{name:'Rouler 100 km',hz:'1',target:100,unit:'km',habit:'carnet:km:Vélo',val:0,start:'2026-12-01',due:'2027-01-28',at:1}},prefs:{main:{begun:1}}};
(async()=>{const br=await chromium.launch(),errs=[];
 const neuf=async()=>{const c=await br.newContext({...devices['iPhone 14'],locale:'fr-FR',timezoneId:'Europe/Paris',serviceWorkers:'block'});await c.route(u=>u.hostname!=='localhost',r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(4000);p.on('pageerror',e=>{errs.push(e.message);console.log('ERREUR',e.message)});await p.clock.setFixedTime(new Date('2026-12-28T20:30:00+01:00'));
  await p.addInitScript(d=>{localStorage.getItem('ma-journee-v1')||localStorage.setItem('ma-journee-v1',d)},JSON.stringify(base));await p.goto('http://localhost:8124/');await p.waitForTimeout(300);return p};
 const st=p=>p.evaluate(()=>JSON.parse(JSON.stringify(S))),un=p=>p.innerText('#un');
 const p=await neuf();
 // Reconnaissance
 for(const[t,w]of[['vélo',{sport:'Vélo'}],['Velo hier 25,5 km 1h10',{sport:'Vélo',dist:25.5,t:4200,date:'2026-12-27'}],['vélo lundi',{sport:'Vélo',date:'2026-12-28'}],['vélo samedi 40 km 600 m D+',{sport:'Vélo',dist:40,dplus:600,date:'2026-12-26'}],['j’ai fait du vélo à 18h pendant 45 min',{sport:'Vélo',t:2700}],['vélo d’appartement 30 min',{sport:'Vélo d’appartement',t:1800}],['balade à vélo de 14h à 16h',{sport:'Vélo',t:7200}],['footing le 24 décembre 8 km',{sport:'Course à pied',dist:8,date:'2026-12-24',k:'Footing'}],['course 10 km',{sport:'Course à pied',dist:10}],['piscine 1500 m',{sport:'Natation',dist:1500}],['natation 1,5 km',{sport:'Natation',dist:1500}],['golf 9 trous avant-hier',{sport:'Golf',hol:9,date:'2026-12-26'}],['practice',{sport:'Golf',k:'Entraînement'}],['match de foot',{sport:'Football',k:'Match'}],['ski de fond',{sport:'Ski de fond'}],['marche 5 km',{sport:'Marche',dist:5}],['ping-pong',{sport:'Tennis de table'}],['vélo le 20',{sport:'Vélo',date:'2026-12-20'}]]){
  const g=await p.evaluate(t=>spQ(t),t);ok(g&&Object.keys({...w,...g}).every(k=>g[k]===w[k]),t,JSON.stringify(g))}
 for(const t of['Acheter un vélo','réparer le vélo','faire les courses','marché','Dentiste mardi 15h','kiné','baskets neuves','regarder le match de foot'])ok(!await p.evaluate(t=>spQ(t),t),'pas du sport : '+t);
 // Parcours principal
 await p.click('[data-a=vite]');await p.fill('#vq','vélo 25 km 1h10');ok(await p.isChecked('[name=t][value=act]'),'distance et durée : déjà fait');await p.fill('#vq','vélo 25 km 1h10 demain');ok(!await p.isChecked('[name=t][value=act]'),'demain : pas fait');await p.fill('#vq','vélo');await p.screenshot({path:'/tmp/r1.png'});ok(/noter les km et le temps/i.test(await p.innerText('#vr')),'aperçu');
 await p.fill('#vq','vélo 25 km 1h10');await p.click('#dlg .foot button.go');await p.waitForTimeout(200);await p.screenshot({path:'/tmp/r2.png'});
 ok(await p.inputValue('[name=dist]')==='25'&&await p.inputValue('[name=th]')==='1'&&await p.inputValue('[name=tm]')==='10','fiche préremplie');ok(await p.isChecked('[name=hb]'),'habitude cochée');
 await p.click('#dlg .foot button.go');await p.waitForTimeout(200);await p.screenshot({path:'/tmp/r3.png'});
 let s=await st(p),l=Object.values(s.sessions);ok(l.length===1&&l[0].sport==='Vélo'&&l[0].dist===25&&!('txt'in l[0]),'dans le carnet',JSON.stringify(l));ok(s.days['2026-12-28'].v.v===1,'habitude comptée');ok(await p.evaluate(()=>gv(goals()[0]))===25,'objectif avancé');ok(/comptée dans « Vélo »/.test(await un(p)),'message',await un(p));ok(!Object.keys(s.tasks).length,'pas de doublon en tâche');
 await p.click('#un button');s=await st(p);ok(!Object.keys(s.sessions).length&&!s.days['2026-12-28']?.v?.v,'annuler défait tout');
 await p.evaluate(()=>A.vite());await p.fill('#vq','vélo');await p.click('.pick label:has([value=act])');ok(await p.isVisible('[name=dist]'),'« vélo » puis Déjà fait ouvre la fiche');await p.click('[data-a=close]');
 // Texte au passé, directement Enregistrer
 await p.evaluate(()=>A.vite());await p.fill('#vq','vélo hier');ok(await p.isChecked('[name=t][value=act]'),'« hier » choisit Déjà fait');await p.click('#dlg .foot button.go');ok(await p.inputValue('[name=date]')==='2026-12-27','fiche datée d’hier');
 await p.click('[data-a=pasp]');ok(!await p.isChecked('[name=sp]')&&await p.isVisible('[data-sp]'),'sortie vers une activité simple');await p.click('#dlg .foot button.go');s=await st(p);ok(Object.values(s.tasks).length===1&&!Object.keys(s.sessions).length,'activité simple gardée');
 // Prévoir du vélo reste une tâche ou un rendez-vous
 await p.evaluate(()=>A.vite());await p.fill('#vq','vélo demain 18h');await p.click('#dlg .foot button.go');s=await st(p);ok(Object.values(s.events).length===1&&!Object.keys(s.sessions).length,'à venir : rendez-vous');
 // « Qu'as-tu fait ? »
 const q=await neuf();await q.evaluate(()=>A.act(''));await q.fill('[name=name]','kiné');ok(!await q.isVisible('[data-sp]'),'kiné : rien');await q.fill('[name=name]','Natation');await q.fill('[name=dur]','40');await q.screenshot({path:'/tmp/r4.png'});await q.click('#dlg .foot button.go');s=await st(q);
 ok(Object.values(s.sessions)[0]?.t===2400&&s.days['2026-12-28'].v.n===40&&!Object.keys(s.tasks).length,'natation : carnet et minutes de l’habitude');
 await q.evaluate(()=>{A.sess('Golf')});ok(await q.inputValue('[name=hol]')===''&&!await q.locator('[data-a=pasp]').count(),'fiche ouverte à la main : vide');
 ok(await q.locator('[data-a=vsp]').count()===0,'pas de bouton hors ajout rapide');await q.click('[data-a=close]');
 // Kilomètres depuis l'ajout rapide
 await q.evaluate(()=>A.vite());await q.fill('#vq','vélo');await q.screenshot({path:'/tmp/r1.png'});await q.click('[data-a=vsp]');ok(await q.isVisible('[name=dist]'),'bouton km de l’ajout rapide');await q.click('[data-a=close]');
 // Kilomètres dans « Qu'as-tu fait ? »
 const r=await neuf();await r.evaluate(()=>A.act(''));ok(!await r.isVisible('[name=dist]'),'sans sport : pas de km');await r.fill('[name=name]','Vélo');await r.fill('[name=dist]','32.5');await r.fill('[name=dur]','90');await r.screenshot({path:'/tmp/r2.png'});await r.uncheck('[name=sp]');ok(!await r.isVisible('[name=dist]'),'case décochée : km cachés');await r.check('[name=sp]');await r.click('#dlg .foot button.go');s=await st(r);l=Object.values(s.sessions);ok(l.length===1&&l[0].dist===32.5&&l[0].t===5400&&s.days['2026-12-28'].v.v===1,'km enregistrés');
 // Une activité « Vélo » déjà notée sans km passe dans Sport
 await r.evaluate(()=>{A.act('');});await r.fill('[name=name]','Vélo');await r.uncheck('[name=sp]');await r.fill('[name=dur]','45');await r.click('#dlg .foot button.go');s=await st(r);const id=Object.keys(s.tasks)[0];await r.waitForTimeout(200);await r.evaluate(i=>A.act(i),id);await r.screenshot({path:'/tmp/r3.png'});ok(!await r.isVisible('[name=dist]'),'activité existante : bouton seulement');await r.click('[data-a=spmore]');ok(await r.inputValue('[name=tm]')==='45','temps repris');
 await r.click('[data-a="noter:1"]');await r.click('#spl [data-a="sess:VTT"]');await r.fill('[name=dist]','12');await r.screenshot({path:'/tmp/r4.png'});await r.click('#dlg .foot button.go');s=await st(r);l=Object.values(s.sessions);ok(l.length===2&&l.some(x=>x.sport==='VTT'&&x.dist===12&&!('from'in x))&&!Object.keys(s.tasks).length,'remplacée, pas de doublon');await r.click('#un button');s=await st(r);ok(Object.keys(s.tasks).length===1&&Object.keys(s.sessions).length===1,'annuler la rend');
 ok(!errs.length,'aucune erreur',errs.join());await br.close();srv.close();console.log(ko?ko+' échec(s)':'Tout est bon');process.exit(ko?1:0)})();
