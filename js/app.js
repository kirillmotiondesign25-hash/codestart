(() => {
  const {el,link,button,progress,percent,codeBlock,list}=CS;
  const {courses,lookup,steps,moduleProgress}=CSCurriculum;
  const root=document.querySelector('#main');
  const page=document.body.dataset.page;
  const params=new URLSearchParams(location.search);
  const url=id=>'lesson.html?id='+encodeURIComponent(id);
  const start=course=>CSStore.data.last[course.id]||steps(course)[0].id;
  const done=step=>CSStore.data.completed.includes(step.id);
  const renderPercent=course=>progress(percent(steps(course)),'Прогресс '+course.title);
  function mainTitle(kicker,title,description){
    const head=el('section','page-title');head.append(el('p','eyebrow',kicker),el('h1','',title),el('p','lead',description));return head;
  }
  function home(){
    const cards=document.querySelector('#home-courses');
    courses.forEach((course,i)=>{
      const card=link('', 'courses.html?course='+course.id,'route-card');
      card.append(el('span','eyebrow','0'+(i+1)+' / '+course.label),el('h3','',course.title),el('p','',course.description),el('span','route-arrow','Программа курса →'));
      cards.append(card);
    });
    const stat=document.querySelector('#available');stat.textContent=lookup.size+' доступных учебных шагов';
    const cta=document.querySelector('#start-learning');cta.href=url(CSStore.data.recent||start(courses[0]));if(CSStore.data.recent)cta.textContent='Продолжить обучение';
  }
  function outline(course,active,moduleId){
    const container=el('div','module-list');
    course.modules.forEach((mod,i)=>{
      const d=el('details','module');d.dataset.module=mod.id;d.open=moduleId===mod.id||(!active&&i===0);
      const sum=el('summary');sum.append(el('span','module-num',String(i+1).padStart(2,'0')),el('strong','',mod.title),el('span','module-count',moduleProgress(mod,CSStore.data.completed)+'/'+mod.steps.length));d.append(sum);
      for(const block of mod.blocks){
        const g=el('div','block-outline');g.append(el('h3','',block.title));
        for(const step of block.steps){
          const a=link(step.title,url(step.id),'step-link');
          if(step.id===active)a.setAttribute('aria-current','step');
          a.prepend(el('span','step-mark'+(done(step)?' done':''),done(step)?'✓':'·'));
          if(done(step))a.setAttribute('aria-label',step.title+' — завершено');g.append(a);
        }
        d.append(g);
      }
      container.append(d);
    });return container;
  }
  function catalog(){
    const target=document.querySelector('#course-list'),program=document.querySelector('#program');
    const chosen=courses.find(c=>c.id===params.get('course'))||courses[0];
    courses.forEach((course,i)=>{
      const card=el('section','course-card'+(course===chosen?' selected':''));
      card.append(el('p','eyebrow','0'+(i+1)+' / '+course.label+' / с нуля'),el('h2','',course.title),el('p','',course.description),
        el('p','course-count','Разделов: '+course.modules.length+' · Шагов: '+steps(course).length),renderPercent(course));
      const ct=el('div','actions');ct.append(link(CSStore.data.last[course.id]?'Продолжить':'Начать',url(start(course)),'button'));
      const route=link('Программа','courses.html?course='+course.id+'#program','button secondary');if(course===chosen)route.setAttribute('aria-current','true');ct.append(route);card.append(ct);target.append(card);
    });
    program.append(el('h2','','Программа: '+chosen.title),outline(chosen));
    const planned=chosen.plan.filter(title=>!chosen.modules.some(m=>m.title===title));
    if(planned.length){const road=el('details','roadmap');road.append(el('summary','','Следующие модули (в разработке)'),list(planned));program.append(road);}
  }
  function lesson(){
    const old=params.get('id');
    let entry=lookup.get(old);
    if(!entry && (/^(html|css|js)-\d{1,2}$/.test(old||'')||params.has('test'))){
      const c=courses.find(c=>c.id===(params.get('test')||old?.split('-')[0]))||courses[0];
      const panel=mainTitle('АРХИВНЫЙ МАРШРУТ','Программа обновилась','По этой ссылке открывался урок версии 1.0. Выбери подходящую тему в новой программе.');
      panel.append(link('Программа '+c.title,'courses.html?course='+c.id,'button'));root.append(panel);return;
    }
    if(!entry&&!old)entry=lookup.get(CSStore.data.recent||steps(courses[0])[0].id);
    if(!entry){const panel=mainTitle('МАРШРУТ','Шаг не найден','Выбери шаг из доступных модулей.');panel.append(link('Открыть курсы','courses.html','button'));root.append(panel);return;}
    const {course,module,block,step}=entry,all=steps(course),index=all.indexOf(step);
    CSStore.visit(course,step);
    document.title=step.title+' — CodeStart';
    const top=el('div','lesson-top'),topLine=el('div','lesson-breadcrumb');
    const crumb=link(course.title,'courses.html?course='+course.id);topLine.append(crumb,el('span','','/ '+module.title),el('strong','','Шаг '+(module.steps.indexOf(step)+1)+' из '+module.steps.length));
    const bar=el('div','lesson-progress');const updateBar=()=>bar.replaceChildren(renderPercent(course));updateBar();top.append(topLine,bar);root.append(top);
    const layout=el('div','study-layout'+(step.checks?' with-editor':''));
    const side=el('aside','study-sidebar'),nav=el('nav','study-nav');nav.id='study-nav';nav.setAttribute('aria-label','Программа курса');
    const toggle=button('Программа курса',()=>{
      nav.hidden=!nav.hidden;toggle.setAttribute('aria-expanded',String(!nav.hidden));
    },'text-button study-toggle');toggle.setAttribute('aria-controls',nav.id);
    nav.hidden=matchMedia('(max-width: 760px)').matches;toggle.setAttribute('aria-expanded',String(!nav.hidden));
    nav.append(outline(course,step.id,module.id));side.append(toggle,nav);
    const article=el('article','study-content'),status=el('p','step-status');status.setAttribute('role','status');
    function update(){
      updateBar();status.textContent=done(step)?'✓ Шаг завершён':'Шаг ещё не завершён';
      const count=nav.querySelector('[data-module="'+module.id+'"] .module-count');
      if(count)count.textContent=moduleProgress(module,CSStore.data.completed)+'/'+module.steps.length;
      const mark=nav.querySelector('[aria-current="step"] .step-mark');
      if(mark&&done(step)){mark.textContent='✓';mark.classList.add('done');mark.parentElement.setAttribute('aria-label',step.title+' — завершено');}
    }
    article.id='step-instructions';
    article.append(el('p','eyebrow',block.title),el('h1','',step.title));
    if(step.goal!==step.title)article.append(el('p','lesson-goal',step.goal));
    article.append(status);update();
    window.addEventListener('cs-storage',update);
    if(step.body)article.append(el('p','',step.body));
    if(step.terms)article.append(el('h2','','Ключевые понятия'),list(step.terms));
    if(step.code)article.append(codeBlock(step.code));
    if(block.type==='theory'&&course.id==='html'&&!step.code.includes('<img')&&!step.code.includes('<!doctype')){
      const demo=el('details','lesson-demo'),frame=el('iframe','example-preview');
      frame.title='Результат примера';frame.setAttribute('sandbox','');frame.srcdoc='<!doctype html><meta charset="utf-8"><body>'+step.code;demo.append(el('summary','','Как выглядит результат'),frame);article.append(demo);
    }
    if(step.explain)article.append(el('p','',step.explain));
    if(step.mistake)article.append(el('p','mistake','Частая ошибка: '+step.mistake));
    if(step.skills)article.append(el('h2','','Проверь себя'),list(step.skills),button('Отметить повторение',()=>{CSStore.complete(step);CS.toast('Повторение завершено');}));
    if(step.task)article.append(el('h2','','Условие'),el('p','',step.task));
    if(step.hints?.length){
      const section=el('section','hint-list');section.append(el('h2','','Подсказки'));
      step.hints.forEach((hint,i)=>{const d=el('details','hint');d.append(el('summary','','Подсказка '+(i+1)),el('p','',hint));section.append(d);});article.append(section);
    }
    if(step.checks)article.append(el('h2','','Критерии'),list(step.checks.map(c=>c.label)));
    if(step.questions){article.append(el('h2','','Проверь понимание'));CSQuiz.mount(article,step.questions,step);}
    const source=link('Источник: MDN',module.source,'source');article.append(source);
    const moves=el('nav','step-moves');moves.setAttribute('aria-label','Переходы между шагами');
    if(index>0)moves.append(link('← Назад',url(all[index-1].id),'button secondary'));
    moves.append(index<all.length-1?link('Далее →',url(all[index+1].id),'button'):link('Мой прогресс','profile.html','button'));article.append(moves);
    layout.append(side,article);
    if(step.checks){
      const jumps=el('nav','study-jumps');jumps.setAttribute('aria-label','Части задания');
      jumps.append(link('Задание','#step-instructions'),link('Редактор','#step-editor'),link('Результат','#step-preview'));root.append(jumps);
      const lab=el('section','editor-workbench');lab.id='step-editor';lab.setAttribute('aria-label','Редактор задания');layout.append(lab);
      CSEditor.make(lab,{code:CSStore.workshopDraft(block,step),language:step.language,checks:step.checks,pass:()=>CSStore.complete(step),save:draft=>{CSStore.data.drafts[step.id]=draft;return CSStore.save();}});
    }
    root.append(layout);
  }
  function profile(){
    const data=CSStore.data,all=[...lookup.values()].map(e=>e.step);
    root.append(mainTitle('ЛИЧНЫЙ КАБИНЕТ','Мой прогресс','Данные остаются в этом браузере. Регистрация не нужна.'));
    const grid=el('div','profile-grid'),dashboard=el('section','profile-panel'),history=el('section','profile-panel');
    dashboard.append(el('h2','','Общий прогресс'),progress(percent(all),'Завершено из доступного'));
    for(const course of courses){
      const finished=course.modules.filter(m=>m.steps.every(done)).length;
      dashboard.append(renderPercent(course),el('p','muted',finished+' из '+course.modules.length+' разделов завершено'));
    }
    const counts={theory:0,workshop:0,practice:0,project:0};
    for(const {block,step} of lookup.values())if(block.type in counts&&done(step))counts[block.type]++;
    const workshops=courses.flatMap(c=>c.modules.flatMap(m=>m.blocks)).filter(b=>b.type==='workshop'&&b.steps.every(done)).length;
    dashboard.append(list(['Теоретические шаги: '+counts.theory,'Завершённые мастерские: '+workshops+' (шагов: '+counts.workshop+')','Самостоятельные и итоговые проекты: '+(counts.practice+counts.project)]),
      link('Продолжить обучение',url(data.recent||start(courses[0])),'button'));
    if(data.legacy)dashboard.append(el('p','notice','Завершения версии 1.0 ('+data.legacy+') сохранены в прежней записи. Новые шаги считаются отдельно.'));
    history.append(el('h2','','Результаты тестов'));
    const scores=Object.entries(data.scores).filter(([id])=>lookup.get(id)?.block.type==='quiz').map(([id,score])=>{const e=lookup.get(id);return e.course.title+' · '+e.module.title+' — '+score+'%';});
    history.append(scores.length?list(scores):el('p','muted','Тесты ещё не пройдены.'),el('h2','','Учебная активность'));
    history.append(data.history.length?list([...data.history].reverse().slice(0,20).map(e=>new Date(e.date).toLocaleDateString('ru-RU')+' · '+e.text)):el('p','muted','Здесь появятся завершённые задания и результаты тестов.'));
    grid.append(dashboard,history);root.append(grid);
  }
  function free(){
    CSEditor.make(document.querySelector('#free-editor'),{code:CSStore.cleanDraft(CSStore.data.free),free:true,save:draft=>{CSStore.data.free=draft;return CSStore.save();}});
  }
  CS.shell();
  if(page==='index')home();
  if(page==='courses')catalog();
  if(page==='lesson')lesson();
  if(page==='profile')profile();
  if(page==='playground')free();
  if(page==='share')CSShare.init();
  if(page==='about'){
    CSShare.renderQR(document.querySelector('#about-qr'),CSShare.normalize(CodeStartConfig.PUBLIC_SITE_URL));
    const a=document.querySelector('#public-address');a.href=CodeStartConfig.PUBLIC_SITE_URL;a.textContent=CodeStartConfig.PUBLIC_SITE_URL;
  }
})();
