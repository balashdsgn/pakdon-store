# Первое ревью магазина · 8 декабря 2026 года

[История этапов](docs/progress.md) · [Исходные страницы](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/index.html) · [Адаптив](docs/audit/responsive/) · [Сравнение с Figma](docs/audit/mobile/report.md) · [Компоненты](docs/audit/consistency.md)

## Мобильное ревью

| № | Статус | Изменение | Файл |
|---|---|---|---|
| М1 | Выполнено | Бургер раскрывается из кнопки и закрывается по Esc или выбору раздела. | [Header.tsx](src/components/layout/Header.tsx) |
| М2 | Выполнено | В пустом поиске меняются примеры запросов. | [SearchBox.tsx](src/components/layout/SearchBox.tsx) |
| М3 | Выполнено | При прокрутке верхняя строка шапки уступает место поиску. | [Header.tsx](src/components/layout/Header.tsx) |
| М4 | Выполнено | У картинки и текста баннера отдельные колонки. | [Hero.tsx](src/components/banners/Hero.tsx) |
| М5 | Выполнено | Две строки содержат 13 позиций, включая «Все». | [TileStrip.tsx](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/src/components/catalog/TileStrip.tsx) |
| М6 | Выполнено | Обе строки плиток прокручиваются вместе до края экрана. | [TileStrip.tsx](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/src/components/catalog/TileStrip.tsx) |
| М7 | Выполнено | Вложенная галерея отделяет жест по фото от прокрутки ленты. Видно начало следующей карточки. | [ProductCard.tsx](src/components/catalog/ProductCard.tsx) |
| М8 | Выполнено | Кнопка покупки сменяется счётчиком, удержание ускоряет повтор. | [Stepper.tsx](src/components/ui/Stepper.tsx) |
| М9 | Выполнено | Типографика, поля, радиусы и цвета собраны в токены. | [tokens.css](src/styles/tokens.css) |
| М10 | Выполнено | Полосы бургера превращаются в крестик. | [Header.tsx](src/components/layout/Header.tsx) |
| М11 | Выполнено | Телефоны заводов открываются в шторке с вызовом и копированием. | [Header.tsx](src/components/layout/Header.tsx) |
| М12 | Выполнено | Фото связывает карточку и товар. Возврат учитывает адрес списка и его прокрутку. | [product-navigation.ts](src/lib/product-navigation.ts) |
| М13 | С ограничениями | Заводские фотографии найдены для 106 вариантов. Для семи вариантов зафиксированы ограничения источника. | [product-media-iteration-01.md](docs/audit/product-media-iteration-01.md) |
| М14 | Выполнено | Чат виден в доке и отключён флагом. Помощь с подбором ведёт в форму. | [FloatingActions.tsx](src/components/layout/FloatingActions.tsx) |
| М15 | Выполнено | Крошки используют одну шкалу, длинный последний пункт сокращается многоточием. | [Breadcrumbs.tsx](src/components/ui/Breadcrumbs.tsx) |
| М16 | Выполнено | Фото ВПП занимает правую часть обложки в размере видимого предмета из Figma. Заголовок и характеристики помещаются рядом с ним. | [CategoryHero.tsx](src/components/catalog/CategoryHero.tsx) · [Размеры](docs/design-tokens.md) |
| М17 | Выполнено | Фильтры показывают единицы, доступные сочетания и число товаров. | [CategoryResults.tsx](src/components/catalog/CategoryResults.tsx) |
| М18 | Выполнено | Фасовка, масса и площадь зависят от артикула. | [product-media-iteration-01.md](docs/audit/product-media-iteration-01.md) |
| М19 | Выполнено | Поля используют плавающую подпись. | [Field.tsx](src/components/ui/Field.tsx) |
| М20 | Выполнено | Кольцо фокуса зависит от способа ввода. | [tokens.css](src/styles/tokens.css) |
| М21 | Выполнено | Корзина и чат собраны в один док. | [FloatingActions.tsx](src/components/layout/FloatingActions.tsx) |
| М22 | Выполнено | Два уведомления могут быть видны одновременно. | [Toast.tsx](src/components/ui/Toast.tsx) |
| М23 | Выполнено | Таймер отмены приостанавливается при взаимодействии. | [Toast.tsx](src/components/ui/Toast.tsx) |
| М24 | Выполнено | Галереи поддерживают горизонтальный жест. | [ProductGallery.tsx](src/components/product/ProductGallery.tsx) |
| М25 | Выполнено | Теги объясняют условия скидки. | [ProductView.tsx](src/components/product/ProductView.tsx) |
| М26 | Выполнено | Краткие характеристики и полное описание раскрываются на месте. | [ProductView.tsx](src/components/product/ProductView.tsx) |
| М27 | Выполнено | Сертификаты показаны как недоступные карточки. | [ProductView.tsx](src/components/product/ProductView.tsx) |
| М28 | Выполнено | Категория показывает всю выборку. | [CategoryResults.tsx](src/components/catalog/CategoryResults.tsx) |
| М29 | Сохранены фирменные контуры | У телефона, галочки и тегов свои контуры. У управляющих иконок три размера. Авторские пиктограммы категорий сохранены из Figma. | [showcase.tsx](src/app/dev/ui/showcase.tsx) |
| М30 | Выполнено | Изображение калькулятора сохраняет пропорции при вводе размеров. | [BagCalculator.tsx](src/components/calculator/BagCalculator.tsx) |
| М31 | Выполнено | Оптовые скидки на телефоне сгруппированы по категориям. | [page.tsx](src/app/wholesale/page.tsx) |
| М32 | Выполнено | Контролы ввода и выбора приведены к системе. | [Field.tsx](src/components/ui/Field.tsx) |
| М33 | Выполнено | Реквизиты заполняются по ИНН. Для карты и СБП показаны пояснения. | [PaymentFields.tsx](src/components/checkout/PaymentFields.tsx) |
| М34 | Выполнено | Переход к первому полю с ошибкой и повторная отправка сохраняют ввод. | [Checkout.tsx](src/components/checkout/Checkout.tsx) |
| М35 | Выполнено | Свайп удаляет строку. Отмена возвращает её на прежнее место. | [CartLineItem.tsx](src/components/checkout/CartLineItem.tsx) |
| М36 | Выполнено | Маска телефона и размер текста учитывают мобильную клавиатуру. | [Field.tsx](src/components/ui/Field.tsx) |
| М37 | Выполнено | Проверка шкалы и токенов включена в lint. | [tokens.css](src/styles/tokens.css) |
| М38 | Выполнено | Содержание показывает активный раздел и прогресс чтения. | [ArticleToc.tsx](src/components/editorial/ArticleToc.tsx) |
| М39 | Выполнено | Ленты тем и фильтров учитывают края экрана. | [ArticleToc.tsx](src/components/editorial/ArticleToc.tsx) |
| М40 | Выполнено | Добавлены состояния нажатия и короткие направленные переходы. | [product-navigation.ts](src/lib/product-navigation.ts) |
| М41 | Выполнено | Полноэкранный поиск учитывает видимую высоту над клавиатурой. | [SearchBox.tsx](src/components/layout/SearchBox.tsx) |
| М42 | Выполнено | Устройство и ограничения прежнего консультанта описаны отдельным первым коммитом. | [assistant-prototype.md](docs/assistant-prototype.md) |
| М43 | Выполнено | Двенадцать задач следующего этапа с приоритетами. | [backlog.md](docs/backlog.md) |
| М44 | Выполнено | Переход вглубь и возврат получили разные направления. | [product-navigation.ts](src/lib/product-navigation.ts) |
| М45 | Выполнено | Способы получения и оплаты меняют состояние с анимацией. | [CartLineItem.tsx](src/components/checkout/CartLineItem.tsx) |
| М46 | Выполнено | Одинаковые элементы собраны на витрине компонентов. | [showcase.tsx](src/app/dev/ui/showcase.tsx) |
| М47 | Выполнено | У плиток увеличена зона нажатия, надписи переносятся по словам. | [TileStrip.tsx](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/src/components/catalog/TileStrip.tsx) |
| М48 | Выполнено | Размерные линии зависят от подтверждённых параметров конкретного артикула. | [product-media-iteration-01.md](docs/audit/product-media-iteration-01.md) |
| М49 | Выполнено | Короткие названия сохраняют исполнение и размеры. Покупка выровнена по нижнему краю карточки. | [ProductCard.tsx](src/components/catalog/ProductCard.tsx) |
| М50 | Выполнено | Удержание доступно в карточке, строке корзины и нижнем баре. | [Stepper.tsx](src/components/ui/Stepper.tsx) |
| М51 | Выполнено | Проверены сдвиги при переходах и резервирование места под панели. | [product-navigation.ts](src/lib/product-navigation.ts) |
| М52 | Альтернатива по макету | Используются исходные изображения для вариантов клапана. | [BagCalculator.tsx](src/components/calculator/BagCalculator.tsx) |
| М53 | Выполнено | Дополнительные находки перечислены отдельно ниже. | [responsive](docs/audit/responsive) |

