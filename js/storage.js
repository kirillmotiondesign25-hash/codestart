/* Одна точка доступа к LocalStorage: недоступность не мешает учиться в текущей вкладке. */
window.CSStore = (() => {
  const key = 'codestart.v1';
  let available = true;
  const blank = () => ({name: '', completed: [], scores: {}, last: '', history: [], drafts: {}, theme: 'light'});
  let data = blank();
  const validId = id => /^(html|css|js)-\d{1,2}$/.test(id);
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null');
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      data.name = typeof raw.name === 'string' ? raw.name.slice(0, 40) : '';
      data.theme = raw.theme === 'dark' ? 'dark' : 'light';
      data.completed = Array.isArray(raw.completed) ? [...new Set(raw.completed.filter(x => typeof x === 'string' && validId(x)))] : [];
      data.last = typeof raw.last === 'string' && validId(raw.last) ? raw.last : '';
      if (raw.scores && typeof raw.scores === 'object') Object.entries(raw.scores).forEach(([id, score]) => {
        if ((validId(id) || /^(html|css|js)$/.test(id)) && Number.isInteger(score) && score >= 0 && score <= 100) data.scores[id] = score;
      });
      data.history = Array.isArray(raw.history) ? raw.history.filter(x => x && typeof x.text === 'string' && x.text.length <= 180 && Number.isFinite(Date.parse(x.date))).slice(-100) : [];
      if (raw.drafts && typeof raw.drafts === 'object') ['html', 'css', 'js'].forEach(k => {
        if (typeof raw.drafts[k] === 'string') data.drafts[k] = raw.drafts[k].slice(0, 50000);
      });
    }
  } catch { /* Повреждённое хранилище заменяем безопасным исходным состоянием. */ }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(data)); available = true; }
    catch { available = false; }
    window.dispatchEvent(new Event('cs-storage'));
    return available;
  }
  // Проверяем запись, в том числе в приватном режиме и при исчерпании квоты.
  save();
  function record(text) { data.history.push({text, date: new Date().toISOString()}); data.history = data.history.slice(-100); }
  return {
    get data() { return data; }, get available() { return available; }, save, record,
    complete(id, title) { if (!data.completed.includes(id)) { data.completed.push(id); record('Урок завершён: ' + title); } save(); },
    score(id, value) { data.scores[id] = Math.max(data.scores[id] || 0, value); record('Тест ' + id + ': ' + value + '%'); save(); },
    reset() { const theme = data.theme; data = blank(); data.theme = theme; save(); }
  };
})();
