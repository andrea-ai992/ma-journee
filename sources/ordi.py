# Mise en page sur ordinateur (grande fenêtre et souris). Le téléphone et la tablette ne changent pas.
# Principes : une seule grille, des écarts réguliers, un titre et ses commandes sur la même ligne, tout ce qui est utile visible sans déplier.
OQ="(min-width:1000px) and (pointer:fine)"
r("const large=matchMedia('(min-width:1000px)')","const bur=matchMedia('"+OQ+"'),ordi=()=>bur.matches;bur.addEventListener('change',()=>{if(ready)render()});\nconst large=matchMedia('(min-width:1000px)')")
# Matin, Après-midi et Soir sont ouverts : il y a la place.
r("grp.map(([n,l,z])=>t&&z>now&&!(U.op||[]).includes(n)?","grp.map(([n,l,z])=>t&&z>now&&!ordi()&&!(U.op||[]).includes(n)?")
r("${t&&z>now?b('mop:'+n,n,'lk','aria-expanded=\"true\"')","${t&&z>now&&!ordi()?b('mop:'+n,n,'lk','aria-expanded=\"true\"')")
# Réglages en une liste, et choix du premier sport sur toute la largeur.
r("const duo=v=>{if(!wide()||","const duo=v=>{if(!wide()||ordi()&&(U.tab==='reg'||U.tab==='sport'&&!sess().length)||")
r("</style>","""/* ---- grand écran avec souris */
@media """+OQ+"""{
main{zoom:.88;padding:28px max(36px,calc((100% - 1320px)/2)) 48px;gap:20px}dialog{zoom:.9}
#app>nav:not([hidden]){padding:24px 12px 16px;gap:2px}nav button{min-height:38px!important;font-size:14px!important;border-radius:11px!important;padding:0 11px!important;gap:10px!important}nav .brand{font-size:20px!important;margin:0 0 14px 11px!important}nav button svg.i{width:18px;height:18px}nav .aj{margin-bottom:6px!important}nav .sy{font-size:12px!important}
.card,.lst,.tk,.wg,.link,.fold,.pls,.strip.wd,.strip:not(.wd),.hw>div,.wv>div,.gs,.next{border-radius:18px}.ti,.ti .txt,.wa .txt{border-radius:16px}
h1{font-size:34px}h2,.gl,.mm h3{font-size:16px;font-weight:600;color:var(--ink);padding-left:2px}
button{min-height:38px}button.sq{width:38px;font-size:19px}main .seg button{min-height:34px;border-radius:11px;font-size:15px}main .seg{border-radius:14px;padding:3px}
.go{min-height:44px;border-radius:14px;box-shadow:none}
main button.link:hover,main .st .txt:hover,main .cats button:hover{filter:brightness(.97)}
/* Titre et commandes sur une seule ligne */
.t-agenda,.t-hab,.t-bilan{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-content:start;column-gap:12px}.t-agenda>*,.t-hab>*,.t-bilan>*{grid-column:1/-1}
.t-agenda>:first-child,.t-hab>:first-child,.t-bilan>:first-child{grid-column:1;grid-row:1;align-self:center}.t-agenda>:nth-child(2),.t-hab>.seg:nth-child(2),.t-bilan>:nth-child(2){grid-column:2;grid-row:1;align-self:center;width:auto}
.t-agenda>:nth-child(2) .seg,.t-hab>.seg:nth-child(2),.t-bilan>.seg:nth-child(2){min-width:330px;max-width:none}.t-agenda>:first-child [data-a="event:"]{display:none}
.t-hab>:first-child .go{order:3}
/* Accueil : la journée, les widgets, les objectifs */
.t-home>:first-child [data-a="tab:reg"]{display:none}
.t-home .cols{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px;align-items:start;grid-template-areas:"wh wh" "jour wid" "jour prio" "jour org" "jour obj";grid-template-rows:auto auto auto auto 1fr}
.t-home .cols>:first-child{display:contents}.t-home .cols>:last-child{grid-area:jour;display:flex;flex-direction:column;gap:20px}
.t-home .hp{grid-area:wh}.t-home .wgs{grid-area:wid}.t-home .wo{grid-area:obj}.t-home .cols>:first-child>.link.dk{grid-area:org}.t-home .cols>:first-child>section:last-child{grid-area:prio}
.t-home .hp{padding:14px 20px}.t-home .hp3{gap:20px}.t-home .hp3 button{display:grid;grid-template-columns:78px auto;grid-template-rows:auto auto;justify-content:start;align-content:center;text-align:left;column-gap:16px;padding:0;border-radius:14px}.t-home .hp3 button+button{border-left:1px solid var(--line);border-radius:0;padding-left:20px}.t-home .hpo{grid-row:1/3;width:78px;margin:0}.t-home .hpo strong{font-size:20px}.t-home .hpo circle{stroke-width:10}.t-home .hp3 b{align-self:end;font-size:17px}.t-home .hp3 small{align-self:start;font-size:15px}
.t-home .wgs{gap:14px}.t-home .wg:not(.wo){height:156px}.t-home .wn,.t-home .ws{grid-column:1/-1}.t-home .wn{height:116px!important}.t-home .wn b{font-size:34px}.t-home .ws{height:auto!important;order:3}.t-home .wo{padding:18px}.wo strong{font-size:20px}.wo .txt{padding:10px 0}
.t-home .mm:has(>section){background:var(--card);border-radius:18px;padding:16px 16px 8px;gap:14px}.t-home .mm>section{gap:2px}.t-home .mm .lst{background:none!important;box-shadow:none!important;padding:0;border-radius:0}.t-home .mm h3{font-size:14px;color:var(--dim);padding:0 2px}.t-home .mm>section+section{border-top:1px solid var(--line);padding-top:14px}.t-home .mm .tiles{padding:8px 0}.t-home .rb .row+.row{min-height:46px}.t-home .rb .txt{min-height:40px}.t-home .rb .sq{width:28px;min-height:28px;height:28px;font-size:14px;margin-right:4px}.t-home .mm>.link{background:none!important;box-shadow:none!important;border-radius:0;border-top:1px solid var(--line);padding:10px 2px}.t-home .wh .q button{height:44px;min-height:44px;border-radius:12px}.t-home .st{min-height:54px}.t-home .st .txt{min-height:52px;font-size:16px}
.t-home .tiles{grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
@media(min-width:1240px){.t-home .cols{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.05fr);grid-template-areas:"wh wh wh" "jour wid obj" "jour prio obj" "jour org obj" "jour . obj";grid-template-rows:auto auto auto auto 1fr}}
/* Agenda */
.strip.wd{padding:6px}.strip.wd button{min-height:62px;border-radius:13px}.strip.wd button:hover{background:#16161a0a}.wv>div{min-height:calc(100dvh - 120px)}.wv .tod{box-shadow:inset 0 0 0 1.5px var(--red)!important}.gm button{background:#16161a09!important;min-height:calc((100dvh - 210px)/6)!important}
/* Habitudes : un seul tableau */
.hw{gap:0;background:var(--card);border-radius:18px;padding:6px 6px 8px}.hw>div,.hw>.hd{background:none!important;border-radius:0!important;box-shadow:none!important;padding:6px 12px}.hw>div+div{border-top:1px solid var(--line)}.hw>.hd{padding-left:278px}.hw .d7{gap:8px}.hw .d7 button,.hw .d7 i{min-height:38px;border-radius:10px}
.t-sport .hs{gap:0!important;background:var(--card);border-radius:18px;padding:4px 14px 8px}.t-sport .hs>.row{background:none!important;box-shadow:none!important;padding:0;border-radius:0}.t-sport .hs>.row+.row{border-top:1px solid var(--line)}.t-sport .hs h3{margin:12px 0 4px}
.t-hab .hb{grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
/* Sport */
.t-sport .cats{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))!important;gap:12px}.t-sport>button[data-a="noter:1"]{align-self:flex-start;width:auto;padding:0 18px}
/* Bilan */
.moods button{padding:12px 0;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:12px;border-radius:16px}.moods svg{width:34px;height:34px}
/* Réglages : une liste groupée */
.t-reg>*{max-width:720px!important;margin-inline:auto!important;width:100%}.t-reg>:first-child .txt{display:none}.t-reg{gap:0}.t-reg>:first-child{margin-bottom:18px!important}.t-reg>:not(:first-child){border-radius:0!important;box-shadow:none!important}.t-reg>:not(:first-child,:last-child){border-bottom:1px solid var(--line)}.t-reg>:nth-child(2){border-radius:18px 18px 0 0!important}.t-reg>:last-child{border-radius:0 0 18px 18px!important}.t-reg .card{display:flex;align-items:center;justify-content:space-between;padding:12px 18px}.t-reg .card .seg{margin:0!important;width:280px;flex:none}
}
</style>""")
