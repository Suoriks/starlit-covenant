# Steam release plan

## Цель

Этот документ описывает путь **Starlit Covenant** до publish-ready прототипа в Steam. Это рабочий чеклист для команды, а не юридическое заключение. Перед публикацией нужно отдельно подтвердить требования Steamworks, правила регионов, налоги, charity-обещания, возрастные рейтинги и disclosure по optional purchases.

## Статусы готовности

- **Prototype ready**: игра запускается из Steam-билда, основной бой и гача-цикл проходят без dev-инструментов, есть базовая страница Steam.
- **Store ready**: готовы капсулы, скриншоты, трейлер, описание, теги, возрастные предупреждения, disclosure optional purchases и privacy/legal pack.
- **Review ready**: загружены билды и депо, заполнены Steamworks-анкеты, проверены достижения/облако/контроллеры, пройден внутренний smoke test.
- **Publish ready**: пройдена модерация Steam, закрыты юридические вопросы, подтверждены даты, скидки, регионы, цены и коммуникации charity 10%.

## Steamworks checklist

### Доступ и базовая настройка

- Создать Steamworks app для Starlit Covenant.
- Назначить роли: build engineer, store editor, finance/legal reviewer, release owner.
- Проверить банковские, налоговые и юридические данные партнера Steamworks.
- Настроить Steam Guard и ограничить права публикации минимальному кругу людей.
- Завести внутренний release calendar: дата store page, дата демо/плейтеста, дата review submission, дата релиза.
- Убедиться, что название, логотип и ключевые термины не конфликтуют с чужими товарными знаками.

### Store page

- Заполнить short description, long description, about this game, mature content disclosure и legal text.
- Указать жанры и теги: card battler, roguelite/strategy, anime, gacha/collectible, PvE, single-player, free-to-play или premium/freemium модель по финальному решению.
- Добавить предупреждение о дополнительных покупках: optional in-game purchases, premium currency, random item mechanics, pity/guarantee disclosure.
- Подготовить localized copy минимум на русском и английском, если страница выходит глобально.
- Проверить, что charity 10% сформулировано как проверяемое обязательство без вводящих в заблуждение обещаний.
- Проверить, что скриншоты показывают настоящий gameplay/UI, а не только арт.

### Капсулы и графика

Минимальный набор ассетов Steam нужно сверить с актуальными размерами в Steamworks перед экспортом. Рабочий список:

- Header capsule.
- Small capsule.
- Main capsule.
- Vertical capsule.
- Library capsule.
- Library hero.
- Library logo с прозрачным фоном.
- Community icon.
- Client icon.
- Page background, если используется.
- Social preview/key art для внешних анонсов.

Текущий draft-export создается командой `npm run assets:build` в `store_assets/export/`:

- `header_capsule.png` - 920x430.
- `small_capsule.png` - 462x174.
- `main_capsule.png` - 1232x706.
- `vertical_capsule.png` - 748x896.
- `library_capsule.png` - 600x900.
- `library_header_capsule.png` - 920x430.
- `library_hero.png` - 3840x1240, без текста.
- `shortcut_icon.png` - 256x256.
- `app_icon.jpg` - 184x184.

Требования к содержанию:

- В первом визуальном сигнале должны быть название, героиня/отряд и карточно-звездная айдентика.
- Не использовать мелкий текст, который не читается в малых капсулах.
- Не обещать конкретные проценты charity на капсуле, если юридический текст еще не утвержден.
- Не показывать UI валюты или баннеров так, будто покупка обязательна для прохождения.
- Сохранить исходники и экспортные версии раздельно: `source`, `export`, `steam_upload`.

### Скриншоты

Нужно выбрать финальный набор скриншотов из реального игрового билда:

- Бой с картами, энергией, врагом и понятным решением хода.
- Экран отряда/колоды с героинями и архетипами.
- Сюжетная сцена или диалог в Астрее.
- Экран гача-баннера с явной кнопкой info/rates.
- Прогресс героини/таланты/отношения.
- Daily/liveops-экран с ежедневными задачами без агрессивного FOMO.
- Событийный или roguelite-режим, если уже есть в прототипе.
- Настройки и accessibility, если они являются selling point.

