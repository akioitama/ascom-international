"""Confirm renamed business names are rendered wherever the business appears."""

from __future__ import annotations

import re
import sys
import urllib.request
from html import unescape
from pathlib import Path

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3123"

# Displayed name -> page paths that must show it.
TARGETS = {
    "Safety / Road Safety": ["/", "/businesses", "/businesses/safety", "/contact"],
    "Engineering Solutions": ["/", "/businesses", "/businesses/engineering", "/contact"],
}

PAGES = ["/", "/businesses", "/businesses/safety", "/businesses/engineering", "/products", "/contact", "/projects"]


def visible_text(path: str) -> str:
    html = urllib.request.urlopen(BASE + path).read().decode("utf-8")
    rendered = html.split("self.__next_f.push")[0]  # drop React's serialized payload
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", rendered)).split())


def main() -> int:
    texts = {path: visible_text(path) for path in PAGES}
    lines = []
    ok = True

    for name, required in TARGETS.items():
        for path in PAGES:
            count = texts[path].count(name)
            lines.append(f"{name:<22} {path:<24} occurrences={count}")
            if path in required and count == 0:
                ok = False
                lines.append("    PROBLEM: expected here but missing")

    # A bare "Engineering" that is not part of the new name would be a leftover label.
    for path in PAGES:
        text = texts[path].replace("Engineering Solutions", "")
        leftovers = len(re.findall(r"\bEngineering\b(?!\s+Solutions)", text))
        lines.append(f"bare 'Engineering' not in new name   {path:<24} occurrences={leftovers}")

    for path in ("/", "/businesses", "/businesses/engineering", "/businesses/safety"):
        html = urllib.request.urlopen(BASE + path).read().decode("utf-8")
        title = re.search(r"<title>(.*?)</title>", html, re.S)
        lines.append(f"title {path:<24} {unescape(title.group(1)) if title else ''!r}")

    print("\n".join(lines))
    Path(r"C:\Users\LENOVO\AppData\Local\Temp\rename_check2.txt").write_text("\n".join(lines), encoding="utf-8")
    print("\nRESULT:", "OK" if ok else "CHECK FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
