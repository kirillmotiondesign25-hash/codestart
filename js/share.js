window.CSShare = (() => {
  function normalize(value) {
    let url; try { url=new URL(value.trim()); } catch { throw Error('Укажите полный HTTPS-адрес, например адрес сайта на GitHub Pages.'); }
    const host=url.hostname.toLowerCase().replace(/\.$/,'');
    if(url.protocol!=='https:'||url.username||url.password||url.port||!host.includes('.')||host==='localhost'||/\.(localhost|local|internal|test|invalid|example)$/.test(host)||host==='example.com'||host==='example.org'||host==='example.net'||/^\d+\.\d+\.\d+\.\d+$/.test(host)||host.includes(':')) throw Error('Нужен публичный HTTPS-адрес без пароля, нестандартного порта и локального IP.');
    if(host==='username.github.io')throw Error('Замените USERNAME на настоящий адрес опубликованного сайта.');
    url.hash='';return url.href;
  }
  function renderQR(container,url) {
    const matrix=CSQR.encode(url),source=CSQR.svg(matrix);
    // SVG строится исключительно из булевой матрицы. URL не вставляется в разметку.
    const parsed=new DOMParser().parseFromString(source,'image/svg+xml');container.replaceChildren(document.importNode(parsed.documentElement,true));return matrix;
  }
  function init() {
    const {el,button}=CS,form=document.getElementById('share-form'),input=document.getElementById('site-url'),error=document.getElementById('url-error'),box=document.getElementById('qr-box'),caption=document.getElementById('qr-url'),actions=document.getElementById('qr-actions');
    let active='',matrix=null;
    function generate(value) {
      try { const url=normalize(value);matrix=renderQR(box,url);active=url;open.href=url;caption.textContent=url;error.textContent='';input.removeAttribute('aria-invalid');actions.hidden=false; }
      catch(e){active='';matrix=null;box.replaceChildren(el('div','qr-empty','Публичный адрес сайта пока не настроен'));caption.textContent='';actions.hidden=true;error.textContent=e.message;input.setAttribute('aria-invalid','true');}
    }
    input.addEventListener('input',()=>{actions.hidden=true;active='';matrix=null;caption.textContent='';box.replaceChildren(el('div','qr-empty','Нажмите «Сформировать QR-код», чтобы обновить изображение.'));});
    form.addEventListener('submit',e=>{e.preventDefault();generate(input.value);});
    const open=CS.link('Открыть страницу',CodeStartConfig.PUBLIC_SITE_URL,'button secondary');open.rel='noreferrer';open.target='_blank';
    actions.append(open,button('Копировать ссылку',()=>CS.copy(active),'button secondary'),button('Скачать SVG',()=>CS.download(new Blob([CSQR.svg(matrix)],{type:'image/svg+xml'}),'codestart-qr.svg'),'button secondary'),button('Скачать PNG',()=>CSQR.canvas(matrix).toBlob(blob=>{if(blob)CS.download(blob,'codestart-qr.png');else CS.toast('Не удалось создать PNG.');},'image/png'),'button secondary'),button('Печатать',()=>window.print(),'button secondary'));
    if(navigator.share)actions.append(button('Поделиться',async()=>{try{await navigator.share({title:'CodeStart',url:active});}catch(e){if(e.name!=='AbortError')CS.toast('Не удалось открыть меню. Скопируйте ссылку.');}},'button secondary'));
    if(CodeStartConfig.PUBLIC_SITE_URL){input.value=CodeStartConfig.PUBLIC_SITE_URL;generate(input.value);}
  }
  return {normalize,renderQR,init};
})();
