"""Декодирует каждый видеокадр, записывает интервалы и листы контактов."""
import argparse
import concurrent.futures
import json
from pathlib import Path
import subprocess
from PIL import Image,ImageChops,ImageDraw,ImageStat

p=argparse.ArgumentParser()
p.add_argument("folder");p.add_argument("--jobs",type=int,default=3);args=p.parse_args()
out=Path(args.folder); dest=out/"frames";dest.mkdir(parents=True,exist_ok=True)
def inspect(clip):
    meta=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=width,height,r_frame_rate,nb_frames,duration","-of","json",str(clip)]))["streams"][0]
    w,h=int(meta["width"]),int(meta["height"])
    n,d=map(float,meta["r_frame_rate"].split("/"));fps=n/d
    scale=min(144/w,150/h)
    tw,th=max(1,round(w*scale)),max(1,round(h*scale))
    raw=subprocess.check_output(["ffmpeg","-v","error","-nostdin","-i",str(clip),"-vf",f"scale={tw}:{th}:flags=area","-f","rawvideo","-pix_fmt","rgb24","pipe:1"])
    stride=tw*th*3;count=len(raw)//stride
    if len(raw)%stride or count!=int(meta["nb_frames"]):raise RuntimeError(f"Количество декодированных кадров не совпало у {clip}")
    columns=8 if w>h else 12
    sheet=Image.new("RGB",(columns*(tw+6)+6,((count+columns-1)//columns)*(th+20)+8),"#e6ecf1")
    draw=ImageDraw.Draw(sheet);blank=[];changes=[];last=None
    for i in range(count):
        img=Image.frombytes("RGB",(tw,th),raw[i*stride:(i+1)*stride])
        x=6+(i%columns)*(tw+6);y=5+(i//columns)*(th+20)
        sheet.paste(img,(x,y));draw.text((x,y+th+1),f"{i:03d} {i/fps:.2f}",fill="#263746")
        luminance=img.convert("L");hist=luminance.histogram()
        flat=sum(hist[248:])/(tw*th)
        if flat>.98:blank.append(i)
        if last is not None:
            diff=ImageChops.difference(img,last)
            changes.append(round(sum(ImageStat.Stat(diff).mean)/3/255,4))
        last=img
    sheet.save(dest/(clip.stem+".webp"),"WEBP",quality=81,method=4)
    flat_lengths=[];span=0
    for value in changes+[1]:
        if value<0.0005:span+=1
        else:
            if span:flat_lengths.append(span)
            span=0
    return {"clip":"video/"+clip.name,"sheet":"frames/"+clip.stem+".webp","width":w,"height":h,"fps":fps,
            "seconds":float(meta["duration"]),"durationWithinTarget":2<=float(meta["duration"])<=6,
            "decodedFrames":count,"nearWhiteFrames":blank,"maxAdjacentMeanDifference":max(changes,default=0),
            "changedTransitions":sum(v>.001 for v in changes),"maxFrozenSeconds":round(max(flat_lengths,default=0)/fps,3),
            "relativeDifferences":changes}
with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
    records=list(pool.map(inspect,sorted((out/"video").glob("*.mp4"))))
(dest/"summary.json").write_text(json.dumps(records,ensure_ascii=False,indent=2)+"\n")
print(len(records),"роликов,",sum(r["decodedFrames"] for r in records),"декодированных кадров")
