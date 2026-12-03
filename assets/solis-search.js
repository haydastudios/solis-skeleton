(()=>{
  if(window.solisSearchInitialized)return;window.solisSearchInitialized=true;
  const overlay=()=>document.querySelector('[data-ss-overlay]');
  const states=new WeakMap();
  function state(d){if(!states.has(d))states.set(d,{timer:null,controller:null,revision:0});return states.get(d);}
  function update(d){
    const s=state(d), input=d.querySelector('[data-ss-input]'), term=input.value.trim(), results=d.querySelector('[data-ss-results]'), empty=d.querySelector('[data-ss-empty]'), status=d.querySelector('[data-ss-status]'), all=d.querySelector('[data-ss-all]');
    clearTimeout(s.timer);s.controller?.abort();const revision=++s.revision;
    results.hidden=true;results.replaceChildren();empty.hidden=!!term;all.hidden=!term;status.textContent='';
    if(!term)return;
    const full=new URL(d.dataset.searchUrl,location.origin);full.searchParams.set('q',term);full.searchParams.set('options[prefix]','last');all.href=full.href;
    status.textContent='Searching…';
    s.timer=setTimeout(async()=>{
      const controller=new AbortController();s.controller=controller;
      try{
        const url=new URL(d.dataset.predictiveUrl,location.origin);url.searchParams.set('q',term);url.searchParams.set('section_id','predictive-search');url.searchParams.set('resources[type]','product,collection,page,article');url.searchParams.set('resources[limit]',d.dataset.limit);url.searchParams.set('resources[limit_scope]','each');
        const response=await fetch(url,{signal:controller.signal,credentials:'same-origin'});if(!response.ok)throw Error('Search unavailable');
        const doc=new DOMParser().parseFromString(await response.text(),'text/html');const content=doc.querySelector('[data-ss-response]');if(!content)throw Error('Missing search results');
        if(revision!==s.revision||!d.isConnected)return;results.replaceChildren(...Array.from(content.childNodes).map(n=>document.importNode(n,true)));results.hidden=false;status.textContent='Suggestions updated.';
      }catch(e){if(e.name!=='AbortError'&&revision===s.revision)status.textContent='Suggestions unavailable. Use Search or View all results.';}
    },250);
  }
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('a[href], [data-solis-search-open]'), d=overlay();
    if(!trigger||!d||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(!trigger.hasAttribute('data-solis-search-open')){
      if(!trigger.closest('header, .shopify-section-group-header-group, [role="banner"]'))return;
      const target=new URL(trigger.href,location.origin), search=new URL(d.dataset.searchUrl,location.origin);
      if(target.origin!==search.origin||target.pathname.replace(/\/$/,'')!==search.pathname.replace(/\/$/,'')||target.searchParams.has('q'))return;
    }
    if(typeof d.showModal!=='function')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!d.open){document.querySelectorAll('dialog[open]').forEach(other=>{if(other!==d)other.close();});d.showModal();}
    const input=d.querySelector('[data-ss-input]');input.value='';update(d);input.focus();
  },true);
  document.addEventListener('click',e=>{const close=e.target.closest('[data-ss-overlay] [data-sov-close]');if(close){e.preventDefault();close.closest('dialog').close();}});
  document.addEventListener('input',e=>{if(e.target.matches('[data-ss-input]'))update(e.target.closest('[data-ss-overlay]'));});
})();