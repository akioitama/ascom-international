"""Import the supplied registration logos as transparent PNGs.

The source files live outside the app in ../../logo (repository root /logo).
Every file was inspected first (see inspect_logos.py):

   1.jpeg  RGB  white background, Karachi Shipyard & Engineering Works crest
   2.jpeg  RGB  white background, Pakistan Aeronautical Complex / KAMRA seal
   3.jpeg  RGB  white background, Heavy Industries Taxila seal
   5.jpg   RGB  off-white background, Pakistan Air Force emblem
   6.png   RGBA already transparent, Pakistan Navy crest  -> left untouched
   7.png   P   green disc that is the whole background, State emblem of Pakistan

Unwanted backgrounds are removed by flooding from the image border, so a white
element enclosed by the artwork (the eagle inside the PAF roundel, the stars on
the KAMRA seal) is kept. Antialiased edges keep partial alpha instead of a hard
cut, and every output keeps the original pixel dimensions and colours.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image

SOURCE = Path(__file__).resolve().parents[3] / "logo"
DESTINATION = Path(__file__).resolve().parents[1] / "public" / "media" / "organizations"

# Source file -> published file name.
PLAN = {
    "1.jpeg": "karachi-shipyard.png",
    "2.jpeg": "kamra.png",
    "3.jpeg": "heavy-industries-taxila.png",
    "5.jpg": "paf.png",
    "6.png": "pakistan-navy.png",
    "7.png": "state-emblem-pakistan.png",
}


def flood_from_border(candidate: np.ndarray) -> np.ndarray:
    """Return the pixels connected to the image border through `candidate`."""
    reachable = np.zeros(candidate.shape, dtype=bool)
    reachable[0, :] = candidate[0, :]
    reachable[-1, :] = candidate[-1, :]
    reachable[:, 0] = candidate[:, 0]
    reachable[:, -1] = candidate[:, -1]
    while True:
        grown = reachable.copy()
        grown[1:, :] |= reachable[:-1, :]
        grown[:-1, :] |= reachable[1:, :]
        grown[:, 1:] |= reachable[:, :-1]
        grown[:, :-1] |= reachable[:, 1:]
        grown &= candidate
        if np.array_equal(grown, reachable):
            return reachable
        reachable = grown


def clear_border_background(image: Image.Image, tolerance: float) -> Image.Image:
    """Flood the border colour away and keep enclosed white detail."""
    rgb = np.asarray(image.convert("RGB"))
    corners = np.array([rgb[0, 0], rgb[0, -1], rgb[-1, 0], rgb[-1, -1]], dtype=float)
    background = np.broadcast_to(corners.mean(axis=0), rgb.shape)
    distance = np.abs(rgb.astype(float) - background).sum(axis=2)
    reachable = flood_from_border(distance <= tolerance)
    # Soft edges: fully clear the flat background, fade the antialiased rim.
    alpha = np.where(reachable, np.clip(distance / max(tolerance, 1.0), 0.0, 1.0), 1.0)
    return Image.fromarray(np.dstack([rgb, (alpha * 255).round().astype(np.uint8)]), mode="RGBA")


def clear_disc_background(image: Image.Image, tolerance: float = 90.0) -> Image.Image:
    """Clear the solid green disc behind the State emblem (7.png).

    The disc is sampled from the artwork itself; the white crescent, star and
    swords sit inside it, so they stay fully opaque.
    """
    rgb = np.asarray(image.convert("RGB"))
    height, width = rgb.shape[:2]
    sample = rgb[height // 4 : height // 3, width // 4 : width // 3].reshape(-1, 3)
    disc = np.median(sample.astype(float), axis=0)
    background = np.broadcast_to(disc, rgb.shape)
    distance = np.abs(rgb.astype(float) - background).sum(axis=2)
    reachable = flood_from_border(distance <= tolerance)
    # The disc carries a diagonal sheen; treat everything inside the disc that
    # is not the white/gold emblem as background as well.
    saturated_disc = (distance <= tolerance) | (reachable & (distance <= tolerance * 2.5))
    alpha = np.where(saturated_disc, 0.0, 1.0)
    return Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), mode="RGBA")


def trim(image: Image.Image) -> Image.Image:
    box = image.getchannel("A").point(lambda value: 255 if value > 8 else 0).getbbox()
    return image.crop(box) if box else image


def report(name: str, image: Image.Image) -> None:
    alpha = np.asarray(image.getchannel("A"))
    print(
        f"{name:<34} {image.size[0]}x{image.size[1]}  "
        f"transparent={(alpha < 16).mean():.1%}  partial={((alpha > 16) & (alpha < 240)).mean():.2%}  "
        f"opaque={(alpha >= 240).mean():.1%}"
    )


def main() -> int:
    DESTINATION.mkdir(parents=True, exist_ok=True)
    for source_name, published in PLAN.items():
        source = SOURCE / source_name
        target = DESTINATION / published
        print(f"source: {source}")
        if not source.exists():
            print(f"  missing source: {source}")
            return 1
        if published == "pakistan-navy.png":
            # 6.png is already a clean transparent PNG; copy the bytes unchanged.
            target.write_bytes(source.read_bytes())
            print(f"  {published}: copied unchanged (already transparent)")
            continue
        image = Image.open(source)
        if published == "state-emblem-pakistan.png":
            result = clear_disc_background(image)
        else:
            result = clear_border_background(image, 72)
        report(f"  {source_name} -> {published}", result)
        result.save(target, "PNG", optimize=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
