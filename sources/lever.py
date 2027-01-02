# Téléphone (moins de 1000 px) : design « Lever », choisi le 2 janvier 2027. L'ordinateur et l'appli Mac ne changent pas.
# Le contenu et les gestes viennent de V (index.html). lever.js refait les en-têtes et l'accueil, lever.css l'habillage.
# La barre #top reste opaque et touche le bord (sinon l'iPhone floute le haut) : elle prend la couleur du ciel, et la photo part de cette couleur.
CIEL='#556485'
r('<meta name="theme-color" content="#ebeaef">','<meta name="theme-color" media="(max-width:999px)" content="'+CIEL+'"><meta name="theme-color" media="(min-width:1000px)" content="#ebeaef"><link rel="preload" as="image" href="lever.jpg" media="(max-width:999px)">')
r("</style>",open('lever.css').read()+"</style>")
r("const TABS=[",open('lever.js').read()+"const TABS=[")
# Couleurs des habitudes plus claires sur le fond sombre ; les noms enregistrés ne changent pas.
r("v.innerHTML=V[name]();","Object.assign(HC,tel()?HCL:HC0);v.innerHTML=name==='home'&&tel()?LV.home():V[name]();v.classList.remove('seuil');")
r("(name==='home'||name==='goals'||name==='hab'?'':'one ')+'t-'+name;","(name==='home'||name==='goals'||name==='hab'?'':'one ')+'t-'+name;if(tel())LV.ecran(v,name);")
# Menu : le nom n'est montré que pour l'écran ouvert, et « + » est toujours là.
r('<path d="${i}"/></svg>${l}`,on?\'on\':\'\',on?\'aria-current="page"\':\'\')','<path d="${i}"/></svg><span class="nl">${l}</span>`,on?\'on\':\'\',`aria-label="${l}"`+(on?\' aria-current="page"\':\'\'))')
r("}).join('')+(wide()?'<span class=\"f\"></span>'","}).join('')+(tel()?b('vite',LV.PL,'ad','aria-label=\"Ajout rapide\"'):'')+(wide()?'<span class=\"f\"></span>'")
# Mois : une couleur par sujet, et le sport fait.
r("`<span class=\"dots\">${l.slice(0,3).map(()=>'<i></i>').join('')}</span>`)([...adOn(x),...evOn(x),...tkOn(x),","`<span class=\"dots\">${l.slice(0,3).map(q=>`<i class=\"${q.sport?'sp':q.e!==undefined?'':'ta'}\"></i>`).join('')}</span>`)([...adOn(x),...evOn(x),...tkOn(x),...(wide()?[]:sess().filter(s=>s.date===x)),")
# Whoop : couleurs réglées par le design, et lecture seule pour l'accueil (rien n'est enregistré).
r("const col=n=>n>=67?'#36b37e':n>=34?'#ffc531':'#da2c30'","const col=n=>n>=67?'var(--wv,#36b37e)':n>=34?'var(--wj,#ffc531)':'var(--wr,#da2c30)'")
r("CS='#6d5ce8',CE='#2f86e0'","CS='var(--whs,#6d5ce8)',CE='var(--whe,#2f86e0)'")
for a,n in(("x.profond,'#3b2fb0'",1),("x.rem,'#6d5ce8'",2),("x.leger,'#b9b1f5'",3),("x.eveil,'#d5d4dd'",4)):r(a,a.replace("'#","'var(--wp%d,#"%n)[:-1]+")'")
r("  return{on,neuves,nom,pour:","  return{on,neuves,nom,col,jour:d=>on()?J(d):null,perdu:()=>CPT.on()&&c?.perdu?go1('whl','Whoop à relier de nouveau','L’accès s’est arrêté'):'',pour:")
r("<h2>Ajout rapide</h2>","<h2>${tel()?'Dis-le, c’est rangé au bon endroit':'Ajout rapide'}</h2>")
