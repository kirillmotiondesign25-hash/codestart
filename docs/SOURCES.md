# Источники и применение

Дата изучения: **3 декабря 2026 года**. Учебные объяснения и исходный код CodeStart написаны для этого проекта; готовые библиотеки в сайт не включены.

## Репозитории из задания

1. [Graphify](https://github.com/Graphify-Labs/graphify), [инструкция навыка](https://raw.githubusercontent.com/Graphify-Labs/graphify/v8/skills/graphify/SKILL.md). Репозиторий и инструкция доступны. Изучен подход к карте компонентов и прослеживаемым связям. Для маленького нового проекта карта составлена вручную в `ARCHITECTURE.md`. Graphify не устанавливался, его анализатор и автоматическая генерация графа не запускались.
2. [UI/UX Pro Max Skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [SKILL.md](https://raw.githubusercontent.com/nextlevelbuilder/ui-ux-pro-max-skill/main/.claude/skills/ui-ux-pro-max/SKILL.md). Доступен. Применены приоритеты доступности, видимого фокуса, подписей полей, предсказуемой навигации и адаптации. Палитра взята из задания, системные шрифты — без внешних загрузок. Автоматический поисковый Python-инструмент не устанавливался и не запускался; рекомендации выбраны вручную.
3. [Anthropic-Cybersecurity-Skills](https://github.com/mukul975/Anthropic-Cybersecurity-Skills). Репозиторий сообщества доступен. Изучены [проверка XSS](https://raw.githubusercontent.com/mukul975/Anthropic-Cybersecurity-Skills/main/skills/testing-for-xss-vulnerabilities/SKILL.md) и [анализ CSP](https://raw.githubusercontent.com/mukul975/Anthropic-Cybersecurity-Skills/main/skills/performing-content-security-policy-bypass/SKILL.md). Применена карта источников ввода/мест вывода и проверка изоляции. Атакующие скрипты и внешние инструменты из репозитория не выполнялись. Сначала запрошенный предполагаемый путь `implementing-content-security-policy/SKILL.md` оказался недоступен; по индексу найден фактический материал о CSP.

## Технологии и учебные материалы

- [MDN: iframe](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe) — границы sandbox и поведение встроенного документа; прочитан для реализации редактора.
- [MDN: обучение веб-разработке](https://developer.mozilla.org/en-US/docs/Learn_web_development) — рекомендованный учащимся справочник и дальнейший маршрут.
- [WHATWG HTML](https://html.spec.whatwg.org/) — нормативный справочник HTML для дальнейшей проверки и развития.
- [W3C CSS](https://www.w3.org/Style/CSS/) — нормативные материалы по CSS.
- [ECMAScript](https://tc39.es/ecma262/) — нормативная спецификация JavaScript.
- [GitHub Docs: создание Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) — проверена последовательность публикации; на её основе подготовлен DEPLOYMENT.md.

Нормативные справочники перечислены также для самостоятельной работы автора; это не утверждение о прочтении всех спецификаций целиком.

## QR

- [DENSO WAVE: версии и вместимость](https://www.qrcode.com/en/about/version.html) — размер матрицы и зависимость вместимости от версии/режима.
- [Thonky: таблица блоков коррекции](https://www.thonky.com/qr-code-tutorial/error-correction-table) — вспомогательная таблица параметров версий 1–5 L: 19/7, 34/10, 55/15, 80/20, 108/26 информационных/корректирующих кодовых слов. Это справочная таблица, а не заимствованная библиотека.
- [jsQR](https://github.com/cozmo/jsQR), [независимый декодер](https://raw.githubusercontent.com/cozmo/jsQR/master/dist/jsQR.js) — использован исключительно как внешний инструмент проверки экспортированных изображений. Загружен во временную папку операционной системы, не включён в исходники и не подключается на страницах CodeStart. Проверка выполнялась локально без отправки изображений в сервис.

Собственный QR-генератор реализует ограниченное подмножество QR Model 2. Соответствие всем вариантам стандарта не заявляется; проверено декодирование поддержанных вариантов.

## Графика и инструменты

Логотип, favicon и иллюстрация редактора оригинальные, созданы для CodeStart. Внешние фотографии, иконки, шрифты и отзывы не использовались. Для разработки применялся ИИ-помощник Codex. Технические проверки выполнены встроенным Node.js и установленным Chrome; они не являются зависимостями сайта.
