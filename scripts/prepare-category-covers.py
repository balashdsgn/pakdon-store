"""Rebuild WebP category artwork from the approved studio PNGs (Python + Pillow)."""
import argparse
from pathlib import Path
from PIL import Image

series = {
    "paket-vpp": "kraft-bag",
    "kurerskie-pakety": "courier",
    "vpp-plenka": "bubble-film",
    "teploizolyaciya": "insulation",
    "skotch": "tape",
    "stretch": "stretch",
    "zip-pakety": "zip",
    "teplichnaya-plenka": "greenhouse",
    "pakety-pvd": "ldpe-bag",
    "pvd-plenka": "ldpe-film",
    "samokleyashchiesya-karmany": "doc-pocket",
    "vspenennyj-polietilen": "foam",
    "korobki": "case-box",
    "pochtovye-pakety": "postal",
    "termoetiketki": "labels",
    "doypak": "doypack",
    "termousadochnaya-plenka": "shrink",
    "wholesale": "metal-bag",
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_root", type=Path, help="Project's 02-Work directory")
    args = parser.parse_args()
    output = Path(__file__).resolve().parents[1] / "public/images/category-covers"
    output.mkdir(parents=True, exist_ok=True)
    source = args.source_root / "Pakdon-Category-Covers/Raw"
    files = {slug: source / (name + ".png") for slug, name in series.items()}
    for slug, file in files.items():
        with Image.open(file) as original:
            if "A" not in original.getbands():
                raise ValueError(f"{file} has no transparency")
            image = original.convert("RGBA")
        bounds = image.getchannel("A").point(lambda a: 255 if a > 9 else 0).getbbox()
        if not bounds:
            raise ValueError(f"{file} contains no visible subject")
        image = image.crop(bounds)
        # Keep the transparent title area in the file so all consumers get
        # the same bottom/right bleed, including the wholesale hero.
        width = 805
        height = round(image.height * width / image.width)
        if height > 1040:
            width = round(width * 1040 / height)
            height = 1040
        subject = image.resize((width, height), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (1536, 1536))
        canvas.alpha_composite(subject, (860, 1595 - height))
        target = output / (slug + ".webp")
        for quality in (87, 80, 72, 64):
            canvas.save(target, format="WEBP", method=6, quality=quality)
            if target.stat().st_size <= 120_000:
                break
        else:
            raise ValueError(f"{target} exceeds 120 KB")
        if slug in {"korobki", "pochtovye-pakety", "termoetiketki", "doypak", "termousadochnaya-plenka"}:
            image.thumbnail((360, 360), Image.Resampling.LANCZOS)
            image.save(output.parent / "categories" / (slug + ".webp"), method=6, quality=86)


if __name__ == "__main__":
    main()
