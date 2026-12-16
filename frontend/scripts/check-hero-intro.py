"""Check the rendered homepage hero and company introduction against the supplied copy."""

from __future__ import annotations

import json
import re
import sys
import urllib.request
from html import unescape
from pathlib import Path

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3123/"

EXPECTED = {
    "hero_title": "Securing Trade, Safeguarding Every Journey.",
    "hero_text": "Signage, materials, equipment and road safety since 2018, with manufacturing, technology, construction and supply as part of the same company.",
    "hero_intro": "ASCOM has worked in signage media since 2018, and that is only one part of the company. The same business also manufactures, fits out vehicles and takes on wider project work.",
    "intro_title": "More Than Signage. A Diversified Business.",
    "intro_p1": "ASCOM International is a diversified business organization providing reliable products, services, and solutions across multiple industries.",
    "intro_p2": "With capabilities spanning manufacturing, construction, technology solutions, branding and advertising, general order supplies, and military supplies, we serve private-sector businesses, government departments, institutions, and corporate clients.",
    "intro_p3": "Our approach combines quality, innovation, operational efficiency, and dependable service delivery to build lasting business relationships.",
}


def text_of(fragment: str) -> str:
    """Strip tags and React's comment markers from a rendered fragment."""
    fragment = re.sub(r"<!--.*?-->", "", fragment)
    fragment = re.sub(r"<[^>]+>", " ", fragment)
    return " ".join(unescape(fragment).split())


def main() -> int:
    html = urllib.request.urlopen(URL).read().decode("utf-8")
    found: dict[str, str] = {}

    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S)
    found["hero_title"] = text_of(h1.group(1)) if h1 else ""

    lead = re.search(r'<p class="[^"]*text-lead[^"]*"[^>]*>(.*?)</p>', html, re.S)
    found["hero_text"] = text_of(lead.group(1)) if lead else ""

    secondary = re.search(r'<p class="[^"]*text-\[0\.9375rem\][^"]*text-white/60[^"]*"[^>]*>(.*?)</p>', html, re.S)
    found["hero_intro"] = text_of(secondary.group(1)) if secondary else ""

    h2s = [text_of(body) for body in re.findall(r"<h2[^>]*>(.*?)</h2>", html, re.S)]
    found["intro_title"] = next((value for value in h2s if "Diversified" in value), "")

    section_start = html.find("More Than Signage")
    body = html[section_start : html.find("Why work with ASCOM", section_start)]
    paragraphs = [text_of(body) for body in re.findall(r"<p[^>]*>(.*?)</p>", body, re.S)]
    paragraphs = [p for p in paragraphs if p and not p.startswith("The company")]
    for index, key in enumerate(("intro_p1", "intro_p2", "intro_p3")):
        found[key] = paragraphs[index] if index < len(paragraphs) else ""

    ok = True
    for key, expected in EXPECTED.items():
        exact = found.get(key, "") == expected
        ok = ok and exact
        print(f"{'PASS' if exact else 'FAIL'}  {key}")
        if not exact:
            print(f"      expected: {expected}")
            print(f"      rendered: {found.get(key, '')}")

    print()
    print("other sections still present:",
          json.dumps({
              "why_work_with_ascom": "Why work with ASCOM" in html,
              "iso_band": "Certified processes, documented work." in html,
              "registrations_label": "Registrations" in html,
              "registration_count": "14 registration bodies" in html,
              "clients_label": "Clients" in html,
              "divisions_nav": html.count("Explore Our Capabilities") == 1,
          }))
    Path(r"C:\Users\LENOVO\AppData\Local\Temp\ascom_home_check.txt").write_text(
        json.dumps({"ok": ok, "found": found, "expected": EXPECTED}, indent=2), encoding="utf-8"
    )
    print("ALL MATCH" if ok else "MISMATCH")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
