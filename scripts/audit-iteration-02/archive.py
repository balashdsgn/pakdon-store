"""Собирает один ZIP доказательств и проверяемые контрольные суммы вне Git."""
import argparse,hashlib,json,math,re,zipfile
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument("--before",required=True);p.add_argument("--after",required=True);p.add_argument("--figma",required=True)
p.add_argument("--scripts",required=True);p.add_argument("--output",required=True);p.add_argument("--max-part-mib",type=int,default=1900)
p.add_argument("--extra",action="append",default=[])
a=p.parse_args()
out=Path(a.output);out.mkdir(parents=True,exist_ok=True)
before,after,figma,scripts=[Path(s).resolve() for s in [a.before,a.after,a.figma,a.scripts]]
catalog=json.loads((after/"catalog.json").read_text())
pre=json.loads((after/"preflight.json").read_text())
final_builds={r["build"]["fingerprint"]:r["build"] for r in catalog["cases"]}
if not pre.get("passed"):raise SystemExit("Финальная сборка не прошла проверку доступности")
if len(catalog["criteria"])!=66:raise SystemExit("Неполный реестр пунктов")
for id,rows in catalog["criteria"].items():
    if {r["width"] for r in rows}!={390,1440}:raise SystemExit(f"Нет пар обеих ширин по {id}")
    for r in rows:
        if r["httpStatus"]!=200:raise SystemExit(f"Финальная страница {r['case']} HTTP {r['httpStatus']}")
        for key in ["pair","actual","evidence","video","frames"]:
            if not r.get(key):continue
            if not (after/r[key]).is_file():raise SystemExit(f"Нет файла {r[key]}")
    # Результат с ошибкой взаимодействия сохраняется в каталоге именно как ошибка.
def digest_file(f):
    m=hashlib.sha256()
    with f.open("rb") as stream:
        for chunk in iter(lambda:stream.read(2**20),b""):m.update(chunk)
    return m.hexdigest()
archive=out/"Pakdon-iteration-02-evidence.zip"
files={}
extensions={".json",".png",".jpg",".webp",".mp4",".webm",".md",".txt",".mjs",".py"}
blocked_names={"raw","browser-profile","node_modules","cookies","storage-state","http-headers"}
header_pattern=re.compile(r'"(?:authorization|cookie|set-cookie|proxy-authorization|requestHeaders|responseHeaders)"\s*:',re.I)
def allowed(file,relative):
    parts=[part.lower() for part in relative.parts]
    return (file.is_file() and not file.is_symlink() and file.suffix.lower() in extensions
            and all(not (part.startswith(".") or part in blocked_names or "trace" in part
                       or "profile" in part or part=="__pycache__") for part in parts)
            and not file.name.lower().startswith(("raw-","cookie","storage-state","http-headers")))
def add_file(label,file,relative):
    if not allowed(file,relative):return
    if file.suffix in [".json",".md",".txt"] and header_pattern.search(file.read_text()):
        raise SystemExit("В файле обнаружены полные сетевые заголовки: "+str(relative))
    files[label]=file
for label,folder in [("before",before),("after",after),("figma",figma),("scripts",scripts)]:
    for f in sorted(folder.rglob("*")):
        if label=="after" and f.parent==folder/"builds" and f.stem not in final_builds:continue
        if label=="figma" and f.suffix not in [".json",".png",".md"]:continue
        if label=="scripts" and f.suffix not in [".mjs",".py",".md"]:continue
        add_file(label+"/"+str(f.relative_to(folder)),f,f.relative_to(folder))
for entry in a.extra:
    f=Path(entry).resolve()
    if not f.exists():raise SystemExit("Нет запрошенного вложения "+str(f))
    if f.is_file():add_file("supplement/"+f.name,f,Path(f.name))
    else:
        for g in sorted(f.rglob("*")):
            add_file("supplement/"+f.name+"/"+str(g.relative_to(f)),g,g.relative_to(f))
for rows in catalog["criteria"].values():
    for row in rows:
        for key in ["figmaImage","figmaContext","figmaScreenshotReceipt"]:
            if row[key].removeprefix("../") not in files:raise SystemExit("Нет источника "+row[key])
for refs in catalog.get("supplement",{}).values():
    for reference in refs:
        target=reference.removeprefix("../") if reference.startswith("../") else "after/"+reference
        if target not in files:raise SystemExit("Нет дополнительного протокола "+target)
for fingerprint in final_builds:
    if "after/builds/"+fingerprint+".json" not in files:raise SystemExit("Нет паспорта "+fingerprint)
manifest={name:{"size":f.stat().st_size,"sha256":digest_file(f)} for name,f in files.items()}
(out/"verification.json").write_text(json.dumps({"fingerprint":pre["fingerprint"],"builds":final_builds,"files":manifest},ensure_ascii=False,indent=2)+"\n")
checks=[f"Сборка: {pre.get('commit') or pre.get('buildId') or pre['base']}",f"Отпечаток: {pre['fingerprint']}",
        "", "[Индекс по 66 пунктам](after/catalog.md)","[Машиночитаемые результаты](after/catalog.json)",
        "[Исходная сборка](before/catalog.md)","[Проверка подлинности основной сборки](after/preflight.json)","[Визуальная приёмка и движение](after/visual-results.md)","[Технические требования](after/technical.md)","[SHA-256 файлов и все версии сборки](verification.json)"]
for fp,build in final_builds.items():
    checks.append("Снимков для "+str(build["commit"])+" — "+str(sum(r["build"]["fingerprint"]==fp for r in catalog["cases"]))+". [Паспорт](after/builds/"+fp+".json)")
readme="# Магазин ПолиАэрПак-Дон. Приёмка итерации 02\n\n"+"\n\n".join(checks)+"\n"
with zipfile.ZipFile(archive,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=5,allowZip64=True) as z:
    z.writestr("README.md",readme)
    z.write(out/"verification.json","verification.json")
    for name,file in files.items():
        comp=zipfile.ZIP_STORED if file.suffix in [".png",".jpg",".webp",".mp4",".webm"] else zipfile.ZIP_DEFLATED
        z.write(file,name,compress_type=comp)
with zipfile.ZipFile(archive) as z:
    if z.testzip() is not None:raise SystemExit("Ошибка CRC в архиве")
size=archive.stat().st_size
parts=[]
limit=a.max_part_mib*1024**2
if size>limit:
    with archive.open("rb") as f:
        for number in range(1,math.ceil(size/limit)+1):
            part=out/(archive.name+"."+str(number).zfill(3))
            with part.open("wb") as target:
                remaining=limit
                while remaining:
                    data=f.read(min(remaining,2**20))
                    if not data:break
                    target.write(data);remaining-=len(data)
            parts.append({"file":part.name,"size":part.stat().st_size,"sha256":digest_file(part)})
result={"archive":archive.name,"files":len(files)+2,"bytes":size,"sha256":digest_file(archive),"crc":"ok","parts":parts}
(out/"release.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print(json.dumps(result,ensure_ascii=False))
