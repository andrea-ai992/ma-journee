// Données inventées pour les essais. Jamais dans l'appli livrée.
if(location.host==='andrea-ai992.github.io'&&!localStorage.getItem('ma-journee-v1')){const p=n=>String(n).padStart(2,'0'),j=k=>{const d=new Date();d.setDate(d.getDate()+k);return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())},c=j(-30),t=j(0);
 const h=(name,target,unit,icon,time,at,per='day')=>({name,kind:'goal',per,target,step:1,unit,time,icon,created:c,at}),e=(name,date,s,f)=>({name,date,s,e:f,rep:''}),g=(name,hz,target,val,unit,due,at)=>({name,hz,target,unit,habit:'',val,start:c,due:j(due),at});
 const days={};for(let i=0;i<30;i++)days[j(-i)]={v:{a:i?6+i%3:5,b:i%4?10:0,c:i%3?20:8,d:i%2}};
 localStorage.setItem('ma-journee-v1',JSON.stringify({habits:{a:h('Boire de l’eau',8,'verres','verre',null,1),b:h('Méditer',10,'min','soleil',450,2),c:h('Lire',20,'min','livre',1290,3),d:h('Étirements',1,'fois','etirement',1170,4)},
  events:{x:e('Déjeuner avec Paul',t,750,825),y:e('Réunion projet',t,900,960),z:e('Dentiste',t,1380,1410),w:e('Golf',j(1),600,780),q:e('Cinéma',j(3),1200,1320)},tasks:{k:{name:'Préparer la présentation',done:false,dur:45,at:1}},
  goals:{m:g('Méditer 20 jours','1',20,8,'jours',20,1),n:g('30 séances de sport','3',30,9,'séances',60,2),o:g('Lire 12 livres','6',12,3,'livres',150,3),r:g('Courir 500 km','y',500,62,'km',330,4)},days,prefs:{main:{begun:true}}}))}
