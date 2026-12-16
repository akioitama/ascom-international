"""Render processed logos over magenta and white so leftovers are visible.

Usage: python scripts/preview_logos.py  (writes into ../../logo/_preview-*.png)
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

DIRECTORY = Path(__file__).resolve().parents[1] / "public" / "media" / "organizations"
OUTPUT = Path(__file__).resolve().parents[3] / "logo"
NAMES = [
    "karachi-shipyard.png",
    "kamra.png",
    "heavy-industries-taxila.png",
    "paf.png",
    "pakistan-navy.png",
    "state-emblem-pakistan.png",
]


def sheet(background: tuple[int, int, int], destination: Path) -> None:
    logos = [Image.open(DIRECTORY / name).convert("RGBA") for name in NAMES]
    logos = [logo.resize((300, round(300 * logo.height / logo.width))) for logo in logos]
    width = sum(logo.width for logo in logos) + 10 * len(logos)
    height = max(logo.height for logo in logos)
    canvas = Image.new("RGBA", (width, height), (*background, 255))
    x = 0
    for logo in logos:
        canvas.alpha_composite(logo, (x, 0))
        x += logo.width + 10
    canvas.convert("RGB").save(destination)
    print(destination)


if __name__ == "__main__":
    sheet((255, 0, 255), OUTPUT / "_preview-magenta.png")
    sheet((255, 255, 255), OUTPUT / "_preview-white.png")
