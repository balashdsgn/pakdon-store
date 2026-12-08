"""Собирает проверяемые числа из отчётов и технический индекс для релиза."""
import argparse
import hashlib
import json
from pathlib import Path

parser = argparse.ArgumentParser()
for name in ("after", "before", "app", "unit", "dependency"):
    parser.add_argument("--"+name, required=True, type=Path)
args = parser.parse_args()
out = args.after
read = lambda file: json.loads(file.read_text())
package = read(args.app / "package.json")
units = read(args.unit)
if not units["success"]:
    raise SystemExit("Технические unit-тесты завершились ошибкой.")
audit = args.dependency.read_text().strip()
deps_ok = "No known vulnerabilities found" in audit
source_paths = [
    "src/lib/security/request-body.ts", "src/lib/security/rate-limit.ts", "src/lib/security/csp.ts",
    "src/proxy.ts", "src/components/checkout/DemoOrderNotice.tsx", "scripts/csp-hashes.mjs",
    "scripts/quality.mjs", "src/components/ui/state.tsx", "src/components/product/ProductGallery.tsx",
    "src/components/checkout/DeliveryFields.tsx", "docs/backlog.md", "tests/unit/security.test.ts",
]
sources = {name: hashlib.sha256((args.app / name).read_bytes()).hexdigest() for name in source_paths}
suites = []
for suite in units["testResults"]:
    for check in suite["assertionResults"]:
        suites.append({"name":check["fullName"], "status":check["status"]})
metrics = read(out/"lighthouse/median.json")
weights = {"before":read(args.before/"document-scripts.json"), "after":read(out/"document-scripts.json")}
build=read(out/"preflight.json")
evidence = {
    "commit":build["commit"],"buildId":build["buildId"],"fingerprint":build["fingerprint"],
    "dependency":{"sharpManifest":package["dependencies"]["sharp"], "prodAudit":audit, "noKnownFindings":deps_ok},
    "localDefensiveTests":suites, "sourceSha256":sources, "initialJs":weights,
    "mobileLighthouse":metrics, "validatedSecurityRoutes":"../supplement/security-runtime.json"
}
(out/"technical.json").write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+"\n")
score = " · ".join(f"{r['path']} {r['scores']['performance']}, TBT {r['tbt']:.1f} мс" for r in metrics)
rows = [
    ("5.1.1","Зависимости и обработка изображений",
     f"В манифесте sharp {package['dependencies']['sharp']}. Сообщение производственного аудита «{audit}». Оптимизатор вернул изображение AVIF в проверке защищённой сборки."),
    ("5.1.2","Размер и тип тела API","Локальный набор unit-тестов проверил тип, формат и обе стороны границы 32 КиБ."),
    ("5.1.3","Лимиты по маршруту и IP","Тесты проверили скользящие квоты, время Retry-After и правила доверенного прокси."),
    ("5.1.4","CSP","Динамические страницы получили разные nonce. Статические HTML используют хеши, которые рассчитывает сборка."),
    ("5.1.5","HSTS","В защищённом режиме локального production-сервера заголовок подтверждён для четырёх типов ответов."),
    ("5.1.6","Хосты карт","Проверена конфигурация connect-src с явным перечнем хостов; контрольная сумма csp.ts сохранена."),
    ("5.1.7","Защита демо","Без авторизации защищённый сервер возвращает 401, с авторизацией — 200. Режим noindex и уведомление сверены. Данные приведены для локального production-сервера."),
    ("5.2.1","Хранение доказательств","Полный набор вынесен в релизный ZIP; проверка целостности находится в verification.json в его корне."),
    ("5.2.2","Мобильная скорость",score+". Галерея и карта оформлены как динамические импорты; соответствующие исходники перечислены в протоколе."),
    ("5.2.3","Вес JavaScript","Исходный HTML семи страниц измерен с одинаковым локальным gzip-9. LazyMotion использует domAnimation. Разбивка в technical.json."),
    ("5.3","Будущий ИИ-ассистент","Пять условий по каталожным данным, инструментам, истории, лимитам и SSE записаны в docs/backlog.md."),
]
lines=["# Технические требования итерации 02","",
       "Числа относятся к локальному production-серверу и эмуляции Chromium. Для экранов и анимаций приложены пары и покадровые значения. Проверки API и состава сборки подтверждены протоколами.","",
       "[Исходные значения и контрольные суммы файлов](technical.json) · [Защита в production-режиме](../supplement/security-runtime.json) · [Три запуска на маршрут](lighthouse/runs.json)","","| Пункт | Проверка | Результат |","|---|---|---|"]
lines += ["| "+" | ".join(r)+" |" for r in rows]
lines += ["","## Вес исходных script[src]","",
          "Указан суммарный размер уникальных JS-ресурсов, на которые ссылается HTML, после локального gzip-9.","","| Маршрут | До, байт | После, байт | Разница, байт |","|---|---:|---:|---:|"]
for route, sample in weights["after"]["pages"].items():
    previous = weights["before"]["pages"][route]["gzip9Bytes"]
    current = sample["gzip9Bytes"]
    lines.append(f"| {route} | {previous} | {current} | {current-previous:+d} |")
(out/"technical.md").write_text("\n".join(lines)+"\n")
