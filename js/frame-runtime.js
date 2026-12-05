(() => {
  'use strict';
  // Не запускаем среду при прямом открытии: iframe обязательно должен быть opaque.
  if (self === parent || self.origin !== 'null') return;
  const inlinePolicy=document.createElement('meta');
  inlinePolicy.httpEquiv='Content-Security-Policy';
  inlinePolicy.content="script-src 'unsafe-inline'";
  document.head.append(inlinePolicy);
  if(window.navigation)navigation.addEventListener('navigate',event=>{
    if(event.cancelable&&!event.hashChange)event.preventDefault();
  });
function bootstrap(payload) {
    'use strict';
    const sendToParent=parent.postMessage.bind(parent);
    const send=(kind,data)=>sendToParent({channel:'cs-preview',token:payload.token,kind,data},'*');
    const stringify=value=>{try{return typeof value==='string'?value:JSON.stringify(value);}catch{return '[значение]';}};
    for(const kind of ['log','warn','error']) console[kind]=(...args)=>send(kind,args.map(stringify).join(' ').slice(0,1500));
    addEventListener('error',e=>send('error',String(e.message).slice(0,1500)+' · строка '+e.lineno));
    addEventListener('unhandledrejection',e=>send('error',String(e.reason).slice(0,1500)));
    const parsed=new DOMParser().parseFromString(payload.draft.html,'text/html');
    const checkHtml=c=>{
      const nodes=[...parsed.querySelectorAll(c.selector)];
      const attrs=[c.attr||[]].flat();
      return (c.count===undefined?nodes.length>0:nodes.length===c.count)&&nodes.every(n=>
        (!c.text || !!n.textContent.trim()) && attrs.every(a=>!!n.getAttribute(a)?.trim()));
    };
    const checks=payload.checks;
    const htmlResults=checks.map(c=>c.kind==='html'&&checkHtml(c));
    // Запрещаем встроенные сценарии, документы и URL. Относительные пути остаются
    // видимыми в редакторе и проверяются по разобранному документу, но не загружаются.
    const allowed=new Set('a abbr article aside b blockquote br button caption code dd details div dl dt em fieldset figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i img input kbd label legend li main mark nav ol p pre q s section select small span strong sub summary sup table tbody td textarea tfoot th thead time tr ul option form'.split(' '));
    const attrs=new Set('id class title lang dir alt type value min max step placeholder for name checked disabled selected required role rowspan colspan scope width height open'.split(' '));
    for(const n of parsed.body.querySelectorAll('*')){
      if(!allowed.has(n.localName)||n.namespaceURI!=='http://www.w3.org/1999/xhtml'){n.remove();continue;}
      for(const attr of [...n.attributes]){
        const name=attr.name,value=attr.value;
        if(attrs.has(name)||/^aria-[a-z-]+$/.test(name)||/^data-[a-z0-9-]+$/.test(name)||name==='style') continue;
        if(n.localName==='a'&&name==='href'&&/^#[\w-]+$/.test(value)) continue;
        if(n.localName==='img'&&name==='src'&&/^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(value)) continue;
        n.removeAttribute(name);
      }
    }
    document.body.replaceChildren(...parsed.body.childNodes);
    document.body.addEventListener('submit',e=>e.preventDefault());
    const style=document.createElement('style');
    style.textContent=payload.draft.css;document.head.append(style);
    // Захватываем ссылки до запуска ученического кода. Результаты учебные и локальные.
    const select=document.querySelector.bind(document);
    const computed=getComputedStyle.bind(window);
    const dispatch=EventTarget.prototype.dispatchEvent;
    const trigger=(node,type)=>dispatch.call(node,new Event(type,{bubbles:true,cancelable:true}));
    const equal=(a,b)=>typeof a===typeof b&&Object.is(a,b);
    Object.defineProperty(window,'__csInspect',{configurable:false,writable:false,value:get=>{
      const results=checks.map((c,i)=>{
        try {
          if(c.kind==='html')return htmlResults[i];
          if(c.kind==='css'){
            const node=select(c.selector);
            return !!node&&c.values.includes(computed(node).getPropertyValue(c.property).trim());
          }
          if(c.kind==='tracks'){
            const node=select(c.selector);
            if(!node||computed(node).display!=='grid')return false;
            const columns=computed(node).gridTemplateColumns.trim().split(/\s+/);
            return columns.length===c.count&&columns.every(s=>/^\d+(\.\d+)?px$/.test(s))&&
              (!c.equal||Math.abs(parseFloat(columns[0])-parseFloat(columns[1]))<1);
          }
          if(c.kind==='width'){
            const node=select(c.selector),container=select(c.container);
            if(!node||!container||computed(container).display!=='grid')return false;
            const box=node.getBoundingClientRect(),outer=container.getBoundingClientRect(),style=computed(container);
            const space=['paddingLeft','paddingRight','borderLeftWidth','borderRightWidth'].reduce((n,p)=>n+(parseFloat(style[p])||0),0);
            return outer.width>1&&Math.abs(box.width-(outer.width-space))<1;
          }
          if(c.kind==='function'){
            const f=get(c.name);
            return typeof f==='function'&&c.cases.every(([args,expected])=>equal(f(...args),expected));
          }
          if(c.kind==='event'){
            const node=select(c.selector),target=select(c.target);
            if(!node||!target)return false;
            if(c.value!==undefined){
              const input=select('#score');if(!input)return false;
              input.value=c.value;trigger(input,'input');
            }
            const before=target.textContent.trim();
            trigger(node,c.action);
            return before!==c.expected&&target.textContent.trim()===c.expected;
          }
        } catch {}
        return false;
      });
      send('checks',results);
    }});
    if(payload.draft.js){
      const user=document.createElement('script');user.textContent=payload.draft.js;document.body.append(user);
    }
    const probeSolution=()=>{
      const probe=document.createElement('script');probe.textContent=payload.probe;document.body.append(probe);
    };
    if(checks.some(c=>['css','tracks','width'].includes(c.kind))){
      // В новом кадре дождёмся раскладки; таймер работает и если кадр вне экрана.
      let measured=false;
      const measure=()=>{if(!measured){measured=true;probeSolution();}};
      requestAnimationFrame(()=>requestAnimationFrame(measure));
      setTimeout(measure,250);
    }else if(checks.length){
      probeSolution();
    }
    send('ready','Запуск завершён.');
  }

  const token=new URLSearchParams(location.search).get('run');
  if(!/^[a-f0-9]{32}$/.test(token||''))return;
  function start(event){
    const p=event.data;
    if(event.source!==parent||!p||p.channel!=='cs-start'||p.token!==token)return;
    removeEventListener('message',start);
    bootstrap(p);
  }
  addEventListener('message',start);
  parent.postMessage({channel:'cs-preview',token,kind:'boot'},'*');
})();