Текущий draft pipeline: запустить dev server на `http://127.0.0.1:5174` или передать `STARLIT_SCREENSHOT_URL`, затем `npm run screenshots:capture`. Скриншоты пишутся в `store_assets/screenshots/`:

- `01_boss_combat_result.png` - решение хода: сыгранные карты, рука, энергия, ОЗ босса, ответ босса и результат комбоцепочки.
- `02_memory_rewrite_consequence.png` - видимое последствие переписывания памяти.
- `03_collection_deckbuilder.png` - коллекция, отряд, архетип и колода.
- `04_campaign_route.png` - карта акта и маршрут.
- `05_visual_novel_confrontation.png` - VN-конфронтация с боссом.
- `06_operation_reward_payoff.png` - повторяемый эндгейм как экран награды/прогресса.
- `07_character_trust.png` - отряд, доверие и видимость косметики без боевой силы.
- `08_supporter_cosmetics.png` - optional supporter cosmetics value.

Каждый скриншот должен проходить проверку:

- нет debug overlay, placeholder text, console errors, временных watermark;
- нет неутвержденных IP, шрифтов, логотипов, музыки или чужих персонажей;
- гача и валюты не выглядят как обязательная покупка;
- язык соответствует локали страницы;
- возрастной контент не противоречит Steam disclosure.

### Трейлер

Цель трейлера - за 45-75 секунд показать, что это карточная тактика с коллекционными героинями, а не только визуальная новелла или баннерная гача.

Структура:

1. 0-5 с: название, ключевой арт, конфликт Астреи.
2. 5-20 с: реальный бой, карты, энергия, combo/ultimate.
3. 20-35 с: сбор отряда, архетипы, развитие героинь.
4. 35-50 с: гача как optional collection с rates/info и pity, без давления.
5. 50-65 с: события, сюжет, боссы, charity line только если legal approved.
6. 65-75 с: wishlist/call to action.

Проверки перед загрузкой:

- footage записан из актуального Steam-билда;
- нет кадров с dev-only командами;
- музыка и SFX лицензированы для Steam/YouTube/social;
- субтитры или текстовые вставки локализованы;
- charity 10% не используется как главный sales hook до юридического approval.

### Билды и депо

Минимальная структура депо:

- `windows_content`: основной Windows-билд.
- `windows_debug_symbols`: приватное депо символов, если команда использует crash analysis.
- `soundtrack` или `artbook`: только если продаются отдельно.
- `demo_windows_content`: отдельный app/depot для демо, если демо публикуется до релиза.

Build checklist:

- Игра запускается через Steam client, не только из IDE.
- Перед созданием кандидата выполняется `npm run check`: TypeScript, ESLint, пороги покрытия Vitest и production build. GitHub Actions запускает тот же gate на `main` и pull request, но не заменяет проверку Windows-пакета.
- Текущий локальный путь упаковки использует Electron Builder: `npm run electron:pack` создает directory build `dist-electron/win-unpacked/Starlit Covenant.exe`; `npm run electron:dist` запускает настроенный Windows NSIS target. Установщик и чистая установка все еще должны быть проверены отдельно перед Steam submission.
- После каждого кандидата выполняется `npm run electron:smoke`: тест запускает именно упакованный `.exe`, проверяет корневой UI и пути ассетов и сохраняет диагностический скриншот.
- Корректно работает чистая установка без локальных dev-файлов.
- Renderer запускается с `contextIsolation`, Chromium sandbox и `webSecurity`; Node integration и `<webview>` отключены, popup/off-origin navigation запрещены, а `index.html` задает Content Security Policy. Эти настройки нужно сохранять при добавлении Steam SDK или внешних ссылок.
- Сейв хранится локально в versioned schema v2, мигрирует legacy-v1 данные и нормализует поврежденные поля; в настройках есть ручной JSON import/export и отменяемый reset с отдельной резервной копией. Это не реализация Steam Cloud: конфликт двух машин и лимиты облачного файла остаются отдельной проверкой.
- Runtime-арт упаковывается как WebP; PNG-мастера остаются в исходном asset pipeline и не должны попадать в `dist/assets/`. Проверять отсутствие битых WebP-путей вместе с packaged smoke.
- Offline поведение определено: что доступно без сервера, что показывает понятную ошибку.
- Версия билда видна в настройках или debug-safe углу меню.
- Crash/reporting не отправляет персональные данные без согласия и privacy policy.
- Все секреты, dev endpoints, test payment keys и staging tokens удалены из публичного билда.
- Steam input, fullscreen/windowed, resolution, audio, language и exit flow проверены.

