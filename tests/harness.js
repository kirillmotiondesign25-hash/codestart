/* Автономные интеграционные проверки в настоящем браузере. Не подключаются к сайту. */
(async()=>{
  const reports=[],frame=document.getElementById('test');
  const assert=(value,message)=>{if(!value)throw Error(message);};
  const wait=()=>new Promise(r=>setTimeout(r,100));
  const go=path=>new Promise((resolve,reject)=>{frame.onload=()=>resolve(frame.contentWindow);frame.onerror=reject;frame.src='../'+path;});
  const test=async(name,action)=>{try{await action();reports.push({name,pass:true});}catch(e){reports.push({name,pass:false,error:String(e.stack||e)});}};
  const click=(w,selector)=>w.document.querySelector(selector).click();
  const fill=(w,selector,value)=>{const input=w.document.querySelector(selector);input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));};
  let w=await go('index.html');w.localStorage.removeItem('codestart.v1');w=await go('index.html');
  await test('Seven pages × four widths: no page overflow, local assets load',async()=>{
    for(const width of [375,768,1024,1440])for(const page of ['index','courses','lesson','playground','profile','about','share']){
      frame.width=width;w=await go(page+'.html');await wait();const d=w.document;
      assert(d.documentElement.scrollWidth<=width+1,page+' overflows '+width+' (actual '+d.documentElement.scrollWidth+')');
      assert(d.querySelector('h1'),page+' has h1');assert(d.querySelector('.brand'),page+' common JS loaded');
      assert([...d.images].every(i=>i.complete&&i.naturalWidth>0),page+' images loaded');
      assert(w.__errors.length===0,page+' has no uncaught page errors: '+w.__errors.join(';'));
    }
  });
  await test('All 28 lessons have material, practice and quiz',async()=>{
    w=await go('courses.html');const ids=w.CSCourses.flatMap(c=>c.lessons.map(l=>l.id));assert(ids.length===28,'28 lessons');
    for(const id of ids){w=await go('lesson.html?id='+id);assert(w.document.querySelectorAll('.lesson-content p').length>=5,'content '+id);assert(w.document.querySelector('.quiz'),'quiz '+id);assert(w.document.querySelector('.practice'),'practice '+id);}
  });
  await test('Lesson quiz: wrong answer, retry, completion, persistence',async()=>{
    w=await go('lesson.html?id=html-1');assert(w.document.querySelector('.lesson-bottom button').disabled,'gated before quiz');
    click(w,'input[value="1"]');click(w,'.quiz button[type="submit"]');assert(w.document.querySelector('.quiz-result').textContent.includes('0%'),'wrong result');assert(w.document.querySelector('.lesson-bottom button').disabled,'still gated');
    click(w,'.quiz .button.secondary');click(w,'input[value="0"]');click(w,'.quiz button[type="submit"]');assert(!w.document.querySelector('.lesson-bottom button').disabled,'enabled after success');click(w,'.lesson-bottom button');
    w=await go('profile.html');assert(w.CSStore.data.completed.includes('html-1'),'saved completion');assert(w.document.getElementById('badges').textContent.includes('✓ Первый шаг'),'achievement');assert(w.CSStore.data.history.length>=3,'history saved');
  });
  await test('Course quizzes, scores, best result retained',async()=>{
    for(const id of ['html','css','js']){
      w=await go('lesson.html?test='+id);const c=w.CSCourses.find(c=>c.id===id);
      c.lessons.forEach((l,i)=>click(w,'input[name="question-'+i+'"][value="'+l.quiz.answer+'"]'));click(w,'.quiz button[type="submit"]');assert(w.CSStore.data.scores[id]===100,id+' score');
      click(w,'.quiz .button.secondary');c.lessons.forEach((l,i)=>click(w,'input[name="question-'+i+'"][value="'+((l.quiz.answer+1)%3)+'"]'));click(w,'.quiz button[type="submit"]');assert(w.CSStore.data.scores[id]===100,'best retained');
    }
  });
  await test('Profile input is text, theme persists, reset cancel and confirm',async()=>{
    w=await go('profile.html');fill(w,'#display-name','<img src=x onerror=alert(1)>');click(w,'#name-form button');assert(!w.document.querySelector('#profile-greeting img'),'no HTML injection');
    click(w,'.icon-button');const theme=w.document.documentElement.dataset.theme;w=await go('profile.html');assert(w.document.documentElement.dataset.theme===theme,'theme restored');
    click(w,'#reset-progress');click(w,'#cancel-reset');assert(w.CSStore.data.completed.length===1,'cancel kept data');click(w,'#reset-progress');click(w,'#confirm-reset');assert(w.CSStore.data.completed.length===0,'reset data');assert(w.CSStore.data.theme===theme,'reset keeps theme');
  });
  await test('Playground executes, captures errors, saves all tabs, isolates parent',async()=>{
    w=await go('playground.html');click(w,'#run-code');await wait();assert(w.document.getElementById('console-output').textContent.includes('Код запущен'),'initial run');
    click(w,'[data-language="js"]');fill(w,'#code-editor','console.log("TEST_OK"); try { parent.document.body; } catch(e) { console.log("PARENT_BLOCKED"); } try { localStorage.getItem("codestart.v1"); } catch(e) { console.log("STORAGE_BLOCKED"); }');click(w,'#run-code');await wait();
    let out=w.document.getElementById('console-output').textContent;assert(out.includes('TEST_OK')&&out.includes('PARENT_BLOCKED')&&out.includes('STORAGE_BLOCKED'),out);
    fill(w,'#code-editor','throw new Error("EXPECTED_TEST_ERROR")');click(w,'#run-code');await wait();assert(w.document.getElementById('console-output').textContent.includes('EXPECTED_TEST_ERROR'),'error captured');
    w=await go('playground.html');click(w,'[data-language="js"]');assert(w.document.getElementById('code-editor').value.includes('EXPECTED_TEST_ERROR'),'draft restored');
    click(w,'#restore-code');click(w,'#editor-cancel');assert(w.document.getElementById('code-editor').value.includes('EXPECTED_TEST_ERROR'),'cancel preserves draft');click(w,'#restore-code');click(w,'#editor-accept');await wait();assert(w.document.getElementById('code-editor').value.includes('Первый шаг'),'example restored');
    click(w,'#clear-code');click(w,'#editor-accept');assert(w.document.getElementById('code-editor').value==='','cleared');click(w,'#stop-code');assert(!w.document.getElementById('preview').hasAttribute('srcdoc'),'stopped');
  });
  await test('Playground escape sequence does not break bootstrap',async()=>{
    w=await go('playground.html');click(w,'[data-language="js"]');fill(w,'#code-editor','console.log("</script><img src=x onerror=alert(1)>")');click(w,'#run-code');await wait();assert(w.document.getElementById('console-output').textContent.includes('</script>'),'script closing escaped');
  });
  await test('Corrupt and wrong-shaped local data recover',async()=>{
    w.localStorage.setItem('codestart.v1','{broken');w=await go('profile.html');assert(w.CSStore.data.completed.length===0,'invalid JSON');
    w.localStorage.setItem('codestart.v1',JSON.stringify({completed:[{},'html-1','html-1'],name:3,history:[{},null],scores:{html:'100'},drafts:{html:55},theme:'invalid'}));w=await go('profile.html');assert(w.CSStore.data.completed.length===1,'dedup');assert(w.CSStore.data.history.length===0,'history validation');assert(w.CSStore.data.name==='','name validation');
  });
  await test('Unavailable local storage continues in memory',async()=>{
    w=await go('index.html');const descriptor=Object.getOwnPropertyDescriptor(w,'localStorage');Object.defineProperty(w,'localStorage',{get(){throw new Error('blocked');},configurable:true});
    const source=await (await fetch('../js/storage.js')).text();const script=w.document.createElement('script');script.textContent=source;w.document.head.append(script);w.CSStore.save();assert(!w.CSStore.available,'storage flagged');assert(!w.document.getElementById('storage-warning').hidden,'warning visible');w.CSStore.complete('html-1','Test');assert(w.CSStore.data.completed.includes('html-1'),'in-memory completion');Object.defineProperty(w,'localStorage',descriptor);
  });
  await test('QR address validation, rendering, export size and stale result clearing',async()=>{
    w=await go('share.html');assert(w.document.getElementById('qr-box').textContent.includes('пока не настроен'),'unset state');
    for(const url of ['http://github.com/','file:///tmp/index.html','https://localhost/','https://127.0.0.1/','https://10.0.0.1/','https://username.github.io/codestart/','https://user:pass@github.com/']){let rejected=false;try{w.CSShare.normalize(url);}catch{rejected=true;}assert(rejected,'rejected '+url);}
    fill(w,'#site-url','https://github.com/');click(w,'#share-form button');assert(w.document.querySelector('#qr-box svg'),'qr rendered');assert(!w.document.getElementById('qr-actions').hidden,'export enabled');
    const matrix=w.CSQR.encode('https://github.com/'),canvas=w.CSQR.canvas(matrix);assert(canvas.width>=1024&&canvas.height>=1024,'PNG resolution');assert(w.CSQR.svg(matrix).includes('width="1024"'),'SVG size');
    fill(w,'#site-url','https://github.com/new');assert(w.document.getElementById('qr-actions').hidden,'stale export hidden');assert(!w.document.querySelector('#qr-box svg'),'stale QR removed');
    let rejected=false;try{w.CSQR.encode('x'.repeat(107));}catch{rejected=true;}assert(rejected,'overflow rejected');
  });
  await test('Invalid lesson and course route are graceful',async()=>{for(const route of ['lesson.html?id=bad','lesson.html?test=bad']){w=await go(route);assert(w.document.querySelector('h1').textContent==='Урок не найден','not found');}});
  await test('Independent decoding of exported PNG and SVG, QR versions 1–5 and Unicode URL',async()=>{
    w=await go('share.html');const samples=[13,30,50,75,106].map(n=>'https://a.co/'+'x'.repeat(n-13));samples.push(w.CSShare.normalize('https://github.com/обучение'));
    for(const url of samples)for(const format of ['png','svg']){
      const matrix=w.CSQR.encode(url);const blob=format==='png'?await new Promise(resolve=>w.CSQR.canvas(matrix).toBlob(resolve)):new Blob([w.CSQR.svg(matrix)],{type:'image/svg+xml'});
      const image=new Image(),objectURL=URL.createObjectURL(blob);await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=objectURL;});
      const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;canvas.getContext('2d').drawImage(image,0,0);URL.revokeObjectURL(objectURL);
      const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      const result=await (await fetch('/__qr_check',{method:'POST',headers:{'X-Width':String(canvas.width)},body:pixels})).json();
      assert(result.data===url,format+' decoded '+url+' got '+JSON.stringify(result));assert(canvas.width>=1024,'export resolution');
    }
  });
  await test('Share copy, export buttons and print callback',async()=>{
    w=await go('share.html');fill(w,'#site-url','https://github.com/');click(w,'#share-form button');
    let copied='',printed=false,downloads=[];Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async text=>{copied=text;}},configurable:true});w.print=()=>{printed=true;};w.CS.download=(blob,name)=>downloads.push({blob,name});
    const buttons=[...w.document.querySelectorAll('#qr-actions button')];buttons.find(b=>b.textContent==='Копировать ссылку').click();await wait();assert(copied==='https://github.com/','copy payload');
    buttons.find(b=>b.textContent==='Скачать SVG').click();buttons.find(b=>b.textContent==='Скачать PNG').click();await wait();assert(downloads.length===2,'two exports');assert(downloads.every(d=>d.blob.size>100),'export bytes');buttons.find(b=>b.textContent==='Печатать').click();assert(printed,'print invoked');
  });
  await test('Internal navigation targets and script/style files return HTTP 200 in repository subfolder',async()=>{
    const urls=new Set();for(const page of ['index','courses','lesson','playground','profile','about','share']){w=await go(page+'.html');w.document.querySelectorAll('a[href],script[src],link[href],img[src]').forEach(n=>{const value=n.href||n.src;if(value){const url=new URL(value);if(url.origin===location.origin){url.hash='';urls.add(url.href);}}});}
    for(const url of urls){const response=await fetch(url);assert(response.ok,url+' returned '+response.status);}
  });
  await test('Mobile menu and keyboard tab navigation',async()=>{frame.width=375;w=await go('index.html');click(w,'.menu-button');assert(w.document.querySelector('.main-nav').classList.contains('open'),'menu opens');click(w,'.menu-button');assert(!w.document.querySelector('.main-nav').classList.contains('open'),'menu closes');w=await go('playground.html');const tab=w.document.querySelector('[data-language="html"]');tab.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert(w.document.querySelector('[data-language="css"]').getAttribute('aria-selected')==='true','arrow changes tab');});
  w.localStorage.removeItem('codestart.v1');
  document.getElementById('results').textContent=JSON.stringify({done:true,reports},null,2);document.title='DONE';
  if(location.protocol==='http:')fetch('/__test_results',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({done:true,reports})});
})().catch(e=>{document.getElementById('results').textContent=JSON.stringify({fatal:String(e.stack)});});
