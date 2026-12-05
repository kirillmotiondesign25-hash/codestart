(() => {
const {module,question:q}=CSCurriculum;
const d=(selector,property,values,label)=>({kind:'css',selector,property,values,label});
const grid=d('.gallery','display',['grid'],'Галерея использует Grid');
const gap=d('.gallery','column-gap',['12px'],'Между колонками 12 px');
const rows=d('.gallery','row-gap',['12px'],'Между строками 12 px');
const gallery='<section class="gallery" aria-label="Фотогалерея"><article class="feature">Фотография недели</article><article>Город</article><article>Лес</article></section>';
module('css','grid','CSS Grid','https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Grids',
[
{key:'tracks',title:'Строки и колонки',goal:'Создать предсказуемые колонки.',body:'Grid распределяет область между строками и колонками. Единица fr делит доступное пространство после вычета фиксированных размеров и промежутков. repeat(2, 1fr) описывает две равные колонки.',code:'.gallery { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }',explain:'Прямые дети последовательно заполняют ячейки. gap отделяет соседние ячейки.',mistake:'grid-template-columns не действует, если элемент не является grid-контейнером.',questions:[q('Зачем в grid используют 1fr?',['Чтобы назвать высоту шрифта','Чтобы выделить долю свободного пространства','Чтобы запретить перенос'],[1],'fr распределяет доступное пространство сетки.')]},
{key:'span',title:'Объединение ячеек',goal:'Управлять местом карточки в сетке.',body:'Позиция grid-элемента задаётся линиями. В сетке из двух колонок три линии. grid-column: 1 / 3 занимает обе колонки; grid-column: 1 / -1 ведёт до последней явной линии.',code:'.feature { grid-column: 1 / -1; }',explain:'Выделенная карточка занимает полную ширину явной сетки.',mistake:'Не ставь start и end на одну линию. Для гибкой сетки проверь позицию на узком экране.',questions:[q('Какой результат даёт grid-column: 1 / 3 при двух колонках?',['Одна колонка','Обе колонки','Три колонки'],[1],'От первой до третьей линии находятся два интервала.')]}
],{title:'Мастерская · Фотогалерея',steps:[
{key:'tracks',title:'Создай сетку',goal:'Объявить Grid и обе колонки.',task:'Преврати .gallery в grid-контейнер с двумя равными колонками.',language:'css',starter:{html:gallery},hints:['Начни с display: grid.','Опиши две колонки через repeat или два значения fr.'],checks:[grid,{kind:'tracks',selector:'.gallery',count:2,equal:true,label:'В сетке две равные вычисленные колонки'}]},
{key:'gap',title:'Раздели карточки',goal:'Управлять расстояниями по обеим осям.',task:'Добавь линии промежутков по 12 px между строками и колонками, сохранив Grid.',language:'css',hints:['Свойство gap может установить оба расстояния сразу.'],checks:[grid,gap,rows]},
{key:'feature',title:'Выдели фотографию недели',goal:'Занять две колонки одной карточкой.',task:'Размести .feature на всю первую строку сетки. Остальные фотографии должны заполнить вторую.',language:'css',hints:['У двух колонок три линии сетки.','Можно использовать -1 для последней явной линии.'],checks:[grid,{kind:'width',selector:'.feature',container:'.gallery',label:'Первая карточка занимает ширину всей сетки'}]}
]},{
key:'editorial',title:'Главная школьного журнала',goal:'Разместить материалы в асимметричной сетке.',
task:'Сделай две равные колонки и промежутки 12 px. Материал недели размести на обе колонки. Используй Grid, а текст карточек придумай самостоятельно.',
starter:{html:gallery},language:'css',
checks:[grid,gap,rows,{kind:'tracks',selector:'.gallery',count:2,equal:true,label:'Две равные колонки'},{kind:'width',selector:'.feature',container:'.gallery',label:'Выделенная карточка занимает обе колонки'}]
},{
goal:'Связать сетку с фактическим размещением.',terms:['grid-контейнер','явная сетка','линия','fr','gap'],code:'.gallery { grid-template-columns: 1fr 1fr; }',mistake:'Нумерация линий начинается с 1, и линий на одну больше, чем колонок.',skills:['Задать две колонки','Занять обе колонки карточкой','Сохранить промежутки']
},[
q('Как выбрать две равные колонки?',['repeat(2, 1fr)','1fr 1fr','repeat(1, 2fr)'],[0,1],'Первые два объявления создают две колонки с одинаковой долей.'),
q('Чем Grid отличается от Flexbox на уровне задачи?',['Grid задаёт сетку строк и колонок','Flexbox не поддерживает промежутки','Grid не управляет строками'],[0],'Grid удобен для двухмерной структуры, Flexbox — для распределения вдоль оси.')
]);
})();
