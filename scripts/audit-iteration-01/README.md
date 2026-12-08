# Приёмка магазина · итерация 1

Запускайте команды из корня репозитория после установки зависимостей Playwright и штатных браузеров. Укажите адрес локальной production-сборки в `TEST_URL`. Во время проверки создаётся демонстрационный заказ для страницы подтверждения. Корзина заполняется тремя строками через существующую фикстуру `scripts/qa-fixture.mjs`.

```sh
export TEST_URL=http://127.0.0.1:4369
export AUDIT_DIR=docs/audit
export AUDIT_PHASE=after
node scripts/audit-iteration-01/environment.mjs
node scripts/audit-iteration-01/screens.mjs
AUDIT_EXTRA=states node scripts/audit-iteration-01/screens.mjs
node scripts/audit-iteration-01/figma.mjs
node scripts/audit-iteration-01/category-art.mjs
node scripts/audit-iteration-01/geometry.mjs
node scripts/audit-iteration-01/cls.mjs
node scripts/audit-iteration-01/axe.mjs
AUDIT_EXTRA=states node scripts/audit-iteration-01/axe.mjs
node scripts/audit-iteration-01/consistency.mjs
node scripts/audit-iteration-01/videos.mjs
node scripts/audit-iteration-01/lighthouse.mjs
AUDIT_LH_FORM_FACTOR=desktop node scripts/audit-iteration-01/lighthouse.mjs
node scripts/audit-iteration-01/reports.mjs
node scripts/audit-iteration-01/verify.mjs
pnpm e2e
```

Проекты Playwright для настольного браузера используют окна 1440 × 900. Мобильные проекты эмулируют Pixel 7 и iPhone 13. В файле `after/environment.json` сохраняются реальные версии движков, размеры окон, user agent и отпечаток имён файлов локальной сборки. Значение `AUDIT_COMMIT` можно задать при запуске закреплённой версии сайта. Для проверки на физических устройствах потребуется отдельный прогон.

Штатные `hang.mjs` и `edges.mjs` из скилла `sajty-raish` принимают URL и перечисление маршрутов. При наличии скилла сохраните результаты двух проверок отдельно:

```sh
export SAJTY_RAISH_DIR="$HOME/.agents/skills/sajty-raish"
node "$SAJTY_RAISH_DIR/scripts/hang.mjs" "$TEST_URL" / /catalog/paket-vpp /product/paket-vpp /cart /calculator /wholesale /articles /articles/kak-vybrat-razmer-puzyrchatogo-paketa > "$AUDIT_DIR/after/hang.txt"
node "$SAJTY_RAISH_DIR/scripts/edges.mjs" "$TEST_URL" / /catalog/paket-vpp /product/paket-vpp /cart /calculator /wholesale /articles /articles/kak-vybrat-razmer-puzyrchatogo-paketa > "$AUDIT_DIR/after/edges.txt"
```

Для серии Lighthouse запускайте `lighthouse.mjs` после других проверок. Скрипт использует мобильный профиль 375 × 812 или настольный профиль Lighthouse с окном 1440 × 900. Для каждого профиля он выполняет по три последовательных замера на главной, категории, товаре и корзине и сохраняет медианы. В аудитах корзины скрипт подтверждает три строки именно в окне, которое измеряет Lighthouse.

`screens.mjs` снимает все страницы на 320, 375, 390, 430, 768, 1024, 1200, 1280, 1366, 1440, 1920, 2560, 3440 и 3840 px. Пять технических экранов загрузки и ошибки сохраняются отдельно. `geometry.mjs` дополнительно проверяет 360 и границу 1199/1200 px. Отдельный запуск с `AUDIT_WIDTHS=390,1440` сохраняет манифест с этими ширинами в имени. Самостоятельная полная съёмка перезаписывает основной манифест.

`figma.mjs` проверяет 25 экранов из проектной карты, включая два разных свайпа и оба варианта списка ПВЗ. Файлы `figma-frames.json` и `figma-blocks.json` содержат координаты макета, полученные 8 декабря 2026 года. Эталонные PNG находятся в `docs/figma-screens`, протокол проверки исходников — в `docs/audit/figma-sources.json`. `reports.mjs` собирает пары во всю ширину, таблицы «макет / было / стало» и постраничное сравнение с исходной версией.

Скриншоты фиксируют статичное состояние при `prefers-reduced-motion: reduce`. Видеозапись и проверка переходов используют обычные анимации. Видео снимает Playwright. Для экспорта H.264 и проверки длительности нужны `ffmpeg` и `ffprobe` в PATH.

В Chromium свайп отправляется нативными событиями касания через CDP. WebKit предоставляет Playwright нативный тап и перетаскивание указателем. Автоматический тест WebKit проверяет жест через Pointer Events. Результаты эмуляции относятся к указанным браузерным профилям.

Подробности воспроизведения исходных 129 скриншотов перечислены в [описании baseline](../../docs/audit/before/README.md).
