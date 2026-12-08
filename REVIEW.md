# «ПолиАэрПак-Дон» · демоверсия для показа

Срез от 8 декабря 2026 года. Покупатель может подобрать упаковку, рассчитать свой размер, оформить заказ и увидеть его номер. Заказ, заявка и оплата проходят в демонстрационном режиме. [Открыть магазин](https://pakdon.balash-design.ru/) · [Исходное ТЗ](TZ_Codex_Poliaerpak.md) · [Карта макетов](docs/figma-map.md) · [Этапы в Git](docs/progress.md)

## Как открыть

Публичный магазин на Timeweb доступен без регистрации. На этом адресе проверены 17 ответов сервера и запрет индексации страниц и файлов. В мобильных профилях iPhone и Pixel товар из белого крафта добавился в корзину. Сценарий с промокодом и самовывозом дошёл до подтверждения демозаказа на телефоне и компьютере. [Результаты проверок](docs/quality/public-deployment.json)

Для запуска из корня репозитория выполните `docker compose up --build -d` и откройте [магазин](http://localhost:3000). Для разработки с Node.js 24 и pnpm 11.25.0 скопируйте `.env.example` в `.env.local`, выполните `pnpm install --frozen-lockfile` и `pnpm dev`. Версию для показа на Node собирает `pnpm build`, запускает `pnpm start`. [Переменные, установка и сценарий показа](README.md)

## Страницы и действия

| Раздел | Что можно проверить |
| --- | --- |
| Главная и навигация | Баннеры, каталог, подборки товаров и статей, поиск, шапка, меню, подвал с контактами двух заводов, кнопки чата и корзины, заявка на отсрочку |
| Каталог и 12 категорий | У шести категорий есть товары, у шести из ТЗ — экран «Скоро в каталоге» и заявка. Фильтры и сортировка сохраняются в адресе. Ссылка на выбранный вариант открывает его карточку |
| Карточки десяти семейств | Выбор размера и исполнения, цена за единицу и за упаковку, наличие, галерея, сертификаты, похожие товары, изменение количества. На телефоне покупка в нижней панели, на широком экране после прокрутки появляется верхняя полоса |
| Калькулятор | Ширина, длина, клапан, материал, цвет, тираж и промокод влияют на расчёт. Свой пакет попадает в заказ отдельной строкой |
| Корзина и подтверждение | Покупатель меняет количество, удаляет и возвращает строку, вводит промокод, выбирает самовывоз, ПВЗ или доставку. Доступны разрешённые для получения способы оплаты. ИНН появляется при выборе счёта. Заказ проходит после согласия на обработку данных |
| Материалы и опт | Список и шесть статей с иллюстрациями, содержанием и ссылками на товары. Оптовая форма выдаёт демонстрационный PDF после отправки |
| Остальные экраны | Результаты поиска, политика, согласие, оферта, страница 404 и UI-кит. Кнопка личного кабинета открывает окно с промокодом. Экраны загрузки и ошибки доступны в разделе состояний UI-кита |

## Скриншоты

В галерее 43 страницы и варианта выдачи сняты на каждой из шести ширин. Ещё 31 состояние показано на тех ширинах, где соответствующий элемент доступен. Всего 407 снимков. Галерея открывается прямо с диска и позволяет выбрать страницу и ширину. [Открыть галерею](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/index.html) · [Список снимков и диагностика](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/manifest.json)

| Ширина | Главная | Категория | Корзина |
| ---: | --- | --- | --- |
| 375 | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/home.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/catalog-paket-vpp.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/checkout.webp) |
| 768 | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/768/home.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/768/catalog-paket-vpp.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/768/checkout.webp) |
| 1024 | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/1024/home.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/1024/catalog-paket-vpp.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/1024/checkout.webp) |
| 1440 | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/1440/home.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/1440/catalog-paket-vpp.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/1440/checkout.webp) |
| 390 · база Figma | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/390/home.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/390/catalog-paket-vpp.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/390/checkout.webp) |
| 1920 | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/1920/home.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/1920/catalog-paket-vpp.webp) | [Снимок](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/1920/checkout.webp) |

## Figma и реализация

В исходнике 25 экранов на 390 и 1440 px и отдельная доска товарной графики. В попарном просмотре можно раскрыть любой из 25 экранов. Для каждой пары указан процент различающихся пикселей в первой видимой области. Этот процент учитывает в том числе разные цены, названия, статусы и содержимое корзины. [Сравнить экраны](docs/quality/figma.html) · [Токены и размеры](docs/design-tokens.md)

