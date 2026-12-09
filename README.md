# Интернет-магазин «ПолиАэрПак-Дон»

Клиентская демоверсия по макетам Figma. Можно выбирать упаковку по размеру и материалу, рассчитать свой пакет, собрать корзину и пройти оформление. Заказы, промокоды и оплата работают в демонстрационном режиме. Сайт по умолчанию закрыт от индексации.

Адрес клиентского стенда приведён ниже. После развёртывания этой сборки для просмотра потребуются выданные владельцем логин и пароль. [Открыть магазин](https://pakdon.balash-design.ru/)

## Запуск

Для разработки нужны Node.js 24 LTS и pnpm 11.25.0. Сборка также декларирует поддержку Node.js от 22.13. Проверен Node.js 24. При необходимости установите менеджер пакетов командой `npm install --global pnpm@11.25.0`.

```sh
cp .env.example .env.local
pnpm install --frozen-lockfile
pnpm dev
```

Откройте [магазин на порту 3000](http://localhost:3000). Для показа локальной production-сборки соберите и запустите приложение.

```sh
pnpm build
DEMO_LOCAL_PREVIEW=true pnpm start
```

`pnpm start` запускает standalone-сервер с локальными изображениями и статикой. Порт задаётся переменной `PORT`, интерфейс прослушивания — `DEMO_HOST`. Например, `PORT=4369 pnpm start` открывает сайт на этом компьютере по адресу [127.0.0.1:4369](http://127.0.0.1:4369).

## Docker

Для локального просмотра по HTTP на этом компьютере запустите `DEMO_LOCAL_PREVIEW=true docker compose up --build -d` и откройте [локальную демоверсию](http://localhost:3000). Статус показывает `docker compose ps`, журнал — `docker compose logs -f storefront`, остановка — `docker compose down`. Для другого порта задайте `DEMO_PORT` в файле `.env` для Compose. Внутренний процесс контейнера работает от пользователя `node`.

Для показа на VPS задайте в окружении контейнера `DEMO_BASIC_AUTH` в формате `логин:пароль`, оставьте `DEMO_LOCAL_PREVIEW=false`, направьте домен на сервер, задайте публичный HTTPS-адрес в `NEXT_PUBLIC_SITE_URL` в `.env` и пересоберите контейнер. Caddy или Nginx принимает HTTPS и проксирует запросы к `127.0.0.1:3000`. Для Caddy достаточно настройки ниже с вашим доменом. Для Nginx настройте сертификат и передавайте `Host`, `X-Forwarded-Proto`, `X-Forwarded-For`. При закрытом показе ограничьте доступ на прокси. Запрет индексации сам по себе даёт доступ любому, кто знает URL.

```caddyfile
demo.example.org {
    header X-Robots-Tag "noindex, nofollow"
    reverse_proxy 127.0.0.1:3000
}
```

Демо на Timeweb запущено через Docker Compose в `/opt/pakdon-store`. Caddy обслуживает HTTPS и добавляет заголовок `X-Robots-Tag: noindex, nofollow` для страниц и файлов. В сборке установлены `NEXT_PUBLIC_SITE_URL=https://pakdon.balash-design.ru`, `NEXT_PUBLIC_DEMO=true` и `DATA_SOURCE=mock`. [Результаты проверки публичного адреса](docs/quality/public-deployment.json)

Если на сервере развёрнут Git-репозиторий с исходниками, выполните команды из его корня.

```sh
git pull --ff-only
docker compose up -d --build
docker compose exec -T storefront node scripts/warm-images.mjs http://127.0.0.1:3000
```

На этом сервере в `/opt/pakdon-store` хранится Compose с готовым образом. После обновления образа выполните последнюю команду в этой папке. Скрипт обходит sitemap, каталог и корзину, запрашивает варианты AVIF и WebP и одновременно держит до двух запросов. Именованный том `next-cache` сохраняет результат между пересозданиями контейнера. Кэш изображений действует 30 дней. При замене фотографии используйте новое имя файла и обновите ссылку. Для локальной проверки скелетонов можно включить `MOCK_LATENCY=true`.

На публичном демо Timeweb контейнер магазина ограничен 480 МиБ. Для прогрева из `/opt/pakdon-store` запустите клиент отдельно. Он использует образ работающей сборки, подключается к магазину по внутреннему адресу и выводит число успешных запросов и попаданий в кэш.

```sh
storefront=$(docker compose ps -q storefront)
store_image=$(docker inspect --format '{{.Image}}' "$storefront")
docker run --rm --init --network "container:$storefront" \
  --cpus 0.20 --memory 150m --memory-swap 150m --pids-limit 50 \
  --cap-drop ALL --security-opt no-new-privileges:true \
  --env NODE_OPTIONS=--max-old-space-size=64 "$store_image" \
  node scripts/warm-images.mjs http://127.0.0.1:3000
```

На другом Node-хостинге установите зависимости, выполните `pnpm build`, затем запустите `DEMO_HOST=0.0.0.0 pnpm start` с портом платформы. Для развёртывания из артефакта скопируйте `.next/standalone`, `.next/static`, `public` и `scripts/warm-images.mjs` по схеме в Dockerfile.

## Переменные

| Переменная | Значение для показа |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Абсолютный адрес для canonical, Open Graph и sitemap. По умолчанию `http://localhost:3000` |
| `NEXT_PUBLIC_DEMO` | `true` добавляет noindex, nofollow и закрывает обход в robots.txt |
| `DATA_SOURCE` | `mock` читает локальный каталог. `http` переключает серверные адаптеры |
| `MOCK_LATENCY` | `true` включает задержку ответов мока, чтобы проверить загрузку |
| `NEXT_PUBLIC_YANDEX_MAPS_API_KEY` | Необязательный публичный доменный ключ JS API v3. Без ключа доступны адреса, маркеры и карта из макета |
| `API_BASE_URL` | Внутренний базовый URL будущего бэкенда. Для демонстрации можно оставить пустым |

Для переключения на HTTP задайте `DATA_SOURCE=http` и доступный `API_BASE_URL` **при сборке и запуске**, затем пересоберите приложение. Генератор статических страниц читает ассортимент на этапе сборки. Секреты и токены не передавайте через `NEXT_PUBLIC_*` или в адресе API. [Контракт бэкенда](docs/backend-contract.md)

## Сценарий показа

1. На главной откройте «Пакеты ВПП», выберите «Белый крафт». Откройте карточку и смените размер. Ссылка сохраняет вариант.
2. Добавьте упаковку в корзину, поменяйте количество и примените `PAK10`. На телефоне проведите строку влево, удалите и нажмите «Отменить».
3. Выберите самовывоз и наличные или ПВЗ и СБП. При выборе счёта введите демонстрационный ИНН `6122017154`. Используйте вымышленные контакты. По кнопке оформления открывается демонстрационная квитанция.
4. В калькуляторе задайте размеры и тираж. Заказной пакет появится отдельной строкой. На главной «Узнать условия» открывает заявку, а в оптовом разделе после её отправки становится доступен PDF.

## Проверки и исходные материалы

| Команда | Что проверяет |
| --- | --- |
| `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm spellcheck` | ESLint, TypeScript, unit-тесты и орфографию интерфейса и статей |
| `pnpm exec playwright install chromium` | Установка браузера для приёмки |
| `TEST_URL=http://127.0.0.1:4369 pnpm test:e2e` | Покупку, состояния корзины, доставку, оплату, формы и навигацию |
| `TEST_URL=http://127.0.0.1:4369 pnpm test:visual` | Снимки страниц и состояний в `docs/screenshots` |
| `node scripts/figma-compare.mjs`, `node scripts/quality.mjs axe` | Сверку снимков с Figma и проверку доступности на порту 4369 |
| `pnpm exec next analyze --output` | Граф клиентских и серверных бандлов в `.next/diagnostics/analyze` |
| `pnpm import:pakdon` | Обновление каталога с сайта завода. После импорта проверьте отличия в Git |

Для повторения замеров Lighthouse оставьте production-сборку на порту 4369. Каждая команда ниже запускает проверку главной, категории, товара и заполненной корзины на телефоне и компьютере. Последняя команда рассчитывает медианы.

```sh
LH_ROUND=1 node scripts/quality.mjs lighthouse
LH_ROUND=2 node scripts/quality.mjs lighthouse
LH_ROUND=3 node scripts/quality.mjs lighthouse
node scripts/lighthouse-median.mjs
```

Исходное поручение и решения по спорным местам собраны рядом с результатами. [ТЗ](TZ_Codex_Poliaerpak.md) · [Ревью](REVIEW.md) · [Скриншоты](https://github.com/balashdsgn/pakdon-store/blob/27b987bacac7e8e0c430a1a89d22c1388dfaacdb/docs/screenshots/index.html) · [Карта Figma](docs/figma-map.md) · [Ассортимент](docs/catalog-source.md) · [Этапы](docs/progress.md)