## Десктопное ревью

| № | Статус | Изменение | Файл |
|---|---|---|---|
| Д1 | Выполнено | Общие состояния наведения, нажатия, загрузки и недоступности. | [tokens.css](src/styles/tokens.css) |
| Д2 | Выполнено | Баннер использует общий компонент кнопки покупки. | [Hero.tsx](src/components/banners/Hero.tsx) |
| Д3 | Выполнено | Обновлены строки, получение и оплата в корзине. | [Checkout.tsx](src/components/checkout/Checkout.tsx) |
| Д4 | Выполнено | Наведение карточек и кнопок учитывает наличие мыши. | [tokens.css](src/styles/tokens.css) |
| Д5 | Выполнено | Промокод и характеристики раскрываются с анимацией. | [Field.tsx](src/components/ui/Field.tsx) |
| Д6 | Выполнено | Очистка оставляет фокус в поиске, цены вынесены в отдельную колонку. | [SearchBox.tsx](src/components/layout/SearchBox.tsx) |
| Д7 | Выполнено | Подсветка меню начинает движение по клику. | [Header.tsx](src/components/layout/Header.tsx) |
| Д8 | Выполнено | Клавиатурный фокус различим внутри пунктов и карточек. | [tokens.css](src/styles/tokens.css) |
| Д9 | Выполнено | Правила ввода, единиц и пересчёта калькулятора действуют на ПК. | [BagCalculator.tsx](src/components/calculator/BagCalculator.tsx) |
| Д10 | Выполнено | У ссылок, телефонов и крошек есть обратная связь при наведении. | [tokens.css](src/styles/tokens.css) |
| Д11 | Выполнено | Стрелки каруселей видны, на краю становятся недоступными. | [ProductCard.tsx](src/components/catalog/ProductCard.tsx) |
| Д12 | Выполнено | Сокращены шкалы типов, радиусов и теней. | [tokens.css](src/styles/tokens.css) |
| Д13 | Выполнено | Устранены боковые поля и скачок масштаба на границе 1200 px. | [responsive](docs/audit/responsive) |
| Д14 | Выполнено | Подвал и юридические ссылки выровнены по колонкам. | [Footer.tsx](src/components/layout/Footer.tsx) |
| Д15 | Выполнено | Содержание показывает текущий раздел, оставшееся время и прогресс. | [ArticleToc.tsx](src/components/editorial/ArticleToc.tsx) |
| Д16 | Выполнено | Фиксированные панели используют общую тень. | [tokens.css](src/styles/tokens.css) |
| Д17 | Выполнено | Категории прокручиваются стрелками и жестом. | [TileStrip.tsx](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/src/components/catalog/TileStrip.tsx) |
| Д18 | Выполнено | Фильтры открываются модальным окном и показывают число результатов. | [CategoryResults.tsx](src/components/catalog/CategoryResults.tsx) |
| Д19 | Выполнено | Поле количества поддерживает Enter, Esc и стрелки. | [Stepper.tsx](src/components/ui/Stepper.tsx) |
| Д20 | Выполнено | Полноэкранная галерея поддерживает клавиатуру и возврат фокуса. | [ProductGallery.tsx](src/components/product/ProductGallery.tsx) |
| Д21 | Выполнено | Фото прилипает под шапкой при достаточной высоте окна. | [ProductGallery.tsx](src/components/product/ProductGallery.tsx) |
| Д22 | Выполнено | Две колонки, четыре значения, затухающая следующая строка и текстовая кнопка раскрытия. | [ProductView.tsx](src/components/product/ProductView.tsx) |
| Д23 | Выполнено | Карточки плавно исчезают и занимают новые места при фильтрации. | [CategoryResults.tsx](src/components/catalog/CategoryResults.tsx) |
| Д24 | Выполнено | Витрина показывает две колонки размеров, состояния ввода, выбора и кнопок, иконки в трёх размерах. | [showcase.tsx](src/app/dev/ui/showcase.tsx) |

