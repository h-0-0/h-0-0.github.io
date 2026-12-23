#!/usr/bin/env python3
"""Turn a full-size photo into small web versions and register it for the site.

    python3 scripts/add-photo.py path/to/photo.png my-photo
    python3 scripts/add-photo.py path/to/photo.png my-crop --crop 0 0 1 0.4

Writes assets/img/my-photo-{640,1280,2200}.webp (all metadata, including GPS, is
stripped) and records its size in _data/images.json. Then use it in a page with
{% include img.html name="my-photo" alt="..." %}, as `image: my-photo` in a post,
or add it to _data/photos.yml to show it on the photography page.
--crop takes left, top, right and bottom as fractions of the photo.
Needs Pillow: pip install pillow
"""
import argparse, json, pathlib
from PIL import Image, ImageOps

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("photo")
ap.add_argument("name")
ap.add_argument("--crop", nargs=4, type=float, metavar=("L", "T", "R", "B"))
a = ap.parse_args()

root = pathlib.Path(__file__).resolve().parent.parent
im = ImageOps.exif_transpose(Image.open(a.photo)).convert("RGB")
if a.crop:
    l, t, r, b = a.crop
    im = im.crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))

widths = sorted({min(w, im.width) for w in (640, 1280, 2200)})
for w in widths:
    out = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    path = root / f"assets/img/{a.name}-{w}.webp"
    out.save(path, "WEBP", quality=80, method=6)
    print(f"{path.relative_to(root)}  {path.stat().st_size // 1024} KB")

db = root / "_data/images.json"
data = json.loads(db.read_text()) if db.exists() else {}
data[a.name] = {"w": im.width, "h": im.height, "widths": widths,
                "color": "#%02x%02x%02x" % im.resize((1, 1), Image.BOX).getpixel((0, 0))}
db.write_text(json.dumps(data, indent=2, sort_keys=True) + "\n")
