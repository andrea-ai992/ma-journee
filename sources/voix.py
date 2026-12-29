# Parler à ses agents (voix.js) : le bouton micro, la fenêtre de conversation et le lien avec le relais serveur/ma-journee-agents.
r("  return{on:()=>!!moi,mine,rest,relais,plein,","""  // Relais des agents : un texte (JSON) ou un enregistrement de voix.
  async function agents(o,signal){const p='/functions/v1/ma-journee-agents',son=o instanceof Blob,f={method:'POST',body:son?o:JSON.stringify(o),signal:signal||AbortSignal.timeout?.(60000),...(son?{headers:{'Content-Type':o.type}}:{})};let t=await jeton(),q=await call(p,f,t);if(q.status===401){t=await jeton(t);q=await call(p,f,t)}
    let j=null;try{j=await q.json()}catch{}if(q.ok&&j)return j;const e=dit(q.status===404?'Tes agents ne sont pas encore branchés.':j?.erreur||'Tes agents ne répondent pas. Réessaie dans un moment.');e.code=q.status;throw e}
  return{on:()=>!!moi,mine,rest,relais,agents,plein,""")
r("const call=(p,o={},t='')=>fetch(URL+p,{...o,cache:'no-store',credentials:'omit',signal:AbortSignal.timeout?.(30000),headers:","const call=(p,o={},t='')=>fetch(URL+p,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout?.(30000),...o,headers:")
r("// ---- démarrage",open('voix.js').read()+"// ---- démarrage")
r("const A={\nwh(d)","const A={\nvoix(){VX.ouvre()},vxmic(){VX.mic()},vxlit(){VX.lire()},vxex(t){VX.envoie(t)},vxan(i){VX.annule(+i)},vxsup(v){VX.sup(!!v)},vxgo(v){const i=v.indexOf(':');close();A[v.slice(0,i)](v.slice(i+1));if(v.startsWith('sel:'))U.tab='agenda';top0()},\nwh(d)")
MIC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/></svg>'
# Ordinateur : sous « + Ajouter ». Téléphone : un bouton rond toujours visible.
r("b('vite','+ Ajouter','go aj','title=\"Touche N\"')","b('vite','+ Ajouter','go aj','title=\"Touche N\"')+b('voix','"+MIC+"Parler','vxd')")
r("$('nav').hidden=first;","$('nav').hidden=first;$('mic').innerHTML=first||wide()?'':b('voix','"+MIC+"','','aria-label=\"Parler à mes agents\"');$('mic').className=name;")
r('<div id="un"','<div id="mic"></div><div id="un"')
r("</style>",""".sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#mic{flex:none;height:0;position:relative;z-index:2}#mic button{position:absolute;right:18px;bottom:10px;width:60px;height:60px;padding:0;border-radius:50%;background:#2f6fe8;color:#fff;box-shadow:0 6px 20px #16161a40;display:grid;place-items:center;transition:transform .2s}#mic.home button{right:90px;bottom:24px}#mic svg,.vxd svg,.vxr svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}#mic:has(~#un div) button{transform:translateY(-58px)}.deb #mic{display:none}
@media(max-width:999px){#v.one::after{content:'';flex:none;height:64px}}
nav button.vxd{border-radius:26px;margin-bottom:10px;display:flex;align-items:center;justify-content:center;gap:8px;background:#2f6fe8!important;color:#fff!important}.vxd svg{width:20px;height:20px}
.vx{display:flex;flex-direction:column;gap:14px;box-sizing:border-box;height:min(720px,calc(88dvh - 20px))}#vxm>*{flex:none}#vxm{flex:1;min-height:0;overflow:hidden auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:12px}
.vxa{align-self:flex-start;max-width:92%;background:#fff;border-radius:22px 22px 22px 6px;padding:12px 16px;display:flex;flex-direction:column;gap:8px;font-size:17px;line-height:1.35;overflow-wrap:anywhere}.vxa p{white-space:pre-wrap}.vxn{font-size:14px;font-weight:600;color:var(--dim)}.vxa .lk{align-self:flex-start}
.vxl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}.vxl li{display:flex;gap:10px;align-items:flex-start;line-height:1.3}.vxl li>div{flex:1;min-width:0}.vxl b{font-weight:600}.vxl small{font-size:15px;color:var(--dim)}.vxl .al,.vxl .ko{color:#b3261e}.vxl .ko>span{font-weight:700;width:20px;text-align:center}.vxl .lk{align-self:center}
.vxe{display:flex;flex-direction:column;align-items:flex-start;gap:8px}.vxe button{text-align:left;background:#dfe8fb;color:#17408f;border-radius:20px;padding:10px 16px;line-height:1.3}
.bub.vif{opacity:.6}.vxa.att{flex-direction:row;gap:5px;padding:18px}.vxa.att i{width:8px;height:8px;border-radius:50%;background:var(--dim);animation:pu 1s ease-in-out infinite}.vxa.att i:nth-child(2){animation-delay:.15s}.vxa.att i:nth-child(3){animation-delay:.3s}
.vxb{display:flex;flex-direction:column;align-items:center;gap:10px}.vxb .fx1{width:100%;flex-direction:row!important;gap:8px!important}.vxb p{text-align:center}.vxb p .lk{min-height:30px;padding:0 4px}
.vxr{width:84px;height:84px;padding:0;border-radius:50%;background:#2f6fe8;color:#fff;display:grid;place-items:center;transition:box-shadow .12s}.vxr svg{width:38px;height:38px}.vxr:disabled{opacity:.45}.vxr.on{background:#da2c30;box-shadow:0 0 0 calc(6px + 16px*var(--n,.3)) #da2c3033;animation:vxp 1.5s ease-in-out infinite}@keyframes vxp{50%{transform:scale(1.05)}}@media(prefers-reduced-motion:reduce){.vxr.on,.vxa.att i{animation:none}}
.vx .sq.on{background:var(--ink);color:#fff}
</style>""")
# Changer de compte vide la conversation.
r("else localStorage.removeItem(K);localStorage.removeItem('ma-journee-whoop');","else localStorage.removeItem(K);VX.vide();localStorage.removeItem('ma-journee-whoop');")
