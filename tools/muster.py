#!/usr/bin/env python3
"""Das grosse Muster: Schalen, Teller und Henkelbecher von oben gesehen.

Jede Form ist wie mit der Schere geschnitten, die Ringe sind Drehrillen. Die
Kachel wiederholt sich nahtlos. Je Bereich eine Farbe, die immer von der
Schriftfarbe weg toent, damit Text auf dem Muster lesbar bleibt.

    python3 tools/muster.py
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "src" / "assets" / "img" / "muster"
W, H = 1240, 980
FARBEN = {
    "shop": "#a92b15",
    "shop-hell": "#cf3a22",
    "kurse": "#1d3199",
    "werkstatt": "#b4e0cd",
    "journal": "#ffd880",
    "kontakt": "#fcc8d7",
}


def kontur(cx, cy, r, wackeln, rng, rueckwaerts=False):
    """Geschlossene, leicht krumme Linie um einen Mittelpunkt."""
    wellen = [(n, rng.uniform(0, math.tau), wackeln / n) for n in (2, 3, 5)]
    n = 14
    pts = []
    for i in range(n):
        a = math.tau * i / n
        rr = r * (1 + sum(k * math.sin(m * a + p) for m, p, k in wellen))
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    if rueckwaerts:
        pts.reverse()
    d = f"M{pts[0][0]:.0f} {pts[0][1]:.0f}"
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        d += "C" + " ".join(
            f"{v:.0f}"
            for v in (
                p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
                p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
                *p2,
            )
        )
    return d + "Z"


def gefaess(cx, cy, r, ringe, rng, henkel=None):
    """Ringe als Paare (aussen, innen) in Anteilen des Radius."""
    teile = []
    if henkel is not None:
        a = math.radians(henkel)
        hx, hy = cx + r * 1.12 * math.cos(a), cy + r * 1.12 * math.sin(a)
        teile.append(kontur(hx, hy, r * 0.36, 0.07, rng) + kontur(hx, hy, r * 0.15, 0.07, rng, True))
    for aussen, innen in ringe:
        # Ringe liegen nie ganz mittig, wie beim Drehen von Hand
        ox, oy = rng.uniform(-0.03, 0.03) * r, rng.uniform(-0.03, 0.03) * r
        d = kontur(cx + ox, cy + oy, r * aussen, 0.055, rng)
        if innen:
            d += kontur(cx + ox, cy + oy, r * innen, 0.07, rng, True)
        teile.append(d)
    return teile


def muster():
    rng = random.Random(12)
    g = []
    g += gefaess(300, 290, 262, [(1, 0.8), (0.66, 0.5), (0.34, 0)], rng)
    g += gefaess(838, 208, 160, [(1, 0.7), (0.46, 0)], rng, henkel=18)
    g += gefaess(820, 660, 236, [(1, 0.9), (0.79, 0.3)], rng)
    g += gefaess(1212, 480, 132, [(1, 0.66), (0.4, 0)], rng, henkel=250)
    g += gefaess(330, 780, 150, [(1, 0.72), (0.5, 0)], rng, henkel=160)
    g += gefaess(560, 960, 78, [(1, 0.45)], rng)
    g += gefaess(588, 508, 52, [(1, 0)], rng)
    g += gefaess(1180, 830, 104, [(1, 0.56)], rng)
    g += gefaess(1090, 60, 50, [(1, 0)], rng)
    return "".join(f'<path d="{d}"/>' for d in g)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    motiv = muster()
    uses = "".join(f'<use href="#m" x="{x}" y="{y}"/>' for x in (-W, 0, W) for y in (-H, 0, H))
    for name, farbe in FARBEN.items():
        (OUT / f"{name}.svg").write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
            f'fill="{farbe}" fill-rule="nonzero"><defs><g id="m">{motiv}</g></defs>{uses}</svg>\n',
            encoding="utf-8",
        )
    print(len(FARBEN), "Muster")