### Steam features

- Достижения: только если есть стабильные триггеры и локализованные названия.
- Cloud saves: включать после проверки conflict handling и размера файлов.
- Trading cards: отложить до устойчивого арта и экономического решения.
- Steam Inventory: не использовать для гача-ядра без отдельной архитектурной и юридической проверки.
- Playtest branch: использовать для closed test, если серверная экономика еще нестабильна.
- Demo: отделить от main economy, чтобы демо не ломало релизный прогресс.

## Юридические риски

### Гача и random item mechanics

Основные риски:

- Требования раскрытия шансов выпадения по редкостям и конкретным featured items.
- Правила pity, гарантий, переноса счетчиков и сроков действия баннеров.
- Региональные ограничения для loot boxes/random rewards.
- Возрастные требования, parental controls и consumer protection.
- Запрет misleading pricing, скрытых odds или FOMO без ясных сроков.
- Возвраты, chargebacks, premium currency breakage и учет неиспользованной валюты.

Минимальные меры:

- В каждом баннере есть кнопка `Rates`/`Шансы`, видимая до покупки.
- Показаны проценты, пул, гарантии, сроки, перенос pity и история выпадений.
- В текущем прототипе это реализовано через кнопку `Шансы, pity и история` на экране призыва.
- Premium currency ясно отделена от бесплатной, если это нужно для учета.
- Нельзя маскировать случайную покупку под гарантированную.
- Нельзя обещать, что траты обязательны для прогресса.
- Все paid bundles показывают локальную цену, состав и срок действия.
- В текущем прототипе магазин работает в preview-only режиме: реальные платежи отключены, SKU показывают состав, disabled reason, spend guard и charity eligibility.

### Charity 10%

Если игра заявляет, что 10% выручки или прибыли направляется на благотворительность, формулировка должна быть юридически проверена до публикации.

Риски:

- Неясная база расчета: gross revenue, net revenue, proceeds, profit, after platform fees, after taxes.
- Невозможность доказать перечисления или получателей.
- Ограничения на commercial co-venture и charity promotion в разных юрисдикциях.
- Налоговые последствия и требования отчетности.
- Риск misleading marketing, если 10% относится только к отдельным товарам или периоду.

Рекомендуемая рабочая формула до legal approval:

> We plan to donate 10% of eligible net proceeds from selected in-game purchases to verified charity partners. Final terms, partners, regions and reporting schedule will be disclosed before launch.

Для русской страницы после approval:

> Мы планируем направлять 10% соответствующей чистой выручки от выбранных внутриигровых покупок проверенным благотворительным партнерам. Финальные условия, список партнеров, регионы и отчетность будут опубликованы до запуска.

До approval не писать:

- `10% всех продаж идут на благотворительность`, если база не подтверждена.
- `покупая валюту, вы помогаете`, если не все покупки участвуют.
- `гарантированно перечисляем`, если нет договора, отчетности и региональной структуры.

### Возрастной рейтинг и disclosure

План:

