/* Передаём код только новому, изолированному экземпляру среды. */
window.CSSandbox = (() => {
  function payload(draft,checks,token){
    const names=[...new Set(checks.filter(c=>c.kind==='function').map(c=>c.name))].filter(n=>/^[a-zA-Z_$][\w$]*$/.test(n));
    const probe='window.__csInspect(name=>{switch(name){'+names.map(n=>'case '+JSON.stringify(n)+':return typeof '+n+'==="function"?'+n+':undefined;').join('')+'}});';
    const runJS=checks.length===0||checks.some(c=>c.kind==='function'||c.kind==='event');

    return {channel:'cs-start',draft:{...draft,js:runJS?draft.js:''},checks,token,probe};
  }
  const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  function attach(initialFrame,report){
    let frame=initialFrame;
    function replace(src){
      const previous=frame,next=previous.cloneNode(false);
      if(src)next.src=src;else next.removeAttribute('src');
      frame=next;previous.replaceWith(next);
    }
    let token='',count=0,expected=0,timer,received=false,pending=null;
    function stop(){token='';pending=null;clearTimeout(timer);replace();}
    window.addEventListener('message',e=>{
      const m=e.data;
      if(e.source!==frame.contentWindow||e.origin!=='null'||!token||!m||m.channel!=='cs-preview'||m.token!==token) return;
      if(m.kind==='boot'){
        if(!pending)return;
        const next=pending;pending=null;
        clearTimeout(timer);
        if(expected)timer=setTimeout(()=>{stop();report('timeout','Проверка не ответила. Проверь код и запусти её снова.');},3500);
        e.source.postMessage(next,'*');
        return;
      }
      if(pending)return;
      if(m.kind==='checks'){
        if(!expected||received||!Array.isArray(m.data)||m.data.length!==expected||!m.data.every(x=>typeof x==='boolean'))return;
        received=true;clearTimeout(timer);report('checks',m.data);return;
      }
      if(typeof m.data==='string'&&['log','warn','error','ready'].includes(m.kind)&&count++<80) report(m.kind,m.data.slice(0,1600));
    });

    return {stop,run(draft,checks=[]){
      clearTimeout(timer);token=random();count=0;expected=checks.length;received=false;
      pending=payload(draft,checks,token);
      replace('sandbox.html?run='+token);
      timer=setTimeout(()=>{stop();report('timeout','Предпросмотр не загрузился. Попробуй запустить его снова.');},12000);
    }};
  }
  return {attach};
})();