| Что сравниваем | Решение в демоверсии и причина |
| --- | --- |
| Шапка, боковая колонка, баннеры, первые секции, галерея и колонки оформления | Автоскейл рассчитан от фактических ширин 390 и 1440 px. Проверены 32 группы координат и размеров на шести типовых страницах. Максимальное расхождение среди измеренных величин — 1,41 px. Высота корзины и длина статьи зависят от данных. Для всей площади экранов допуск в 2 px не подтверждён. [Координаты с указанием измеренных осей](docs/quality/geometry.json) |
| Плитки и цены | В списках представлены варианты из каталога, с реальным фасовочным количеством и своей единицей продажи. Для прозрачного пакета 15 × 20 см с клапаном показаны 4,99 ₽ за штуку и 1 000 штук в упаковке. При расхождениях цены выбраны по правилу ТЗ. [Источники и исключения](docs/catalog-source.md) |
| Фотографии | На чистом рендере Figma отображаются размеры выбранного артикула. В галереях 106 вариантов есть дополнительные снимки завода. [Источники и сверка](docs/audit/product-media-iteration-01.md) |
| Товар, меню, корзина и чат | Страница товара имеет собственный URL, мобильный вид повторяет попап. На телефоне чат поднимается на высоту действующего нижнего бара. На широком экране полоса покупки появляется, когда основная кнопка уходит за границу окна. Количество и сумма в плавающей корзине меняются вместе с заказом. [Мобильный товар](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/390/product-paket-vpp.webp) · [Полоса покупки](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/1440/product-sticky.webp) |
| Оформление и выбор адреса | В макетах зафиксированы примеры заказов, в демоверсии суммы, способы оплаты, адрес и подсказки зависят от выбора покупателя. Для воспроизводимых снимков оформления в корзине три варианта. [Оплата по счёту](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/pickup-invoice.webp) · [Самовывоз](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/factory-card.webp) |
| Статьи | Написаны шесть самостоятельных текстов. Из примеров в статьях можно перейти к товарам каталога. Иллюстрации подобраны по теме, высота страницы зависит от длины текста. На узком экране содержание сворачивается. [Статья на телефоне](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/390/articles-kak-vybrat-razmer-puzyrchatogo-paketa.webp) |
| Цвета и движение | В обычном режиме сохранены Onest и фирменные цвета. Системные настройки повышенного контраста и уменьшенного движения меняют оформление для пользователей, которые их включили. [Токены](docs/design-tokens.md) |

## Что спроектировано для недостающих состояний

- На планшете каталог открывается через меню, у товаров три колонки, у статей две. Корзина на 768 px идёт в одну колонку с нижней кнопкой. На 1024 px итог стоит справа. [Товар на 768](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/768/product-paket-vpp.webp) · [Корзина на 768](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/768/checkout.webp) · [Корзина на 1024](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/tablet/1024/checkout.webp)
- Во время загрузки место контента занимают блоки его формы. Для пустой корзины, поиска без результата и фильтров без совпадений есть отдельные экраны с продолжением покупки. [Загрузка каталога](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/loading-catalog.webp) · [Загрузка корзины](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/loading-cart.webp) · [Пустая корзина](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/empty-cart.webp) · [Пустой поиск](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/empty-search.webp) · [Фильтры](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/no-products.webp)
- Для категории без ассортимента доступна заявка, для недоступного исполнения — состояние «Под заказ». При ошибке сервера можно повторить загрузку. Страница 404 предлагает поиск и каталог. Потеря сети вызывает уведомление. [Ожидание поступления](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/catalog-zip-pakety.webp) · [Товар под заказ](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/unavailable.webp) · [Ошибка](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/server-error.webp) · [404](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/404.webp)
- По завершении формы или оформления показывается результат отправки. Личный кабинет объясняет, как оформить заказ без регистрации и применить скидку. [Успех заявки](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/lead-success.webp) · [Квитанция](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/order-success.webp) · [Окно личного кабинета](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/375/account.webp)

## Данные для замены перед публичным запуском

| Данные | Что использовано для показа |
| --- | --- |
| Ассортимент и цены | 107 вариантов связаны с карточками завода. Четыре курьерских формата и два вида скотча помечены как демонстрационные. Остатки по складам, скидочные пороги, старые цены и порядок хитов заданы для показа. Нужна выгрузка 1С с номенклатурой, фасовкой, типами цен и складами. [Реестр источников](docs/catalog-source.md) |
| Расчёт заказного пакета | Формула учитывает площадь, плотность, клапан, цвет и тираж. Производству предстоит подтвердить коэффициенты и минимальную цену. [Формула](src/lib/pricing/calculator.ts) |
| Краснодар и ПВЗ | В демо указан адрес из ТЗ — ул. Сормовская, 204/2. Завод публикует другой — пос. Яблоновский, Шапсугское шоссе, 15. До запуска нужно подтвердить точку самовывоза. Бейджи рейтингов, ПВЗ и тарифов также требуют проверки. Без доменного ключа Яндекс Карт работают изображение из Figma, выбор адресов и маркеры. Внешний SDK с ключом для рабочего домена предстоит проверить. [Источники контактов и координат](docs/catalog-source.md) |
| Сертификаты, оптовый PDF и документы | Три PDF в карточках показывают механику скачивания. Нужны действующие сертификаты и утверждённые версии оптового каталога, оферты, согласия и политики. [Демонстрационные PDF](public/docs) |
| Заказы, ИНН, заявки и платёж | Для показа используются локальные ответы. Заказ получает номер, СБП показывает демонстрационный QR. Для приёма платежей нужны подтверждение наличия, расчёт итоговой суммы, провайдер и его серверное уведомление. Для заявок нужен согласованный канал доставки. [Сценарии оформления](docs/checkout-contract.md) · [Контракт бэкенда](docs/backend-contract.md) |

