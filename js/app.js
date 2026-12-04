/* Страницы используют общий каталог и общие компоненты, но обычные относительные URL. */
(() => {
  'use strict';
  const {el,link,button}=CS;
  CS.shell();
  const byId=id=>CSCourses.flatMap(c=>c.lessons).find(l=>l.id===id);
  function courseCards(target){
    CSCourses.forEach(c=>{
      const card=el('article','card course-card');card.style.setProperty('--course',c.color);
      const top=el('div','course-top');top.append(el('span','course-icon',c.symbol),el('span','tag',c.level));
      card.append(top,el('h3','',c.name),el('p','',c.description));
      const meta=el('div','course-meta');meta.append(el('span','',c.lessons.length+' уроков'),el('span','','Теория + практика'));card.append(meta);
      if(CS.percent(c)>0)card.append(CS.progress(CS.percent(c),'Твой прогресс'));
      const next=c.lessons.find(l=>!CSStore.data.completed.includes(l.id))||c.lessons[0];
      card.append(link(CS.percent(c)>0?'Продолжить курс':'Начать курс','lesson.html?id='+next.id,'button secondary'));target.append(card);
    });
  }
  function home(){
    courseCards(document.getElementById('home-courses'));
    const last=byId(CSStore.data.last);if(last){const start=document.getElementById('start-learning');start.textContent='Продолжить обучение';start.href='lesson.html?id='+last.id;}
    if(CodeStartConfig.PUBLIC_SITE_URL){try{const url=CSShare.normalize(CodeStartConfig.PUBLIC_SITE_URL);CSShare.renderQR(document.getElementById('home-qr'),url);}catch{}}
  }
  function catalog(){
    courseCards(document.getElementById('course-cards'));
    const outline=document.getElementById('course-outlines');
    CSCourses.forEach(c=>{const section=el('section','course-outline');section.id=c.id;section.append(el('h2','',c.name+' · Программа курса'));const list=el('ol','lesson-list');c.lessons.forEach(l=>{const li=el('li'),a=link('','lesson.html?id='+l.id);a.append(el('span','',l.number+'. '+l.title),el('span','muted',CSStore.data.completed.includes(l.id)?'Пройдено':'Урок'));li.append(a);list.append(li);});section.append(list,link('Итоговый тест по '+c.name,'lesson.html?test='+c.id,'button secondary mt'));outline.append(section);});
  }
  function lessonPage(){
    const params=new URLSearchParams(location.search),testId=params.get('test');
    const lesson=byId(params.get('id')||'html-1');const course=CSCourses.find(c=>c.id===(testId||lesson?.course));
    const content=document.getElementById('lesson-content'),sidebar=document.getElementById('lesson-sidebar');
    if(!course||!testId&&!lesson){content.append(el('h1','','Урок не найден'),el('p','','Проверь адрес или выбери урок из каталога.'),link('Открыть курсы','courses.html','button'));return;}
    document.title=(testId?'Тест по '+course.name:lesson.title)+' — CodeStart';
    sidebar.append(el('h2','',course.name));const courseProgress=CS.progress(CS.percent(course),'Пройдено уроков');sidebar.append(courseProgress);
    const toggle=button('Уроки курса',()=>{const open=sidebar.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));},'button secondary full sidebar-toggle hidden');toggle.setAttribute('aria-expanded','false');sidebar.append(toggle);
    const list=el('ol','lesson-list');course.lessons.forEach(l=>{const li=el('li'),a=link(l.number+'. '+l.title+(CSStore.data.completed.includes(l.id)?' ✓':''),'lesson.html?id='+l.id);if(!testId&&l.id===lesson.id)a.setAttribute('aria-current','page');li.append(a);list.append(li);});const testLink=el('li');testLink.append(link('Итоговый тест','lesson.html?test='+course.id));list.append(testLink);sidebar.append(list);
    content.append(link('Все курсы','courses.html','breadcrumbs'));
    if(testId){content.append(el('h1','','Проверь себя: '+course.name),el('p','lead','По одному вопросу из каждого урока. После проверки ты увидишь результат и объяснение каждого ответа.'));
      const best=CSStore.data.scores[course.id];if(best!==undefined)content.append(el('p','','Лучший результат: '+best+'%'));
      CSQuiz.render(content,course.lessons.map(l=>l.quiz),course.id);return;
    }
    CSStore.data.last=lesson.id;CSStore.save();
    content.append(el('div','eyebrow','Урок '+lesson.number+' из '+course.lessons.length+' · '+course.name),el('h1','',lesson.title));
    const goal=el('div','goal');goal.append(el('strong','','После этого урока ты сможешь'),el('p','',lesson.goal));content.append(goal,el('h2','','Разберёмся вместе'));
    lesson.theory.forEach(p=>content.append(el('p','',p)));content.append(CS.codeBlock(lesson.code));
    const practice=el('section','card practice');practice.append(el('h2','','Теперь твоя очередь'),el('p','',lesson.task),link('Открыть Playground','playground.html','button secondary'));content.append(practice);
    const details=el('details');details.append(el('summary','','Нужна подсказка?'),el('p','',lesson.hint));content.append(details,el('h2','','Проверь понимание'));
    const quiz=el('div');content.append(quiz);
    const bottom=el('div','lesson-bottom');const complete=button(CSStore.data.completed.includes(lesson.id)?'Урок завершён':'Завершить урок',()=>{CSStore.complete(lesson.id,lesson.title);complete.textContent='Урок завершён';complete.disabled=true;courseProgress.replaceChildren(...CS.progress(CS.percent(course),'Пройдено уроков').childNodes);CS.toast('Прогресс сохранён. Продолжай в своём темпе.');});
    const already=CSStore.data.completed.includes(lesson.id);complete.disabled=already||CSStore.data.scores[lesson.id]!==100;
    CSQuiz.render(quiz,[lesson.quiz],lesson.id,()=>{if(!CSStore.data.completed.includes(lesson.id))complete.disabled=false;});
    bottom.append(el('p','help','Выполни практику и правильно ответь на мини-тест, затем отметь урок завершённым. Практику ты проверяешь самостоятельно.'));
    const actions=el('div','actions');actions.append(complete);const next=course.lessons[lesson.number];actions.append(link(next?'Следующий урок':'Итоговый тест',next?'lesson.html?id='+next.id:'lesson.html?test='+course.id,'button secondary'));bottom.append(actions);content.append(bottom);
  }
  function profile(){
    const name=document.getElementById('display-name');name.value=CSStore.data.name;
    document.getElementById('name-form').addEventListener('submit',e=>{e.preventDefault();const value=name.value.trim();if(!value||value.length>40){name.setCustomValidity('Введи имя от 1 до 40 символов.');name.reportValidity();return;}CSStore.data.name=value;CSStore.save();render();CS.toast('Имя сохранено');});name.addEventListener('input',()=>name.setCustomValidity(''));
    function render(){
      document.getElementById('profile-greeting').textContent=CSStore.data.name?'Твой путь, '+CSStore.data.name:'Твой путь в программировании';
      const completed=CSCourses.flatMap(c=>c.lessons).filter(l=>CSStore.data.completed.includes(l.id)).length;
      const stats=document.getElementById('profile-stats');stats.replaceChildren();[[completed,'уроков пройдено'],[CSCourses.filter(c=>CS.percent(c)===100).length,'курсов завершено'],[Object.keys(CSStore.data.scores).filter(id=>/^(html|css|js)$/.test(id)).length,'тестов по курсам']].forEach(([v,label])=>{const s=el('div','stat');s.append(el('strong','',v),el('span','',label));stats.append(s);});
      const progress=document.getElementById('profile-progress');progress.replaceChildren();CSCourses.forEach(c=>{progress.append(CS.progress(CS.percent(c),c.name));progress.append(el('p','help','Лучший итоговый тест: '+(CSStore.data.scores[c.id]===undefined?'ещё не пройден':CSStore.data.scores[c.id]+'%')));});
      const resume=document.getElementById('resume');const last=byId(CSStore.data.last);resume.href='lesson.html?id='+(last?.id||'html-1');resume.textContent=last?'Продолжить: '+last.title:'Начать первый урок';
      const badges=document.getElementById('badges');badges.replaceChildren();[['Первый шаг',completed>=1],['В ритме',completed>=5],['Знаток HTML',CS.percent(CSCourses[0])===100],['Дизайнер CSS',CS.percent(CSCourses[1])===100],['Исследователь JS',CS.percent(CSCourses[2])===100],['Точно в цель',CSCourses.some(c=>CSStore.data.scores[c.id]===100)]].forEach(([title,earned])=>badges.append(el('span','badge'+(earned?' earned':''),(earned?'✓ ':'')+title)));
      const history=document.getElementById('history');history.replaceChildren();if(!CSStore.data.history.length)history.append(el('p','muted','Здесь появятся завершённые уроки и результаты тестов.'));else{const ul=el('ul','history');CSStore.data.history.slice().reverse().forEach(item=>{const li=el('li','',item.text),time=el('time','',new Date(item.date).toLocaleString('ru-RU'));time.dateTime=item.date;li.append(time);ul.append(li);});history.append(ul);}
    }
    const dialog=document.getElementById('reset-dialog');document.getElementById('reset-progress').addEventListener('click',()=>dialog.showModal());document.getElementById('cancel-reset').addEventListener('click',()=>dialog.close());document.getElementById('confirm-reset').addEventListener('click',()=>{CSStore.reset();name.value='';dialog.close();render();CS.toast('Локальные данные CodeStart сброшены');});render();
  }
  function about(){
    const author=document.getElementById('project-people');[['Автор',CodeStartConfig.AUTHOR],['Класс',CodeStartConfig.CLASS_NAME],['Руководитель',CodeStartConfig.SUPERVISOR]].forEach(([label,value])=>{if(value)author.append(el('p','',label+': '+value));});
    document.getElementById('project-status').textContent=CodeStartConfig.PROJECT_STATUS+' · '+CodeStartConfig.APP_VERSION;
  }
  const page=document.body.dataset.page;
  ({index:home,courses:catalog,lesson:lessonPage,profile,about,playground:CSPlayground.init,share:CSShare.init}[page]||(()=>{}))();
})();
