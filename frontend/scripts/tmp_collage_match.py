"""Verify that each new collage is the same panel layout as the one it replaces.

Compares the diagonal white seams (the collage gutters) rather than the photos, so a
recrop of the same 9-panel collage scores high and a different collage scores low.
"""

from __future__ import annotations

import pathlib

import numpy as np
from PIL import Image

NEW = pathlib.Path(r"H:\Projects\Ascom\CS_6_Collages")
OLD = pathlib.Path(r"H:\Projects\Ascom\ascom-international\frontend\public\media\creative-solutions")


def layout_mask(path: pathlib.Path, size=(240, 82)) -> np.ndarray:
    """Binary mask of the bright seam pixels, at a fixed comparison size."""
    image = Image.open(path).convert("L").resize(size, Image.BILINEAR)
    pixels = np.asarray(image, dtype=float)
    # The gutters and the frame are near-white; photos are darker on average.
    return (pixels > 200).astype(np.uint8)


def score(a: np.ndarray, b: np.ndarray) -> float:
    union = np.logical_or(a, b).sum()
    return float(np.logical_and(a, b).sum() / union) if union else 0.0


lines = []
for index, new_file in enumerate(sorted(NEW.glob("collage_page_*.png")), start=1):
    new_mask = layout_mask(new_file)
    scores = []
    for old_index in range(1, 7):
        old_mask = layout_mask(OLD / f"{old_index:02d}.png")
        scores.append((score(new_mask, old_mask), old_index))
    scores.sort(reverse=True)
    best, best_index = scores[0]
    runner_up = scores[1][0]
    verdict = "same layout" if best_index == index and best - runner_up > 0.15 else "REVIEW"
    lines.append(
        f"new {index:02d} ({new_file.name}) -> best match old {best_index:02d} "
        f"IoU={best:.3f} (next {runner_up:.3f})  {verdict}"
    )

pathlib.Path(r"C:\Users\LENOVO\AppData\Local\Temp\collage_match.txt").write_text(
    "\n".join(lines), encoding="utf-8"
)
print("\n".join(lines))
