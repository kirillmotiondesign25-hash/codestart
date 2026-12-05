window.CSCurriculum = (() => {
  const courses = [
    {id:'html', title:'HTML', label:'Разметка', description:'Собрать документ, выстроить иерархию текста, добавить ссылки и изображения.', plan:['Основы веб-разработки','Основы HTML','Ссылки и изображения','Списки и таблицы','Семантический HTML','Формы','Итоговый проект HTML']},
    {id:'css', title:'CSS', label:'Оформление', description:'Управлять каскадом, размерами и расположением элементов.', plan:['Основы CSS','Цвета и типографика','Box Model','Расположение элементов','Flexbox','CSS Grid','Адаптивность','Интерактивное оформление','Итоговый проект CSS']},
    {id:'js', title:'JavaScript', label:'Поведение', description:'Работать с данными, писать функции и реагировать на действия пользователя.', plan:['Введение','Переменные и типы данных','Операторы и условия','Функции','Массивы','Циклы','Объекты','DOM','События','Отладка и обработка ошибок','LocalStorage','Итоговый проект JavaScript']}
  ];
  const blockNames = {theory:'Теория',workshop:'Мастерская',practice:'Самостоятельная практика',review:'Повторение',quiz:'Тестирование',project:'Итоговый проект'};
  const lookup = new Map();
  for(const course of courses) course.modules = [];
  const question = (prompt,choices,correct,why) => ({prompt,choices,correct,why});
  function add(courseId, id, title, source, blocks) {
    const course = courses.find(c => c.id === courseId);
    const module = {id,title,source,blocks,steps:[]};
    const plannedIndex = course.plan.indexOf(title);
    const after = course.modules.findIndex(m => course.plan.indexOf(m.title) > plannedIndex);
    if(after===-1)course.modules.push(module);else course.modules.splice(after,0,module);
    for(const block of blocks) {
      block.title ??= blockNames[block.type];
      for (const step of block.steps) {
        step.id = [courseId,id,block.type,step.key].join('-');
        if(lookup.has(step.id)) throw Error('Duplicate step: '+step.id);
        lookup.set(step.id,{course,module,block,step}); module.steps.push(step);
      }
    }
  }
  function module(course,id,title,source,theory,workshop,practice,review,quiz) {
    add(course,id,title,source,[
      {type:'theory',steps:theory}, {type:'workshop',...workshop},
      {type:'practice',steps:[practice]}, {type:'review',steps:[{key:'summary',title:'Самопроверка перед тестом',...review}]},
      {type:'quiz',steps:[{key:'quiz',title:'Проверка знаний',goal:'Проверить, какие понятия модуля усвоены.',questions:quiz}]}
    ]);
    const final = courses.find(c=>c.id===course).modules.find(m=>m.id==='capstone');
    if(final) final.steps.find(s=>s.key==='quiz').questions.push(quiz[0]);
  }
  function finish(course,id,title,source,project) {
    const questions = courses.find(c=>c.id===course).modules.flatMap(m=>m.blocks.find(b=>b.type==='quiz').steps[0].questions.slice(0,1));
    add(course,id,title,source,[{type:'project',steps:[project]},{type:'quiz',title:'Итоговый тест по доступным модулям',steps:[{key:'quiz',title:'Итоговый тест',goal:'Повторить темы всех доступных модулей этого курса.',questions}]}]);
  }
  const steps = course => course.modules.flatMap(m=>m.steps);
  const moduleProgress = (module,completed) => module.steps.filter(s=>completed.includes(s.id)).length;
  return {courses,lookup,question,module,finish,steps,moduleProgress};
})();
