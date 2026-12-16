"""Analyse the supplied registration logo files before they are imported.

Reports the image mode, the colour of the outer border (a solid border is an
unwanted background that has to be removed) and the colour of the corners, so
the background removal step can be configured per file.
"""

from __future__ import annotations

import sys
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image

SOURCE = Path(__file__).resolve().parents[3] / "logo"


def describe(path: Path) -> None:
    image = Image.open(path)
    print(f"\n=== {path.name} | mode={image.mode} size={image.size}")
    if image.mode in {"RGBA", "LA", "P"}:
        rgba = image.convert("RGBA")
        alpha = np.asarray(rgba)[..., 3]
        transparent = float((alpha < 250).mean())
        print(f"    transparent pixels: {transparent:.1%}")
    rgb = np.asarray(image.convert("RGB")).astype(int)
    height, width = rgb.shape[:2]
    border = np.concatenate(
        [rgb[0, :], rgb[-1, :], rgb[:, 0], rgb[:, -1]]
    )
    counts = Counter(map(tuple, border))
    print(f"    border colours: {counts.most_common(3)}")
    corners = [tuple(rgb[0, 0]), tuple(rgb[0, -1]), tuple(rgb[-1, 0]), tuple(rgb[-1, -1])]
    print(f"    corners: {corners}")
    # Distance of the interior from the dominant border colour.
    top = counts.most_common(1)[0][0]
    distance = np.abs(rgb - np.array(top)).sum(axis=2)
    print(f"    pixels within 40 of border colour: {(distance <= 40).mean():.1%}")
    print(f"    unique colours (8-bit bins): {len(Counter(map(tuple, rgb[::4, ::4].reshape(-1, 3) // 8)))}")
    del height, width


def locate_problems(path: Path) -> None:
    """Point out bright leftovers that are not connected to the artwork."""
    image = Image.open(path).convert("RGBA")
    pixels = np.asarray(image).astype(int)
    alpha = pixels[..., 3]
    luminance = pixels[..., :3].mean(axis=2)
    pale = (alpha > 128) & (luminance > 190)
    # Label pale regions and keep the largest (the artwork itself).
    seen = np.zeros(pale.shape, dtype=bool)
    regions = []
    for y, x in zip(*np.nonzero(pale)):
        if seen[y, x]:
            continue
        stack = [(y, x)]
        seen[y, x] = True
        size = 0
        box = [y, y, x, x]
        while stack:
            cy, cx = stack.pop()
            size += 1
            box[0], box[1] = min(box[0], cy), max(box[1], cy)
            box[2], box[3] = min(box[2], cx), max(box[3], cx)
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < pale.shape[0] and 0 <= nx < pale.shape[1] and pale[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        regions.append((size, box))
    regions.sort(reverse=True)
    print(f"  pale regions (size, y0/y1, x0/x1): {regions[:6]}")


def main() -> int:
    files = sorted(SOURCE.glob("*"))
    if not files:
        print(f"No files found in {SOURCE}")
        return 1
    for path in files:
        describe(path)
    outputs = Path(__file__).resolve().parents[1] / "public" / "media" / "organizations"
    imported = [
        "karachi-shipyard.png",
        "kamra.png",
        "heavy-industries-taxila.png",
        "paf.png",
        "pakistan-navy.png",
        "state-emblem-pakistan.png",
    ]
    for name in imported:
        print(f"\n=== processed {name}")
        locate_problems(outputs / name)
    return 0


if __name__ == "__main__":
    sys.exit(main())
