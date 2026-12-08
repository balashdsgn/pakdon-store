# Этапы демоверсии

ТЗ от 08.12.2026. Состояние этапа подтверждают соответствующий коммит и результаты проверок.

- [x] 01. Инициализация Next.js и проверок. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/01.png).

- [x] 02. Карта Figma, референсы и экспорт ассетов. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/02.png).

- [x] 03. Токены и масштабирование от 390 и 1440. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/03.png).

- [x] 04. Компоненты интерфейса и интерактивный UI-кит. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/04.png).

- [x] 05. Импорт ассортимента, цены, фасовки и адаптеры. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/05.png).

- [x] 06. Шапка, навигация, подвал и плавающие кнопки. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/06.png).

- [x] 07. Главная страница, баннеры и карточки товаров. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/07.png).

- [x] 08. Категории, фильтры, пагинация и калькулятор. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/08.png).

- [x] 09. Страница товара, галерея, варианты и кнопка покупки. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/09.png).

- [x] 10. Корзина, получение, оплата и подтверждение заказа. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/10.png).

- [x] 11. Статьи, поиск, оптовый каталог и документы. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/11.png).

- [x] 12. Планшет, экраны загрузки, пустые состояния и ошибки. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/12.png).

- [x] 13. Анимации переходов, карусели и фиксированные элементы. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/13.png).

- [x] 14. Проверка качества, сценариев покупки и совпадения с Figma. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/14.png).

- [x] 15. Сборка для показа, Docker и передача проекта. Проверки: lint, typecheck, unit. [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/stages/15.png).

## Публикация 8 декабря 2026 года

Магазину выделен постоянный HTTPS-адрес. На публичной сборке проверены запрет индексации, ссылки на страницы и файлы, покупка на мобильном и десктопном экранах, корзина в WebKit и Chromium. [Демоверсия](https://pakdon.balash-design.ru/) · [Отчёт](quality/public-deployment.json)

## Итерация 01 · 8 декабря 2026 года

Порядок работ задан разделом 14 десктопного ревью. Для каждого отмеченного этапа выполнены lint, typecheck, unit, production build и браузерные тесты.

- [x] 01. Прототип консультанта — [отчёт](assistant-prototype.md) · [`b895add`](https://github.com/balashdsgn/pakdon-store/commit/b895add608bb653c3c65e65c5c3a5a48781c87de)
- [x] 02. Дизайн-система и базовые компоненты · [`f06001a`](https://github.com/balashdsgn/pakdon-store/commit/f06001a798651bece346050d175c4a15a91392e9)
- [x] 03. Автоскейл и адаптив · [`37b9340`](https://github.com/balashdsgn/pakdon-store/commit/37b9340dc34ef65692cce353b35e904388872b3b)
- [x] 04. Шапка, навигация, док и карусели · [`f1ef0df`](https://github.com/balashdsgn/pakdon-store/commit/f1ef0df295189bc857f0624fa6bcd69119795383)
- [x] 05. Товарные карточки, фасовка и фотографии · [`1c12049`](https://github.com/balashdsgn/pakdon-store/commit/1c12049f44cd3a756c501f07a0e1b574a5d3fd44)
- [x] 06. Главная, каталог и фильтры · [`6bcf296`](https://github.com/balashdsgn/pakdon-store/commit/6bcf29683799cb4cfd88c11d5db726702fbb6fc7)
- [x] 07. Товар, галерея и количество · [`5233e92`](https://github.com/balashdsgn/pakdon-store/commit/5233e9229e6af700af8dd060b65405ece98ecf57)
- [x] 08. Корзина и оформление · [`e0b511f`](https://github.com/balashdsgn/pakdon-store/commit/e0b511fc90d262ea8a2422d8dfd3903bcc49b552)
- [x] 09. Мобильный поиск · [`dc84cfa`](https://github.com/balashdsgn/pakdon-store/commit/dc84cfa8a677e26b24dd55b50d51c83564182c39)
- [x] 10. Калькулятор, опт, статьи и футер · [`872bc12`](https://github.com/balashdsgn/pakdon-store/commit/872bc1238ce89a122f9755c6eb3bcfadcf522766)
- [x] 11. Переходы между страницами · [`ceeaf05`](https://github.com/balashdsgn/pakdon-store/commit/ceeaf050b215cb5a6721e3c76e8facec66e13d24)
- [x] 12. Итоговые проверки и отчёт

На последнем этапе прошли 36 модульных тестов и 165 браузерных сценариев. В отчёте приведены результаты каждого этапа, 25 сравнений с Figma и ограничения по заводским фотографиям. [Итоговый отчёт](../REVIEW_ITERATION_01.md) · [Проверки по этапам](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/checks.json) · [Исходные скриншоты](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/index.html) · [Снимки после правок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/responsive/index.html)

## Итерация 02 · 8 декабря 2026 года

- [x] Сохранён архив первой визуальной проверки, из текущего дерева убраны тяжёлые файлы. Калибровочные данные модульных тестов перенесены в tests/fixtures.
- [x] Получены актуальные экраны Figma, сверены размеры шапки и полей, исходный цвет основных кнопок.
- [x] Изменены шапка, меню, поиск, калькулятор, оптовая страница, статьи и футер. Страница о заводе доступна по адресу /about.
- [x] Перепроверено движение шапки в мобильном WebKit. Постоянный scroll-padding сохраняет прокрутку документа на 30 px во время доводки шапки.
- [x] Объединены обложки всех 12 категорий, варианты товаров, мобильный стек карточек, оформление заказа и защита демо. Для калькулятора проверено попиксельное совпадение контура.
- [x] Перепроверены возврат в каталог, устойчивость поиска и фильтров статей. У заполненной корзины статическая часть вынесена перед загрузкой данных заказа.
- [x] Закрыта приёмка по 66 пунктам. Сохранены сравнения, видео и полная серия адаптивных скриншотов. Демо опубликовано под паролем, индексация закрыта. [Отчёт](../REVIEW_ITERATION_02.md) · [Релиз](https://github.com/balashdsgn/pakdon-store/releases/tag/iteration-02)
