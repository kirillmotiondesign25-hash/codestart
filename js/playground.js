window.CSEditor = (() => {
  const example={html:'<main><h1>Привет, мир!</h1><button id="hello">Нажми меня</button></main>',css:'body { font: 18px system-ui; padding: 24px; }\nh1 { color: #4935f5; }',js:'document.querySelector("#hello").addEventListener("click", (event) => {\n  event.target.textContent = "Событие обработано";\n});'};
  const files={html:'index.html',css:'style.css',js:'script.js'};
  function make(host,{code,language='html',save,checks=[],pass,free=false}){
    const {el,button}=CS;
    let draft=code,active=language,timer;
    const bar=el('div','editor-bar'),tabs=el('div','editor-tabs');
    tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Файлы проекта');
    const surface=el('div','editor-surface'),lines=el('pre','line-numbers','1'),editor=el('textarea','code-input');
    lines.setAttribute('aria-hidden','true');editor.spellcheck=false;editor.maxLength=50000;editor.id='editor-input';
    surface.append(lines,editor);
    const tabEls=Object.keys(files).map(lang=>{
      const tab=button(lang==='js'?'JavaScript':lang.toUpperCase(),()=>{active=lang;show();},'editor-tab');
      tab.setAttribute('role','tab');tab.id='tab-'+lang;tab.setAttribute('aria-controls','editor-panel');return tab;
    });
    tabEls.forEach((tab,i)=>tab.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;tabEls[next].click();tabEls[next].focus();
    }));
    tabs.append(...tabEls);
    const filename=el('span','filename');bar.append(tabs,filename);
    surface.id='editor-panel';surface.setAttribute('role','tabpanel');
    const numbers=()=>{lines.textContent=editor.value.split('\n').map((_,i)=>i+1).join('\n');lines.scrollTop=editor.scrollTop;};
    function show(){
      editor.value=draft[active];editor.setAttribute('aria-label','Редактор '+files[active]);filename.textContent=files[active];numbers();
      tabEls.forEach((tab,i)=>{const selected=Object.keys(files)[i]===active;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;if(selected)surface.setAttribute('aria-labelledby',tab.id);});
    }
    const status=el('p','save-status','Черновик сохраняется при изменении.');
    status.setAttribute('role','status');
    function persist(){status.textContent=save({...draft})?'Сохранено в этом браузере':'Изменения только в этой вкладке';}
    editor.addEventListener('input',()=>{draft[active]=editor.value;numbers();clearTimeout(timer);timer=setTimeout(persist,220);});
    editor.addEventListener('scroll',()=>{lines.scrollTop=editor.scrollTop;});
    window.addEventListener('pagehide',()=>{if(timer){clearTimeout(timer);persist();}});
    const output=el('pre','console-output'),results=el('div','check-results');results.setAttribute('role','status');
    const frame=el('iframe','preview');frame.title='Предпросмотр ученического кода';frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';
    const runner=CSSandbox.attach(frame,(kind,data)=>{
      if(kind==='checks'){
        const list=el('ul','check-list');
        results.replaceChildren(el('strong','',data.every(Boolean)?'Все критерии выполнены':'Есть критерии для доработки'),list);
        data.forEach((ok,i)=>list.append(el('li',ok?'pass':'fail',(ok?'Готово — ':'Проверь — ')+checks[i].label)));
        if(data.every(Boolean))pass?.();return;
      }
      if(kind==='timeout'){results.textContent=data;return;}
      output.textContent+=(kind==='error'?'Ошибка: ':kind==='warn'?'Внимание: ':'')+data+'\n';
    });
    function run(verify){
      clearTimeout(timer);persist();output.textContent='';
      results.textContent=verify?'Проверяем решение…':'';
      runner.run(draft,verify?checks:[]);
    }
    editor.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run(false);}});
    const controls=el('div','editor-controls');
    controls.append(button('Запустить',()=>run(false),'button small'),button('Остановить',()=>{runner.stop();output.textContent='Предпросмотр остановлен.';results.textContent='';},'button small secondary'));
    if(checks.length)controls.append(button('Проверить решение',()=>run(true),'button small accent'));
    const exports=el('details','exports');exports.append(el('summary','','Экспорт файлов'));
    const exportActions=el('div','actions');
    Object.keys(files).forEach(lang=>exportActions.append(button(files[lang],()=>{
      let value=draft[lang];
      if(lang==='html'){
        const head='<meta charset="utf-8"><link rel="stylesheet" href="style.css">';
        value=/<\/head\s*>/i.test(value)?value.replace(/<\/head\s*>/i,head+'</head>'):'<!doctype html><head>'+head+'</head>'+value;
        const script='<script src="script.js"></script>';
        value=/<\/body\s*>/i.test(value)?value.replace(/<\/body\s*>/i,script+'</body>'):value+script;
      }
      CS.download(new Blob([value],{type:'text/plain;charset=utf-8'}),files[lang]);
    },'text-button')));
    exports.append(exportActions);
    if(free){
      for(const [label,next] of [['Очистить',{html:'',css:'',js:''}],['Загрузить шаблон',example]]){
        controls.append(button(label,()=>{if(!confirm(label+'? Текущий черновик будет заменён.'))return;runner.stop();output.textContent='';draft={...next};show();persist();},'button small secondary'));
      }
    }
    const preview=el('section','preview-panel');preview.id='step-preview';preview.append(el('h3','','Предпросмотр'),frame);
    const consoleBlock=el('details','editor-console');consoleBlock.open=true;consoleBlock.append(el('summary','','Консоль'),output);
    host.append(bar,surface,controls,status,results,preview,consoleBlock,exports);show();
    return {results};
  }
  return {make};
})();
