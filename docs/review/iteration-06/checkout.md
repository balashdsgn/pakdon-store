# Корзина, карты и выбор адреса

| Пункт | 390 px | 1440 px |
| --- | --- | --- |
| 11. Прокрутка длинного заказа | [До](before/11-scrollbar-390.jpg) · [После](after/11-scrollbar-390.jpg) | [До](before/11-scrollbar-1440.jpg) · [После](after/11-scrollbar-1440.jpg) |
| 12. Метки трёх служб доставки | [До](before/12-pickup-390.jpg) · [После](after/12-pickup-390.jpg) | [До](before/12-pickup-1440.jpg) · [После](after/12-pickup-1440.jpg) |
| 12. Выбранный пункт СДЭК | [До](before/12-selected-390.jpg) · [После](after/12-selected-390.jpg) | [До](before/12-selected-1440.jpg) · [После](after/12-selected-1440.jpg) |
| 12. Метка завода | [До](before/12-factory-390.jpg) · [После](after/12-factory-390.jpg) | [До](before/12-factory-1440.jpg) · [После](after/12-factory-1440.jpg) |
| 13. Выбор завода | [До](before/13-address-390.jpg) · [После](after/13-address-390.jpg) | [До](before/13-address-1440.jpg) · [После](after/13-address-1440.jpg) |
| 13. Выбор ПВЗ | [До](before/13-pickup-address-390.jpg) · [После](after/13-pickup-address-390.jpg) | [До](before/13-pickup-address-1440.jpg) · [После](after/13-pickup-address-1440.jpg) |

## Исходники карт

SVG экспортированы из групп страницы Dev в файле «ПолиАэрПак · Первый этап». Имена групп в исходнике повторяются. Ссылки ведут к отдельным меткам.

| Метка | Исходный слой Figma | SVG в проекте |
| --- | --- | --- |
| Деловые Линии | [Group 162 · 390:41457](https://www.figma.com/design/8WZENfxq9OZOvik4aZWZor/?node-id=390-41457) | [map-pin-dellin.svg](../../../public/images/checkout/map-pin-dellin.svg) |
| Ozon | [Group 161 · 390:41462](https://www.figma.com/design/8WZENfxq9OZOvik4aZWZor/?node-id=390-41462) | [map-pin-ozon.svg](../../../public/images/checkout/map-pin-ozon.svg) |
| СДЭК | [Group 163 · 390:41467](https://www.figma.com/design/8WZENfxq9OZOvik4aZWZor/?node-id=390-41467) | [map-pin-cdek.svg](../../../public/images/checkout/map-pin-cdek.svg) |
| Завод | [Group 161 · 390:41859](https://www.figma.com/design/8WZENfxq9OZOvik4aZWZor/?node-id=390-41859) | [map-pin-factory.svg](../../../public/images/checkout/map-pin-factory.svg) |
| Пин без подписи | [Group 161 · 390:42042](https://www.figma.com/design/8WZENfxq9OZOvik4aZWZor/?node-id=390-42042) | [map-pin-point.svg](../../../public/images/checkout/map-pin-point.svg) |

На восьми страницах Figma проверены 69 групп меток внутри кадров карты. Для Яндекс Доставки, ПЭК, DPD, «Байкал Сервис» и КИТ в этих кадрах нет отдельной фирменной метки. Для них взят синий пин без подписи из того же файла. Название службы и адрес доступны при нажатии и в списке. Экспорт заводской метки включает растровый логотип, встроенный автором в исходную группу. При выборе пункта увеличивается маркер. Экспорт используется и для локального фона карты, и в адаптере интерактивной карты. Снимки показывают локальный фон. В Chromium по очереди выбраны все пять служб без фирменной метки. У каждой SVG загрузился, название и адрес соответствовали службе.

## Проверки

На 1440 px ползунок в Chromium имеет ширину 4 px, отступ от края карточки 4 px, цвет `rgb(197, 207, 215)`. Трек прозрачен. Прокрутка списка из 15 позиций составила 804 px. В попапе выбранная строка и соседняя имеют одинаковый фон, левая граница равна 0 px, тень отсутствует. Выбран только один радиопереключатель. [Замеры до](before/checkout-1440.json) · [Замеры после](after/checkout-1440.json)

Три сценария прошли на четырёх проектах Chromium и WebKit, всего 12 проверок. Покрыты выбор ПВЗ, переключение завода, возврат к карте и ручной ввод адреса доставки.

Для Firefox заданы `scrollbar-width: thin` и `scrollbar-color` с прозрачным треком. Визуальная проверка в этом браузере осталась открытой. На этом Mac временный headless Firefox 151 завершил запуск с ошибкой графического буфера `RenderCompositorSWGL failed mapping default framebuffer`.