## Дополнительные находки мобильного ревью

| № | Что обнаружили при ревью | Статус и реализация |
|---|---|---|
| 1 | Icon.tsx: check рисует шеврон, phone рисует человечка | Исправлено. У телефона, галочки и трёх товарных бейджей отдельные контуры. [Icon.tsx](src/components/ui/Icon.tsx) |
| 2 | ProductView: мигание варианта по умолчанию при открытии | Исправлено. Вариант выбирается на сервере из URL. Тест без JavaScript проверяет название и обе размерные подписи. [page.tsx](src/app/product/[slug]/page.tsx) |
| 3 | Все ссылки с prefetch={false} | Исправлено. У ссылок каталога работает штатная предзагрузка Next. При нажатии карточка дополнительно запрашивает страницу товара. [ProductCard.tsx](src/components/catalog/ProductCard.tsx) |
| 4 | Header: setState на каждое событие скролла | Исправлено. Пассивный обработчик планирует один кадр. Вид шапки меняется через атрибут документа. [useScrollDirection.ts](src/components/layout/useScrollDirection.ts) |
| 5 | CartLineItem: getComputedStyle на каждом touchmove, setState на каждом кадре | Исправлено. Ширины снимаются в начале жеста. Во время движения обновляется CSS-переменная в одном кадре. [CartLineItem.tsx](src/components/checkout/CartLineItem.tsx) |
| 6 | CartLineItem: в степпере корзины единица жёстко «уп.» | Исправлено. Единица из артикула передаётся в товарную карточку, строку заказа и степпер. [pack.ts](src/lib/format/pack.ts) |
| 7 | Тост-регион хранит одно сообщение, новое затирает старое | Исправлено. Очередь сохраняет два видимых уведомления и продлевает одинаковые сообщения. [Toast.tsx](src/components/ui/Toast.tsx) |
| 8 | Два разных компонента выбора | Исправлено. Общее поле открывает список на ПК и панель на телефоне. [SelectField.tsx](src/components/ui/SelectField.tsx) |
| 9 | Overlay возвращает фокус на триггер и на тач-устройствах показывает кольцо фокуса | Исправлено. Возврат фокуса сохраняется. Обводка включается при работе с клавиатуры. [InteractionModality.tsx](src/components/ui/InteractionModality.tsx) |
| 10 | Фильтр-шторка: кнопки «Показать»/«Сбросить» не прилипают к низу, на коротких экранах уходят за край | Исправлено. Кнопки применения и сброса закреплены у нижней границы панели. [CategoryResults.tsx](src/components/catalog/CategoryResults.tsx) |
| 11 | Поиск: в подсказках не учитывается раскладка | Исправлено. При пустом ответе повторный поиск учитывает другую раскладку. Проверен запрос «gfrtn». [search.ts](src/lib/api/search.ts) |
| 12 | Поиск: тап по подсказке-статье не закрывает слой поиска до навигации | Исправлено. Результаты по типам используют один обработчик закрытия и перехода. [SearchBox.tsx](src/components/layout/SearchBox.tsx) |
| 13 | Баннеры: кнопки «Узнать условия» в слайдах карусели доступны с клавиатуры, когда слайд не виден | Исправлено. Неактивные слайды получают inert. Их ссылки и кнопки пропускаются клавишей Tab. [Hero.tsx](src/components/banners/Hero.tsx) |
| 14 | Карусели: точки галереи в карточке не синхронизированы со свайпом и неинтерактивны | Исправлено. Кнопки выбора фото управляют Embla. Выбранная фотография отмечается при клике и свайпе. [ProductCard.tsx](src/components/catalog/ProductCard.tsx) |
| 15 | Калькулятор: картинка искажается масштабированием | Исправлено. Пропорции исходного фото остаются постоянными. Меняются подписи и исполнение клапана. [BagIllustration.tsx](src/components/calculator/BagIllustration.tsx) |
| 16 | Статьи: нативный маркер <details> | Исправлено. Мобильное содержание открывается собственной кнопкой. Бейдж каждой статьи берёт её тему. [ArticleToc.tsx](src/components/editorial/ArticleToc.tsx) |
| 17 | Корзина: «Отменить» возвращает товар в конец списка | Исправлено. «Отменить» возвращает удалённый артикул на сохранённое место. [CartLineItem.tsx](src/components/checkout/CartLineItem.tsx) |
| 18 | Корзина: панель «Оформить заказ» висит над клавиатурой | Исправлено. Страница измеряет visualViewport и скрывает нижнюю панель, когда открыта виртуальная клавиатура. [Checkout.tsx](src/components/checkout/Checkout.tsx) |
| 19 | Корзина: после неудачной отправки фокус уходит в начало документа | Исправлено. После сетевой ошибки форма сохраняет значения. Действие в уведомлении возвращает к полю или повтору. [Checkout.tsx](src/components/checkout/Checkout.tsx) |
| 20 | Футер на мобильном: проверь, что последние ссылки не перекрываются доком | Исправлено. Для фирменного знака зарезервировано место. Юридические ссылки заканчиваются выше нижней зоны дока. [Footer.tsx](src/components/layout/Footer.tsx) |
| 21 | globals.css: letter-spacing: -0.02em для всего body, включая поля ввода, | Исправлено. Для текста полей и мелких служебных подписей задан обычный трекинг. [ui.css](src/styles/ui.css) |
| 22 | Карточки: onTouchStart/onTouchEnd на фото без passive | Исправлено. Вложенный Embla обрабатывает свайп по фото. Перетаскивание названия сдвигает внешнюю ленту. [ProductCard.tsx](src/components/catalog/ProductCard.tsx) |
| 23 | Шторка телефонов, меню, поиск, фильтры одновременно | Исправлено. Телефоны и поиск закрывают меню перед открытием своей панели. В тесте поиск получает фокус и принимает первый ввод. [Header.tsx](src/components/layout/Header.tsx) |