- Заполнить Steam content survey честно: random purchases, optional purchases, fantasy violence, anime characters, suggestive outfits, online features, chat/community, user-generated content, если есть.
- Подготовить отдельный mature content disclosure, даже если игра не содержит adult-контента.
- Проверить IARC/PEGI/ESRB требования для регионов за пределами Steam.
- Для несовершеннолетних: не таргетировать paid gacha в маркетинге, не использовать pressure copy, не скрывать вероятности.
- Если есть персонажи с романтическими сценами, убедиться, что все героини представлены как совершеннолетние в lore bible и store materials.

Пример Steam disclosure:

> Starlit Covenant includes optional in-game purchases, premium currency and random reward mechanics for collecting characters and support cards. Drop rates, guarantees and banner rules are shown in-game before purchase. Purchases are not required to complete the main PvE story.

Русская версия:

> Starlit Covenant содержит необязательные внутриигровые покупки, премиальную валюту и случайные награды для коллекционирования героинь и карт поддержки. Шансы выпадения, гарантии и правила баннеров показываются в игре до покупки. Покупки не требуются для прохождения основной PvE-истории.

## Структура страницы Steam

### Above the fold

- Капсула и trailer/screenshot carousel.
- Short description: карточная тактическая гача про контракты созвездий и отряд героинь в Астрее.
- Жанровые теги и предупреждение optional purchases.
- CTA: wishlist/follow/demo, в зависимости от стадии.

### About this game

Рекомендуемый порядок блоков:

1. **Собирайте звездный отряд** - героини, созвездия, роли, карты.
2. **Играйте в тактические карточные бои** - энергия, combo, ultimates, архетипы.
3. **Развивайте без обязательных трат** - PvE progression, события, pity, free currency.
4. **Исследуйте Астрею** - сюжет, районы, разломы, Ночной Архив.
5. **Прозрачная коллекционная экономика** - odds, guarantees, optional purchases.
6. **Charity commitment** - только после legal approval, коротко и с ссылкой на terms/reporting.

### Системные и trust-блоки

- `Optional purchases disclosure`.
- `Random reward mechanics disclosure`.
- `Charity terms`, если включены.
- `Privacy policy`.
- `Terms of service`.
- `Support contact`.
- `Age rating notes`.

## Pre-release timeline

### T-12 недель

- Утвердить positioning, short/long copy, target tags.
- Заказать или финализировать key art и капсулы.
- Начать legal review гачи и charity 10%.
- Определить demo/playtest стратегию.

### T-8 недель

- Собрать первый Steam-билд.
- Записать черновой трейлер из реального gameplay.
- Подготовить скриншоты и локализацию store page.
- Заполнить Steamworks анкеты и preliminary content disclosure.

### T-6 недель

- Провести internal review store assets.
- Проверить депо, branches, cloud saves и first launch.
- Утвердить privacy policy, terms, charity terms.
- Провести внешнюю проверку страницы на misleading claims.

### T-4 недели

- Отправить store page на review.
- Отправить билд на review или закрытый playtest.
- Закрыть blocker bugs первого запуска, платежей, сейвов и localization.
- Подготовить press kit.

### T-2 недели

- Финальный smoke test на чистых машинах.
- Проверить regional pricing, release date, package visibility.
- Подготовить launch notes и FAQ по optional purchases.
- Заморозить store copy, кроме критических правок.

### Launch week

- Проверить, что live build совпадает с approved build.
- Опубликовать charity/reporting terms, если обещание активно.
- Мониторить reviews, crash logs, платежи, server health и refund reasons.
- Быстро исправлять только критические проблемы, не менять экономику без сообщения игрокам.

## Финальные блокеры публикации

- Нет юридически утвержденного текста по гаче и charity 10%.
- Не раскрыты реальные odds, pity и сроки баннеров.
- В билде есть dev endpoints, секреты или debug UI.
- Store assets показывают несуществующие функции.
- Нет privacy policy/terms при сборе аккаунтов, аналитики или платежных данных.
- Возрастный disclosure не отражает optional purchases или suggestive content.
- Steam-билд не запускается на чистой машине через Steam client.
