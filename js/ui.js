window.CS = (() => {
  const el = (tag, cls, text) => { const node = document.createElement(tag); if (cls) node.className = cls; if (text !== undefined) node.textContent = text; return node; };
  function link(text, href, cls = '') { const a = el('a', cls, text); a.href = href; return a; }
  function button(text, action, cls = 'button') { const b = el('button', cls, text); b.type = 'button'; if (action) b.addEventListener('click', action); return b; }
  function toast(text) { const n = document.getElementById('toast'); n.textContent = text; n.classList.add('visible'); clearTimeout(toast.timer); toast.timer = setTimeout(() => n.classList.remove('visible'), 5000); }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Скопировано'); return true; }
    catch {
      const area = el('textarea', 'copy-fallback'); area.value = text; document.body.append(area); area.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch {} area.remove();
      toast(ok ? 'Скопировано' : 'Браузер не разрешил копирование. Выделите текст и нажмите Ctrl+C.'); return ok;
    }
  }
  function download(blob, name) { const url = URL.createObjectURL(blob); const a = link('', url); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); }
  function progress(value, label) { const wrap = el('div', 'progress-wrap'); const row = el('div', 'progress-label'); row.append(el('span', '', label), el('strong', '', value + '%')); const p = el('progress'); p.max = 100; p.value = value; p.setAttribute('aria-label', label); wrap.append(row, p); return wrap; }
  function percent(course) { return Math.round(course.lessons.filter(l => CSStore.data.completed.includes(l.id)).length / course.lessons.length * 100); }
  function codeBlock(code) { const box = el('div', 'code-block'); const bar = el('div', 'code-bar'); bar.append(el('span', '', 'Пример кода'), button('Копировать', () => copy(code), 'text-button')); const pre = el('pre'); pre.append(el('code', '', code)); box.append(bar, pre); return box; }
  function shell() {
    document.documentElement.dataset.theme = CSStore.data.theme;
    const current = document.body.dataset.page;
    const header = document.getElementById('header');
    const inner = el('div', 'header-inner container');
    const brand = link('', 'index.html', 'brand'); const logo = el('img'); logo.src = 'assets/icons/mark.svg'; logo.alt = ''; logo.width = 36; logo.height = 36; brand.append(logo, el('span', '', 'CodeStart'));
    const nav = el('nav', 'main-nav'); nav.id = 'main-nav'; nav.setAttribute('aria-label', 'Основная навигация');
    [['index', 'Главная'], ['courses', 'Курсы'], ['playground', 'Playground'], ['about', 'О проекте']].forEach(([id, title]) => {
      const a = link(title, id + '.html'); if (current === id || current === 'lesson' && id === 'courses') a.setAttribute('aria-current', 'page'); nav.append(a);
    });
    nav.append(link('Мой прогресс', 'profile.html', 'mobile-nav-link'));
    const controls = el('div', 'header-controls');
    const theme = button('', () => { CSStore.data.theme = CSStore.data.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = CSStore.data.theme; CSStore.save(); updateTheme(); }, 'icon-button');
    function updateTheme() { theme.textContent = CSStore.data.theme === 'light' ? '◐' : '◑'; theme.setAttribute('aria-label', CSStore.data.theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'); } updateTheme();
    const profile = link('Мой прогресс', 'profile.html', 'button small secondary');
    const menu = button('Меню', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); }, 'menu-button'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-controls', nav.id);
    controls.append(theme, profile, menu); inner.append(brand, nav, controls); header.append(inner);
    const footer = document.getElementById('footer'); const f = el('div', 'container footer-inner'); const intro = el('div'); intro.append(el('strong', '', 'CodeStart'), el('p', '', 'Твой первый шаг в программирование')); const links = el('div', 'footer-links'); links.append(link('О проекте', 'about.html'), link('Поделиться', 'share.html'), el('span', '', 'Учись в своём темпе · 2026')); f.append(intro, links); footer.append(f);
    const banner = document.getElementById('storage-warning');
    const warning = () => { banner.hidden = CSStore.available; banner.textContent = 'Хранилище недоступно. Можно продолжать обучение, но после закрытия страницы изменения могут потеряться.'; }; warning(); window.addEventListener('cs-storage', warning);
  }
  return {el, link, button, toast, copy, download, progress, percent, codeBlock, shell};
})();
