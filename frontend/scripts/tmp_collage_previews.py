"""Write small preview copies so the new and published collages can be compared.

Only reads the source files; previews are written to the temp folder.
"""

from __future__ import annotations

import pathlib

from PIL import Image

NEW = pathlib.Path(r"H:\Projects\Ascom\CS_6_Collages")
OLD = pathlib.Path(r"H:\Projects\Ascom\ascom-international\frontend\public\media\creative-solutions")
OUT = pathlib.Path(r"C:\Users\LENOVO\AppData\Local\Temp\collage_previews")
OUT.mkdir(parents=True, exist_ok=True)

for index, name in enumerate(sorted(NEW.glob("collage_page_*.png")), start=1):
    for label, folder, filename in (("new", NEW, name.name), ("old", OLD, f"{index:02d}.png")):
        image = Image.open(folder / filename).convert("RGB")
        image.thumbnail((1100, 1100))
        target = OUT / f"{label}-{index:02d}.jpg"
        image.save(target, "JPEG", quality=82)
        print(f"{label} {index:02d} <- {filename} {Image.open(folder / filename).size} -> {target.name}")
