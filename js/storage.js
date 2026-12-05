/* Храним новый формат отдельно: старая версия может по-прежнему прочитать свои данные. */
window.CSStore = (() => {
  const key='codestart.v2';
  const blank=()=>({version:2,theme:'light',completed:[],scores:{},last:{},recent:'',history:[],drafts:{},free:null,legacy:0});
  const text=(s,n)=>typeof s==='string'?s.slice(0,n):'';
  const files=['html','css','js'];
  const shape=x=>x!==null && typeof x==='object' && !Array.isArray(x);
  const cleanDraft=x=>Object.fromEntries(files.map(f=>[f,text(x?.[f],50000)]));
  const known=id=>typeof id==='string' && CSCurriculum.lookup.has(id);
  let data=blank(),available=true;
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null');
    if(raw?.version===2 && shape(raw)) {
      data.theme=raw.theme==='dark'?'dark':'light';
      data.completed=Array.isArray(raw.completed)?[...new Set(raw.completed.filter(known))]:[];
      for(const [id,value] of Object.entries(shape(raw.scores)?raw.scores:{})) {
        if(known(id)&&Number.isInteger(value)&&value>=0&&value<=100) data.scores[id]=value;
      }
      for(const course of CSCurriculum.courses) {
        const id=raw.last?.[course.id];
        if(known(id)&&CSCurriculum.lookup.get(id).course.id===course.id) data.last[course.id]=id;
      }
      data.recent=known(raw.recent)?raw.recent:'';
      data.history=Array.isArray(raw.history)?raw.history.filter(e=>shape(e)&&typeof e.text==='string'&&typeof e.date==='string'&&Number.isFinite(Date.parse(e.date))).slice(-60).map(e=>({text:text(e.text,180),date:e.date})):[];
      for(const [id,draft] of Object.entries(shape(raw.drafts)?raw.drafts:{})) {
        if(known(id)&&shape(draft)) data.drafts[id]=cleanDraft(draft);
      }
      if(shape(raw.free)) data.free=cleanDraft(raw.free);
      if(Number.isInteger(raw.legacy)&&raw.legacy>=0&&raw.legacy<=28) data.legacy=raw.legacy;
    } else if(!raw) {
      const old=JSON.parse(localStorage.getItem('codestart.v1')||'null');
      if(shape(old)) {
        data.theme=old.theme==='dark'?'dark':'light';
        if(shape(old.drafts)&&Object.keys(old.drafts).some(f=>files.includes(f))) data.free=cleanDraft(old.drafts);
        if(Array.isArray(old.completed)) data.legacy=Math.min(28,new Set(old.completed.filter(id=>typeof id==='string'&&/^(html|css|js)-\d{1,2}$/.test(id))).size);
      }
    }
  } catch { /* Повреждённое значение не выполняется и не блокирует приложение. */ }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(data)); available=true; } catch { available=false; }
    window.dispatchEvent(new Event('cs-storage')); return available;
  }
  function record(value) { data.history.push({text:value,date:new Date().toISOString()}); data.history=data.history.slice(-60); }
  function complete(step) {
    if(!data.completed.includes(step.id)){data.completed.push(step.id); record('Завершено: '+step.title);}
    save();
  }
  function visit(course,step) { data.last[course.id]=step.id;data.recent=step.id;save(); }
  function score(step,value) {
    data.scores[step.id]=Math.max(data.scores[step.id]||0,value);record(step.title+': '+value+'%');
    if(value===100) complete(step); else save();
  }
  function workshopDraft(block,step) {
    const index=block.steps.indexOf(step);
    const preceding=block.steps.slice(0,index).reverse().find(s=>data.drafts[s.id]);
    const base=block.steps.find(s=>s.starter)?.starter || {};
    return cleanDraft(data.drafts[step.id]||{...base,...(preceding?data.drafts[preceding.id]:{}),...step.starter});
  }
  save();
  return {get data(){return data;},get available(){return available;},save,visit,complete,score,cleanDraft,workshopDraft};
})();
