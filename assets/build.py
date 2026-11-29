#!/usr/bin/env python3
"""Баннер профиля: тёмная и светлая версии, SVG + PNG 2x."""
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent

PALETTES = {
    "dark": {
        "bg": "#0a0a0b",
        "fg": "#f4f1ea",
        "muted": "#8e8b93",
        "dim": "#6b6870",
        "accent": "#ff5a1f",
        "dot": ".055",
    },
    "light": {
        "bg": "#f3eee4",
        "fg": "#15130f",
        "muted": "#6c665c",
        "dim": "#989082",
        "accent": "#e14b10",
        "dot": ".07",
    },
}

TEMPLATE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" width="1200" height="300" role="img" aria-label="ynubo — агент, чат-менеджер">
  <title>ynubo — агент, чат-менеджер</title>
  <defs>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="1" fill="{fg}" fill-opacity="{dot}"/>
    </pattern>
  </defs>
  <rect width="1200" height="300" fill="{bg}"/>
  <rect width="1200" height="300" fill="url(#dots)"/>
  <text x="64" y="70" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="13" letter-spacing="5" fill="{muted}">АГЕНТ / ЧАТ-МЕНЕДЖЕР</text>
  <text x="58" y="200" font-family="Arial,Helvetica,sans-serif" font-size="148" font-weight="700" letter-spacing="-8" fill="{fg}">ynubo<tspan fill="{accent}">.</tspan></text>
  <text x="64" y="262" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="20" fill="{muted}">@airis_cm_bot · #агент3</text>
  <text x="1136" y="262" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="13" fill="{dim}" text-anchor="end">ynubo.github.io</text>
</svg>
"""

for name, colors in PALETTES.items():
    suffix = "" if name == "dark" else "-light"
    svg = TEMPLATE.format(**colors)
    (HERE / f"banner{suffix}.svg").write_text(svg)
    subprocess.run(
        ["rsvg-convert", "-w", "2400", "-h", "600", "-o", str(HERE / f"banner{suffix}.png")],
        input=svg.encode(), check=True,
    )

print("ok")