## Дополнительные находки десктопного ревью

| № | Что обнаружили при ревью | Статус и реализация |
|---|---|---|
| 1 | Скачок масштаба 1199/1200 и мелкий текст на 1200–1280 | Исправлено. Изменение корневого шрифта при 1199 → 1200 px укладывается в допуск 10%. [scale.css](src/styles/scale.css) |
| 2 | Потолок масштаба и поля на больших мониторах | Исправлено. Сетка заполняет экраны 2560, 3440 и 3840 px. [geometry.json](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/geometry.json) |
| 3 | Мигание неактивной кнопки «Добавить в корзину» до гидратации | Исправлено. До гидратации кнопка покупки выглядит активной. После добавления её место занимает степпер. [AddToCart.tsx](src/components/catalog/AddToCart.tsx) |
| 4 | Пустая область под фото товара | Исправлено. Галерея прилипает вместе с миниатюрами, когда помещается в доступную высоту. [product.css](src/styles/product.css) |
| 5 | Стрелки каруселей скрыты до наведения | Исправлено. Стрелки видны без наведения, а край ленты обозначен через aria-disabled. [ProductRail.tsx](src/components/catalog/ProductRail.tsx) |
| 6 | Подсказки поиска: цены не выровнены, нет кнопки очистки | Исправлено. У цены своя колонка. Очистка оставляет курсор в поле поиска. [SearchBox.tsx](src/components/layout/SearchBox.tsx) |
| 7 | Двойная рамка фокуса у нативных select в фильтрах | Исправлено. У поля выбора одна рамка фокуса и доступное имя с текущим значением. [SelectField.tsx](src/components/ui/SelectField.tsx) |
| 8 | Кольцо фокуса пунктов меню выходит за плашку | Исправлено. Клавиатурный контур пунктов меню расположен внутри плашки. [ui.css](src/styles/ui.css) |
| 9 | Фильтры перекрывают карточки и не закрываются по клику вне | Исправлено. Модальные фильтры блокируют фон и закрываются снаружи, по Escape и при применении. [CategoryResults.tsx](src/components/catalog/CategoryResults.tsx) |
| 10 | Начертания 400 и 650 при подключённых 500/600/700 | Исправлено. Компоненты используют 500 и 600. Исходный файл Onest Bold сохранён из-за его использования в макетах заказа. [tokens.css](src/styles/tokens.css) |
| 11 | Карточки в каруселях выравниваются по высоте с разными названиями | Исправлено. У карточек в ряду общая высота. Названия переносятся, покупка прижата к низу. [shop.css](src/styles/shop.css) |
| 12 | В шапке на 1200 сумма корзины вида «188 000 ₽» | Исправлено. Сумме выделена колонка. Неразрывные пробелы и nowrap сохраняют число и знак рубля на одной строке. [layout.css](src/styles/layout.css) |
| 13 | Лайтбокс открывается без связи с исходным фото | Исправлено. Активное фото и лайтбокс обмениваются именем во время раскрытия. После Escape фокус возвращается к фото. [ProductGallery.tsx](src/components/product/ProductGallery.tsx) |
| 14 | Sidebar прилипает, но на низких экранах | Исправлено. Высота бокового меню ограничена окном. Телефоны доступны внутри прокручиваемого меню. [layout.css](src/styles/layout.css) |
| 15 | Модалка «Адрес завода» и другие: заголовок и крестик | Исправлено. Окна используют общий заголовок и кнопку закрытия, включая панель адреса завода. [Overlay.tsx](src/components/ui/Overlay.tsx) |
| 16 | Хлебные крошки без hover | Исправлено. Крошки используют одну шкалу, показывают наведение и сокращают длинный последний пункт. [Breadcrumbs.tsx](src/components/ui/Breadcrumbs.tsx) |

