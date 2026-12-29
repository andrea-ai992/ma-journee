// Relie la page au menu natif. La page garde son propre menu, caché : l'appli lit ce qu'il contient et appuie dessus.
(()=>{
  if(location.host!=='andrea-ai992.github.io'||!location.pathname.startsWith('/ma-journee/'))return;
  const css=document.createElement('style');css.textContent=__VERRE__;document.documentElement?.append(css);
  const dis=o=>window.webkit.messageHandlers.mac.postMessage(o);
  addEventListener('DOMContentLoaded',()=>{
    document.head.append(css);
    const nav=document.getElementById('nav'),vue=document.getElementById('v');if(!nav||!vue)return;
    let avant='';
    const lit=()=>{
      const l=[...nav.querySelectorAll('[data-a^="tab:"]')].map(x=>({a:x.dataset.a,nom:x.textContent.trim(),on:x.classList.contains('on')}));
      const o={menu:l,cache:nav.hidden,sync:(document.getElementById('synb')?.textContent||'').trim()},t=JSON.stringify(o);
      if(t!==avant){avant=t;dis(o)}};
    new MutationObserver(lit).observe(nav,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','class']});lit();
    // Sur le Mac, le hors ligne est assuré par l'appli elle-même.
    const mot=()=>{for(const p of vue.querySelectorAll('p.dim.sm'))if(/^(Vérification du mode sans connexion|Pas encore prête sans connexion)/.test(p.textContent))p.textContent='Prête sans connexion : tout ce que tu ajoutes hors ligne est gardé sur ce Mac.'};
    new MutationObserver(mot).observe(vue,{childList:true});mot();
  });
  window.__mac=a=>{const d=document.getElementById('dlg');if(d?.open)d.close();document.querySelector(`#nav [data-a="${a}"]`)?.click()};
})();
