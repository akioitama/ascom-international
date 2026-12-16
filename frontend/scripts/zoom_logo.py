"""Crop a region of a logo (or of a border) to magenta for close inspection.

Usage: python scripts/zoom_logo.py <file> <x0> <y0> <x1> <y1> [scale] [out]
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image


def main(argv: list[str]) -> int:
    path = Path(argv[1])
    x0, y0, x1, y1 = (int(value) for value in argv[2:6])
    scale = float(argv[6]) if len(argv) > 6 else 1.0
    output = Path(argv[7]) if len(argv) > 7 else Path(__file__).resolve().parents[3] / "logo" / "_zoom.png"
    image = Image.open(path).convert("RGBA").crop((x0, y0, x1, y1))
    image = image.resize((round(image.width * scale), round(image.height * scale)), Image.NEAREST)
    canvas = Image.new("RGBA", image.size, (255, 0, 255, 255))
    canvas.alpha_composite(image)
    canvas.convert("RGB").save(output)
    print(output, image.size)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