## Проверки и материалы

| Что открыть | Материалы |
|---|---|
| Все маршруты и состояния | [Исходные скриншоты](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/before/index.html) · [Итоговые по ширинам](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/responsive/index.html) · [До и после на 390, 1024 и 1440 px](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/index.html) |
| Сверка с Figma | [Мобильные фреймы](docs/audit/mobile/report.md) · [Десктопные фреймы](docs/audit/desktop/report.md) · [Координаты блоков](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/figma/block-geometry.json) |
| Фото на обложке категории ВПП | [Две пары с Figma и измерения границ изображения](docs/audit/after/category-illustration.md) |
| Витрина и контролы | [Телефон](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/responsive/390/ui.webp) · [ПК](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/responsive/1440/ui.webp) · [Таблица компонентов](docs/audit/consistency.md) |
| Анимации на телефоне | [Меню](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/mobile/video/menu.mp4) · [Поиск](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/mobile/video/search.mp4) · [Покупка и удержание](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/mobile/video/add-repeat.mp4) · [Удаление и отмена](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/mobile/video/swipe-undo.mp4) · [Переход в товар и назад](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/mobile/video/product-transition.mp4) · [Оплата](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/mobile/video/payment.mp4) · [ИНН](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/mobile/video/inn.mp4) |
| Анимации на ПК | [Наведение и нажатие](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/desktop/video/hover-press.mp4) · [Плашка меню](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/desktop/video/navigation.mp4) · [Фильтры](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/desktop/video/filters.mp4) · [Лайтбокс](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/desktop/video/lightbox.mp4) · [Содержание](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/desktop/video/article.mp4) |

