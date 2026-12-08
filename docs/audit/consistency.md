# Единообразие элементов магазина

Проверены страницы магазина и витрина компонентов на 390 и 1440 px, включая открытые фильтры и выбор завода. В сравнении учтены высота, радиус, размер и интерлиньяж шрифта, левый внутренний отступ, цвет фона и границы. Варианты размера сгруппированы отдельно. Разные назначения, перенос текста и выбранное состояние также могут давать разные значения.

На ширине 390 px поле калькулятора и главная кнопка фильтров имеют высоту 50 px. Кнопка покупки в карточке компактнее. У вариантов получения заказа одна высота 80 px. Выбранный вариант отличается цветом границы. Видимый флажок имеет размер 28 px, а вся подпись рядом с ним принимает нажатие. В таблицу попадают также встроенные поля поиска и демонстрационные состояния при наведении и нажатии.

| Ширина | Элемент | Размер | Где встречается | Совпадение измеренных стилей |
|---:|---|---|---|---|
| 390 | Вторичная кнопка | стандарт | 404, calculator, catalog-paket-vpp, catalog-paket-vpp/filters и ещё 4 | Вариантов оформления — 2 |
| 390 | Вторичная кнопка | soft | checkout/factory, empty-cart | Совпадают |
| 390 | Закрытие окна | стандарт | catalog-paket-vpp/filters, checkout/factory | Совпадают |
| 390 | Иконка-кнопка | стандарт | product-kleykaya-lenta, product-kurerskiy-paket, product-list-vpp, product-mini-rulon и ещё 15 | Вариантов оформления — 4 |
| 390 | Основная кнопка | стандарт | articles-dvuhsloynaya-ili-trehsloynaya-vpp, articles-kak-vybrat-razmer-puzyrchatogo-paketa, articles-kraft-lavsan-ili-prozrachnyy, articles-kurerskie-pakety-dlya-marketpleysov и ещё 35 | Вариантов оформления — 8 |
| 390 | Переключатель | стандарт | checkout, checkout/factory, ui | Вариантов оформления — 4 |
| 390 | Поле | стандарт | calculator, catalog-paket-vpp, catalog-paket-vpp/filters, checkout и ещё 5 | Вариантов оформления — 3 |
| 390 | Сегмент | стандарт | product-kleykaya-lenta, product-kurerskiy-paket, product-list-vpp, product-mini-rulon и ещё 6 | Вариантов оформления — 2 |
| 390 | Способ получения или оплаты | стандарт | checkout, checkout/factory | Вариантов оформления — 2 |
| 390 | Текстовое поле | стандарт | wholesale | Совпадают |
| 390 | Флажок | стандарт | catalog-paket-vpp/filters, checkout, checkout/factory, ui и ещё 1 | Вариантов оформления — 4 |
| 390 | Чип | стандарт | catalog-paket-vpp/filters, empty-search, search, wholesale и ещё 6 | Вариантов оформления — 3 |
| 390 | Шеврон | стандарт | checkout, checkout/factory | Совпадают |
| 1440 | Вторичная кнопка | стандарт | 404, articles, articles-dvuhsloynaya-ili-trehsloynaya-vpp, articles-kak-vybrat-razmer-puzyrchatogo-paketa и ещё 41 | Вариантов оформления — 4 |
| 1440 | Вторичная кнопка | soft | empty-cart, checkout/factory | Вариантов оформления — 2 |
| 1440 | Закрытие окна | стандарт | catalog-paket-vpp/filters, checkout/factory | Вариантов оформления — 2 |
| 1440 | Иконка-кнопка | стандарт | catalog-kurerskie-pakety, catalog-paket-vpp, catalog-paket-vpp/filters, catalog-skotch и ещё 17 | Вариантов оформления — 9 |
| 1440 | Основная кнопка | стандарт | articles-dvuhsloynaya-ili-trehsloynaya-vpp, articles-kak-vybrat-razmer-puzyrchatogo-paketa, articles-kraft-lavsan-ili-prozrachnyy, articles-kurerskie-pakety-dlya-marketpleysov и ещё 41 | Вариантов оформления — 12 |
| 1440 | Переключатель | стандарт | checkout, checkout/factory, ui | Вариантов оформления — 6 |
| 1440 | Поле | стандарт | calculator, catalog-paket-vpp, catalog-paket-vpp/filters, checkout и ещё 5 | Вариантов оформления — 5 |
| 1440 | Сегмент | стандарт | product-kleykaya-lenta, product-kurerskiy-paket, product-list-vpp, product-mini-rulon и ещё 6 | Вариантов оформления — 2 |
| 1440 | Список выбора | стандарт | calculator, catalog-paket-vpp, catalog-paket-vpp/filters, ui | Вариантов оформления — 2 |
| 1440 | Способ получения или оплаты | стандарт | checkout, checkout/factory | Вариантов оформления — 2 |
| 1440 | Текстовое поле | стандарт | wholesale | Совпадают |
| 1440 | Флажок | стандарт | catalog-paket-vpp/filters, checkout, checkout/factory, ui и ещё 1 | Вариантов оформления — 4 |
| 1440 | Чип | стандарт | catalog-paket-vpp/filters, empty-search, search, wholesale и ещё 6 | Вариантов оформления — 4 |
| 1440 | Шеврон | стандарт | checkout, checkout/factory | Совпадают |

[Значения и примеры элементов](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/consistency.json) · [Результаты обхода клавишей Tab](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/keyboard.json)

На мобильной ширине первый обход проходит через шапку и окно поиска. Второй начинается с перехода по ссылке «Перейти к содержанию» клавишей Enter. Обход клавишей Tab дал 129 записей. В 0 случаях найдены элементы с обрезанной обводкой, фокусом вне экрана либо без видимого изменения при фокусе. Файл содержит конкретные элементы для проверки.
