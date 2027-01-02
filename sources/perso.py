# Téléphone : page Apparence (2 janvier 2027). Fond, couleur, menu du bas et cartes de l'accueil au choix.
# L'ordinateur et l'appli Mac gardent leur menu : mac/pont.js lit les boutons de #nav.
r('<link rel="preload" as="image" href="lever.jpg" media="(max-width:999px)">',"<script>try{const x=JSON.parse(localStorage.getItem('ma-journee-fond'));if(matchMedia('(max-width:999px)').matches){const f=x&&/^[a-z]+$/.test(x.f)?x.f:'lever',s=document.documentElement.style;if(x){for(const k of['sky','vo','ac','px'])if(typeof x[k]==='string')s.setProperty('--'+k,x[k]);document.querySelector('meta[name=theme-color]').content=x.sky;s.setProperty('--fond',f==='photo'?'none':f==='nuit'?'linear-gradient(#263054,#151a30 55%,#0c0f1e)':'url('+f+'.jpg)')}if(f!=='photo'&&f!=='nuit')new Image().src=f+'.jpg'}}catch{}</script>")
r("</style>",open('perso.css').read()+"</style>")
r("const TABS=[",open('perso.js').read()+"const TABS=[")
r("return{load:()=>wait(load(),2000),read,","return{tx,load:()=>wait(load(),2000),read,")
r("  return{home,ecran(v,n)","  return{home,tete,ecran(v,n)")
r("PAR={org:'agenda',goals:'home',reg:'home',fiche:'hab'}","PAR={org:'agenda',goals:'home',reg:'home',look:'reg',fiche:'hab'}")
r("function render(){if(!ready)return;","function render(){if(!ready||LK.tire())return;LK.lis();LK.pose();")
r("+TABS.map(([t,l,i])=>{const on=","+(tel()?LK.nav():TABS.map(([t,l,i])=>{const on=")
r("""}).join('')+(tel()?b('vite',LV.PL,'ad','aria-label="Ajout rapide"'):'')+(wide()""","""}).join(''))+(wide()""")
r("$('nav').hidden=first;","$('nav').hidden=first;if(wide())$('nav').className='';")
r("\nreg(){const","\nlook(){return tel()?LK.page():V.reg()},\nreg(){const")
r("${WH.regl()}${go1('ia',","${tel()?go1('tab:look','Apparence','Fond d’écran, couleur, menu et accueil')+LK.hors():''}${WH.regl()}${go1('ia',")
r("const A={","const A={...LK.A,")
# Accueil : chaque carte a un nom, LK.accueil les range.
h=s.index("${forme(d)||journee(d)}<div class=\"wgs\">");z=s.index("    ${habits().length?'':b('habit:','+ Ajouter une habitude','go')}`};",h);bl=s[h:z]
def c(a,b):
    global bl
    assert bl.count(a)==1,(bl.count(a),a);bl=bl.replace(a,b)
c("${forme(d)||journee(d)}<div class=\"wgs\">","${LK.accueil({forme:forme(d)||journee(d),haut:`<div class=\"wgs\">")
c("${big?compte(big,d):''}</div>\n    ${nt?","${big?compte(big,d):''}</div>`,\n    coches:nt?")
c("'coches'):''}\n    ${ev.length?","'coches'):'',\n    tard:ev.length?")
c("</div>`):''}\n    ${RT.length?","</div>`):'',\n    rts:RT.length?")
c("</section>`:''}\n    ${lim.length?","</section>`:'',\n    lim:lim.length?")
c("'coches'):''}\n    ${prioB(d,t?'Le plus important':'Priorités de ce jour')}\n    ${t&&wait?","'coches'):'',\n    prio:prioB(d,t?'Le plus important':'Priorités de ce jour'),\n    org:t&&wait?")
c("'Organiser','go')}</section>`:''}\n    ${buts()}${t?sept():''}${t?wSport():''}${yn?","'Organiser','go')}</section>`:'',\n    buts:buts(),sept:t?sept():'',sport:t?wSport():'',note:yn?")
c("</p>`):''}\n    ${(l=>","</p>`):'',\n    act:(l=>")
c("(faitOn(d))}\n","(faitOn(d))})}\n")
s=s[:h]+bl+s[z:]