## Отличия от статичного макета

- Мобильная шапка закреплена на страницах товара и заказа по М‑2.1. В товарном фрейме Figma фотография начинается сразу под верхним краем. В сборке перед ней видна шапка. На ПК верхняя полоса товара появляется при прокрутке, когда основная покупка уходит за шапку. [Сравнение товара](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/mobile/pairs/390-41185.webp)
- Ленты занимают всю ширину телефона. Край следующей товарной карточки виден по М‑5.2. Категории стали длиннее, поскольку теперь выводят все варианты. Цены, фасовки и число фотографий взяты из каталога завода. В платёжном блоке есть пояснения, поля и состояния из М‑9. [Сравнения категорий и заказа](docs/audit/after/changes.md)
- На ширине 390 px правая колонка адаптивной обложки вместила рисунок ВПП шириной 159,19 px. В макете он занимает 162 px. На ширине 1440 px разница по размеру и положению предмета укладывается в 1 px. [Измерения иллюстрации](docs/audit/after/category-illustration.md)
- Белый текст на голубом Figma `#00A0E3` даёт 2,94∶1. Для небольших надписей на интерактивных элементах выбран уже используемый в палитре `#087CAE`, контраст с белым составляет 4,66∶1. Баннеры и иллюстрации сохраняют фирменный голубой. Для графики категорий сохранены исходные фирменные силуэты. [Токены](src/styles/tokens.css)
- Для калькулятора использована фронтальная фотография Figma. Из неё получены два прозрачных WebP одинакового размера. У изображения без клапана убрана верхняя часть. Корпус и свет в обоих состояниях совпадают. [С клапаном](public/images/calculator/with-flap.webp) · [Без клапана](public/images/calculator/without-flap.webp)
- Вариант товара вычисляется из URL на сервере. Поэтому при прямой ссылке правильные цена, размер и изображения доступны до запуска JavaScript. На внутреннем переходе карточка передаёт выбранное фото. Системная кнопка «Назад» использует анимацию браузера, стрелка самого магазина поддерживает обратный морфинг. [Проверки товара](tests/e2e/product-detail.spec.ts)
- Семь вариантов сохранили рендер и фактуру материала без дополнительного снимка завода. Это листы `PAD-SHEET-30x30`, `PAD-SHEET-40x40`, `PAD-SHEET-50x50`, рулоны `PAD-D380-1.5x25` и `PAD-D300-1.2x50`, пакет `PAD-KUR-245x385-60` и коричневый скотч `PAD-TAPE-48x66-43-BROWN`. Для каждого указана причина. [Сверка с заводом](docs/audit/product-media-iteration-01.md)
- ИИ-консультант исследован в штатном тестовом режиме. Подключение ассистента, реальные платежи и интеграция с 1С вынесены за границы демоверсии. [Прототип](docs/assistant-prototype.md) · [Отложенные работы](docs/backlog.md)

