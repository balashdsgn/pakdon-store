"""Перечень наблюдаемых сдвигов, длительностей и ограничений для итогового архива."""
import argparse
import collections
import json
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument("folder", type=Path)
out=parser.parse_args().folder
read=lambda file:json.loads(file.read_text())
catalog=read(out/"catalog.json")
cases=catalog["cases"]
frames=read(out/"frames/summary.json")
a11y=read(out/"accessibility.json")["reports"]
base=read(out/"preflight.json")
details=[]
for row in cases:
    record=read(out/row["evidence"])
    motion=record["motion"]
    if motion["raw"] or motion["cls"]:
        complete=read(out/"data"/(row["case"]+"-"+str(row["width"])+".frames.json"))
        nodes=collections.Counter()
        for event in complete["shifts"]:
            for source in event["sources"]:
                nodes[source["node"]]+=1
        details.append({"case":row["case"],"width":row["width"],"title":row["title"],**motion,"sources":list(nodes)})
details.sort(key=lambda r:r["raw"],reverse=True)
violations=collections.Counter()
for report in a11y:
    for violation in report["violations"]:
        violations[violation["rule"]]+=violation["count"]
durations=[row["seconds"] for row in frames]
bad_clips=[row["clip"] for row in frames if row["nearWhiteFrames"] or not row["durationWithinTarget"]]
if bad_clips:raise SystemExit("Проверить длительность или почти белые кадры: "+str(bad_clips))
bad=[(row["case"],row["width"],row["error"]) for row in cases if row["error"] or row["httpStatus"]!=200]
counts=collections.Counter(row["build"]["commit"] for row in cases)
max_cls=max(row["motion"]["cls"] for row in cases)
summary={"recordedCases":len(cases),"builds":counts,"captureErrors":bad,"maxStandardCls":max_cls,
         "clips":len(frames),"decodedFrames":sum(row["decodedFrames"] for row in frames),
         "durationRangeSeconds":[min(durations),max(durations)],"nearWhiteFrames":sum(len(r["nearWhiteFrames"]) for r in frames),
         "accessibilityNodesAcrossViews":dict(violations),"accessibilityViews":len(a11y),
         "rawLayoutShifts":details,"method":"Эмуляция по ширине, Chromium. Цифры raw включают недавний ввод."}
(out/"visual-results.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
lines=["# Просмотр экранов и анимаций","",
       f"{len(cases)} состояний на ширинах 390 и 1440 px, {len(frames)} коротких роликов. Декодировано {summary['decodedFrames']} кадров. Длительность от {min(durations):.2f} до {max(durations):.2f} с. Полноэкранных почти белых кадров по порогу 98% пикселей не обнаружено.","",
       "В каждой паре показаны исходник Figma и результат в одном масштабе. Сцены без отдельного фрейма снабжены описанием того, какая часть взята из компонента. Подвижные и неподвижные варианты зафиксированы обоими размерами. Телефонные размеры получены в эмуляции; поведение экранной клавиатуры на физическом iPhone требует отдельного просмотра.","",
       "## Сдвиги","",f"Максимальный CLS в окнах сценариев — {max_cls:.7f}. Raw включает геометрию, изменившуюся сразу после ввода. Ниже перечислены все ненулевые значения.","",
       "| Сценарий | Ширина, px | Событий | Raw | CLS |","|---|---:|---:|---:|---:|"]
lines += [f"| {r['title']} | {r['width']} | {r['layoutShiftCount']} | {r['raw']:.7f} | {r['cls']:.7f} |" for r in details]
lines += ["","[Покадровые значения](frames/summary.json) · [Все зарегистрированные источники сдвигов](visual-results.json) · [Проверка поиска и фильтрации](layout-diagnostics.json)",
          "","## Доступность","",
          f"axe проверил {len(a11y)} состояний. Число затронутых элементов суммировано по экранам, одна и та же кнопка может встречаться на нескольких страницах. " + ", ".join(f"{rule} — {n}" for rule,n in violations.items())+".",
          "","У исходной голубой заливки Figma #00A0E3 контраст с белым текстом 2,942:1. Установленный заказчиком цвет сохранён. Другие правила, попавшие в incomplete, требуют проверки человеком.",
          "","[Протокол axe](accessibility.json) · [Заливка кнопки Figma](../figma/button-fills.json) · [Геометрия меню](navigation/geometry.json)",
          "","## Ограничения эталонов","",
          "Для страницы о заводе и результатов поиска нет отдельного актуального экрана Dev. В исходнике калькулятора предусмотрены прозрачный и белый материал и три вида клапана. Металлизированная версия и сочетания трёх материалов с двумя клапанами следуют письменному заданию. Все шесть изображений показаны отдельными парами; их непрозрачный контур сверяется с формой прозрачного оригинала.",
          "","[Все шесть вариантов в 390 px](calculator-photos/six-variants-390.webp) · [Варианты в 1440 px](calculator-photos/six-variants-1440.webp) · [Сравнение альфа-каналов](calculator-photos/contours.json)"]
(out/"visual-results.md").write_text("\n".join(lines)+"\n")
