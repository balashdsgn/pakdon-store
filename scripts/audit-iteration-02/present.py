"""Подписи, визуальные сравнения и реестр. Запускать из каталога репозитория."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps

p=argparse.ArgumentParser()
p.add_argument("--out",required=True)
p.add_argument("--figma",required=True)
p.add_argument("--phase",default="after")
args=p.parse_args()
root=Path(args.out)
folder=root/args.phase
figma=Path(args.figma)
pairdir=folder/"pairs"
pairdir.mkdir(parents=True,exist_ok=True)
data=json.loads(subprocess.check_output(["node","--input-type=module","-e","import {cases} from './scripts/audit-iteration-02/cases.mjs';console.log(JSON.stringify(cases))"]))
fonts=["/System/Library/Fonts/Supplemental/Arial.ttf","/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
fontfile=next((x for x in fonts if Path(x).exists()),None)
def font(size):
    return ImageFont.truetype(fontfile,size) if fontfile else ImageFont.load_default(size=size)
def single_line(draw,text,x,y,maxw,fn,fill):
    if draw.textlength(text,font=fn)<=maxw:
        draw.text((x,y),text,font=fn,fill=fill);return
    while text and draw.textlength(text+"…",font=fn)>maxw:text=text[:-1]
    draw.text((x,y),text+"…",font=fn,fill=fill)
def sha(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()
def screenshot_path(id):
    key={"126:8815":"search-prototype-mobile","330:5850":"calculator-images"}.get(id,"screen-"+id.replace(":","-"))
    return figma/(key+".png"),key
rows=[]
for key,c in data.items():
    for width in [390,1440]:
        name=f"{key}-{width}";src=folder/"screens"/(name+".png");evidence=folder/"data"/(name+".json")
        if not (src.is_file() and evidence.is_file()):continue
        record=json.loads(evidence.read_text())
        refid,rect=c["source"][str(width)]
        ref,refkey=screenshot_path(refid)
        if not ref.is_file():raise RuntimeError(f"Нет источника {ref}")
        with Image.open(ref) as original:
            x,y,w,h=rect
            if x<0 or y<0 or x+w>original.width or y+h>original.height:
                raise RuntimeError(f"Кроп вне исходника {key}, {width}, {refid}/{original.size}: {rect}")
            reference=original.convert("RGB").crop((x,y,x+w,y+h))
        actual=Image.open(src).convert("RGB")
        available=490 if width==390 else 760
        factor=min(1.,available/max(reference.width,actual.width),925/max(reference.height,actual.height))
        samples=[i.resize((max(1,round(i.width*factor)),max(1,round(i.height*factor))),Image.Resampling.LANCZOS) for i in [reference,actual]]
        lane=max(i.width for i in samples)
        outer=18;spacing=16
        result=Image.new("RGB",(2*lane+outer*2+spacing,92+max(i.height for i in samples)+outer),(235,239,243))
        draw=ImageDraw.Draw(result)
        title=f"{', '.join(c['keys'])}  |  {c['title']}  |  {width} px"
        single_line(draw,title,outer,12,result.width-2*outer,font(16),(17,28,40))
        sides=[(f"Figma · {refid}",reference.size),(f"Сборка · {'до' if args.phase=='before' else 'после'}",actual.size)]
        for idx,(img,(label,size)) in enumerate(zip(samples,sides)):
            pos=outer+idx*(lane+spacing)
            draw.text((pos,39),label,font=font(15),fill=(34,55,77))
            draw.text((pos,60),f"{size[0]} × {size[1]} px",font=font(12),fill=(70,86,99))
            result.paste(img,(pos,86))
        dest=pairdir/(name+".webp");result.save(dest,"WEBP",quality=88,method=4)
        rel=lambda file:os.path.relpath(file,folder)
        video=folder/"video"/(name+".mp4");frames=folder/"frames"/(name+".webp")
        rows.append({"case":key,"keys":c["keys"],"width":width,"title":c["title"],"sourceNode":refid,"sourceRect":rect,
          "sourceType":"компонент или уточнение по ТЗ" if c.get("note") else "экран Dev","note":c.get("note"),
          "figmaImage":"../figma/"+ref.name,"figmaContext":"../figma/"+refkey+".context.json","figmaScreenshotReceipt":"../figma/"+refkey+".screenshot.json",
          "pair":rel(dest),"actual":rel(src),"video":rel(video) if video.is_file() else None,"frames":rel(frames) if frames.is_file() else None,
          "build":record.get("build"),"evidence":rel(evidence),"httpStatus":record.get("httpStatus"),"error":record.get("error") or record.get("interactionError") or record.get("cropError") or record.get("videoError"),
          "motion":record.get("motion"),"sha256":sha(dest)})
ids=[f"M{i}" for i in range(1,45)]+[f"D{i}" for i in range(1,23)]
mapped={k:[r for r in rows if k in r["keys"]] for k in ids}
supplement={}
if args.phase=="after":
    supplement={
       "M4":["../supplement/search-review/before/video/searchPanel-390.mp4","../supplement/search-review/after/pairs/searchPanel-390.webp"],
       "D9":["../supplement/search-review/before/video/searchPanel-1440.mp4","../supplement/search-review/after/pairs/searchPanel-1440.webp"],
       "M42":["../supplement/search-review/before/video/articleFilters-390.mp4","../supplement/search-review/after/pairs/articleFilters-390.webp","../supplement/search-review/after/pairs/articleFilters-1440.webp"],
       "M25":["calculator-photos/six-variants-390.webp","calculator-photos/six-variants-1440.webp","calculator-photos/contours.json"],
       "M5":["../supplement/pakdon-it2-proof/home-390-pair.webp","../supplement/pakdon-it2-proof/home-1440-pair.webp"],
       "M27":["../supplement/pakdon-it2-proof/product-390-pair.webp","../supplement/pakdon-it2-proof/product-1440-pair.webp"],
       "M35":["../supplement/cart/pair-submit-390.webp"],
       "M36":["../supplement/cart/payment-390.mp4","../supplement/cart/payment-1440.mp4","../supplement/cart/motion.json"],
       "D13":["../supplement/cart/pair-390.webp","../supplement/cart/pair-1440.webp"],
       "D15":["../supplement/pakdon-it2-proof/variant-390-metrics.json","../supplement/pakdon-it2-proof/variant-1440-metrics.json"],
       "D22":["../supplement/pakdon-it2-proof/covers-390.webp","../supplement/pakdon-it2-proof/covers-1440.webp"],
    }
(folder/"catalog.json").write_text(json.dumps({"phase":args.phase,"criteria":mapped,"cases":rows,"supplement":supplement},ensure_ascii=False,indent=2)+"\n")
lines=["# Пары Figma и сборки","",f"Ширины 390 и 1440 px. Браузер Chromium в режиме эмуляции. Фаза — {args.phase}.",
       "","Области на двух сторонах пары показаны в одном масштабе. Если отдельного экрана в Figma нет, ссылка ведёт к указанному компоненту. raw складывает все зарегистрированные сдвиги. CLS исключает недавний ввод и учитывает максимальное окно сдвигов. Положение неподвижных элементов на десктопе также попадает в запись.",
       "","| Пункт | Элемент | 390 px | 1440 px | Примечание |","|---|---|---|---|---|"]
for id in ids:
    for key in dict.fromkeys(r["case"] for r in mapped[id]):
        matches=[r for r in mapped[id] if r["case"]==key];cells=[]
        for width in [390,1440]:
            r=next((r for r in matches if r["width"]==width),None)
            if not r:cells.append("—");continue
            bits=[f"[пара]({r['pair']})",f"[замер]({r['evidence']})"]
            if r["video"]:bits.append(f"[видео]({r['video']})")
            if r["frames"]:bits.append(f"[кадры]({r['frames']})")
            if r["error"]:bits.append("· "+str(r["error"]).replace("|","/"))
            cells.append(" · ".join(bits))
        shown=id.replace("M","М-").replace("D","Д-")
        lines.append("| "+" | ".join([shown,matches[0]["title"],*cells,matches[0]["note"] or ""])+" |")
if supplement:
    lines+=["","## Дополнительные измерения","",
       "[Lighthouse по четырём страницам](lighthouse/median.json) · [Покадровая проверка](frames/summary.json) · [Размеры и интервалы](measurements.json) · [Технические требования](technical.md)",""]
    for code,paths in supplement.items():
        label=code.replace("M","М-").replace("D","Д-")
        lines.append("- "+label+" — "+" · ".join(f"[{Path(path).name}]({path})" for path in paths))
(folder/"catalog.md").write_text("\n".join(lines)+"\n")
print(f"{len(rows)} пар; {sum(bool(v) for v in mapped.values())} из 66 пунктов имеют материалы")
