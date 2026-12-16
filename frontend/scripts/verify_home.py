"""Check the rendered homepage for the registrations rows.

Usage: python scripts/verify_home.py <saved-homepage.html>
"""

from __future__ import annotations

import re
import sys


def main(argv: list[str]) -> int:
    html = open(argv[1], encoding="utf-8").read()
    print(f"stylesheets: {sorted(set(re.findall(r'/_next/static/[^\\\"]+\\.css', html)))}")
    match = re.search(r"(\d+)<!-- --> registration bodies", html)
    print(f"registration count text: {match.group(1) if match else 'not found'}")
    section = html[html.find("Registrations</h3>") : html.find("Clients</h3>")]
    grids = re.findall(r'<ul class="([^"]*)"', section)
    print(f"registration grids: {len(grids)}")
    for grid in grids:
        print(f"  grid class: {grid}")
    logos = [tag for tag in re.findall(r"<img[^>]*>", html) if "/media/organizations/" in tag]
    for tag in logos:
        source = re.search(r'src="([^"]+)"', tag)
        classes = re.search(r'class="([^"]+)"', tag)
        name = source.group(1).rsplit("/", 1)[-1] if source else "?"
        grey = "grayscale" in (classes.group(1) if classes else "")
        print(f"  {name:<34} greyscale-class={grey}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
