# Выпуск в GitHub Pages

Источник существующей публикации — репозиторий [CodeStart](https://github.com/kirillmotiondesign25-hash/codestart). Публичный адрес и `PUBLIC_SITE_URL` остаются прежними: https://kirillmotiondesign25-hash.github.io/codestart/.

1. Просмотреть ветку обновления, скриншоты и [отчёт о проверках](docs/TESTING_REPORT.md). Получить подтверждение автора на публикацию.
2. Обновить ссылку на удалённую ветку: `git fetch origin`. Убедиться, что в diff нет секретов, черновиков или результатов тестов.
3. Отправить ветку обычным `git push -u origin <ветка-обновления>`. Открыть PR в `main`, сверить содержимое и объединить после проверок. Если `main` не разошлась с веткой обновления, можно после обновления `main` объединить их локально через `git merge --ff-only <ветка-обновления>`, затем отправить `main` обычным push.
4. Проверить Settings → Pages → Deploy from a branch → `main` → `/(root)` и завершение сборки в Actions. В корне есть `.nojekyll`. Дополнительная сборка не нужна.
5. Открыть публичную главную, урок с редактором, проверить запуск и критерии в браузере, прогресс, QR. Открывать относительные маршруты именно под `/codestart/`.

Предыдущая версия остаётся в истории. Если нужна отмена после выпуска, согласовать новый коммит-откат, сохраняя историю.

[Документация GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
