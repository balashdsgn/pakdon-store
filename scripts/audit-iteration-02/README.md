# Проверка второй итерации ПолиАэрПак-Дон

Скрипты снимают реальное приложение на локальном production-сервере. Корзина заполняется тремя строками штатной демонстрационной фикстуры. Для каждой ширины визуальный снимок и измерение анимации запускаются в разных браузерных контекстах. Это исключает прокрутку при создании снимка из расчёта CLS.

## Подготовка

В каталоге выбранного коммита выполните `pnpm install --frozen-lockfile`, `pnpm run build`, затем запустите `DEMO_HOST=127.0.0.1 DEMO_LOCAL_PREVIEW=true PORT=4536 node scripts/serve.mjs`. Сборка дополнительно рассчитывает CSP-хеши. На машине нужны Chromium из Playwright проекта, Python с Pillow, ffmpeg и ffprobe. Для Repro QA можно запускать скрипты из отдельной копии репозитория.

Для источников подключите Figma MCP к файлу `8WZENfxq9OZOvik4aZWZor`. Сопоставление пунктов, ID и координат в единицах оригинального холста содержит `cases.mjs`. На каждый уникальный фрейм нужны `get_screenshot` и `get_design_context`. Сохраните PNG в исходном разрешении, безопасный ответ контекста и квитанцию скриншота рядом, как в каталоге `figma/` релизного архива. В `figma/navigation.json` сохранены координаты мобильных и десктопных компонентов. Варианты калькулятора перечислены в `calculator.mjs`.

## Съёмка

Пример запуска из корня QA-копии. Переменные `APP`, `AUDIT_DIR` и `FIGMA` указывают на каталог тестируемой сборки, отдельный каталог артефактов и выгрузку исходников.

```sh
export TEST_URL=http://127.0.0.1:4536 AUDIT_PHASE=after
export QA_COMMIT="$(git -C "$APP" rev-parse HEAD)" QA_BUILD_ID="$(cat "$APP/.next/BUILD_ID")"
node scripts/audit-iteration-02/preflight.mjs
node scripts/audit-iteration-02/capture.mjs
node scripts/audit-iteration-02/navigation.mjs
node scripts/audit-iteration-02/calculator.mjs
node scripts/audit-iteration-02/measurements.mjs
node scripts/audit-iteration-02/layout-diagnostics.mjs
node scripts/audit-iteration-02/document-scripts.mjs
node scripts/audit-iteration-02/accessibility.mjs
node scripts/audit-iteration-01/lighthouse.mjs
python3 scripts/audit-iteration-02/calculator-compare.py --out "$AUDIT_DIR/$AUDIT_PHASE/calculator-photos" --figma "$FIGMA" --app "$APP"
python3 scripts/audit-iteration-02/frames.py "$AUDIT_DIR/$AUDIT_PHASE"
python3 scripts/audit-iteration-02/present.py --out "$AUDIT_DIR" --phase "$AUDIT_PHASE" --figma "$FIGMA"
python3 scripts/audit-iteration-02/visual-results.py "$AUDIT_DIR/$AUDIT_PHASE"
```

Начинайте обе фазы с `preflight.mjs`. На исходной версии `27b987b` задайте `QA_EXPECT_ABOUT=0` при проверке доступности, `AUDIT_PHASE=before` для записи. Исходный ответ 404 страницы «О заводе» остаётся виден в её паре. `QA_CASES` принимает имена сценариев через запятую, `QA_WIDTHS` — ширины, `QA_JOBS` — число одновременно запущенных контекстов. `QA_VIDEO=0` подходит для статического сравнения до изменений.

Сценарии выполняют обычные действия интерфейса. Съёмка через Playwright `page.screencast.start/stop` начинается перед действием и завершается после его окончания. В записи наблюдателя raw суммирует все layout-shift, CLS вычисляется по окнам метрики без недавнего ввода. Контактные листы пронумерованы до каждого видеокадра. Ненулевое движение контента при раскрытии поля и неподвижная десктопная версия контролов обозначаются отдельно от результата Web Vitals. Все телефонные размеры получены в эмуляции.

Для технической таблицы выполните `technical.py --after ПОСЛЕ --before ДО --app СБОРКА --unit ОТЧЁТ_VITEST_JSON --dependency ВЫВОД_PNPM_AUDIT`. Входы — обе фазы `document-scripts.mjs`, финальные результаты Lighthouse, JSON теста `tests/unit/security.test.ts` и текстовый результат `pnpm audit --prod --audit-level=high`.

## Архив

`archive.py --before БАЗА --after РЕЗУЛЬТАТ --figma ИСХОДНИКИ --scripts КАТАЛОГ_СКРИПТОВ --output РЕЛИЗ --extra ИМЯ` проверяет 66 пунктов на обеих ширинах, существование публикационных файлов и SHA-256. Задайте `--extra` для каталогов `pakdon-it2-proof`, `cart`, материалов поиска и файла `security-runtime.json`. Каждый набор должен быть подготовлен в собственной папке. Веб-профили, сетевые трассы и временные файлы не входят в отбор. После упаковки скрипт полностью проверяет CRC ZIP. По умолчанию части создаются только для архивов больше 1900 МиБ.
