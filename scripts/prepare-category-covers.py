"""Rebuild WebP category artwork from the approved studio PNGs (Python + Pillow)."""
import argparse
from pathlib import Path
from PIL import Image

series = {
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
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source_root", type=Path, help="Project's 02-Work directory")
    args = parser.parse_args()
    output = Path(__file__).resolve().parents[1] / "public/images/category-covers"
    output.mkdir(parents=True, exist_ok=True)
    source = args.source_root / "Pakdon-Category-Covers/Raw"
    files = {slug: source / (name + ".png") for slug, name in series.items()}
    files["paket-vpp"] = args.source_root / "Pakdon-Category-Hero/box-in-bubble-pouch.png"
    for slug, file in files.items():
        with Image.open(file) as original:
            if "A" not in original.getbands():
                raise ValueError(f"{file} has no transparency")
            image = original.convert("RGBA")
        bounds = image.getchannel("A").point(lambda a: 255 if a > 9 else 0).getbbox()
        if not bounds:
            raise ValueError(f"{file} contains no visible subject")
        image = image.crop(bounds)
        image.thumbnail((652, 652), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (768, 768))
        canvas.alpha_composite(image, ((768 - image.width) // 2, (768 - image.height) // 2))
        canvas.save(output / (slug + ".webp"), format="WEBP", method=6, quality=86)


if __name__ == "__main__":
    main()
