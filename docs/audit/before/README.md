# Исходная сборка магазина

Коммит `2f0bad04f4b0a9bc06ccafd39941244866119c1b`. Зафиксированная production-сборка работала локально на порту 4369. Chromium снял 43 маршрута и состояния на 390 × 844, 1024 × 768 и 1440 × 900. Всего 129 полноразмерных скриншотов. В каждом профиле заполненная корзина содержит три варианта из штатной фикстуры, пустая корзина содержит ноль позиций. Браузер создал демонстрационный заказ на локальной сборке для снимка страницы подтверждения. При повторном запуске номер отличается.

[Открыть все страницы](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/index.html) · [Манифест замеров](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/manifest.json) · [Ошибки при съёмке](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/checks.json) · [CLS и исходные события](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/cls.json) · [25 экранов Figma](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/figma/frames.json) · [Геометрия блоков](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/figma/geometry.json).

В манифесте указаны реальные ширина и высота, количество позиций и заголовков, проблемы загрузки изображений и горизонтальное переполнение. Снимки страниц сделаны с отключёнными анимациями, после готовности шрифтов и декодирования изображений. Анимации проверяются отдельно. Контрольные суммы WebP приведены в [SHA256SUMS](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/SHA256SUMS).

## Как повторить съёмку

В отдельной копии коммита с установленными зависимостями соберите и запустите демоверсию на локальном адресе. Примените [патч параметров съёмки](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/capture.patch) к штатному `scripts/screenshots.mjs`. Из корня этой копии выполните команду, указав путь к новой пустой папке вывода.

```sh
mkdir -p /private/tmp/pakdon-baseline-repeat
TEST_URL=http://127.0.0.1:4369 SHOT_DIR=/private/tmp/pakdon-baseline-repeat node scripts/screenshots.mjs
```

Лабораторный CLS рассчитан максимальным окном сеанса по событиям PerformanceObserver. В `entries` сохранены также смещения с флагом `hadRecentInput`. Браузер исключает их из CLS. На мобильном при переходе из категории в товар и обратно исходная версия дала по 0,1504 такого смещения у `.site-grid`.
