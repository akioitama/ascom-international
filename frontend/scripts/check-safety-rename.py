"""Confirm the Safety / Road Safety business name is rendered in every place it appears."""

from __future__ import annotations

import re
import sys
import urllib.request
from html import unescape
from pathlib import Path

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3123"
NEW = "Safety / Road Safety"
OLD_PATTERN = re.compile(r">\s*Safety\s*<")

PAGES = {
    "homepage": "/",
    "business index": "/businesses",
    "division page": "/businesses/safety",
    "products": "/products",
    "contact": "/contact",
    "projects": "/projects",
}


def main() -> int:
    ok = True
    report = []
    for label, path in PAGES.items():
        html = urllib.request.urlopen(BASE + path).read().decode("utf-8")
        # Ignore React's serialized payload so only rendered markup is counted.
        rendered = html.split('self.__next_f.push')[0]
        visible = " ".join(unescape(re.sub(r"<[^>]+>", " ", rendered)).split())
        new_hits = visible.count(NEW)
        old_hits = len(re.findall(r"\bSafety\b", visible)) - new_hits
        title = re.search(r"<title>(.*?)</title>", html, re.S)
        row = {
            "page": label,
            "path": path,
            "new_name_occurrences": new_hits,
            "bare_Safety_occurrences": old_hits,
            "title": unescape(title.group(1)) if title else "",
        }
        report.append(row)
        if path in {"/", "/businesses", "/businesses/safety", "/contact"} and new_hits == 0:
            ok = False
            row["problem"] = "new name missing"

    lines = []
    for row in report:
        lines.append(
            f"{row['page']:<16} {row['path']:<20} new={row['new_name_occurrences']:<3} "
            f"bare='Safety'={row['bare_Safety_occurrences']:<3} title={row['title'][:60]!r}"
            + (f"  PROBLEM: {row['problem']}" if row.get("problem") else "")
        )
    print("\n".join(lines))
    Path(r"C:\Users\LENOVO\AppData\Local\Temp\safety_rename_check.txt").write_text(
        "\n".join(lines), encoding="utf-8"
    )
    print("\nRESULT:", "OK" if ok else "CHECK FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
