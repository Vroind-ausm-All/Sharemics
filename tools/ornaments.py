#!/usr/bin/env python3
"""Erzeugt die vier griechischen Zierborten als nahtlos kachelnde SVG.

Die Koordinaten sind aus den vier gedruckten Vorlagen abgenommen. Periode =
viewBox-Breite; jedes Motiv wird bei -P, 0 und +P gezeichnet, damit Formen, die
ueber den Rand laufen, auf beiden Seiten stimmen. Schwarz auf transparent, weil
das CSS sie als Maske benutzt und dort einfaerbt.

    python3 tools/ornaments.py
"""
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "img" / "ornaments"


def tile(period, height, motif, rails=()):
    copies = "".join(f'<g transform="translate({dx} 0)">{motif}</g>' for dx in (-period, 0, period))
    bars = "".join(f'<path d="M0 {y}H{period}" stroke-width="{w}"/>' for y, w in rails)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {period} {height}" '
        f'width="{period}" height="{height}"><g fill="none" stroke="#000" '
        f'stroke-linecap="round" stroke-linejoin="round">{bars}{copies}</g></svg>\n'
    )


def meander():
    key = '<path d="M-1 15H11V5H5V11H7V7H9V13H3V3H15V15" stroke-linecap="butt" stroke-linejoin="miter"/>'
    return tile(16, 18, key, [(1, 1), (17, 1)])


def wave_scroll():
    """Laufende Welle mit Stufe: Kamm und Gegenarm greifen ineinander."""
    motif = (
        '<path stroke-width="11" d="M4 124V98H36C58 62 92 40 122 41C152 42 164 66 156 88C149 106 133 113 114 111"/>'
        '<path stroke-width="11" d="M127 95C131 80 112 74 99 84C81 99 88 130 119 141C148 150 188 137 216 124"/>'
    )
    return tile(212, 184, motif, [(10, 9), (174, 9)])


def vitruvian():
    """Laufender Hund mit Buegel zwischen den Wellen."""
    motif = (
        '<path stroke-width="18" d="M8 164C54 164 74 158 99 123C129 78 159 43 214 43C264 44 294 68 296 93C296 118 279 129 264 126"/>'
        '<path stroke-width="18" d="M264 101C254 83 229 83 216 103C194 133 209 163 249 170C309 176 342 128 348 60V52H420L426 128"/>'
    )
    return tile(347, 214, motif, [(11, 12), (203, 12)])


def club(cx, cy, angle, length, r):
    """Blatt: laeuft vom Fusspunkt breit auf und endet in einem runden Kopf."""
    a = math.radians(angle)
    ux, uy = math.sin(a), -math.cos(a)
    nx, ny = -uy, ux
    hx, hy = cx + ux * (length - r), cy + uy * (length - r)
    l, q = (hx - nx * r, hy - ny * r), (hx + nx * r, hy + ny * r)
    return f"M{cx:.1f} {cy:.1f}L{l[0]:.1f} {l[1]:.1f}A{r} {r} 0 0 1 {q[0]:.1f} {q[1]:.1f}Z"


def anthemion():
    """Palmette unter dem Bogen, dazwischen Voluten auf einer Hohlkehle."""
    leaves = [(0, 148, 19), (21, 138, 16), (-21, 138, 16), (42, 122, 15), (-42, 122, 15), (62, 98, 13), (-62, 98, 13)]
    fan = "".join(club(146, 186, *leaf) for leaf in leaves)
    motif = (
        f'<path d="{fan}" fill="#000" stroke="none"/>'
        '<path stroke-width="8" d="M10 166C34 92 78 24 146 24C222 24 246 92 280 144C300 176 332 190 366 180"/>'
        '<path stroke-width="8" d="M58 160C74 154 68 136 52 141C34 148 40 178 62 173C92 158 100 206 146 206'
        'C192 206 200 158 230 173C252 178 258 148 240 141C224 136 218 154 234 160"/>'
        '<path stroke-width="8" d="M206 178C222 224 262 236 304 230C340 224 356 200 352 172"/>'
    )
    return tile(293, 246, motif)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, make in {"meander": meander, "anthemion": anthemion, "wave-scroll": wave_scroll, "vitruvian": vitruvian}.items():
        (OUT / f"{name}.svg").write_text(make(), encoding="utf-8")
        print(name)
