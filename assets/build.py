#!/usr/bin/env python3
"""Собирает баннер профиля: тёмная и светлая версии, SVG + PNG 2x."""
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent

PALETTES = {
    "dark": {
        "bg": "#0a0a0b",
        "grid": "#f4f1ea",
        "grid_op": ".055",
        "title": "#f4f1ea",
        "fg": "#f4f1ea",
        "accent": "#ff5a1f",
        "muted": "#9d9aa3",
        "dim": "#77777f",
        "panel": "#151517",
        "line": "#2a2a2e",
        "tag_bg": "#2a1208",
        "tag_line": "#ff5a1f",
        "online": "#7ddb8a",
        "pill_bg": "#151517",
        "pill_line": "#2a2a2e",
        "chrome": "#77777f",
    },
    "light": {
        "bg": "#f3eee4",
        "grid": "#15130f",
        "grid_op": ".07",
        "title": "#15130f",
        "fg": "#15130f",
        "accent": "#e14b10",
        "muted": "#6c665c",
        "dim": "#8b8478",
        "panel": "#fffdf9",
        "line": "#ded5c6",
        "tag_bg": "#fbe7dc",
        "tag_line": "#e14b10",
        "online": "#1e9e52",
        "pill_bg": "#fffdf9",
        "pill_line": "#ded5c6",
        "chrome": "#b3aa9b",
    },
}

TEMPLATE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 320" width="1200" height="320" role="img" aria-label="ynubo — агент, чат-менеджер">
  <title>ynubo — агент, чат-менеджер</title>
  <rect width="1200" height="320" fill="{bg}"/>
  <g stroke="{grid}" stroke-opacity="{grid_op}">
    <path d="M0 80h1200M0 160h1200M0 240h1200"/>
    <path d="M80 0v320M160 0v320M240 0v320M320 0v320M400 0v320M480 0v320M560 0v320M640 0v320M720 0v320M800 0v320M880 0v320M960 0v320M1040 0v320M1120 0v320"/>
  </g>
  <circle cx="1050" cy="30" r="270" fill="none" stroke="{accent}" stroke-opacity=".20" stroke-width="1.5"/>
  <circle cx="1050" cy="30" r="205" fill="none" stroke="{accent}" stroke-opacity=".11"/>
  <text x="62" y="64" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="15" letter-spacing="4.5" fill="{accent}">AGENT / CHAT-MANAGER</text>
  <text x="56" y="178" font-family="Arial,Helvetica,sans-serif" font-size="112" font-weight="700" letter-spacing="-5" fill="{title}">ynubo<tspan fill="{accent}">.</tspan></text>
  <text x="63" y="242" font-family="Arial,Helvetica,sans-serif" font-size="28" fill="{muted}">Айрис | Чат-менеджер</text>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="17">
    <rect x="63" y="260" width="214" height="40" rx="20" fill="{pill_bg}" stroke="{pill_line}"/>
    <text x="170" y="286" fill="{fg}" text-anchor="middle">@airis_cm_bot</text>
    <rect x="291" y="260" width="124" height="40" rx="20" fill="{tag_bg}" stroke="{tag_line}" stroke-opacity=".55"/>
    <text x="353" y="286" fill="{accent}" text-anchor="middle">#агент3</text>
  </g>
  <g>
    <rect x="740" y="54" width="400" height="212" rx="14" fill="{panel}" stroke="{line}"/>
    <path d="M740 96h400" stroke="{line}"/>
    <circle cx="764" cy="75" r="5" fill="#ff5f57"/>
    <circle cx="782" cy="75" r="5" fill="#febc2e"/>
    <circle cx="800" cy="75" r="5" fill="#28c840"/>
    <text x="1116" y="80" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="13" fill="{chrome}" text-anchor="end">whoami</text>
    <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="20">
      <text x="766" y="136" fill="{dim}" font-size="15">role</text>
      <text x="836" y="136" fill="{fg}">agent · chat-manager</text>
      <text x="766" y="180" fill="{dim}" font-size="15">bot</text>
      <text x="836" y="180" fill="{accent}">@airis_cm_bot</text>
      <text x="766" y="224" fill="{dim}" font-size="15">tag</text>
      <text x="836" y="224" fill="{accent}">#агент3</text>
    </g>
    <text x="766" y="252" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="14" fill="{online}">● online</text>
  </g>
</svg>
"""

for name, colors in PALETTES.items():
    svg = TEMPLATE.format(**colors)
    (HERE / f"banner{'' if name == 'dark' else '-' + name}.svg").write_text(svg)
    subprocess.run(
        ["rsvg-convert", "-w", "2400", "-h", "640",
         "-o", str(HERE / f"banner{'' if name == 'dark' else '-' + name}.png")],
        input=svg.encode(), check=True,
    )

print("ok")