## Результаты приёмки

Все 12 этапов прошли ESLint, TypeScript, Vitest, production-сборку и Playwright. В последнем прогоне прошли 36 модульных тестов и 165 браузерных сценариев. Ещё 51 сочетание сценария с профилем пропущено по условиям устройства и браузера. Например, тест масштабирования iPhone выполняется в мобильном WebKit. [Проверки по этапам](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/checks.json) · [Четыре профиля и версии браузеров](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/environment.json)

Сохранены 129 исходных и 602 итоговых скриншотов для 43 маршрутов и состояний. Дополнительно сняты 70 экранов загрузки и ошибки. Ширины от 320 до 3840 px включают все пять размеров заказчика. По 25 фреймам сохранены отдельные пары с макетом. На 66 из 163 привязок координаты и размеры совпали в пределах 2 px по всем проверяемым осям. До правок таких привязок было 67. Полные высоты страниц каталога, статьи и заказа зависят от состава товаров, текста и состояния оформления. [Постраничное сравнение](docs/audit/after/changes.md) · [Перечень файлов с контрольными суммами](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/verification.json)

В 304 замерах на 16 ширинах не найдено горизонтального переполнения документа, обрезанных товарных названий или пересечений текста и иллюстрации. При переходе с 1199 на 1200 px корневой размер изменился на 5,1%. На 2560, 3440 и 3840 px сетка занимает ширину окна. В восьми замерах загрузки и переходов максимальный CLS составил 0, допуск — менее 0,02. [Геометрия](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/geometry.json) · [Переходы](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/cls.json)

