/* Пользовательский код запускается только внутри iframe без allow-same-origin. */
window.CSPlayground = (() => {
  const example={html:'<main class="card">\n  <span class="label">МОЙ ПЕРВЫЙ ПРОЕКТ</span>\n  <h1>Привет, мир!</h1>\n  <p>Большие идеи начинаются с маленькой строки кода.</p>\n  <button id="hello">Попробовать</button>\n</main>',css:'body {\n  font-family: system-ui, sans-serif;\n  background: #eef2ff;\n  color: #0f172a;\n  padding: 24px;\n}\n.card { background: white; padding: 28px; border-radius: 14px; }\nh1 { color: #6366f1; }\n.label { font-size: 11px; letter-spacing: 2px; color: #64748b; }\nbutton { background: #6366f1; color: white; border: 0; padding: 12px 20px; border-radius: 8px; cursor: pointer; }',js:'const button = document.querySelector("#hello");\nbutton.addEventListener("click", () => {\n  button.textContent = "У тебя получилось!";\n  console.log("Первый шаг сделан.");\n});'};
  function source(draft,token,nonce) {
    const payload=JSON.stringify({draft,token,nonce}).replace(/</g,'\\u003c');
    return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; font-src 'none'; frame-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><script nonce="${nonce}">
      'use strict';
      const payload=${payload};
      const send=(kind,text)=>parent.postMessage({source:'codestart-playground',token:payload.token,kind,text:String(text).slice(0,2000)},'*');
      const stringify=value=>{try{return typeof value==='string'?value:JSON.stringify(value);}catch{return String(value);}};
      ['log','warn','error'].forEach(kind=>{console[kind]=(...values)=>send(kind,values.map(stringify).join(' '));});
      addEventListener('error',event=>send('error',event.message+' (строка '+event.lineno+')'));
      addEventListener('unhandledrejection',event=>send('error',String(event.reason)));
      const parsed=new DOMParser().parseFromString(payload.draft.html,'text/html');
      parsed.querySelectorAll('script,iframe,object,embed,link,meta,base').forEach(node=>node.remove());
      parsed.querySelectorAll('*').forEach(node=>{Array.from(node.attributes).forEach(attr=>{if(/^on/i.test(attr.name)||['srcdoc','action','formaction','target','nonce','srcset','ping'].includes(attr.name))node.removeAttribute(attr.name);if(['src','href','xlink:href'].includes(attr.name)&&!attr.value.startsWith('#')&&!/^data:image\\/(png|jpeg|gif|webp);base64,/i.test(attr.value))node.removeAttribute(attr.name);});});
      const style=document.createElement('style');style.textContent=payload.draft.css;document.head.append(style);
      Array.from(parsed.body.childNodes).forEach(node=>document.body.append(document.importNode(node,true)));
      const script=document.createElement('script');script.nonce=payload.nonce;script.textContent=payload.draft.js;document.body.append(script);
      send('ready','Код запущен.');
    <\/script></body></html>`;
  }
  function init() {
    const editor=document.getElementById('code-editor'),lines=document.getElementById('line-numbers'),frame=document.getElementById('preview'),output=document.getElementById('console-output'),saveStatus=document.getElementById('save-status');
    let active='html',draft={...example,...CSStore.data.drafts},token='',logCount=0,timer;
    function numbers(){lines.textContent=Array.from({length:editor.value.split('\n').length},(_,i)=>i+1).join('\n');lines.scrollTop=editor.scrollTop;}
    function persist(){CSStore.data.drafts={...draft};const ok=CSStore.save();saveStatus.textContent=ok?'Черновик сохранён в браузере':'Черновик только в этой вкладке';}
    function show(){editor.value=draft[active];editor.setAttribute('aria-label','Редактор '+active.toUpperCase());numbers();document.querySelectorAll('[role=tab]').forEach(t=>{const selected=t.dataset.language===active;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;});}
    document.querySelectorAll('[role=tab]').forEach((tab,i)=>{
      tab.addEventListener('click',()=>{draft[active]=editor.value;active=tab.dataset.language;show();});
      tab.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const tabs=[...document.querySelectorAll('[role=tab]')];const index=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;tabs[index].click();tabs[index].focus();}});
    });
    editor.addEventListener('input',()=>{draft[active]=editor.value;numbers();saveStatus.textContent='Сохраняем…';clearTimeout(timer);timer=setTimeout(persist,350);});
    editor.addEventListener('scroll',()=>{lines.scrollTop=editor.scrollTop;});
    // Tab сохраняет обычную навигацию; Ctrl+Enter запускает пример.
    editor.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run();}});
    function random(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
    function run(){draft[active]=editor.value;persist();token=random();logCount=0;output.textContent='';frame.srcdoc=source(draft,token,random());}
    window.addEventListener('message',e=>{const m=e.data;if(e.source!==frame.contentWindow||!m||m.source!=='codestart-playground'||m.token!==token||typeof m.text!=='string'||!['log','warn','error','ready'].includes(m.kind)||logCount>=100)return;logCount++;output.textContent+=(m.kind==='error'?'Ошибка: ':m.kind==='warn'?'Внимание: ':'')+m.text.slice(0,2000)+'\n';});
    document.getElementById('run-code').addEventListener('click',run);
    document.getElementById('stop-code').addEventListener('click',()=>{token='';frame.removeAttribute('srcdoc');frame.src='about:blank';output.textContent='Предпросмотр остановлен.';});
    const dialog=document.getElementById('editor-confirm');let pending=null;
    function ask(action){pending=action;dialog.showModal();}
    document.getElementById('editor-cancel').addEventListener('click',()=>dialog.close());
    document.getElementById('editor-accept').addEventListener('click',()=>{dialog.close();if(pending)pending();});
    document.getElementById('clear-code').addEventListener('click',()=>ask(()=>{draft={html:'',css:'',js:''};show();persist();run();}));
    document.getElementById('restore-code').addEventListener('click',()=>ask(()=>{draft={...example};show();persist();run();}));
    window.addEventListener('pagehide',()=>{draft[active]=editor.value;persist();});
    show();
    // Сохранённый код не запускается сам: ошибочный цикл не должен блокировать каждое открытие.
    if(Object.keys(CSStore.data.drafts).length){saveStatus.textContent='Черновик восстановлен';output.textContent='Нажми «Запустить код», чтобы увидеть результат.';}
    else run();
  }
  return {init,source,example};
})();
