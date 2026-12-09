# Шапка, меню и просмотр фотографий

Замеры и кадры сняты в Chromium при ширине 390 и 1440 px. Для покадровой записи браузер замедлял анимации до 15% от обычной скорости. В подписях указаны миллисекунды обычной анимации.

| Пункт | 390 px | 1440 px |
|---|---|---|
| 1. Поиск при возвратной прокрутке с 280 до 160 px | [До](before/01-search-390.jpg) · [После](after/01-search-390.jpg) | [До](before/01-search-1440.jpg) · [После](after/01-search-1440.jpg) |
| 2. Меню | [До](before/02-menu-390.jpg) · [После](after/02-menu-390.jpg) | [До](before/02-menu-1440.jpg) · [После](after/02-menu-1440.jpg) |
| 9. Полноэкранное фото | [До](before/09-photo-390.jpg) · [После](after/09-photo-390.jpg) | [До](before/09-photo-1440.jpg) · [После](after/09-photo-1440.jpg) |

## Прокрутка

При прокрутке от 0 до 24 px верхний край поля поиска переместился с 53 до 29 px. На глубине 280 px он дошёл до верхнего края окна и остался там при возврате до 160 px. На глубине 20 px поле оказалось в 33 px от верха. Исходная версия при возврате до 160 px уже показывала всю шапку. [Замеры до](before/motion/timings-390.json) · [Замеры после](after/motion/timings-390.json)

## Раскрытие меню и фотографии

На телефоне белая поверхность шапки вырастает с 119 до 647 px. Первые 275 мс пункты меню скрыты. На компьютере меню постоянно видно слева.

Фото в первые 115 мс остаётся прозрачным, пока темнеет подложка. На 155-й миллисекунде непрозрачность фото составляет около 0,67, к 330-й миллисекунде оно полностью видно. При закрытии фото уже исчезло к 155-й миллисекунде, тогда подложка ещё видна. [Замеры на телефоне](after/motion/timings-390.json) · [Замеры на компьютере](after/motion/timings-1440.json)

| Ширина | Серия | До, мс | После, мс |
|---|---|---|---|
| 390 px | Открытие меню | [0](before/motion/02-menu-open-390-000.jpg) · [65](before/motion/02-menu-open-390-065.jpg) · [160](before/motion/02-menu-open-390-160.jpg) · [275](before/motion/02-menu-open-390-275.jpg) · [385](before/motion/02-menu-open-390-385.jpg) · [650](before/motion/02-menu-open-390-650.jpg) | [0](after/motion/02-menu-open-390-000.jpg) · [65](after/motion/02-menu-open-390-065.jpg) · [160](after/motion/02-menu-open-390-160.jpg) · [275](after/motion/02-menu-open-390-275.jpg) · [385](after/motion/02-menu-open-390-385.jpg) · [650](after/motion/02-menu-open-390-650.jpg) |
| 390 px | Закрытие меню | [0](before/motion/02-menu-close-390-000.jpg) · [60](before/motion/02-menu-close-390-060.jpg) · [120](before/motion/02-menu-close-390-120.jpg) · [190](before/motion/02-menu-close-390-190.jpg) · [300](before/motion/02-menu-close-390-300.jpg) · [480](before/motion/02-menu-close-390-480.jpg) | [0](after/motion/02-menu-close-390-000.jpg) · [60](after/motion/02-menu-close-390-060.jpg) · [120](after/motion/02-menu-close-390-120.jpg) · [190](after/motion/02-menu-close-390-190.jpg) · [300](after/motion/02-menu-close-390-300.jpg) · [480](after/motion/02-menu-close-390-480.jpg) |
| 390 px | Открытие фото | [0](before/motion/09-photo-open-390-000.jpg) · [55](before/motion/09-photo-open-390-055.jpg) · [115](before/motion/09-photo-open-390-115.jpg) · [155](before/motion/09-photo-open-390-155.jpg) · [220](before/motion/09-photo-open-390-220.jpg) · [330](before/motion/09-photo-open-390-330.jpg) | [0](after/motion/09-photo-open-390-000.jpg) · [55](after/motion/09-photo-open-390-055.jpg) · [115](after/motion/09-photo-open-390-115.jpg) · [155](after/motion/09-photo-open-390-155.jpg) · [220](after/motion/09-photo-open-390-220.jpg) · [330](after/motion/09-photo-open-390-330.jpg) |
| 390 px | Закрытие фото | [0](before/motion/09-photo-close-390-000.jpg) · [55](before/motion/09-photo-close-390-055.jpg) · [115](before/motion/09-photo-close-390-115.jpg) · [155](before/motion/09-photo-close-390-155.jpg) · [200](before/motion/09-photo-close-390-200.jpg) · [270](before/motion/09-photo-close-390-270.jpg) | [0](after/motion/09-photo-close-390-000.jpg) · [55](after/motion/09-photo-close-390-055.jpg) · [115](after/motion/09-photo-close-390-115.jpg) · [155](after/motion/09-photo-close-390-155.jpg) · [200](after/motion/09-photo-close-390-200.jpg) · [270](after/motion/09-photo-close-390-270.jpg) |
| 1440 px | Открытие фото | [0](before/motion/09-photo-open-1440-000.jpg) · [55](before/motion/09-photo-open-1440-055.jpg) · [115](before/motion/09-photo-open-1440-115.jpg) · [155](before/motion/09-photo-open-1440-155.jpg) · [220](before/motion/09-photo-open-1440-220.jpg) · [330](before/motion/09-photo-open-1440-330.jpg) | [0](after/motion/09-photo-open-1440-000.jpg) · [55](after/motion/09-photo-open-1440-055.jpg) · [115](after/motion/09-photo-open-1440-115.jpg) · [155](after/motion/09-photo-open-1440-155.jpg) · [220](after/motion/09-photo-open-1440-220.jpg) · [330](after/motion/09-photo-open-1440-330.jpg) |
| 1440 px | Закрытие фото | [0](before/motion/09-photo-close-1440-000.jpg) · [55](before/motion/09-photo-close-1440-055.jpg) · [115](before/motion/09-photo-close-1440-115.jpg) · [155](before/motion/09-photo-close-1440-155.jpg) · [200](before/motion/09-photo-close-1440-200.jpg) · [270](before/motion/09-photo-close-1440-270.jpg) | [0](after/motion/09-photo-close-1440-000.jpg) · [55](after/motion/09-photo-close-1440-055.jpg) · [115](after/motion/09-photo-close-1440-115.jpg) · [155](after/motion/09-photo-close-1440-155.jpg) · [200](after/motion/09-photo-close-1440-200.jpg) · [270](after/motion/09-photo-close-1440-270.jpg) |