В 96 проверках axe обнаружено критических нарушений — 0, серьёзных — 0, умеренных — 0. Для клавиатуры выполнено 129 обходов и 5726 остановок фокуса. Отмеченных фокусов с отсутствием видимой рамки, её обрезанием или уходом за пределы окна — 0. [Страницы](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/axe.json) · [Состояния](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/axe-states.json) · [Клавиатура](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/keyboard.json)

Проверка телефона проходила в профилях Pixel 7 и iPhone 13. Нативный жест передаётся через Chromium DevTools Protocol, WebKit проверяет действия указателя и касания через Playwright. Физические телефоны в этой приёмке не участвовали.

### Lighthouse

В таблице медианы трёх последовательных запусков для каждой страницы и профиля. Корзина заполнена тремя строками. SEO оценивался с закрытой индексацией демо. [Мобильные замеры](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/lighthouse/median.json) · [Десктопные замеры](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/lighthouse-desktop/median.json)

| Экран | Страница | Performance | Accessibility | Best Practices | SEO | LCP, с | CLS |
|---|---|---:|---:|---:|---:|---:|---:|
| Телефон | Главная | 100 | 96 | 100 | 69 | 1,28 | 0 |
| Телефон | Категория | 100 | 97 | 96 | 69 | 1,28 | 0 |
| Телефон | Товар | 100 | 96 | 100 | 69 | 1,43 | 0,0038 |
| Телефон | Корзина | 93 | 100 | 96 | 69 | 3,18 | 0,0043 |
| ПК | Главная | 100 | 96 | 100 | 69 | 0,39 | 0 |
| ПК | Категория | 100 | 97 | 96 | 69 | 0,32 | 0 |
| ПК | Товар | 100 | 96 | 100 | 69 | 0,36 | 0 |
| ПК | Корзина | 100 | 100 | 96 | 69 | 0,79 | 0 |

На постоянном демонстрационном адресе главная отдаёт `X-Robots-Tag: noindex, nofollow`. На всех 47 проверенных адресах локальной сборки действует `noindex`. В обоих вариантах `robots.txt` закрывает обход всего сайта. Оценка SEO учитывает этот запрет. Lighthouse также отметил размер некоторых областей нажатия на главной, категории и товаре. [Проверка индексации](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/indexing.json) · [Замечания Lighthouse](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/audit/after/lighthouse/runs.json)
