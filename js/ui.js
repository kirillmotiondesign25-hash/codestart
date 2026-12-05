window.CS = (() => {
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  function link(text,href,cls=''){const a=el('a',cls,text);a.href=href;return a;}
  function button(text,action,cls='button'){const b=el('button',cls,text);b.type='button';if(action)b.addEventListener('click',action);return b;}
  function toast(text){const n=document.querySelector('#toast');n.textContent=text;n.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>n.classList.remove('visible'),4500);}
  async function copy(text){
    try{await navigator.clipboard.writeText(text);toast('Скопировано');return true;}catch{
      const field=el('textarea','copy-fallback');field.value=text;document.body.append(field);field.select();
      let ok=false;try{ok=document.execCommand('copy');}catch{}field.remove();
      toast(ok?'Скопировано':'Не удалось скопировать. Выдели и скопируй текст вручную.');return ok;
    }
  }
  function download(blob,name){const url=URL.createObjectURL(blob),a=link('',url);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);}
  function progress(value,label){
    const wrap=el('div','progress-wrap'),row=el('div','progress-label'),p=el('progress');
    row.append(el('span','',label),el('strong','',value+'%'));p.max=100;p.value=value;p.setAttribute('aria-label',label);wrap.append(row,p);return wrap;
  }
  const percent=steps=>Math.round(100*steps.filter(s=>CSStore.data.completed.includes(s.id)).length/(steps.length||1));
  function codeBlock(code){const box=el('div','code-block'),bar=el('div','code-bar'),pre=el('pre');bar.append(el('span','','Пример кода'),button('Копировать',()=>copy(code),'text-button'));pre.append(el('code','',code));box.append(bar,pre);return box;}
  function shell(){
    const current=document.body.dataset.page,header=document.querySelector('#header'),inner=el('div','shell header-inner');
    const brand=link('','index.html','brand'),icon=el('img');icon.src='assets/icons/mark.svg';icon.width=34;icon.height=34;icon.alt='';brand.append(icon,el('b','','CodeStart.'));
    const nav=el('nav','main-nav');nav.id='main-nav';nav.setAttribute('aria-label','Основная навигация');
    for(const [id,name] of [['courses','Курсы'],['playground','Playground'],['about','О проекте'],['profile','Мой прогресс']]){
      const a=link(name,id+'.html');if(current===id||(current==='lesson'&&id==='courses'))a.setAttribute('aria-current','page');nav.append(a);
    }
    const controls=el('div','header-controls');
    function updateTheme(){const dark=CSStore.data.theme==='dark';document.documentElement.dataset.theme=dark?'dark':'light';theme.textContent=dark?'Светлая тема':'Тёмная тема';}
    const theme=button('',()=>{CSStore.data.theme=CSStore.data.theme==='dark'?'light':'dark';updateTheme();CSStore.save();},'text-button theme');updateTheme();
    const menu=button('Меню',()=>{menu.setAttribute('aria-expanded',String(nav.classList.toggle('open')));},'text-button menu');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-controls',nav.id);
    controls.append(theme,menu);inner.append(brand,nav,controls);header.append(inner);
    const footer=el('div','shell footer-inner');footer.append(link('CodeStart.','index.html','brand'),el('span','','Индивидуальный проект по информатике'),link('Ссылка и QR','share.html'));document.querySelector('#footer').append(footer);
    const banner=document.querySelector('#storage-warning');
    function warning(){banner.hidden=CSStore.available;banner.textContent='Браузер не сохранил изменения. Пока вкладка открыта, можно продолжать работу.';}warning();window.addEventListener('cs-storage',warning);
  }
  function list(items){const ul=el('ul');ul.append(...items.map(s=>el('li','',s)));return ul;}
  return {el,link,button,toast,copy,download,progress,percent,codeBlock,shell,list};
})();
