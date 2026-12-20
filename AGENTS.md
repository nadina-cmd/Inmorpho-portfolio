<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Конвенции этого проекта (портфолио Надин)

Сайт — один файл `public/nadina-portfolio.html` (HTML+CSS+JS, без сборки), отдаётся на `/`
через rewrite в `next.config.ts`. Деплой на Vercel автоматический из ветки `main`.

## Git-процесс
Рабочая ветка — `claude/portfolio-animation-domain-hxqe4l`. На каждое изменение:
1. Правки → коммит в рабочей ветке → `git push`.
2. `git checkout main && git fetch origin main && git merge origin/main --no-edit`.
3. `git merge --no-ff claude/portfolio-animation-domain-hxqe4l` → `git push origin main`.
4. `git checkout claude/portfolio-animation-domain-hxqe4l` обратно.
Никогда не пушь в `main` без прогона через рабочую ветку. Перед пушем — локальная проверка
(см. ниже), не вслепую.

## Проверка перед пушем
Запусти `python3 -m http.server` в `public/` (через `file://` ломаются абсолютные пути
`/media/...`) и сними скриншоты через Playwright хотя бы на трёх ширинах: десктоп (~1280),
планшет (~768–900 — именно здесь чаще всего всплывают поломки flex-wrap, не только на
телефоне/десктопе), телефон (~390). Проверяй и RU, и EN — переключатель языка в шапке.

## Модель данных `projects`
Массив `const projects = [...]` в `<script>`. У каждого проекта:
`id, category, badge ("spec"|"personal"), tools: [...], taskKind? ("idea", по умолчанию "task"),
media-поля (video/cover/coverImg/photos/series), ru: {title, format, desc, task, role, footnote},
en: {то же самое}`.
- Порядок инструментов в `tools` — сначала инструменты генерации/редактирования изображения
  (Midjourney → Nano Banana → GPT Image), потом анимация (Seedance/Kling). Не переставлять
  без явной просьбы.
- Порядок плашек-категорий в фильтре ЗАКРЕПЛЁН списком `categoryOrder` рядом с
  `renderCatFilters()` и НЕ зависит от порядка работ в `projects`: Все → Кино → Бренд-видео →
  Креатив → AI-фотосессия. Работы переставлять можно свободно, плашки от этого не меняются.
  Сам `categoryOrder` не трогать без явной просьбы пользователя. Категория без работ не
  показывается, новая категория вне списка встаёт в конец.
- `footnote`, `task`/`role` — per-project поля (не общий текст в словаре `dict`), рендерятся
  в `renderModalContent()`.
- i18n самодельный: `dict[lang][key]` + `data-i18n`, применяется через `el.textContent = v`
  (НЕ innerHTML) — значит, HTML-теги в строках словаря не работают; перенос строки делать
  через `\n`, это поддерживает `splitWords()`.

## Страницы просмотра видео `/work/<slug>`
У каждого видео своя страница (9 штук), их индексирует Google. Файлы `public/work/*.html` и
`public/sitemap.xml` СОБИРАЕТ скрипт, руками их не править:
`node scripts/build-work-pages.mjs`.
- Тексты скрипт берёт из массива `projects` на главной. Поправил текст, название или `tools`
  проекта → запусти скрипт и закоммить результат.
- Скрипт запускается и сам перед `npm run build` (prebuild). Если видео не готово к индексации,
  сборка останавливается с понятным списком, на сайте остаётся прежняя версия. Проверку не обходить.

### Новое видео: обязательный порядок (делать сразу, без напоминаний)
1. Файлы в `public/media/work/`: `<имя>.mp4` (водяной знак, до 100 МБ) и обложка jpg.
2. Ключевой запрос. Один на страницу, ещё не занятый другой страницей (поле `query`). Брать реальную
   формулировку из подсказок Google (`https://suggestqueries.google.com/complete/search?client=firefox&hl=en&q=...`)
   или Keyword Planner. Запрос описывает то, что видно в ролике. Слова generator, maker, free, prompt, app
   не брать: их вводят те, кто ищет программу. Ролик без заказа не называть рекламой бренда, писать concept.
3. Проект в `projects` на главной: `page: "/work/<slug>"`, RU и EN тексты, `task`, `role`, `footnote`.
4. VideoObject в JSON-LD главной: `uploadDate` и `url` страницы просмотра.
5. Ссылка в `.foot-films` в подвале главной.
6. Запись в `pages` скрипта: `query`, `type` RU и EN с этим запросом, размеры, длительность, `uploadDate`.
   Дата = первая подтверждённая публикация (Vimeo или выход на сайте), не выдумывать.
7. `UPDATED` в скрипте = сегодняшняя дата, затем `npm run build`, скриншоты на трёх ширинах, RU и EN.
8. После публикации проверить живую страницу и напомнить Надине: в Search Console «Проверка URL» →
   «Запросить индексирование»; в описание ролика на Vimeo и в Instagram поставить ссылку на страницу `/work/...`.
9. Дописать запрос в карту `dokumenty/klyuchevye-slova.md` в папке проекта.

- Звук у ЛЮБОГО видео на сайте по умолчанию выключен (`muted`, закреплено в `setVideo()` и в шаблоне
  страниц). Зритель включает его сам. Просьба Надины от 20.12.2026, не менять.
- Окно просмотра закрывается крестиком, Esc и кликом по любому пустому полю вокруг видео.
- Плитка с видео на главной это ссылка `<a href="/work/...">`, обычный клик открывает окно.
- Адрес `/work/...` работает через rewrite, поэтому проверять через `npx next build && npx next start`,
  обычный `http.server` отдаст страницу только с `.html` на конце.

## Текстовые правила
- Русский текст — грамотный, живой, БЕЗ длинных тире (—) как стилистического костыля.
- Без перечислений вида "X, Y, Z" и конструкций "не X, а Y" в копирайте.
- Английский текст, если дан пользователем дословно, — вставлять точно как написано,
  включая типографские апострофы (’), не ASCII (').
- Без личных биографических подробностей "от себя".

## Дизайн-система
Токены в `:root`: `--bg` (холодный графит-серебро), `--accent` (ультрамарин #3a4a8a),
`--frame` (глубокий графит #17181b), `--text`/`--muted`. Заголовочный шрифт — Bricolage
Grotesque. Рукописный шрифт (подпись в hero и заголовок в контактах) — Great Vibes/Marck
Script. Декоративные цветные "пятна"-кляксы на фоне — пробовали, пользователь явно
отклонил ("выглядит как грязь"), не возвращать без прямой просьбы.

## Чего не делать без явной просьбы
- Не добавлять в это личное портфолио коммерческие/командные ролики.
- Не запускать веб-поиск по трендам дизайна по своей инициативе.
- Не менять реальный сайт, если пользователь попросил сначала показать превью, — ждать
  подтверждения.
