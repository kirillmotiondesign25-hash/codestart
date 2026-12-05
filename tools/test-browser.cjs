/* Integration and screenshot tool: Node 22+ and Chrome/Edge; no npm dependencies. */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const serve=require('./serve.cjs');
const out=path.resolve(__dirname,'../tests/results');fs.mkdirSync(out,{recursive:true});
const jsonFile=path.join(out,'browser-v2.json');
const profile=fs.mkdtempSync(path.join(out,'browser-profile-v2-'));
const chrome=[process.env.CHROME_BIN,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&fs.existsSync(p));
if(!chrome)throw Error('Set CHROME_BIN to a Chrome or Edge executable');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,label){for(let i=0;i<70;i++){const v=await fn();if(v)return v;await sleep(80);}throw Error('Timeout: '+label);}
const test=async()=>{
  const server=serve();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/codestart/';
  const child=cp.spawn(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
  const reports=[],errors=[],screenshots=[];let ws;
  try {
    const port=await until(()=>{try{return fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\s+/)[0];}catch{return '';}},'Chrome DevTools');
    const [target]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    ws=new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
    let id=0;const callbacks=new Map();
    ws.addEventListener('message',e=>{
      const m=JSON.parse(e.data);const cb=callbacks.get(m.id);
      if(cb){callbacks.delete(m.id);if(m.error)cb.reject(Error(m.error.message));else cb.resolve(m.result);}
      if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
      if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push(m.params.entry.text);
    });
    const call=(method,params={})=>new Promise((resolve,reject)=>{const ref=++id;callbacks.set(ref,{resolve,reject});ws.send(JSON.stringify({id:ref,method,params}));});
    await call('Runtime.enable');await call('Log.enable');await call('Page.enable');
    const ev=async expression=>{
      const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
      return r.result.value;
    };
    async function goto(page){
      await call('Page.navigate',{url:base+page});
      await until(async()=>{try{return await ev('location.href === '+JSON.stringify(base+page)+' && document.readyState === "complete" && !!document.querySelector(".header-inner")');}catch{return false;}},page);
    }
    const click=label=>ev('Array.from(document.querySelectorAll("button")).find(b=>b.textContent==='+JSON.stringify(label)+').click()');
    const change=async (lang,code)=>{
      await click(lang);
      await ev('(()=>{const input=document.querySelector("#editor-input");input.value='+JSON.stringify(code)+';input.dispatchEvent(new Event("input"));})()');
    };
    const report=(name,value)=>{assert(value,name);reports.push(name);console.log('OK '+name);};
    async function check(accept){
      await click('Проверить решение');
      const value=await until(()=>ev('document.querySelector(".check-results strong")?.textContent || (document.querySelector(".check-results").textContent.startsWith("Проверка не")?document.querySelector(".check-results").textContent:"")'),'criteria');
      const detail=await ev('document.querySelector(".check-results").textContent');
      report('Code check: '+(accept?'pass':'fail')+' · '+await ev('document.title')+' · '+detail,value===(accept?'Все критерии выполнены':'Есть критерии для доработки'));
    }
    await goto('index.html');
    report('home has three courses and actual count',await ev('document.querySelectorAll(".route-card").length===3 && document.querySelector("#available").textContent.includes(CSCurriculum.lookup.size)'));
    await ev('localStorage.removeItem("codestart.v2");localStorage.setItem("codestart.v1",JSON.stringify({completed:["html-1"],drafts:{html:"<p>Архив</p>"},theme:"dark"}))');
    await goto('profile.html');
    report('v1 preserved separately; dark theme migrated',await ev('document.documentElement.dataset.theme==="dark"&&document.querySelector(".profile-panel").textContent.includes("версии 1.0")&&!!localStorage.getItem("codestart.v1")'));
    await click('Светлая тема');
    await goto('courses.html?course=css');
    report('course selection and available module outline',await ev('document.querySelector("#program h2").textContent==="Программа: CSS"&&document.querySelectorAll(".module").length===5'));
    await goto('lesson.html?id=html-web-theory-roles');
    await ev('document.querySelector(".quiz input").click();document.querySelector(".quiz button").click()');
    report('theory and quiz persisted',await ev('CSStore.data.completed.includes("html-web-theory-roles")&&CSStore.data.scores["html-web-theory-roles"]===100'));
    await goto('lesson.html?id=html-web-workshop-head');
    report('workshop hint and empty starter HTML present',await ev('!!document.querySelector(".hint summary")&&document.querySelector("#editor-input").value.includes("<head>")'));
    await check(false);
    await change('HTML','<!doctype html><html lang=ru><head><TITLE>Клуб</TITLE></head><body></body></html>');
    await check(true);
    await goto('lesson.html?id=html-web-workshop-heading');
    report('next workshop step seeded from predecessor',await ev('document.querySelector("#editor-input").value.includes("<TITLE>Клуб")'));
    await goto('lesson.html?id=html-web-practice-info');
    await change('HTML','<!doctype html><html lang="ru"><title>Показ</title><main><h1>Показ фильма</h1><p>В пятницу после уроков.</p></main>');
    await check(true);
    await goto('lesson.html?id=css-rules-workshop-ink');
    await change('CSS','.article h1 { color: red }');
    await check(false);
    await change('CSS','article > h1 { color: rgb(73 53 245) }');
    await check(true);
    await goto('lesson.html?id=css-grid-practice-editorial');
    await change('CSS','.gallery {display:grid;grid-template-columns:1fr 1fr;gap:12px}');
    await check(false);
    await change('CSS','.gallery {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.feature{grid-column:1/-1}');
    await check(true);
    await goto('lesson.html?id=js-intro-workshop-add');
    await change('JavaScript','function total(a,b){return a*b;}');
    await check(false);
    await change('JavaScript','const total = (a, b) => b + a;');
    await check(true);
    await goto('lesson.html?id=js-decisions-workshop-button');
    await change('JavaScript','const badge=s=>s>=60?"Зачёт":"Попробуй ещё";document.querySelector("#check").addEventListener("click",()=>document.querySelector("#result").textContent="Готово");');
    await check(true);
    await goto('lesson.html?id=js-decisions-review-summary');
    await click('Отметить повторение');
    report('review completed',await ev('document.querySelector(".step-status").textContent.includes("✓")'));
    await goto('lesson.html?id=js-decisions-quiz-quiz');
    await ev('document.querySelectorAll(".quiz fieldset").forEach(f=>f.querySelectorAll("input")[1].click());document.querySelector(".quiz button").click()');
    report('module quiz records score and explanations',await ev('CSStore.data.scores["js-decisions-quiz-quiz"]===100&&document.querySelectorAll(".feedback.pass").length===2'));
    await goto('playground.html');
    report('free draft migrated; not automatically executed',await ev('document.querySelector("#editor-input").value.includes("Архив")&&!document.querySelector(".preview").hasAttribute("src")'));
    await change('HTML','<h1>Свободный проект</h1>');
    await change('JavaScript','let hidden=0;for(const attempt of [()=>parent.document.title,()=>localStorage.getItem("codestart.v2")])try{attempt()}catch{hidden++} console.log("isolated:"+hidden);');
    await click('Запустить');
    report('frame sandbox denies parent DOM and app storage',await until(()=>ev('document.querySelector(".console-output").textContent.includes("isolated:2")'),'sandbox boundaries'));
    await click('Остановить');
    await goto('lesson.html?id=js-decisions-workshop-button');
    report('free draft independent from lesson and lesson code restored',await ev('document.querySelector("#editor-input").value.includes("const badge")'));
    await goto('profile.html');
    report('profile counts completed learning and quiz results',await ev('document.querySelector(".profile-grid").textContent.includes("100%")&&CSStore.data.completed.length>=7'));
    await goto('about.html');
    report('agreed project information and public QR',await ev('document.querySelector("#about-qr svg")&&document.querySelector(".timeline").children.length===8&&document.querySelector("#public-address").hostname.endsWith("github.io")'));
    await goto('share.html');
    report('QR generated and export buttons available',await ev('!!document.querySelector("#qr-box svg")&&document.querySelector("#qr-actions").textContent.includes("PNG")'));
    const decoderPath=process.env.CODESTART_QR_DECODER||path.join(require('node:os').tmpdir(),'codestart-jsqr-test.js');
    if(fs.existsSync(decoderPath)){
      const decode=require(decoderPath);
      const pixels=await ev('(()=>{const c=CSQR.canvas(CSQR.encode(CodeStartConfig.PUBLIC_SITE_URL));return {width:c.width,data:Array.from(c.getContext("2d").getImageData(0,0,c.width,c.height).data)}})()');
      report('QR decoded from actual browser pixels',decode(Uint8ClampedArray.from(pixels.data),pixels.width,pixels.width)?.data==='https://kirillmotiondesign25-hash.github.io/codestart/');
    }
    await goto('lesson.html?id=html-1');
    report('legacy URL explains changed curriculum',await ev('document.querySelector("#main").textContent.includes("1.0")'));
    await ev('window.__testSave=localStorage.getItem("codestart.v2");sessionStorage.setItem("known-v2",window.__testSave);localStorage.setItem("codestart.v2","{")');
    await goto('profile.html');
    report('malformed storage does not break the UI',await ev('CSStore.data.version===2 && CSStore.data.completed.length===0 && !!document.querySelector(".profile-grid")'));
    await ev('localStorage.setItem("codestart.v2",sessionStorage.getItem("known-v2"));sessionStorage.removeItem("known-v2")');
    const views=[['index','index.html'],['courses','courses.html?course=html'],['theory','lesson.html?id=html-text-theory-outline'],['workshop','lesson.html?id=css-rules-workshop-ink'],['practice','lesson.html?id=js-decisions-practice-levels'],['playground','playground.html'],['profile','profile.html'],['about','about.html'],['share','share.html']];
    async function showPreview(name){
      if(name!=='workshop')return;
      await click('Проверить решение');
      await until(()=>ev('!!document.querySelector(".check-results li.pass")'),'preview for screenshot');
    }
    const widths=[375,768,1024,1440,1920];
    for(const width of widths){
      await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
      for(const [name,route] of views){
        await goto(route);
        await showPreview(name);
        report('no horizontal overflow: '+name+' '+width,await ev('document.documentElement.scrollWidth<=innerWidth+1'));
        const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
        const file=name+'-'+width+'.png';fs.writeFileSync(path.join(out,file),Buffer.from(shot.data,'base64'));screenshots.push(file);
      }
    }
    for(const [name,route,width] of [['index','index.html',1440],['about','about.html',1440],['workshop','lesson.html?id=css-rules-workshop-ink',375]]){
      await call('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
      await goto(route);
      await showPreview(name);
      const {cssContentSize:size}=await call('Page.getLayoutMetrics');
      const full=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:size.width,height:size.height,scale:1}});
      const file=name+'-full-'+width+'.png';fs.writeFileSync(path.join(out,file),Buffer.from(full.data,'base64'));screenshots.push(file);
    }
    await call('Emulation.setDeviceMetricsOverride',{width:1920,height:1000,deviceScaleFactor:1,mobile:false});
    await click('Тёмная тема');
    await goto('lesson.html?id=css-rules-workshop-ink');
    await showPreview('workshop');
    report('dark theme remains active',await ev('document.documentElement.dataset.theme==="dark"'));
    const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,'workshop-dark-1920.png'),Buffer.from(shot.data,'base64'));screenshots.push('workshop-dark-1920.png');
    report('no browser console errors',!errors.length);
  } catch(e) {process.exitCode=1;console.error(e);}
  finally {
    fs.writeFileSync(jsonFile,JSON.stringify({reports,errors,screenshots},null,2));
    if(errors.length)console.error(errors);ws?.close();child.kill();server.closeAllConnections();server.close();
  }
};
test();