## Результаты проверки

Lighthouse запущен трижды на каждой из четырёх страниц для каждого размера. В таблице медиана каждой метрики. Мобильный профиль — 375 × 812 с эмуляцией устройства, профиль ПК — 1440 × 900. Для корзины сохранён один товар. [Медианы](docs/quality/lighthouse.json) · [Прогон 1](docs/quality/lighthouse-run-1.json) · [Прогон 2](docs/quality/lighthouse-run-2.json) · [Прогон 3](docs/quality/lighthouse-run-3.json)

| Экран | Страница | Performance | Accessibility | Best Practices | SEO | LCP, с | CLS |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 375 | Главная | 100 | 96 | 100 | 69 | 1,43 | 0,0011 |
| 375 | Категория | 100 | 97 | 92 | 69 | 1,28 | 0,0011 |
| 375 | Товар | 100 | 96 | 100 | 69 | 1,35 | 0,0088 |
| 375 | Корзина | 95 | 96 | 96 | 69 | 2,93 | 0,0015 |
| 1440 | Главная | 100 | 96 | 100 | 69 | 0,36 | 0 |
| 1440 | Категория | 100 | 97 | 96 | 69 | 0,37 | 0 |
| 1440 | Товар | 100 | 96 | 100 | 69 | 0,34 | 0,0036 |
| 1440 | Корзина | 100 | 96 | 96 | 69 | 0,65 | 0 |

- Production-сборка подготовила 52 статические страницы. Пройдены lint, typecheck, 23 модульных и 38 браузерных тестов для компьютера и телефона. Орфографическая проверка разобрала 2 607 различных русских слов. Docker Compose собрал Linux-образ и запустил контейнер под UID 1000. Все восемь проверочных запросов внутри контейнера получили HTTP 200. [Браузерные сценарии](docs/quality/e2e.json) · [Запуск контейнера](docs/quality/docker.txt)
- Проверены 209 уникальных внутренних ссылок, включая 113 прямых ссылок на варианты. На семи маршрутах при восьми ширинах от 320 до 1920 px горизонтального скролла не обнаружено. При съёмке проверены загрузка изображений и количество заголовков первого уровня. На пяти основных шаблонах дополнительно проверены короткие слова в конце строк и расстояния до края экрана. [Переходы](docs/quality/routes.json) · [Замеры браузера](docs/quality/browser.json) · [Проверка снимков](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/checks.json) · [Типографика](docs/quality/typography.txt)
- Axe проверил восемь типов страниц на 375 и 1440 px. Критических нарушений — 0. В обычной палитре есть замечания уровня serious к контрасту серых подписей и белого текста на фирменном голубом. Для выпуска нужно согласовать доступные оттенки с владельцем дизайна. [Отчёт axe с примерами элементов](docs/quality/axe.json)
- SEO в Lighthouse — 69 на всех четырёх страницах. В демонстрационной сборке по ТЗ включены `noindex, nofollow` и `Disallow: /`. Перепроверить цель SEO ≥ 90 можно на предназначенной для индексации сборке с её публичным доменом. [Фактические ответы robots.txt и метатег](docs/quality/routes.json)
- Мобильная корзина показала LCP 2,93 с при цели ниже 2,5 с. В сценарии с одной позицией крупнейший видимый элемент — статичная карта. На других трёх типах страниц медиана укладывается в цель. Полевой INP требует данных реальных посетителей. В локальных замерах с зарегистрированными событиями максимум составил 48 мс. [Лабораторные метрики](docs/quality/lighthouse.json) · [Браузерные события и вес ресурсов](docs/quality/browser.json)

Перед первым рабочим заказом нужно согласовать сведения в таблице выше и подключить постоянное хранение заказов, цены и остатки 1С, реальные службы доставки и платёжный сервис. Адаптеры переключаются через `DATA_SOURCE`. [Контракт и порядок подключения](docs/backend-contract.md)

## Фото и размеры после первой проверки

Дополнительные фотографии завода есть у 106 из 113 вариантов. У трёх размеров листа ВПП, двух рулонов для бассейна, возвратного курьерского пакета и коричневой ленты оставлены рендер и фактура материала. Причины, артикулы и исходные карточки перечислены в [отчёте по товарным фотографиям](docs/audit/product-media-iteration-01.md). У ручного стрейча 1,8 кг подтверждена намотка 217 м, для ручного 2 кг и машинного 15 кг завод длину не указал.
