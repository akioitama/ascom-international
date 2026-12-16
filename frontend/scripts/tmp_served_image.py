"""Save the optimised hero image the browser receives, for inspection."""

from __future__ import annotations

import pathlib
import urllib.request

URL = "http://localhost:3123/_next/image?url=%2Fmedia%2Fcreative-solutions%2F01.png&w=1920&q=75"
OUT = pathlib.Path(r"C:\Users\LENOVO\AppData\Local\Temp\cs_served_01")
data = urllib.request.urlopen(URL).read()
OUT.with_suffix(".bin").write_bytes(data)
print("bytes", len(data), "first bytes", data[:12])

from PIL import Image  # noqa: E402

image = Image.open(OUT.with_suffix(".bin"))
print("format", image.format, "size", image.size, "mode", image.mode)
image = image.convert("RGB")
stats = image.resize((8, 8)).getcolors(64)
print("dominant colours in an 8x8 reduction:", sorted(stats, reverse=True)[:5])
preview = OUT.with_suffix(".jpg")
image.thumbnail((900, 900))
image.save(preview, "JPEG", quality=80)
print("preview", preview)
