"""Publish the second registrations row logos as-is.

These seven files in ../../logo (repository root /logo) were prepared by hand:
the unwanted backgrounds are already removed, the transparency is already in
place and the colours are final. Nothing is edited here: every file is copied
byte for byte, so the transparent PNGs keep their original pixels and the
palette PNG (7.png) keeps its own alpha table. The sources are left untouched.
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[3] / "logo"
DESTINATION = Path(__file__).resolve().parents[1] / "public" / "media" / "organizations"

# Source file -> published file name.
PLAN = {
    "iso.png": "iso-9001-certified.png",
    "7.png": "state-emblem-pakistan.png",
    "6.png": "pakistan-navy.png",
    "Gemini_Generated_Image_8ef3f19f4a579a33.png": "paf.png",
    "Pakistan Aeronautical Complex Kamra Emblem.png": "kamra.png",
    "Heavy Industries Tank Emblem.png": "heavy-industries-taxila.png",
    "Karachi Shipyard Golden Crest Logo.png": "karachi-shipyard.png",
}


def main() -> int:
    DESTINATION.mkdir(parents=True, exist_ok=True)
    for source_name, published in PLAN.items():
        source = SOURCE / source_name
        target = DESTINATION / published
        if not source.exists():
            print(f"missing source: {source}")
            return 1
        shutil.copyfile(source, target)
        print(f"{source_name:<48} -> {published:<32} {target.stat().st_size:>9,} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
