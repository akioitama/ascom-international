"""Publish the updated Creative Solutions collages as-is.

The six PNGs in ../../CS_6_Collages (repository root /CS_6_Collages) replace the earlier
collages already published in public/media/creative-solutions. They are the same nine-panel
layouts, recropped, and are copied byte for byte: nothing is resized, recompressed or
recoloured, and the supplied files are left untouched.
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[3] / "CS_6_Collages"
DESTINATION = Path(__file__).resolve().parents[1] / "public" / "media" / "creative-solutions"

# Source file -> published file name.
PLAN = {f"collage_page_{index}.png": f"{index:02d}.png" for index in range(1, 7)}


def main() -> int:
    missing = [name for name in PLAN if not (SOURCE / name).exists()]
    if missing:
        print(f"missing sources in {SOURCE}: {', '.join(missing)}")
        return 1
    DESTINATION.mkdir(parents=True, exist_ok=True)
    for source_name, published in PLAN.items():
        target = DESTINATION / published
        shutil.copyfile(SOURCE / source_name, target)
        print(f"{source_name:<20} -> {published}  {target.stat().st_size:>9,} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
