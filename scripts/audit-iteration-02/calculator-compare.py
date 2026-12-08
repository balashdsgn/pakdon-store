import argparse,json
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw,ImageFont,ImageStat
p=argparse.ArgumentParser();p.add_argument("--out",required=True);p.add_argument("--figma",required=True);p.add_argument("--app",required=True)
a=p.parse_args();out=Path(a.out);figma=Path(a.figma);app=Path(a.app)
d=json.loads((out/"values.json").read_text())
font=ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf",14)
masks={};alphas={}
for color in ["transparent","white","silver"]:
    for shape in ["with","without"]:
        name=shape+"-flap" if color=="transparent" else color+"-"+shape
        asset=Image.open(app/"public"/"images"/"calculator"/(name+".webp")).convert("RGBA")
        alphas[color,shape]=asset.getchannel("A")
        masks[color,shape]=alphas[color,shape].point(lambda x:255 if x>=128 else 0)
def mask_area(m):
    return sum(m.histogram()[125:])
comparison=[]
for shape in ["with","without"]:
    ref=masks["transparent",shape]
    for color in ["white","silver"]:
        m=masks[color,shape];intersection=mask_area(ImageChops.darker(ref,m));union=mask_area(ImageChops.lighter(ref,m))
        b=m.getbbox();rb=ref.getbbox()
        comparison.append({"shape":shape,"color":color,"raster":m.size,"baseBounds":rb,"actualBounds":b,
          "edgeDeltas":[x-y for x,y in zip(b,rb)],"intersectionOverUnion":round(intersection/union,5),
          "alphaChannelsIdentical":ImageChops.difference(alphas["transparent",shape],alphas[color,shape]).getbbox() is None})
        duo=Image.merge("RGB",(ref,m,Image.new("L",m.size,0))).resize((273,351),Image.Resampling.LANCZOS)
        duo.save(out/f"contour-{color}-{shape}.webp","WEBP",quality=90)
for width in [390,1440]:
    rows=[r for r in d["rows"] if r["width"]==width]
    board=Image.new("RGB",(1160,3*239+64),"#edf0f4");draw=ImageDraw.Draw(board)
    draw.text((14,8),f"Калькулятор · {width} px · слева исходник, справа сборка",font=font,fill="#162e40")
    for i,r in enumerate(rows):
        x=(i%2)*576+8;y=(i//2)*239+40
        draw.text((x+4,y),r["label"]+" · "+r["option"],font=font,fill="#162e40")
        draw.text((x+4,y+19),r["source"]+" · "+r["sourceType"],font=font,fill="#486278")
        source=figma/("calc-"+r["source"].replace(":","-")+".png")
        for j,path in enumerate([source,out/r["file"]]):
            img=Image.open(path).convert("RGBA");img.thumbnail((276,175),Image.Resampling.LANCZOS)
            board.paste(img,(x+4+j*283+(276-img.width)//2,y+44+(175-img.height)//2),img)
    board.save(out/f"six-variants-{width}.webp","WEBP",quality=90,method=4)
(out/"contours.json").write_text(json.dumps({"thresholdAlpha":128,"comparisons":comparison},ensure_ascii=False,indent=2)+"\n")
print(comparison)
